package routing

import (
	"context"
	"encoding/json"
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

const (
	MaxStopsPerBatch = 8
	MaxUnitsPerBatch = 12
)

type RouteStop struct {
	ID                uuid.UUID `json:"id"`
	BatchID           uuid.UUID `json:"batchId"`
	OrderID           uuid.UUID `json:"orderId"`
	OrderPublicNumber string    `json:"orderPublicNumber"`
	VisitType         string    `json:"visitType"`
	SequenceNo        int       `json:"sequenceNo"`
	State             string    `json:"state"`
}

type RouteBatch struct {
	ID           uuid.UUID   `json:"id"`
	BranchID     uuid.UUID   `json:"branchId"`
	SlotID       uuid.UUID   `json:"slotId"`
	CourierID    uuid.UUID   `json:"courierId"`
	CourierName  string      `json:"courierName"`
	VehicleID    *uuid.UUID  `json:"vehicleId"`
	VehicleLabel string      `json:"vehicleLabel"`
	State        string      `json:"state"`
	Stops        []RouteStop `json:"stops"`
	LockedAt     *time.Time  `json:"lockedAt"`
	DepartedAt   *time.Time  `json:"departedAt"`
	CancelledAt  *time.Time  `json:"cancelledAt"`
	CancelReason *string     `json:"cancelReason"`
	Version      int         `json:"version"`
	CreatedAt    time.Time   `json:"createdAt"`
}

type CreateBatchInput struct {
	BranchID     uuid.UUID  `json:"branchId"`
	SlotID       uuid.UUID  `json:"slotId"`
	CourierID    uuid.UUID  `json:"courierId"`
	VehicleID    *uuid.UUID `json:"vehicleId"`
	OrderedStops []struct {
		OrderID   uuid.UUID `json:"orderId"`
		VisitType string    `json:"visitType"`
	} `json:"orderedStops"`
}

type VisitCompleteInput struct {
	StopID            uuid.UUID `json:"stopId"`
	ContainerCount    int       `json:"containerCount"`
	RecipientName     string    `json:"recipientName"`
	EvidenceMediaID   uuid.UUID `json:"evidenceMediaId"`
	DiscrepancyReason *string   `json:"discrepancyReason"`
	Note              string    `json:"note"`
	ClientEventID     string    `json:"clientEventId"`
	ExpectedVersion   int       `json:"expectedVersion"`
}

type RouteBranchHandoverInput struct {
	RecipientName   string `json:"recipientName"`
	ProofMediaID    uuid.UUID `json:"proofMediaId"`
	ExpectedVersion int    `json:"expectedVersion"`
	Items           []struct {
		OrderID  uuid.UUID `json:"orderId"`
		BagCount int       `json:"bagCount"`
		Note     string    `json:"note"`
	} `json:"items"`
}

type Service struct {
	pool    *pgxpool.Pool
	idSvc   *identity.Service
	idStore *identity.Store
	catalog *identity.CatalogIndex
	clk     clock.Clock
}

func NewService(pool *pgxpool.Pool, idSvc *identity.Service, clk clock.Clock) *Service {
	return &Service{
		pool:    pool,
		idSvc:   idSvc,
		idStore: identity.NewStore(pool),
		catalog: idSvc.Catalog(),
		clk:     clk,
	}
}

func (s *Service) ListBatches(ctx context.Context, actor identity.EffectiveAccess, branchFilter *uuid.UUID, state string) ([]RouteBatch, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "dispatch.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin dispatch.read diperlukan.")
	}
	if branchFilter != nil {
		if err := s.catalog.Require(actor, "dispatch.read", branchFilter); err != nil {
			return nil, err
		}
		isGlobal = false
		branches = []uuid.UUID{*branchFilter}
	}

	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `
			SELECT b.id, b.branch_id, b.slot_id, b.courier_id, u.name, b.vehicle_id, b.vehicle_label,
			       b.state, b.locked_at, b.departed_at, b.cancelled_at, b.cancel_reason, b.version, b.created_at
			FROM route_batches b
			JOIN users u ON u.id = b.courier_id
			WHERE ($1 = '' OR b.state = $1)
			ORDER BY b.created_at DESC
		`, state)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT b.id, b.branch_id, b.slot_id, b.courier_id, u.name, b.vehicle_id, b.vehicle_label,
			       b.state, b.locked_at, b.departed_at, b.cancelled_at, b.cancel_reason, b.version, b.created_at
			FROM route_batches b
			JOIN users u ON u.id = b.courier_id
			WHERE b.branch_id = ANY($1) AND ($2 = '' OR b.state = $2)
			ORDER BY b.created_at DESC
		`, branches, state)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []RouteBatch{}
	for rows.Next() {
		var rb RouteBatch
		if err := rows.Scan(
			&rb.ID, &rb.BranchID, &rb.SlotID, &rb.CourierID, &rb.CourierName, &rb.VehicleID, &rb.VehicleLabel,
			&rb.State, &rb.LockedAt, &rb.DepartedAt, &rb.CancelledAt, &rb.CancelReason, &rb.Version, &rb.CreatedAt,
		); err != nil {
			return nil, err
		}
		rb.Stops, _ = s.loadBatchStops(ctx, rb.ID)
		out = append(out, rb)
	}
	return out, rows.Err()
}

func (s *Service) CreateBatch(ctx context.Context, actor identity.EffectiveAccess, in CreateBatchInput) (RouteBatch, error) {
	if err := s.catalog.Require(actor, "dispatch.create", &in.BranchID); err != nil {
		return RouteBatch{}, err
	}
	if len(in.OrderedStops) == 0 || len(in.OrderedStops) > MaxStopsPerBatch {
		return RouteBatch{}, httpapi.Unprocessable("INVALID_BATCH_STOPS", "Batch harus berisi 1 hingga 8 kunjungan.", nil)
	}

	// Verify assigned courier actually holds visits.execute on this branch (matches workflow.ts).
	courierAccess, err := s.idSvc.ComputeEffectiveAccess(ctx, in.CourierID)
	if err != nil {
		return RouteBatch{}, httpapi.Unprocessable("COURIER_INVALID", "Kurir tidak ditemukan.", nil)
	}
	if !s.catalog.Can(courierAccess, "visits.execute", &in.BranchID) {
		return RouteBatch{}, httpapi.Unprocessable("COURIER_UNAUTHORIZED", "Pilih pengguna aktif dengan izin visits.execute pada cabang ini.", nil)
	}

	now := s.clk.Now()
	var batchID uuid.UUID
	err = db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var slotBranch uuid.UUID
		var endsAt time.Time
		var closed bool
		var slotMaxStops, slotMaxUnits int
		if err := tx.QueryRow(ctx, `
			SELECT branch_id, ends_at, closed, max_stops, max_units FROM slots WHERE id = $1
		`, in.SlotID).Scan(&slotBranch, &endsAt, &closed, &slotMaxStops, &slotMaxUnits); err != nil {
			return httpapi.NotFound("SLOT_NOT_FOUND", "Slot tidak ditemukan.")
		}
		if slotBranch != in.BranchID || closed || !endsAt.After(now) {
			return httpapi.Unprocessable("SLOT_INELIGIBLE", "Slot sudah lewat atau ditutup pada cabang ini.", nil)
		}
		if len(in.OrderedStops) > min(MaxStopsPerBatch, slotMaxStops) {
			return httpapi.Unprocessable("BATCH_CAPACITY_EXCEEDED", "Jumlah titik melebihi batas kapasitas slot/kendaraan.", nil)
		}

		totalUnits := 0
		seenOrders := map[uuid.UUID]bool{}
		for _, st := range in.OrderedStops {
			if seenOrders[st.OrderID] {
				return httpapi.Unprocessable("DUPLICATE_STOP", "Batch harus berisi kunjungan unik.", nil)
			}
			seenOrders[st.OrderID] = true
			var oBranch uuid.UUID
			var lifecycle string
			var bags int
			if err := tx.QueryRow(ctx, `SELECT branch_id, lifecycle, bag_count FROM orders WHERE id = $1`, st.OrderID).Scan(&oBranch, &lifecycle, &bags); err != nil {
				return httpapi.NotFound("ORDER_NOT_FOUND", "Salah satu pesanan pada batch tidak ditemukan.")
			}
			if oBranch != in.BranchID || lifecycle == "cancelled" || lifecycle == "completed" {
				return httpapi.Unprocessable("ORDER_INELIGIBLE", "Pesanan tidak layak dimasukkan ke batch cabang ini.", nil)
			}
			totalUnits += bags
		}
		if totalUnits > min(MaxUnitsPerBatch, slotMaxUnits) {
			return httpapi.Unprocessable("BATCH_UNITS_EXCEEDED", "Total unit muatan melebihi kapasitas kendaraan (maks 12 unit).", nil)
		}

		batchID = uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO route_batches (id, branch_id, slot_id, courier_id, vehicle_id, state, created_by)
			VALUES ($1, $2, $3, $4, $5, 'draft', $6)
		`, batchID, in.BranchID, in.SlotID, in.CourierID, in.VehicleID, actor.User.ID); err != nil {
			return httpapi.Conflict("COURIER_SLOT_BUSY", "Kurir sudah memiliki rute aktif pada slot ini.", nil)
		}

		for idx, st := range in.OrderedStops {
			stopID := uuid.Must(uuid.NewV7())
			if _, err := tx.Exec(ctx, `
				INSERT INTO route_stops (id, batch_id, branch_id, order_id, visit_type, sequence_no, state)
				VALUES ($1, $2, $3, $4, $5, $6, 'scheduled')
			`, stopID, batchID, in.BranchID, st.OrderID, st.VisitType, idx+1); err != nil {
				return httpapi.Conflict("STOP_ALREADY_ASSIGNED", "Salah satu kunjungan sudah terdaftar pada batch aktif lain.", nil)
			}
		}

		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &in.BranchID, "dispatch.create", "batch.create", "route_batch", batchID.String(), "", nil, in)
	})
	if err != nil {
		return RouteBatch{}, err
	}
	return s.getBatch(ctx, batchID)
}

