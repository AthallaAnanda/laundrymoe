package operations

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/billing"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/media"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/orders"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type ReceiveIntakeInput struct {
	ActualBags        int        `json:"actualBags"`
	ConditionNotes    string     `json:"conditionNotes"`
	DiscrepancyReason *string    `json:"discrepancyReason"`
	EvidenceMediaID   *uuid.UUID `json:"evidenceMediaId"`
	ExpectedVersion   int        `json:"expectedVersion"`
}

type JobTransitionInput struct {
	TargetStatus    string          `json:"targetStatus"` // working | qc | rework | packed
	QCPassed        *bool           `json:"qcPassed"`
	Checklist       map[string]bool `json:"checklist"`
	Reason          string          `json:"reason"`
	AssignedTo      *uuid.UUID      `json:"assignedTo"`
	PackageCount    *int            `json:"packageCount"`
	StorageLocation *string         `json:"storageLocation"`
	ExpectedVersion int             `json:"expectedVersion"`
}

type PrintLabelsInput struct {
	Kind         string      `json:"kind"` // bag | package
	ContainerIDs []uuid.UUID `json:"containerIds"`
	IsReprint    bool        `json:"isReprint"`
}

type Service struct {
	pool       *pgxpool.Pool
	billingSvc *billing.Service
	orderSvc   *orders.Service
	idStore    *identity.Store
	catalog    *identity.CatalogIndex
	clk        clock.Clock
}

func NewService(pool *pgxpool.Pool, billingSvc *billing.Service, orderSvc *orders.Service, idCat *identity.CatalogIndex, clk clock.Clock) *Service {
	return &Service{
		pool:       pool,
		billingSvc: billingSvc,
		orderSvc:   orderSvc,
		idStore:    identity.NewStore(pool),
		catalog:    idCat,
		clk:        clk,
	}
}

func (s *Service) ReceiveIntake(ctx context.Context, actor identity.EffectiveAccess, orderID uuid.UUID, in ReceiveIntakeInput) (orders.OrderDetail, error) {
	if in.ActualBags < 1 {
		return orders.OrderDetail{}, httpapi.Unprocessable("INVALID_BAG_COUNT", "Jumlah kantong fisik minimal 1.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		if in.EvidenceMediaID != nil {
			if err := media.RequireAvailable(ctx, tx, *in.EvidenceMediaID, "intake_condition"); err != nil {
				return err
			}
		}
		var branchID uuid.UUID
		var expectedBags, version int
		var custody string
		err := tx.QueryRow(ctx, `
			SELECT branch_id, bag_count, custody_holder, version FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&branchID, &expectedBags, &custody, &version)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "intake.receive", &branchID); err != nil {
			return err
		}
		if version != in.ExpectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}

		if in.ActualBags != expectedBags {
			if in.DiscrepancyReason == nil || strings.TrimSpace(*in.DiscrepancyReason) == "" {
				return httpapi.Unprocessable("DISCREPANCY_REASON_REQUIRED", "Jumlah kantong berbeda; isi alasan selisih untuk tinjauan Admin.", nil)
			}
			_, err := tx.Exec(ctx, `
				INSERT INTO order_bag_discrepancies (id, order_id, branch_id, expected_bags, actual_bags, reason, reported_by, status)
				VALUES ($1, $2, $3, $4, $5, $6, $7, 'open')
				ON CONFLICT DO NOTHING
			`, uuid.Must(uuid.NewV7()), orderID, branchID, expectedBags, in.ActualBags, strings.TrimSpace(*in.DiscrepancyReason), actor.User.ID)
			if err != nil {
				return err
			}
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO order_intakes (id, order_id, branch_id, received_by, expected_bags, actual_bags, condition_notes, evidence_media_id, received_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			ON CONFLICT (order_id) DO UPDATE SET
				actual_bags = EXCLUDED.actual_bags,
				condition_notes = EXCLUDED.condition_notes,
				evidence_media_id = coalesce(EXCLUDED.evidence_media_id, order_intakes.evidence_media_id)
		`, uuid.Must(uuid.NewV7()), orderID, branchID, actor.User.ID, expectedBags, in.ActualBags, strings.TrimSpace(in.ConditionNotes), in.EvidenceMediaID, now); err != nil {
			return err
		}

		if custody != "branch" {
			hID := uuid.Must(uuid.NewV7())
			if _, err := tx.Exec(ctx, `
				INSERT INTO handover_records (id, order_id, branch_id, kind, container_count, actor_id, note, occurred_at)
				VALUES ($1, $2, $3, 'intake', $4, $5, $6, $7)
			`, hID, orderID, branchID, in.ActualBags, actor.User.ID, strings.TrimSpace(in.ConditionNotes), now); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `
				INSERT INTO custody_events (order_id, branch_id, from_holder, to_holder, handover_record_id, actor_id, occurred_at)
				VALUES ($1, $2, $3, 'branch', $4, $5, $6)
			`, orderID, branchID, custody, hID, actor.User.ID, now); err != nil {
				return err
			}
		}

		if _, err := tx.Exec(ctx, `
			UPDATE orders SET custody_holder = 'branch', lifecycle = 'in_fulfillment', version = version + 1
			WHERE id = $1 AND version = $2
		`, orderID, in.ExpectedVersion); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "intake.receive", "order.intake.receive", "order", orderID.String(), "", nil, map[string]any{"actualBags": in.ActualBags})
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}

