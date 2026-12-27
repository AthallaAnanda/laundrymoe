package reporting

import (
	"context"
	"encoding/json"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type SummaryReport struct {
	OrderCount     int    `json:"orderCount"`
	CompletedCount int    `json:"completedCount"`
	OpenClaimCount int    `json:"openClaimCount"`
	GrossPaidIDr   *int64 `json:"grossPaidIdr"`
	RefundedIDr    *int64 `json:"refundedIdr"`
}

type AuditLogEntry struct {
	ID           int64           `json:"id"`
	RequestID    string          `json:"requestId"`
	ActorID      *uuid.UUID      `json:"actorId"`
	ActorName    string          `json:"actorName"`
	BranchID     *uuid.UUID      `json:"branchId"`
	PermissionID *string         `json:"permissionId"`
	Action       string          `json:"action"`
	TargetType   string          `json:"targetType"`
	TargetID     string          `json:"targetId"`
	Reason       string          `json:"reason"`
	BeforeState  json.RawMessage `json:"beforeState,omitempty"`
	AfterState   json.RawMessage `json:"afterState,omitempty"`
	OccurredAt   time.Time       `json:"occurredAt"`
}

type Incident struct {
	ID         uuid.UUID  `json:"id"`
	Title      string     `json:"title"`
	Severity   string     `json:"severity"`
	Status     string     `json:"status"`
	Summary    string     `json:"summary"`
	OwnerID    *uuid.UUID `json:"ownerId"`
	ResolvedAt *time.Time `json:"resolvedAt"`
	Version    int        `json:"version"`
	CreatedAt  time.Time  `json:"createdAt"`
}

type ReadinessItem struct {
	ID           uuid.UUID `json:"id"`
	Category     string    `json:"category"`
	Code         string    `json:"code"`
	Title        string    `json:"title"`
	Status       string    `json:"status"`
	EvidenceNote string    `json:"evidenceNote"`
	UpdatedAt    time.Time `json:"updatedAt"`
}

type Service struct {
	pool    *pgxpool.Pool
	idStore *identity.Store
	catalog *identity.CatalogIndex
	clk     clock.Clock
}

func NewService(pool *pgxpool.Pool, idCat *identity.CatalogIndex, clk clock.Clock) *Service {
	return &Service{pool: pool, idStore: identity.NewStore(pool), catalog: idCat, clk: clk}
}

// GetSummary returns operational aggregates scoped to caller's reports.read branches,
// and redacts financial totals unless caller ALSO holds reports.finance.
func (s *Service) GetSummary(ctx context.Context, actor identity.EffectiveAccess, branchFilter *uuid.UUID, fromDate, toDate time.Time) (SummaryReport, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "reports.read")
	if !isGlobal && len(branches) == 0 {
		return SummaryReport{}, httpapi.Forbidden("PERMISSION_DENIED", "Izin reports.read diperlukan.")
	}
	if branchFilter != nil {
		if err := s.catalog.Require(actor, "reports.read", branchFilter); err != nil {
			return SummaryReport{}, err
		}
		isGlobal = false
		branches = []uuid.UUID{*branchFilter}
	}

	var out SummaryReport
	endExclusive := toDate.Add(24 * time.Hour)

	if isGlobal {
		if err := s.pool.QueryRow(ctx, `
			SELECT count(*), count(*) FILTER (WHERE lifecycle = 'completed')
			FROM orders WHERE created_at >= $1 AND created_at < $2
		`, fromDate, endExclusive).Scan(&out.OrderCount, &out.CompletedCount); err != nil {
			return out, err
		}
		if err := s.pool.QueryRow(ctx, `
			SELECT count(*) FROM claims WHERE status IN ('submitted', 'need_info', 'reviewing')
		`).Scan(&out.OpenClaimCount); err != nil {
			return out, err
		}
	} else {
		if err := s.pool.QueryRow(ctx, `
			SELECT count(*), count(*) FILTER (WHERE lifecycle = 'completed')
			FROM orders WHERE branch_id = ANY($1) AND created_at >= $2 AND created_at < $3
		`, branches, fromDate, endExclusive).Scan(&out.OrderCount, &out.CompletedCount); err != nil {
			return out, err
		}
		if err := s.pool.QueryRow(ctx, `
			SELECT count(*) FROM claims WHERE branch_id = ANY($1) AND status IN ('submitted', 'need_info', 'reviewing')
		`, branches).Scan(&out.OpenClaimCount); err != nil {
			return out, err
		}
	}

	// Only include financial figures when caller has reports.finance on the queried scope.
	canFinance := false
	if branchFilter != nil {
		canFinance = s.catalog.Can(actor, "reports.finance", branchFilter)
	} else if isGlobal {
		canFinance = s.catalog.Can(actor, "reports.finance", nil)
	} else {
		finGlobal, finBranches := s.catalog.AuthorizedBranchIDs(actor, "reports.finance")
		canFinance = finGlobal || len(finBranches) == len(branches)
	}

	if canFinance {
		var paid, refunded int64
		if isGlobal {
			_ = s.pool.QueryRow(ctx, `SELECT coalesce(sum(amount_idr), 0) FROM payment_receipts WHERE paid_at >= $1 AND paid_at < $2`, fromDate, endExclusive).Scan(&paid)
			_ = s.pool.QueryRow(ctx, `SELECT coalesce(sum(executed_amount_idr), 0) FROM refunds WHERE status = 'succeeded' AND executed_at >= $1 AND executed_at < $2`, fromDate, endExclusive).Scan(&refunded)
		} else {
			_ = s.pool.QueryRow(ctx, `SELECT coalesce(sum(amount_idr), 0) FROM payment_receipts WHERE branch_id = ANY($1) AND paid_at >= $2 AND paid_at < $3`, branches, fromDate, endExclusive).Scan(&paid)
			_ = s.pool.QueryRow(ctx, `SELECT coalesce(sum(executed_amount_idr), 0) FROM refunds WHERE branch_id = ANY($1) AND status = 'succeeded' AND executed_at >= $2 AND executed_at < $3`, branches, fromDate, endExclusive).Scan(&refunded)
		}
		out.GrossPaidIDr = &paid
		out.RefundedIDr = &refunded
	}

	return out, nil
}