func (s *Service) LockBatch(ctx context.Context, actor identity.EffectiveAccess, batchID uuid.UUID, expectedVersion int) (RouteBatch, error) {
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var state string
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, state, version FROM route_batches WHERE id = $1 FOR UPDATE`, batchID).Scan(&branchID, &state, &version); err != nil {
			return httpapi.NotFound("BATCH_NOT_FOUND", "Batch tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "dispatch.lock", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Batch telah berubah.", &version)
		}
		if state != "draft" {
			return httpapi.Conflict("INVALID_BATCH_STATE", "Hanya batch draft yang dapat dikunci.", nil)
		}
		if _, err := tx.Exec(ctx, `
			UPDATE route_batches SET state = 'locked', locked_at = $2, locked_by = $3, version = version + 1
			WHERE id = $1 AND version = $4
		`, batchID, now, actor.User.ID, expectedVersion); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `UPDATE route_stops SET state = 'assigned' WHERE batch_id = $1 AND state = 'scheduled'`, batchID); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "dispatch.lock", "batch.lock", "route_batch", batchID.String(), "", nil, map[string]any{"state": "locked"})
	})
	if err != nil {
		return RouteBatch{}, err
	}
	return s.getBatch(ctx, batchID)
}

func (s *Service) DepartBatch(ctx context.Context, actor identity.EffectiveAccess, batchID uuid.UUID, expectedVersion int) (RouteBatch, error) {
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID, courierID uuid.UUID
		var state string
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, courier_id, state, version FROM route_batches WHERE id = $1 FOR UPDATE`, batchID).Scan(&branchID, &courierID, &state, &version); err != nil {
			return httpapi.NotFound("BATCH_NOT_FOUND", "Batch tidak ditemukan.")
		}
		if courierID != actor.User.ID {
			return httpapi.Forbidden("NOT_ASSIGNED_COURIER", "Hanya kurir yang ditugaskan yang dapat memulai keberangkatan rute ini.")
		}
		if err := s.catalog.Require(actor, "visits.execute", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Batch telah berubah.", &version)
		}
		if state != "locked" {
			return httpapi.Conflict("INVALID_BATCH_STATE", "Rute harus dikunci sebelum berangkat.", nil)
		}
		if _, err := tx.Exec(ctx, `
			UPDATE route_batches SET state = 'departed', departed_at = $2, version = version + 1
			WHERE id = $1 AND version = $3
		`, batchID, now, expectedVersion); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "visits.execute", "batch.depart", "route_batch", batchID.String(), "", nil, map[string]any{"state": "departed"})
	})
	if err != nil {
		return RouteBatch{}, err
	}
	return s.getBatch(ctx, batchID)
}