func (s *Service) ResolveDiscrepancy(ctx context.Context, actor identity.EffectiveAccess, orderID uuid.UUID, decision string, expectedVersion int) (orders.OrderDetail, error) {
	if strings.TrimSpace(decision) == "" {
		return orders.OrderDetail{}, httpapi.Unprocessable("DECISION_REQUIRED", "Catatan keputusan penyelesaian selisih wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, version FROM orders WHERE id = $1 FOR UPDATE`, orderID).Scan(&branchID, &version); err != nil {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "intake.resolve", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}

		var discID uuid.UUID
		var actualBags int
		err := tx.QueryRow(ctx, `
			SELECT id, actual_bags FROM order_bag_discrepancies WHERE order_id = $1 AND status = 'open' FOR UPDATE
		`, orderID).Scan(&discID, &actualBags)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("NO_OPEN_DISCREPANCY", "Tidak ada selisih kantong aktif pada pesanan ini.")
		}
		if err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE order_bag_discrepancies
			SET status = 'resolved', decision = $2, resolved_by = $3, resolved_at = $4
			WHERE id = $1
		`, discID, strings.TrimSpace(decision), actor.User.ID, now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `UPDATE orders SET bag_count = $2, version = version + 1 WHERE id = $1`, orderID, actualBags); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "intake.resolve", "order.discrepancy.resolve", "order", orderID.String(), decision, nil, map[string]any{"actualBags": actualBags})
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}

// TransitionJob advances a service line job across queued -> working -> qc -> rework / packed.
// Enforces T12 (2nd+ rework requires qc.approve_rework) and triggers MarkOrderReady once all lines are packed (T06).
func (s *Service) TransitionJob(ctx context.Context, actor identity.EffectiveAccess, orderID, serviceID uuid.UUID, in JobTransitionInput) (orders.OrderDetail, error) {
	now := s.clk.Now()
	allPackedNow := false

	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var publicNum string
		if err := tx.QueryRow(ctx, `SELECT branch_id, public_number FROM orders WHERE id = $1 FOR UPDATE`, orderID).Scan(&branchID, &publicNum); err != nil {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}

		var jobID uuid.UUID
		var curStatus string
		var reworkCount, jobVersion int
		err := tx.QueryRow(ctx, `
			SELECT id, status, rework_count, version
			FROM laundry_jobs
			WHERE order_id = $1 AND service_id = $2
			FOR UPDATE
		`, orderID, serviceID).Scan(&jobID, &curStatus, &reworkCount, &jobVersion)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("JOB_NOT_FOUND", "Pekerjaan layanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if jobVersion != in.ExpectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Status pekerjaan telah berubah.", &jobVersion)
		}

		var permUsed string
		switch in.TargetStatus {
		case "working":
			permUsed = "production.start"
			if err := s.catalog.Require(actor, permUsed, &branchID); err != nil {
				return err
			}
			if curStatus != "queued" && curStatus != "rework" {
				return httpapi.Conflict("INVALID_JOB_TRANSITION", "Hanya pekerjaan antrean atau rework yang dapat dimulai.", nil)
			}
			assignee := actor.User.ID
			if in.AssignedTo != nil {
				assignee = *in.AssignedTo
			}
			if _, err := tx.Exec(ctx, `
				UPDATE laundry_jobs SET status = 'working', assigned_to = $2, version = version + 1 WHERE id = $1
			`, jobID, assignee); err != nil {
				return err
			}

		case "qc":
			permUsed = "production.complete"
			if err := s.catalog.Require(actor, permUsed, &branchID); err != nil {
				return err
			}
			if curStatus != "working" {
				return httpapi.Conflict("INVALID_JOB_TRANSITION", "Pekerjaan harus berstatus dikerjakan sebelum masuk QC.", nil)
			}
			if _, err := tx.Exec(ctx, `UPDATE laundry_jobs SET status = 'qc', version = version + 1 WHERE id = $1`, jobID); err != nil {
				return err
			}

		case "rework":
			permUsed = "qc.rework"
			if err := s.catalog.Require(actor, "qc.inspect", &branchID); err != nil {
				return err
			}
			if err := s.catalog.Require(actor, "qc.rework", &branchID); err != nil {
				return err
			}
			// T12 / BR16: Second or repeated rework requires explicit approval permission (qc.approve_rework).
			var approver *uuid.UUID
			if reworkCount >= 1 {
				if err := s.catalog.Require(actor, "qc.approve_rework", &branchID); err != nil {
					return httpapi.Forbidden("REWORK_APPROVAL_REQUIRED", "Perbaikan berulang (rework ke-2+) memerlukan izin qc.approve_rework.")
				}
				approver = &actor.User.ID
			}
			if curStatus != "qc" {
				return httpapi.Conflict("INVALID_JOB_TRANSITION", "Rework hanya dapat dikirim dari tahap QC.", nil)
			}
			if strings.TrimSpace(in.Reason) == "" {
				return httpapi.Unprocessable("REASON_REQUIRED", "Catatan temuan QC wajib diisi saat gagal QC.", nil)
			}
			var attemptNo int
			_ = tx.QueryRow(ctx, `SELECT coalesce(max(attempt_no), 0) + 1 FROM qc_checks WHERE job_id = $1`, jobID).Scan(&attemptNo)
			clJSON, _ := json.Marshal(in.Checklist)
			if _, err := tx.Exec(ctx, `
				INSERT INTO qc_checks (id, job_id, order_id, branch_id, attempt_no, passed, checklist, note, inspector_id, rework_approved_by, checked_at)
				VALUES ($1, $2, $3, $4, $5, false, $6::jsonb, $7, $8, $9, $10)
			`, uuid.Must(uuid.NewV7()), jobID, orderID, branchID, attemptNo, string(clJSON), strings.TrimSpace(in.Reason), actor.User.ID, approver, now); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `
				UPDATE laundry_jobs
				SET status = 'rework', rework_count = rework_count + 1, last_qc_passed = false,
				    last_qc_at = $2, last_qc_by = $3, last_qc_note = $4, version = version + 1
				WHERE id = $1
			`, jobID, now, actor.User.ID, strings.TrimSpace(in.Reason)); err != nil {
				return err
			}

		case "packed":
			permUsed = "packing.confirm"
			if err := s.catalog.Require(actor, "qc.inspect", &branchID); err != nil {
				return err
			}
			if err := s.catalog.Require(actor, "packing.confirm", &branchID); err != nil {
				return err
			}
			if curStatus != "qc" {
				return httpapi.Conflict("INVALID_JOB_TRANSITION", "Layanan harus lolos tahap QC sebelum dikemas.", nil)
			}
			var attemptNo int
			_ = tx.QueryRow(ctx, `SELECT coalesce(max(attempt_no), 0) + 1 FROM qc_checks WHERE job_id = $1`, jobID).Scan(&attemptNo)
			clJSON, _ := json.Marshal(in.Checklist)
			if _, err := tx.Exec(ctx, `
				INSERT INTO qc_checks (id, job_id, order_id, branch_id, attempt_no, passed, checklist, note, inspector_id, checked_at)
				VALUES ($1, $2, $3, $4, $5, true, $6::jsonb, $7, $8, $9)
			`, uuid.Must(uuid.NewV7()), jobID, orderID, branchID, attemptNo, string(clJSON), strings.TrimSpace(in.Reason), actor.User.ID, now); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `
				UPDATE laundry_jobs
				SET status = 'packed', last_qc_passed = true, last_qc_at = $2, last_qc_by = $3,
				    last_qc_note = $4, packed_at = $2, version = version + 1
				WHERE id = $1
			`, jobID, now, actor.User.ID, strings.TrimSpace(in.Reason)); err != nil {
				return err
			}

			// Check if this was the final remaining service line
			var remaining int
			if err := tx.QueryRow(ctx, `SELECT count(*) FROM laundry_jobs WHERE order_id = $1 AND status NOT IN ('packed', 'cancelled')`, orderID).Scan(&remaining); err != nil {
				return err
			}
			if remaining == 0 {
				if in.PackageCount == nil || *in.PackageCount < 1 {
					return httpapi.Unprocessable("PACKAGE_COUNT_REQUIRED", "Catat jumlah paket akhir saat mengemas layanan terakhir.", nil)
				}
				storageLoc := ""
				if in.StorageLocation != nil {
					storageLoc = strings.TrimSpace(*in.StorageLocation)
				}
				if _, err := tx.Exec(ctx, `
					UPDATE orders SET package_count = $2, storage_location = $3, version = version + 1 WHERE id = $1
				`, orderID, *in.PackageCount, storageLoc); err != nil {
					return err
				}
				for seq := 1; seq <= *in.PackageCount; seq++ {
					code := fmt.Sprintf("%s-P%02d", publicNum, seq)
					_, _ = tx.Exec(ctx, `
						INSERT INTO order_containers (id, order_id, branch_id, kind, sequence_no, code)
						VALUES ($1, $2, $3, 'package', $4, $5)
						ON CONFLICT (order_id, kind, sequence_no) DO NOTHING
					`, uuid.Must(uuid.NewV7()), orderID, branchID, seq, code)
				}
				allPackedNow = true
			}
		default:
			return httpapi.Unprocessable("INVALID_TARGET_STATUS", "Status tujuan pekerjaan tidak valid.", nil)
		}

		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, permUsed, "job.transition", "laundry_job", jobID.String(), in.Reason, map[string]any{"status": curStatus}, map[string]any{"status": in.TargetStatus})
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	if allPackedNow {
		if _, err := s.billingSvc.MarkOrderReady(ctx, actor, orderID); err != nil {
			return orders.OrderDetail{}, err
		}
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}

func (s *Service) UpdateStorageLocation(ctx context.Context, actor identity.EffectiveAccess, orderID uuid.UUID, location string, expectedVersion int) (orders.OrderDetail, error) {
	if strings.TrimSpace(location) == "" {
		return orders.OrderDetail{}, httpapi.Unprocessable("STORAGE_REQUIRED", "Lokasi rak/simpan wajib diisi.", nil)
	}
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, version FROM orders WHERE id = $1 FOR UPDATE`, orderID).Scan(&branchID, &version); err != nil {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "packing.update", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}
		_, err := tx.Exec(ctx, `UPDATE orders SET storage_location = $2, version = version + 1 WHERE id = $1 AND version = $3`, orderID, strings.TrimSpace(location), expectedVersion)
		return err
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}

