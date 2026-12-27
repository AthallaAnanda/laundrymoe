package claims

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/media"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

const ClaimWindowHours = 48

type CaseEvent struct {
	ID             uuid.UUID `json:"id"`
	ActorName      string    `json:"actorName,omitempty"`
	ActorSide      string    `json:"actorSide"`
	StatusSnapshot string    `json:"statusSnapshot"`
	Message        string    `json:"message"`
	CreatedAt      time.Time `json:"createdAt"`
}

type Refund struct {
	ID                    uuid.UUID  `json:"id"`
	ReceiptID             uuid.UUID  `json:"receiptId"`
	OrderID               uuid.UUID  `json:"orderId"`
	BranchID              uuid.UUID  `json:"branchId"`
	ClaimID               *uuid.UUID `json:"claimId"`
	Status                string     `json:"status"` // proposed | approved | rejected | succeeded | failed
	ProposedAmountIDr     int64      `json:"proposedAmountIdr"`
	ProposedReason        string     `json:"proposedReason"`
	ProposedAt            time.Time  `json:"proposedAt"`
	ApprovedAmountIDr     *int64     `json:"approvedAmountIdr"`
	ApprovedAt            *time.Time `json:"approvedAt"`
	DecisionNote          *string    `json:"decisionNote"`
	ExecutedAmountIDr     *int64     `json:"executedAmountIdr"`
	ExecutionReference    *string    `json:"executionReference"`
	ExecutionProofMediaID *uuid.UUID `json:"executionProofMediaId"`
	ExecutedAt            *time.Time `json:"executedAt"`
	Version               int        `json:"version"`
}

type Claim struct {
	ID                 uuid.UUID   `json:"id"`
	OrderID            uuid.UUID   `json:"orderId"`
	BranchID           uuid.UUID   `json:"branchId"`
	Category           string      `json:"category"`
	Note               string      `json:"note"`
	AffectedServiceIDs []uuid.UUID `json:"affectedServiceIds"`
	MediaIDs           []uuid.UUID `json:"mediaIds"`
	Status             string      `json:"status"`
	Escalated          bool        `json:"escalated"`
	DecisionNote       *string     `json:"decisionNote"`
	Refund             *Refund     `json:"refund,omitempty"`
	History            []CaseEvent `json:"history"`
	SubmittedAt        time.Time   `json:"submittedAt"`
	Version            int         `json:"version"`
}

type SupportRequest struct {
	ID           uuid.UUID   `json:"id"`
	CustomerID   uuid.UUID   `json:"customerId"`
	OrderID      *uuid.UUID  `json:"orderId"`
	BranchID     *uuid.UUID  `json:"branchId"`
	Category     string      `json:"category"`
	Note         string      `json:"note"`
	Status       string      `json:"status"`
	DecisionNote *string     `json:"decisionNote"`
	MediaIDs     []uuid.UUID `json:"mediaIds"`
	History      []CaseEvent `json:"history"`
	CreatedAt    time.Time   `json:"createdAt"`
	UpdatedAt    time.Time   `json:"updatedAt"`
	Version      int         `json:"version"`
}

type CreateClaimInput struct {
	Category           string      `json:"category"`
	Note               string      `json:"note"`
	AffectedServiceIDs []uuid.UUID `json:"affectedServiceIds"`
	MediaIDs           []uuid.UUID `json:"mediaIds"`
	EscalateLate       bool        `json:"escalateLate"`
}

type ProposeRefundInput struct {
	ReceiptID uuid.UUID  `json:"receiptId"`
	ClaimID   *uuid.UUID `json:"claimId"`
	AmountIDr int64      `json:"amountIdr"`
	Reason    string     `json:"reason"`
}

type DecideRefundInput struct {
	Decision          string `json:"decision"` // approve | reject
	ApprovedAmountIDr *int64 `json:"approvedAmountIdr"`
	Note              string `json:"note"`
	ExpectedVersion   int    `json:"expectedVersion"`
}

type RecordRefundExecutionInput struct {
	ExecutedAmountIDr     int64     `json:"executedAmountIdr"`
	ExecutionReference    string    `json:"executionReference"`
	ExecutionProofMediaID uuid.UUID `json:"executionProofMediaId"`
	ExpectedVersion       int       `json:"expectedVersion"`
}

type Service struct {
	pool    *pgxpool.Pool
	idStore *identity.Store
	catalog *identity.CatalogIndex
	clk     clock.Clock
}