func (s *Service) CancelBatch(ctx context.Context, actor identity.EffectiveAccess, batchID uuid.UUID, expectedVersion int, reason string) (RouteBatch, error) {
	if strings.TrimSpace(reason) == "" {
		return RouteBatch{}, httpapi.Unprocessable("REASON_REQUIRED", "Alasan pembatalan rute wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var state string
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, state, version FROM route_batches WHERE id = $1 FOR UPDATE`, batchID).Scan(&branchID, &state, &version); err != nil {
			return httpapi.NotFound("BATCH_NOT_FOUND", "Batch tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "dispatch.cancel", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Batch telah berubah.", &version)
		}
		if state != "draft" && state != "locked" {
			return httpapi.Conflict("BATCH_ALREADY_DEPARTED", "Rute yang sudah berangkat tidak dapat dibatalkan.", nil)
		}
		if _, err := tx.Exec(ctx, `
			UPDATE route_batches
			SET state = 'cancelled', cancelled_at = $2, cancelled_by = $3, cancel_reason = $4, version = version + 1
			WHERE id = $1 AND version = $5
		`, batchID, now, actor.User.ID, strings.TrimSpace(reason), expectedVersion); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `UPDATE route_stops SET state = 'cancelled' WHERE batch_id = $1 AND state IN ('scheduled', 'assigned')`, batchID); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "dispatch.cancel", "batch.cancel", "route_batch", batchID.String(), reason, nil, map[string]any{"state": "cancelled"})
	})
	if err != nil {
		return RouteBatch{}, err
	}
	return s.getBatch(ctx, batchID)
}

func (s *Service) ListCourierVisits(ctx context.Context, actor identity.EffectiveAccess) ([]RouteStop, error) {
	if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "visits.read"); !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin visits.read diperlukan.")
	}
	rows, err := s.pool.Query(ctx, `
		SELECT rs.id, rs.batch_id, rs.order_id, o.public_number, rs.visit_type, rs.sequence_no, rs.state
		FROM route_stops rs
		JOIN route_batches rb ON rb.id = rs.batch_id
		JOIN orders o ON o.id = rs.order_id
		WHERE rb.courier_id = $1
		  AND rb.state IN ('locked', 'departed')
		  AND rs.state IN ('assigned', 'en_route')
		ORDER BY rb.created_at ASC, rs.sequence_no ASC
	`, actor.User.ID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []RouteStop{}
	for rows.Next() {
		var st RouteStop
		if err := rows.Scan(&st.ID, &st.BatchID, &st.OrderID, &st.OrderPublicNumber, &st.VisitType, &st.SequenceNo, &st.State); err != nil {
			return nil, err
		}
		out = append(out, st)
	}
	return out, rows.Err()
}

func (s *Service) StartVisit(ctx context.Context, actor identity.EffectiveAccess, orderID, stopID uuid.UUID, clientEventID string) error {
	now := s.clk.Now()
	return db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID, courierID uuid.UUID
		var state string
		err := tx.QueryRow(ctx, `
			SELECT rs.branch_id, rb.courier_id, rs.state
			FROM route_stops rs
			JOIN route_batches rb ON rb.id = rs.batch_id
			WHERE rs.id = $1 AND rs.order_id = $2 AND rb.state IN ('locked', 'departed')
			FOR UPDATE
		`, stopID, orderID).Scan(&branchID, &courierID, &state)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("STOP_NOT_FOUND", "Kunjungan tidak ditemukan atau rute belum dikunci.")
		}
		if err != nil {
			return err
		}
		if courierID != actor.User.ID {
			return httpapi.Forbidden("NOT_ASSIGNED_COURIER", "Kunjungan ini bukan tugas Anda.")
		}
		if err := s.catalog.Require(actor, "visits.execute", &branchID); err != nil {
			return err
		}
		if state != "assigned" {
			return httpapi.Conflict("INVALID_STOP_STATE", "Kunjungan tidak dalam status siap dijalankan.", nil)
		}
		if _, err := tx.Exec(ctx, `UPDATE route_stops SET state = 'en_route', started_at = $2 WHERE id = $1`, stopID, now); err != nil {
			return err
		}
		var attemptNo int
		_ = tx.QueryRow(ctx, `SELECT coalesce(max(attempt_no), 0) + 1 FROM stop_attempts WHERE stop_id = $1`, stopID).Scan(&attemptNo)
		var cePtr *string
		if clientEventID != "" {
			cePtr = &clientEventID
		}
		_, err = tx.Exec(ctx, `
			INSERT INTO stop_attempts (id, stop_id, order_id, branch_id, attempt_no, result, client_event_id, actor_id, occurred_at)
			VALUES ($1, $2, $3, $4, $5, 'started', $6, $7, $8)
		`, uuid.Must(uuid.NewV7()), stopID, orderID, branchID, attemptNo, cePtr, actor.User.ID, now)
		return err
	})
}

// CompletePickup enforces T10 (evidenceMediaId must be uploaded and available in R2),
// transitions custody customer -> courier, and opens a bag discrepancy if actual != expected.
func (s *Service) CompletePickup(ctx context.Context, actor identity.EffectiveAccess, orderID uuid.UUID, in VisitCompleteInput) error {
	if in.ContainerCount < 1 || strings.TrimSpace(in.RecipientName) == "" {
		return httpapi.Unprocessable("INVALID_PICKUP_PROOF", "Jumlah kantong dan nama penyerah wajib diisi.", nil)
	}
	now := s.clk.Now()
	return db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		// T10: pickup proof photo MUST already be uploaded and verified available in R2.
		if err := media.RequireAvailable(ctx, tx, in.EvidenceMediaID, "pickup_proof"); err != nil {
			return err
		}

		var branchID, courierID, batchID uuid.UUID
		var stopState, visitType string
		err := tx.QueryRow(ctx, `
			SELECT rs.branch_id, rb.courier_id, rs.batch_id, rs.state, rs.visit_type
			FROM route_stops rs
			JOIN route_batches rb ON rb.id = rs.batch_id
			WHERE rs.id = $1 AND rs.order_id = $2 AND rb.state IN ('locked', 'departed')
			FOR UPDATE
		`, in.StopID, orderID).Scan(&branchID, &courierID, &batchID, &stopState, &visitType)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("STOP_NOT_FOUND", "Kunjungan jemput tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if courierID != actor.User.ID {
			return httpapi.Forbidden("NOT_ASSIGNED_COURIER", "Kunjungan ini bukan tugas Anda.")
		}
		if err := s.catalog.Require(actor, "visits.execute", &branchID); err != nil {
			return err
		}
		if visitType != "pickup" || (stopState != "assigned" && stopState != "en_route") {
			return httpapi.Conflict("INVALID_STOP_STATE", "Kunjungan jemput tidak dapat diselesaikan pada status ini.", nil)
		}

		var expectedBags, orderVersion int
		var custody string
		if err := tx.QueryRow(ctx, `SELECT bag_count, custody_holder, version FROM orders WHERE id = $1 FOR UPDATE`, orderID).Scan(&expectedBags, &custody, &orderVersion); err != nil {
			return err
		}
		if orderVersion != in.ExpectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &orderVersion)
		}

		if in.ContainerCount != expectedBags {
			if in.DiscrepancyReason == nil || strings.TrimSpace(*in.DiscrepancyReason) == "" {
				return httpapi.Unprocessable("DISCREPANCY_REASON_REQUIRED", "Jumlah kantong berbeda dari pesanan; isi alasan selisih.", nil)
			}
			if _, err := tx.Exec(ctx, `
				INSERT INTO order_bag_discrepancies (id, order_id, branch_id, expected_bags, actual_bags, reason, reported_by, status)
				VALUES ($1, $2, $3, $4, $5, $6, $7, 'open')
			`, uuid.Must(uuid.NewV7()), orderID, branchID, expectedBags, in.ContainerCount, strings.TrimSpace(*in.DiscrepancyReason), actor.User.ID); err != nil {
				return err
			}
		}

		if _, err := tx.Exec(ctx, `UPDATE route_stops SET state = 'succeeded', finished_at = $2 WHERE id = $1`, in.StopID, now); err != nil {
			return err
		}

		var attemptNo int
		_ = tx.QueryRow(ctx, `SELECT coalesce(max(attempt_no), 0) + 1 FROM stop_attempts WHERE stop_id = $1`, in.StopID).Scan(&attemptNo)
		attemptID := uuid.Must(uuid.NewV7())
		var cePtr *string
		if in.ClientEventID != "" {
			cePtr = &in.ClientEventID
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO stop_attempts (id, stop_id, order_id, branch_id, attempt_no, result, client_event_id, actor_id, occurred_at)
			VALUES ($1, $2, $3, $4, $5, 'succeeded', $6, $7, $8)
		`, attemptID, in.StopID, orderID, branchID, attemptNo, cePtr, actor.User.ID, now); err != nil {
			return err
		}

		handoverID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO handover_records (id, order_id, branch_id, batch_id, stop_attempt_id, kind, container_count, actor_id, counterparty_name, note, occurred_at)
			VALUES ($1, $2, $3, $4, $5, 'pickup', $6, $7, $8, $9, $10)
		`, handoverID, orderID, branchID, batchID, attemptID, in.ContainerCount, actor.User.ID, strings.TrimSpace(in.RecipientName), strings.TrimSpace(in.Note), now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `INSERT INTO handover_media (handover_record_id, media_id) VALUES ($1, $2)`, handoverID, in.EvidenceMediaID); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO custody_events (order_id, branch_id, from_holder, to_holder, holder_user_id, handover_record_id, actor_id, occurred_at)
			VALUES ($1, $2, $3, 'courier', $4, $5, $4, $6)
		`, orderID, branchID, custody, actor.User.ID, handoverID, now); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			UPDATE orders SET lifecycle = 'in_fulfillment', custody_holder = 'courier', version = version + 1
			WHERE id = $1 AND version = $2
		`, orderID, in.ExpectedVersion); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE slot_reservations SET status = 'consumed' WHERE order_id = $1 AND purpose = 'pickup' AND status = 'active'
		`, orderID); err != nil {
			return err
		}

		evPayload, _ := json.Marshal(map[string]any{"bags": in.ContainerCount, "recipientName": strings.TrimSpace(in.RecipientName)})
		if _, err := tx.Exec(ctx, `
			INSERT INTO order_events (order_id, branch_id, event_type, customer_visible, actor_id, actor_side, payload)
			VALUES ($1, $2, 'PickupSucceeded', true, $3, 'staff', $4::jsonb)
		`, orderID, branchID, actor.User.ID, string(evPayload)); err != nil {
			return err
		}

		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "visits.execute", "visit.pickup.complete", "order", orderID.String(), "", nil, map[string]any{"bags": in.ContainerCount, "mediaId": in.EvidenceMediaID})
	})
}