func (s *Service) RequestThermalLabelPrint(ctx context.Context, actor identity.EffectiveAccess, orderID uuid.UUID, in PrintLabelsInput) ([]orders.OrderContainer, error) {
	if (in.Kind != "bag" && in.Kind != "package") || len(in.ContainerIDs) == 0 {
		return nil, httpapi.Unprocessable("INVALID_LABEL_REQUEST", "Pilih jenis dan minimal satu label kantong/paket.", nil)
	}
	var out []orders.OrderContainer
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		if err := tx.QueryRow(ctx, `SELECT branch_id FROM orders WHERE id = $1`, orderID).Scan(&branchID); err != nil {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		perm := "labels.print"
		if in.IsReprint {
			perm = "labels.reprint"
		}
		if err := s.catalog.Require(actor, perm, &branchID); err != nil {
			return err
		}
		rows, err := tx.Query(ctx, `
			SELECT id, order_id, kind, sequence_no, code
			FROM order_containers
			WHERE order_id = $1 AND kind = $2 AND id = ANY($3)
			ORDER BY sequence_no ASC
		`, orderID, in.Kind, in.ContainerIDs)
		if err != nil {
			return err
		}
		defer rows.Close()
		for rows.Next() {
			var c orders.OrderContainer
			if err := rows.Scan(&c.ID, &c.OrderID, &c.Kind, &c.SequenceNo, &c.Code); err != nil {
				return err
			}
			c.QRPayload = fmt.Sprintf("laundrymoe://container/%s", c.Code)
			out = append(out, c)
		}
		if len(out) == 0 {
			return httpapi.NotFound("CONTAINERS_NOT_FOUND", "Label kantong/paket tidak ditemukan.")
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO container_print_logs (id, order_id, branch_id, kind, container_ids, is_reprint, requested_by, requested_at)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
		`, uuid.Must(uuid.NewV7()), orderID, branchID, in.Kind, in.ContainerIDs, in.IsReprint, actor.User.ID, s.clk.Now()); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, perm, "labels.print_request", "order", orderID.String(), "", nil, map[string]any{"kind": in.Kind, "count": len(out), "reprint": in.IsReprint})
	})
	return out, err
}

func (s *Service) LookupContainer(ctx context.Context, actor identity.EffectiveAccess, code string) (orders.OrderContainer, orders.OrderDetail, error) {
	var c orders.OrderContainer
	var branchID uuid.UUID
	err := s.pool.QueryRow(ctx, `
		SELECT id, order_id, branch_id, kind, sequence_no, code
		FROM order_containers WHERE code = $1
	`, strings.TrimSpace(code)).Scan(&c.ID, &c.OrderID, &branchID, &c.Kind, &c.SequenceNo, &c.Code)
	if errors.Is(err, pgx.ErrNoRows) {
		return orders.OrderContainer{}, orders.OrderDetail{}, httpapi.NotFound("CONTAINER_NOT_FOUND", "Label QR tidak dikenali.")
	}
	if err != nil {
		return orders.OrderContainer{}, orders.OrderDetail{}, err
	}
	if err := s.catalog.Require(actor, "labels.read", &branchID); err != nil {
		return orders.OrderContainer{}, orders.OrderDetail{}, err
	}
	c.QRPayload = fmt.Sprintf("laundrymoe://container/%s", c.Code)
	detail, err := s.orderSvc.GetStaffOrder(ctx, actor, c.OrderID)
	return c, detail, err
}