func NewService(pool *pgxpool.Pool, idCat *identity.CatalogIndex, clk clock.Clock) *Service {
	return &Service{
		pool:    pool,
		idStore: identity.NewStore(pool),
		catalog: idCat,
		clk:     clk,
	}
}

// IsLateClaim returns true when more than 48 hours have elapsed since handover.
func IsLateClaim(handedOverAt, now time.Time) bool {
	return now.Sub(handedOverAt) > ClaimWindowHours*time.Hour
}

// --- Customer & Staff Claims ---

func (s *Service) SubmitClaim(ctx context.Context, principal identity.Principal, orderID uuid.UUID, in CreateClaimInput) (Claim, error) {
	if strings.TrimSpace(in.Category) == "" || strings.TrimSpace(in.Note) == "" {
		return Claim{}, httpapi.Unprocessable("INVALID_CLAIM", "Kategori dan catatan klaim wajib diisi.", nil)
	}
	now := s.clk.Now()
	var claimID uuid.UUID

	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var customerID, branchID uuid.UUID
		var lifecycle string
		var handedOverAt *time.Time
		err := tx.QueryRow(ctx, `
			SELECT customer_id, branch_id, lifecycle, handed_over_at
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&customerID, &branchID, &lifecycle, &handedOverAt)
		if errors.Is(err, pgx.ErrNoRows) || customerID != principal.User.ID {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if lifecycle != "completed" || handedOverAt == nil {
			return httpapi.Unprocessable("CLAIM_NOT_ELIGIBLE", "Klaim hanya dapat diajukan setelah pesanan selesai diserahkan.", nil)
		}
		late := IsLateClaim(*handedOverAt, now)
		if late && !in.EscalateLate {
			return httpapi.Unprocessable("LATE_CLAIM_REQUIRES_ESCALATION", "Klaim setelah 48 jam harus diajukan sebagai eskalasi.", nil)
		}
		for _, mid := range in.MediaIDs {
			if err := media.RequireAvailable(ctx, tx, mid, "claim_evidence"); err != nil {
				return err
			}
		}

		claimID = uuid.Must(uuid.NewV7())
		affected := in.AffectedServiceIDs
		if affected == nil {
			affected = []uuid.UUID{}
		}
		var escAt *time.Time
		if late && in.EscalateLate {
			escAt = &now
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO claims (id, order_id, customer_id, branch_id, category, note, affected_service_ids, status, escalated, escalated_at, submitted_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, 'submitted', $8, $9, $10)
		`, claimID, orderID, principal.User.ID, branchID, strings.TrimSpace(in.Category), strings.TrimSpace(in.Note), affected, late && in.EscalateLate, escAt, now); err != nil {
			return httpapi.Conflict("CLAIM_ALREADY_EXISTS", "Klaim untuk pesanan ini sudah diajukan.", nil)
		}
		for _, mid := range in.MediaIDs {
			if _, err := tx.Exec(ctx, `INSERT INTO claim_media (claim_id, media_id) VALUES ($1, $2)`, claimID, mid); err != nil {
				return err
			}
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO claim_events (id, claim_id, actor_id, actor_side, status_snapshot, message, created_at)
			VALUES ($1, $2, $3, 'customer', 'submitted', $4, $5)
		`, uuid.Must(uuid.NewV7()), claimID, principal.User.ID, strings.TrimSpace(in.Note), now); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &principal.User.ID, principal.User.Name, &branchID, "", "claim.submit", "claim", claimID.String(), "", nil, map[string]any{"orderId": orderID, "escalated": late && in.EscalateLate})
	})
	if err != nil {
		return Claim{}, err
	}
	return s.loadClaim(ctx, claimID)
}

func (s *Service) CustomerReplyClaim(ctx context.Context, principal identity.Principal, claimID uuid.UUID, message string, expectedVersion int) (Claim, error) {
	if strings.TrimSpace(message) == "" {
		return Claim{}, httpapi.Unprocessable("MESSAGE_REQUIRED", "Isi tanggapan tambahan.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var customerID uuid.UUID
		var status string
		var version int
		if err := tx.QueryRow(ctx, `SELECT customer_id, status, version FROM claims WHERE id = $1 FOR UPDATE`, claimID).Scan(&customerID, &status, &version); err != nil || customerID != principal.User.ID {
			return httpapi.NotFound("CLAIM_NOT_FOUND", "Klaim tidak ditemukan.")
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Klaim telah berubah.", &version)
		}
		if status != "need_info" {
			return httpapi.Conflict("REPLY_NOT_REQUESTED", "Pelanggan hanya dapat membalas saat status klaim meminta informasi tambahan.", nil)
		}
		if _, err := tx.Exec(ctx, `UPDATE claims SET status = 'reviewing', version = version + 1 WHERE id = $1 AND version = $2`, claimID, expectedVersion); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO claim_events (id, claim_id, actor_id, actor_side, status_snapshot, message, created_at)
			VALUES ($1, $2, $3, 'customer', 'reviewing', $4, $5)
		`, uuid.Must(uuid.NewV7()), claimID, principal.User.ID, strings.TrimSpace(message), now)
		return err
	})
	if err != nil {
		return Claim{}, err
	}
	return s.loadClaim(ctx, claimID)
}