func (s *Service) ListAuditLogs(ctx context.Context, actor identity.EffectiveAccess, branchFilter *uuid.UUID, targetType, targetID string, limit int) ([]AuditLogEntry, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "audit.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin audit.read diperlukan.")
	}
	if branchFilter != nil {
		if err := s.catalog.Require(actor, "audit.read", branchFilter); err != nil {
			return nil, err
		}
		isGlobal = false
		branches = []uuid.UUID{*branchFilter}
	}
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `
			SELECT id, request_id, actor_id, actor_name, branch_id, permission_id, action, target_type, target_id, reason, before_state, after_state, occurred_at
			FROM audit_logs
			WHERE ($1 = '' OR target_type = $1) AND ($2 = '' OR target_id = $2)
			ORDER BY id DESC LIMIT $3
		`, targetType, targetID, limit)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT id, request_id, actor_id, actor_name, branch_id, permission_id, action, target_type, target_id, reason, before_state, after_state, occurred_at
			FROM audit_logs
			WHERE branch_id = ANY($1) AND ($2 = '' OR target_type = $2) AND ($3 = '' OR target_id = $3)
			ORDER BY id DESC LIMIT $4
		`, branches, targetType, targetID, limit)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []AuditLogEntry{}
	for rows.Next() {
		var e AuditLogEntry
		if err := rows.Scan(&e.ID, &e.RequestID, &e.ActorID, &e.ActorName, &e.BranchID, &e.PermissionID, &e.Action, &e.TargetType, &e.TargetID, &e.Reason, &e.BeforeState, &e.AfterState, &e.OccurredAt); err != nil {
			return nil, err
		}
		out = append(out, e)
	}
	return out, rows.Err()
}

func (s *Service) ListIncidents(ctx context.Context, actor identity.EffectiveAccess) ([]Incident, error) {
	if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "incidents.read"); !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin incidents.read diperlukan.")
	}
	rows, err := s.pool.Query(ctx, `
		SELECT id, title, severity, status, summary, owner_id, resolved_at, version, created_at
		FROM incidents ORDER BY created_at DESC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Incident{}
	for rows.Next() {
		var i Incident
		if err := rows.Scan(&i.ID, &i.Title, &i.Severity, &i.Status, &i.Summary, &i.OwnerID, &i.ResolvedAt, &i.Version, &i.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, i)
	}
	return out, rows.Err()
}

func (s *Service) CreateIncident(ctx context.Context, actor identity.EffectiveAccess, title, severity, summary string) (Incident, error) {
	if err := s.catalog.Require(actor, "incidents.create", nil); err != nil {
		return Incident{}, err
	}
	if strings.TrimSpace(title) == "" || (severity != "sev1" && severity != "sev2" && severity != "sev3" && severity != "sev4") {
		return Incident{}, httpapi.Unprocessable("INVALID_INCIDENT", "Judul dan severity (sev1..sev4) insiden wajib valid.", nil)
	}
	var out Incident
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		id := uuid.Must(uuid.NewV7())
		err := tx.QueryRow(ctx, `
			INSERT INTO incidents (id, title, severity, status, summary, owner_id, created_by)
			VALUES ($1, $2, $3, 'open', $4, $5, $5)
			RETURNING id, title, severity, status, summary, owner_id, resolved_at, version, created_at
		`, id, strings.TrimSpace(title), severity, strings.TrimSpace(summary), actor.User.ID).Scan(
			&out.ID, &out.Title, &out.Severity, &out.Status, &out.Summary, &out.OwnerID, &out.ResolvedAt, &out.Version, &out.CreatedAt,
		)
		if err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, nil, "incidents.create", "incident.create", "incident", out.ID.String(), "", nil, out)
	})
	return out, err
}

func (s *Service) ListReadinessItems(ctx context.Context, actor identity.EffectiveAccess) ([]ReadinessItem, error) {
	if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "readiness.read"); !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin readiness.read diperlukan.")
	}
	rows, err := s.pool.Query(ctx, `
		SELECT id, category, code, title, status, evidence_note, updated_at
		FROM readiness_items ORDER BY category, code
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []ReadinessItem{}
	for rows.Next() {
		var it ReadinessItem
		if err := rows.Scan(&it.ID, &it.Category, &it.Code, &it.Title, &it.Status, &it.EvidenceNote, &it.UpdatedAt); err != nil {
			return nil, err
		}
		out = append(out, it)
	}
	return out, rows.Err()
}