func (s *Service) FailVisit(ctx context.Context, actor identity.EffectiveAccess, orderID, stopID uuid.UUID, reason, clientEventID string) error {
	if strings.TrimSpace(reason) == "" {
		return httpapi.Unprocessable("REASON_REQUIRED", "Alasan gagal kunjungan wajib diisi.", nil)
	}
	now := s.clk.Now()
	return db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID, courierID uuid.UUID
		var state string
		err := tx.QueryRow(ctx, `
			SELECT rs.branch_id, rb.courier_id, rs.state
			FROM route_stops rs
			JOIN route_batches rb ON rb.id = rs.batch_id
			WHERE rs.id = $1 AND rs.order_id = $2 AND rb.state IN ('locked', 'departed')
			FOR UPDATE
		`, stopID, orderID).Scan(&branchID, &courierID, &state)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("STOP_NOT_FOUND", "Kunjungan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if courierID != actor.User.ID {
			return httpapi.Forbidden("NOT_ASSIGNED_COURIER", "Kunjungan ini bukan tugas Anda.")
		}
		if err := s.catalog.Require(actor, "visits.fail", &branchID); err != nil {
			return err
		}
		if state != "assigned" && state != "en_route" {
			return httpapi.Conflict("INVALID_STOP_STATE", "Kunjungan tidak dapat ditandai gagal pada status ini.", nil)
		}
		if _, err := tx.Exec(ctx, `UPDATE route_stops SET state = 'failed', finished_at = $2 WHERE id = $1`, stopID, now); err != nil {
			return err
		}
		var attemptNo int
		_ = tx.QueryRow(ctx, `SELECT coalesce(max(attempt_no), 0) + 1 FROM stop_attempts WHERE stop_id = $1`, stopID).Scan(&attemptNo)
		var cePtr *string
		if clientEventID != "" {
			cePtr = &clientEventID
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO stop_attempts (id, stop_id, order_id, branch_id, attempt_no, result, reason, client_event_id, actor_id, occurred_at)
			VALUES ($1, $2, $3, $4, $5, 'failed', $6, $7, $8, $9)
		`, uuid.Must(uuid.NewV7()), stopID, orderID, branchID, attemptNo, strings.TrimSpace(reason), cePtr, actor.User.ID, now); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "visits.fail", "visit.fail", "order", orderID.String(), reason, nil, map[string]any{"stopId": stopID})
	})
}

func (s *Service) RecordRouteBranchHandover(ctx context.Context, actor identity.EffectiveAccess, batchID uuid.UUID, in RouteBranchHandoverInput) (RouteBatch, error) {
	if strings.TrimSpace(in.RecipientName) == "" || len(in.Items) == 0 {
		return RouteBatch{}, httpapi.Unprocessable("INVALID_HANDOVER", "Nama penerima cabang dan daftar kantong wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		if err := media.RequireAvailable(ctx, tx, in.ProofMediaID, "route_handover_proof"); err != nil {
			return err
		}
		var branchID, courierID uuid.UUID
		var version int
		if err := tx.QueryRow(ctx, `SELECT branch_id, courier_id, version FROM route_batches WHERE id = $1 FOR UPDATE`, batchID).Scan(&branchID, &courierID, &version); err != nil {
			return httpapi.NotFound("BATCH_NOT_FOUND", "Batch tidak ditemukan.")
		}
		if courierID != actor.User.ID {
			return httpapi.Forbidden("NOT_ASSIGNED_COURIER", "Hanya kurir rute ini yang dapat menyerahkan muatan ke cabang.")
		}
		if err := s.catalog.Require(actor, "visits.execute", &branchID); err != nil {
			return err
		}
		if version != in.ExpectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Batch telah berubah.", &version)
		}

		rbhID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO route_branch_handovers (id, batch_id, branch_id, courier_id, received_by, recipient_name, proof_media_id, received_at)
			VALUES ($1, $2, $3, $4, $4, $5, $6, $7)
		`, rbhID, batchID, branchID, courierID, strings.TrimSpace(in.RecipientName), in.ProofMediaID, now); err != nil {
			return httpapi.Conflict("HANDOVER_ALREADY_RECORDED", "Serah terima rute ke cabang sudah tercatat.", nil)
		}

		for _, item := range in.Items {
			hID := uuid.Must(uuid.NewV7())
			if _, err := tx.Exec(ctx, `
				INSERT INTO handover_records (id, order_id, branch_id, batch_id, route_branch_handover_id, kind, container_count, actor_id, counterparty_name, note, occurred_at)
				VALUES ($1, $2, $3, $4, $5, 'intake', $6, $7, $8, $9, $10)
			`, hID, item.OrderID, branchID, batchID, rbhID, item.BagCount, actor.User.ID, strings.TrimSpace(in.RecipientName), strings.TrimSpace(item.Note), now); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `
				INSERT INTO custody_events (order_id, branch_id, from_holder, to_holder, handover_record_id, actor_id, occurred_at)
				VALUES ($1, $2, 'courier', 'branch', $3, $4, $5)
			`, item.OrderID, branchID, hID, actor.User.ID, now); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `UPDATE orders SET custody_holder = 'branch', version = version + 1 WHERE id = $1`, item.OrderID); err != nil {
				return err
			}
		}

		if _, err := tx.Exec(ctx, `UPDATE route_batches SET state = 'completed', completed_at = $2, version = version + 1 WHERE id = $1`, batchID, now); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "visits.execute", "batch.branch_handover", "route_batch", batchID.String(), "", nil, map[string]any{"items": len(in.Items)})
	})
	if err != nil {
		return RouteBatch{}, err
	}
	return s.getBatch(ctx, batchID)
}