func (s *Service) ListStaffClaims(ctx context.Context, actor identity.EffectiveAccess, branchFilter *uuid.UUID, status string) ([]Claim, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "claims.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin claims.read diperlukan.")
	}
	if branchFilter != nil {
		if err := s.catalog.Require(actor, "claims.read", branchFilter); err != nil {
			return nil, err
		}
		isGlobal = false
		branches = []uuid.UUID{*branchFilter}
	}
	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `SELECT id FROM claims WHERE ($1 = '' OR status = $1) ORDER BY submitted_at DESC`, status)
	} else {
		rows, err = s.pool.Query(ctx, `SELECT id FROM claims WHERE branch_id = ANY($1) AND ($2 = '' OR status = $2) ORDER BY submitted_at DESC`, branches, status)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var ids []uuid.UUID
	for rows.Next() {
		var id uuid.UUID
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		ids = append(ids, id)
	}
	out := make([]Claim, 0, len(ids))
	for _, id := range ids {
		c, err := s.loadClaim(ctx, id)
		if err != nil {
			return nil, err
		}
		out = append(out, c)
	}
	return out, nil
}

func (s *Service) InvestigateClaim(ctx context.Context, actor identity.EffectiveAccess, claimID uuid.UUID, nextStatus, note string, expectedVersion int) (Claim, error) {
	if (nextStatus != "reviewing" && nextStatus != "need_info") || strings.TrimSpace(note) == "" {
		return Claim{}, httpapi.Unprocessable("INVALID_INVESTIGATION", "Status investigasi dan catatan wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var curStatus string
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, status, version FROM claims WHERE id = $1 FOR UPDATE`, claimID).Scan(&branchID, &curStatus, &version); err != nil {
			return httpapi.NotFound("CLAIM_NOT_FOUND", "Klaim tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "claims.investigate", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Klaim telah berubah.", &version)
		}
		if curStatus != "submitted" && curStatus != "reviewing" {
			return httpapi.Conflict("INVALID_CLAIM_STATE", "Klaim tidak dapat diinvestigasi pada status ini.", nil)
		}
		if _, err := tx.Exec(ctx, `UPDATE claims SET status = $2, decision_note = $3, version = version + 1 WHERE id = $1 AND version = $4`, claimID, nextStatus, strings.TrimSpace(note), expectedVersion); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO claim_events (id, claim_id, actor_id, actor_side, status_snapshot, message, created_at)
			VALUES ($1, $2, $3, 'staff', $4, $5, $6)
		`, uuid.Must(uuid.NewV7()), claimID, actor.User.ID, nextStatus, strings.TrimSpace(note), now); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "claims.investigate", "claim.investigate", "claim", claimID.String(), note, map[string]any{"status": curStatus}, map[string]any{"status": nextStatus})
	})
	if err != nil {
		return Claim{}, err
	}
	return s.loadClaim(ctx, claimID)
}

func (s *Service) EscalateClaim(ctx context.Context, actor identity.EffectiveAccess, claimID uuid.UUID, note string, expectedVersion int) (Claim, error) {
	if strings.TrimSpace(note) == "" {
		return Claim{}, httpapi.Unprocessable("NOTE_REQUIRED", "Catatan eskalasi wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var curStatus string
		var escalated bool
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, status, escalated, version FROM claims WHERE id = $1 FOR UPDATE`, claimID).Scan(&branchID, &curStatus, &escalated, &version); err != nil {
			return httpapi.NotFound("CLAIM_NOT_FOUND", "Klaim tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "claims.escalate", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Klaim telah berubah.", &version)
		}
		if escalated {
			return httpapi.Conflict("ALREADY_ESCALATED", "Klaim sudah dieskalasi.", nil)
		}
		if _, err := tx.Exec(ctx, `
			UPDATE claims SET escalated = true, escalated_at = $2, escalated_by = $3, status = 'reviewing', version = version + 1
			WHERE id = $1 AND version = $4
		`, claimID, now, actor.User.ID, expectedVersion); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO claim_events (id, claim_id, actor_id, actor_side, status_snapshot, message, created_at)
			VALUES ($1, $2, $3, 'staff', 'reviewing', $4, $5)
		`, uuid.Must(uuid.NewV7()), claimID, actor.User.ID, "Eskalasi: "+strings.TrimSpace(note), now); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "claims.escalate", "claim.escalate", "claim", claimID.String(), note, nil, map[string]any{"escalated": true})
	})
	if err != nil {
		return Claim{}, err
	}
	return s.loadClaim(ctx, claimID)
}

func (s *Service) DecideClaim(ctx context.Context, actor identity.EffectiveAccess, claimID uuid.UUID, decision, note string, expectedVersion int) (Claim, error) {
	if (decision != "approved" && decision != "rejected") || strings.TrimSpace(note) == "" {
		return Claim{}, httpapi.Unprocessable("INVALID_DECISION", "Keputusan harus approved atau rejected disertai catatan.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var curStatus string
		var escalated bool
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, status, escalated, version FROM claims WHERE id = $1 FOR UPDATE`, claimID).Scan(&branchID, &curStatus, &escalated, &version); err != nil {
			return httpapi.NotFound("CLAIM_NOT_FOUND", "Klaim tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "claims.decide", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Klaim telah berubah.", &version)
		}
		if !escalated {
			return httpapi.Unprocessable("ESCALATION_REQUIRED", "Keputusan akhir klaim memerlukan eskalasi terlebih dahulu.", nil)
		}
		if curStatus != "reviewing" {
			return httpapi.Conflict("INVALID_CLAIM_STATE", "Klaim harus berstatus reviewing sebelum diputuskan.", nil)
		}
		if _, err := tx.Exec(ctx, `
			UPDATE claims SET status = $2, decision_note = $3, decided_by = $4, decided_at = $5, version = version + 1
			WHERE id = $1 AND version = $6
		`, claimID, decision, strings.TrimSpace(note), actor.User.ID, now, expectedVersion); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO claim_events (id, claim_id, actor_id, actor_side, status_snapshot, message, created_at)
			VALUES ($1, $2, $3, 'staff', $4, $5, $6)
		`, uuid.Must(uuid.NewV7()), claimID, actor.User.ID, decision, strings.TrimSpace(note), now); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "claims.decide", "claim.decide", "claim", claimID.String(), note, map[string]any{"status": curStatus}, map[string]any{"status": decision})
	})
	if err != nil {
		return Claim{}, err
	}
	return s.loadClaim(ctx, claimID)
}

// --- Split-Authority Refunds (T14: Propose -> Approve -> Execute with exact immutable approved amount & proof) ---