func (s *Service) getBatch(ctx context.Context, batchID uuid.UUID) (RouteBatch, error) {
	var rb RouteBatch
	err := s.pool.QueryRow(ctx, `
		SELECT b.id, b.branch_id, b.slot_id, b.courier_id, u.name, b.vehicle_id, b.vehicle_label,
		       b.state, b.locked_at, b.departed_at, b.cancelled_at, b.cancel_reason, b.version, b.created_at
		FROM route_batches b
		JOIN users u ON u.id = b.courier_id
		WHERE b.id = $1
	`, batchID).Scan(
		&rb.ID, &rb.BranchID, &rb.SlotID, &rb.CourierID, &rb.CourierName, &rb.VehicleID, &rb.VehicleLabel,
		&rb.State, &rb.LockedAt, &rb.DepartedAt, &rb.CancelledAt, &rb.CancelReason, &rb.Version, &rb.CreatedAt,
	)
	if err != nil {
		return RouteBatch{}, err
	}
	rb.Stops, err = s.loadBatchStops(ctx, batchID)
	return rb, err
}

func (s *Service) loadBatchStops(ctx context.Context, batchID uuid.UUID) ([]RouteStop, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT rs.id, rs.batch_id, rs.order_id, o.public_number, rs.visit_type, rs.sequence_no, rs.state
		FROM route_stops rs
		JOIN orders o ON o.id = rs.order_id
		WHERE rs.batch_id = $1
		ORDER BY rs.sequence_no ASC
	`, batchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []RouteStop{}
	for rows.Next() {
		var st RouteStop
		if err := rows.Scan(&st.ID, &st.BatchID, &st.OrderID, &st.OrderPublicNumber, &st.VisitType, &st.SequenceNo, &st.State); err != nil {
			return nil, err
		}
		out = append(out, st)
	}
	return out, rows.Err()
}