func (s *Service) ProposeRefund(ctx context.Context, actor identity.EffectiveAccess, in ProposeRefundInput) (Refund, error) {
	if in.AmountIDr <= 0 || strings.TrimSpace(in.Reason) == "" {
		return Refund{}, httpapi.Unprocessable("INVALID_REFUND", "Nominal refund (>0) dan alasan wajib diisi.", nil)
	}
	now := s.clk.Now()
	var refundID uuid.UUID
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var orderID, branchID uuid.UUID
		var receiptAmt int64
		if err := tx.QueryRow(ctx, `SELECT order_id, branch_id, amount_idr FROM payment_receipts WHERE id = $1 FOR UPDATE`, in.ReceiptID).Scan(&orderID, &branchID, &receiptAmt); err != nil {
			return httpapi.NotFound("RECEIPT_NOT_FOUND", "Kuitansi pembayaran terverifikasi tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "refunds.propose", &branchID); err != nil {
			return err
		}

		// Bound proposed refund against remaining eligible paid amount (minus reversals and active/succeeded refunds).
		var reversedAmt, priorRefunds int64
		_ = tx.QueryRow(ctx, `SELECT coalesce(sum(amount_idr), 0) FROM receipt_reversals WHERE receipt_id = $1`, in.ReceiptID).Scan(&reversedAmt)
		_ = tx.QueryRow(ctx, `
			SELECT coalesce(sum(coalesce(executed_amount_idr, approved_amount_idr, proposed_amount_idr)), 0)
			FROM refunds WHERE receipt_id = $1 AND status IN ('proposed', 'approved', 'succeeded')
		`, in.ReceiptID).Scan(&priorRefunds)
		eligible := receiptAmt - reversedAmt - priorRefunds
		if in.AmountIDr > eligible {
			return httpapi.Unprocessable("REFUND_EXCEEDS_ELIGIBLE", "Nominal refund melebihi sisa pembayaran yang sah.", nil)
		}

		refundID = uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO refunds (id, receipt_id, order_id, branch_id, claim_id, status, proposed_amount_idr, proposed_by, proposed_reason, proposed_at)
			VALUES ($1, $2, $3, $4, $5, 'proposed', $6, $7, $8, $9)
		`, refundID, in.ReceiptID, orderID, branchID, in.ClaimID, in.AmountIDr, actor.User.ID, strings.TrimSpace(in.Reason), now); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "refunds.propose", "refund.propose", "refund", refundID.String(), in.Reason, nil, map[string]any{"proposedAmount": in.AmountIDr})
	})
	if err != nil {
		return Refund{}, err
	}
	return s.loadRefund(ctx, refundID)
}

func (s *Service) DecideRefund(ctx context.Context, actor identity.EffectiveAccess, refundID uuid.UUID, in DecideRefundInput) (Refund, error) {
	if (in.Decision != "approve" && in.Decision != "reject") || strings.TrimSpace(in.Note) == "" {
		return Refund{}, httpapi.Unprocessable("INVALID_REFUND_DECISION", "Keputusan harus approve atau reject disertai catatan.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var status string
		var proposedAmt int64
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, status, proposed_amount_idr, version FROM refunds WHERE id = $1 FOR UPDATE`, refundID).Scan(&branchID, &status, &proposedAmt, &version); err != nil {
			return httpapi.NotFound("REFUND_NOT_FOUND", "Refund tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "refunds.approve", &branchID); err != nil {
			return err
		}
		if version != in.ExpectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Data refund telah berubah.", &version)
		}
		if status != "proposed" {
			return httpapi.Conflict("INVALID_REFUND_STATE", "Hanya usulan refund yang dapat disetujui atau ditolak.", nil)
		}

		if in.Decision == "reject" {
			if _, err := tx.Exec(ctx, `
				UPDATE refunds SET status = 'rejected', approved_by = $2, approved_at = $3, decision_note = $4, version = version + 1
				WHERE id = $1 AND version = $5
			`, refundID, actor.User.ID, now, strings.TrimSpace(in.Note), in.ExpectedVersion); err != nil {
				return err
			}
		} else {
			amt := proposedAmt
			if in.ApprovedAmountIDr != nil {
				amt = *in.ApprovedAmountIDr
			}
			if amt <= 0 || amt > proposedAmt {
				return httpapi.Unprocessable("INVALID_APPROVED_AMOUNT", "Nominal yang disetujui harus >0 dan tidak melebihi usulan.", nil)
			}
			// T14: Approving sets immutable approved_amount_idr and leaves status = 'approved' (NOT succeeded!).
			if _, err := tx.Exec(ctx, `
				UPDATE refunds SET status = 'approved', approved_amount_idr = $2, approved_by = $3, approved_at = $4, decision_note = $5, version = version + 1
				WHERE id = $1 AND version = $6
			`, refundID, amt, actor.User.ID, now, strings.TrimSpace(in.Note), in.ExpectedVersion); err != nil {
				return err
			}
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "refunds.approve", "refund.decide", "refund", refundID.String(), in.Note, map[string]any{"status": status}, map[string]any{"decision": in.Decision})
	})
	if err != nil {
		return Refund{}, err
	}
	return s.loadRefund(ctx, refundID)
}

// RecordRefundExecution records payout proof matching exact immutable approved_amount_idr (T14).
func (s *Service) RecordRefundExecution(ctx context.Context, actor identity.EffectiveAccess, refundID uuid.UUID, in RecordRefundExecutionInput) (Refund, error) {
	if in.ExecutedAmountIDr <= 0 || strings.TrimSpace(in.ExecutionReference) == "" {
		return Refund{}, httpapi.Unprocessable("INVALID_EXECUTION", "Nominal pelaksanaan dan referensi transfer wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		if err := media.RequireAvailable(ctx, tx, in.ExecutionProofMediaID, "refund_proof"); err != nil {
			return err
		}
		var branchID uuid.UUID
		var claimID *uuid.UUID
		var status string
		var approvedAmt *int64
		var version int
		if err := tx.QueryRow(ctx, `
			SELECT branch_id, claim_id, status, approved_amount_idr, version
			FROM refunds WHERE id = $1 FOR UPDATE
		`, refundID).Scan(&branchID, &claimID, &status, &approvedAmt, &version); err != nil {
			return httpapi.NotFound("REFUND_NOT_FOUND", "Refund tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "refunds.record", &branchID); err != nil {
			return err
		}
		if version != in.ExpectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Data refund telah berubah.", &version)
		}
		if status != "approved" || approvedAmt == nil {
			return httpapi.Conflict("REFUND_NOT_APPROVED", "Persetujuan nominal refund diperlukan sebelum mencatat pelaksanaan.", nil)
		}
		if in.ExecutedAmountIDr != *approvedAmt {
			return httpapi.Unprocessable("AMOUNT_MISMATCH", "Nominal pelaksanaan harus sama persis dengan nominal yang disetujui.", nil)
		}

		if _, err := tx.Exec(ctx, `
			UPDATE refunds
			SET status = 'succeeded', executed_amount_idr = $2, execution_reference = $3,
			    execution_proof_media_id = $4, executed_by = $5, executed_at = $6, version = version + 1
			WHERE id = $1 AND version = $7
		`, refundID, in.ExecutedAmountIDr, strings.TrimSpace(in.ExecutionReference), in.ExecutionProofMediaID, actor.User.ID, now, in.ExpectedVersion); err != nil {
			return err
		}
		if claimID != nil {
			if _, err := tx.Exec(ctx, `UPDATE claims SET status = 'refunded', version = version + 1 WHERE id = $1`, *claimID); err != nil {
				return err
			}
			_, _ = tx.Exec(ctx, `
				INSERT INTO claim_events (id, claim_id, actor_id, actor_side, status_snapshot, message, created_at)
				VALUES ($1, $2, $3, 'staff', 'refunded', $4, $5)
			`, uuid.Must(uuid.NewV7()), *claimID, actor.User.ID, "Refund dilaksanakan: "+strings.TrimSpace(in.ExecutionReference), now)
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "refunds.record", "refund.execute", "refund", refundID.String(), in.ExecutionReference, map[string]any{"status": "approved"}, map[string]any{"status": "succeeded", "amount": in.ExecutedAmountIDr})
	})
	if err != nil {
		return Refund{}, err
	}
	return s.loadRefund(ctx, refundID)
}

func (s *Service) ListStaffRefunds(ctx context.Context, actor identity.EffectiveAccess, branchFilter *uuid.UUID) ([]Refund, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "refunds.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin refunds.read diperlukan.")
	}
	if branchFilter != nil {
		if err := s.catalog.Require(actor, "refunds.read", branchFilter); err != nil {
			return nil, err
		}
		isGlobal = false
		branches = []uuid.UUID{*branchFilter}
	}
	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `SELECT id FROM refunds ORDER BY proposed_at DESC`)
	} else {
		rows, err = s.pool.Query(ctx, `SELECT id FROM refunds WHERE branch_id = ANY($1) ORDER BY proposed_at DESC`, branches)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Refund{}
	for rows.Next() {
		var id uuid.UUID
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		r, err := s.loadRefund(ctx, id)
		if err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, nil
}

// --- Support Requests ---

func (s *Service) CreateSupportRequest(ctx context.Context, principal identity.Principal, orderID *uuid.UUID, category, note string, mediaIDs []uuid.UUID) (SupportRequest, error) {
	if strings.TrimSpace(category) == "" || strings.TrimSpace(note) == "" {
		return SupportRequest{}, httpapi.Unprocessable("INVALID_SUPPORT_REQUEST", "Kategori dan catatan laporan wajib diisi.", nil)
	}
	now := s.clk.Now()
	var reqID uuid.UUID
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID *uuid.UUID
		if orderID != nil {
			var custID, bID uuid.UUID
			if err := tx.QueryRow(ctx, `SELECT customer_id, branch_id FROM orders WHERE id = $1`, *orderID).Scan(&custID, &bID); err != nil || custID != principal.User.ID {
				return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
			}
			branchID = &bID
		}
		for _, mid := range mediaIDs {
			if err := media.RequireAvailable(ctx, tx, mid, "support_evidence"); err != nil {
				return err
			}
		}
		reqID = uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO support_requests (id, customer_id, order_id, branch_id, category, note, status, created_at, updated_at)
			VALUES ($1, $2, $3, $4, $5, $6, 'submitted', $7, $7)
		`, reqID, principal.User.ID, orderID, branchID, strings.TrimSpace(category), strings.TrimSpace(note), now); err != nil {
			return err
		}
		for _, mid := range mediaIDs {
			if _, err := tx.Exec(ctx, `INSERT INTO support_request_media (support_request_id, media_id) VALUES ($1, $2)`, reqID, mid); err != nil {
				return err
			}
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO support_request_events (id, support_request_id, actor_id, actor_side, status_snapshot, message, created_at)
			VALUES ($1, $2, $3, 'customer', 'submitted', $4, $5)
		`, uuid.Must(uuid.NewV7()), reqID, principal.User.ID, strings.TrimSpace(note), now)
		return err
	})
	if err != nil {
		return SupportRequest{}, err
	}
	return s.loadSupportRequest(ctx, reqID)
}

func (s *Service) ListCustomerSupportRequests(ctx context.Context, customerID uuid.UUID) ([]SupportRequest, error) {
	rows, err := s.pool.Query(ctx, `SELECT id FROM support_requests WHERE customer_id = $1 ORDER BY created_at DESC`, customerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []SupportRequest{}
	for rows.Next() {
		var id uuid.UUID
		if err := rows.Scan(&id); err != nil {
			return nil, err
		}
		sr, err := s.loadSupportRequest(ctx, id)
		if err != nil {
			return nil, err
		}
		out = append(out, sr)
	}
	return out, nil
}

func (s *Service) RespondSupportRequest(ctx context.Context, actor identity.EffectiveAccess, reqID uuid.UUID, status, message string, expectedVersion int) (SupportRequest, error) {
	if (status != "reviewing" && status != "need_info" && status != "resolved") || strings.TrimSpace(message) == "" {
		return SupportRequest{}, httpapi.Unprocessable("INVALID_SUPPORT_RESPONSE", "Status dan tanggapan wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID *uuid.UUID
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, version FROM support_requests WHERE id = $1 FOR UPDATE`, reqID).Scan(&branchID, &version); err != nil {
			return httpapi.NotFound("SUPPORT_NOT_FOUND", "Permintaan bantuan tidak ditemukan.")
		}
		if branchID != nil {
			if err := s.catalog.Require(actor, "support.update", branchID); err != nil {
				return err
			}
		} else if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "support.update"); !isGlobal && len(branches) == 0 {
			return httpapi.Forbidden("PERMISSION_DENIED", "Izin support.update diperlukan.")
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Permintaan bantuan telah berubah.", &version)
		}
		var resolvedBy *uuid.UUID
		var resolvedAt *time.Time
		if status == "resolved" {
			resolvedBy = &actor.User.ID
			resolvedAt = &now
		}
		if _, err := tx.Exec(ctx, `
			UPDATE support_requests SET status = $2, decision_note = $3, resolved_by = coalesce($4, resolved_by), resolved_at = coalesce($5, resolved_at), version = version + 1
			WHERE id = $1 AND version = $6
		`, reqID, status, strings.TrimSpace(message), resolvedBy, resolvedAt, expectedVersion); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `
			INSERT INTO support_request_events (id, support_request_id, actor_id, actor_side, status_snapshot, message, created_at)
			VALUES ($1, $2, $3, 'staff', $4, $5, $6)
		`, uuid.Must(uuid.NewV7()), reqID, actor.User.ID, status, strings.TrimSpace(message), now)
		return err
	})
	if err != nil {
		return SupportRequest{}, err
	}
	return s.loadSupportRequest(ctx, reqID)
}

func (s *Service) loadClaim(ctx context.Context, claimID uuid.UUID) (Claim, error) {
	var c Claim
	err := s.pool.QueryRow(ctx, `
		SELECT id, order_id, branch_id, category, note, affected_service_ids, status, escalated, decision_note, submitted_at, version
		FROM claims WHERE id = $1
	`, claimID).Scan(&c.ID, &c.OrderID, &c.BranchID, &c.Category, &c.Note, &c.AffectedServiceIDs, &c.Status, &c.Escalated, &c.DecisionNote, &c.SubmittedAt, &c.Version)
	if err != nil {
		return Claim{}, err
	}
	c.MediaIDs = []uuid.UUID{}
	mRows, _ := s.pool.Query(ctx, `SELECT media_id FROM claim_media WHERE claim_id = $1`, claimID)
	if mRows != nil {
		for mRows.Next() {
			var mid uuid.UUID
			if mRows.Scan(&mid) == nil {
				c.MediaIDs = append(c.MediaIDs, mid)
			}
		}
		mRows.Close()
	}
	c.History = []CaseEvent{}
	eRows, _ := s.pool.Query(ctx, `
		SELECT e.id, u.name, e.actor_side, e.status_snapshot, e.message, e.created_at
		FROM claim_events e JOIN users u ON u.id = e.actor_id
		WHERE e.claim_id = $1 ORDER BY e.created_at ASC
	`, claimID)
	if eRows != nil {
		for eRows.Next() {
			var ev CaseEvent
			if eRows.Scan(&ev.ID, &ev.ActorName, &ev.ActorSide, &ev.StatusSnapshot, &ev.Message, &ev.CreatedAt) == nil {
				c.History = append(c.History, ev)
			}
		}
		eRows.Close()
	}
	var refID uuid.UUID
	if err := s.pool.QueryRow(ctx, `SELECT id FROM refunds WHERE claim_id = $1 ORDER BY proposed_at DESC LIMIT 1`, claimID).Scan(&refID); err == nil {
		if ref, err := s.loadRefund(ctx, refID); err == nil {
			c.Refund = &ref
		}
	}
	return c, nil
}

func (s *Service) loadRefund(ctx context.Context, refundID uuid.UUID) (Refund, error) {
	var r Refund
	err := s.pool.QueryRow(ctx, `
		SELECT id, receipt_id, order_id, branch_id, claim_id, status, proposed_amount_idr, proposed_reason, proposed_at,
		       approved_amount_idr, approved_at, decision_note, executed_amount_idr, execution_reference, execution_proof_media_id, executed_at, version
		FROM refunds WHERE id = $1
	`, refundID).Scan(
		&r.ID, &r.ReceiptID, &r.OrderID, &r.BranchID, &r.ClaimID, &r.Status, &r.ProposedAmountIDr, &r.ProposedReason, &r.ProposedAt,
		&r.ApprovedAmountIDr, &r.ApprovedAt, &r.DecisionNote, &r.ExecutedAmountIDr, &r.ExecutionReference, &r.ExecutionProofMediaID, &r.ExecutedAt, &r.Version,
	)
	return r, err
}

func (s *Service) loadSupportRequest(ctx context.Context, reqID uuid.UUID) (SupportRequest, error) {
	var sr SupportRequest
	err := s.pool.QueryRow(ctx, `
		SELECT id, customer_id, order_id, branch_id, category, note, status, decision_note, created_at, updated_at, version
		FROM support_requests WHERE id = $1
	`, reqID).Scan(&sr.ID, &sr.CustomerID, &sr.OrderID, &sr.BranchID, &sr.Category, &sr.Note, &sr.Status, &sr.DecisionNote, &sr.CreatedAt, &sr.UpdatedAt, &sr.Version)
	if err != nil {
		return SupportRequest{}, err
	}
	sr.MediaIDs = []uuid.UUID{}
	sr.History = []CaseEvent{}
	eRows, _ := s.pool.Query(ctx, `
		SELECT e.id, u.name, e.actor_side, e.status_snapshot, e.message, e.created_at
		FROM support_request_events e JOIN users u ON u.id = e.actor_id
		WHERE e.support_request_id = $1 ORDER BY e.created_at ASC
	`, reqID)
	if eRows != nil {
		for eRows.Next() {
			var ev CaseEvent
			if eRows.Scan(&ev.ID, &ev.ActorName, &ev.ActorSide, &ev.StatusSnapshot, &ev.Message, &ev.CreatedAt) == nil {
				sr.History = append(sr.History, ev)
			}
		}
		eRows.Close()
	}
	return sr, nil
}
