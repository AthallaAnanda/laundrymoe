package handover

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
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/orders"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type Service struct {
	pool     *pgxpool.Pool
	orderSvc *orders.Service
	idStore  *identity.Store
	catalog  *identity.CatalogIndex
	clk      clock.Clock
}

func NewService(pool *pgxpool.Pool, orderSvc *orders.Service, idCat *identity.CatalogIndex, clk clock.Clock) *Service {
	return &Service{
		pool:     pool,
		orderSvc: orderSvc,
		idStore:  identity.NewStore(pool),
		catalog:  idCat,
		clk:      clk,
	}
}

// ScheduleDelivery reserves a delivery slot for a ready, paid, delivery-eligible order (BR11/T06/T08/T13).
func (s *Service) ScheduleDelivery(ctx context.Context, actor identity.EffectiveAccess, orderID, slotID uuid.UUID, expectedVersion int) (orders.OrderDetail, error) {
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var paymentStatus, returnMethod, handoverStatus, custody string
		var readyAt, deadline *time.Time
		var deliveryLost bool
		var pkgCount *int
		var version int
		err := tx.QueryRow(ctx, `
			SELECT branch_id, payment_status, return_method, handover_status, custody_holder,
			       ready_at, delivery_payment_deadline, delivery_eligibility_lost, package_count, version
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&branchID, &paymentStatus, &returnMethod, &handoverStatus, &custody, &readyAt, &deadline, &deliveryLost, &pkgCount, &version)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "scheduling.delivery", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}
		if readyAt == nil {
			return httpapi.Unprocessable("ORDER_NOT_READY", "Seluruh layanan harus selesai QC dan dikemas sebelum dijadwalkan antar.", nil)
		}
		if paymentStatus != "paid" {
			return httpapi.Unprocessable("PAYMENT_REQUIRED", "Tagihan harus lunas sebelum pengantaran dijadwalkan.", nil)
		}
		if returnMethod != "delivery" || deliveryLost {
			return httpapi.Unprocessable("DELIVERY_NOT_ELIGIBLE", "Pesanan ini wajib diambil di cabang; layanan antar tidak tersedia.", nil)
		}
		// T13: Failed delivery packages must be physically received back at branch before redelivery scheduling.
		if custody != "branch" || handoverStatus == "delivery_failed" {
			return httpapi.Conflict("FAILED_RETURN_ACK_REQUIRED", "Terima kembali paket di cabang sebelum menjadwalkan pengantaran ulang.", nil)
		}

		units := 1
		if pkgCount != nil && *pkgCount > 0 {
			units = *pkgCount
		}

		var slotBranch uuid.UUID
		var cutoffAt time.Time
		var maxStops, maxUnits, resStops, resUnits int
		var closed bool
		err = tx.QueryRow(ctx, `
			SELECT branch_id, cutoff_at, max_stops, max_units, reserved_stops, reserved_units, closed
			FROM slots WHERE id = $1 FOR UPDATE
		`, slotID).Scan(&slotBranch, &cutoffAt, &maxStops, &maxUnits, &resStops, &resUnits, &closed)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("SLOT_NOT_FOUND", "Slot pengantaran tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if slotBranch != branchID || closed || !now.Before(cutoffAt) {
			return httpapi.Conflict("SLOT_CLOSED", "Slot pengantaran tidak tersedia pada cabang ini.", nil)
		}
		if resStops+1 > maxStops || resUnits+units > maxUnits {
			return httpapi.Conflict("SLOT_CAPACITY_EXCEEDED", "Kapasitas slot pengantaran sudah penuh.", nil)
		}

		if _, err := tx.Exec(ctx, `
			UPDATE slots SET reserved_stops = reserved_stops + 1, reserved_units = reserved_units + $2, version = version + 1
			WHERE id = $1
		`, slotID, units); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO slot_reservations (id, slot_id, order_id, purpose, stops, units, status)
			VALUES ($1, $2, $3, 'delivery', 1, $4, 'active')
		`, uuid.Must(uuid.NewV7()), slotID, orderID, units); err != nil {
			return httpapi.Conflict("DELIVERY_ALREADY_SCHEDULED", "Pengantaran sudah memiliki reservasi aktif.", nil)
		}
		if _, err := tx.Exec(ctx, `
			UPDATE orders SET delivery_slot_id = $2, handover_status = 'scheduled', version = version + 1
			WHERE id = $1 AND version = $3
		`, orderID, slotID, expectedVersion); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "scheduling.delivery", "order.delivery.schedule", "order", orderID.String(), "", nil, map[string]any{"slotId": slotID})
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}

// DispatchRelease transfers packed packages from branch custody to the assigned delivery courier.
func (s *Service) DispatchRelease(ctx context.Context, actor identity.EffectiveAccess, orderID, batchID uuid.UUID, packageCount, expectedVersion int) (orders.OrderDetail, error) {
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var paymentStatus, custody string
		var deliveryLost bool
		var expectedPkgs *int
		var version int
		if err := tx.QueryRow(ctx, `
			SELECT branch_id, payment_status, custody_holder, delivery_eligibility_lost, package_count, version
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&branchID, &paymentStatus, &custody, &deliveryLost, &expectedPkgs, &version); err != nil {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "handover.release", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}
		if paymentStatus != "paid" || deliveryLost {
			return httpapi.Conflict("DELIVERY_NOT_ELIGIBLE", "Pesanan belum lunas atau tidak layak antar.", nil)
		}
		if custody != "branch" {
			return httpapi.Conflict("INVALID_CUSTODY", "Paket tidak berada dalam custody cabang.", nil)
		}
		if expectedPkgs == nil || packageCount != *expectedPkgs {
			return httpapi.Unprocessable("PACKAGE_COUNT_MISMATCH", "Jumlah paket yang diserahkan ke kurir harus sama dengan jumlah paket akhir.", nil)
		}

		var courierID uuid.UUID
		if err := tx.QueryRow(ctx, `
			SELECT rb.courier_id FROM route_batches rb
			JOIN route_stops rs ON rs.batch_id = rb.id
			WHERE rb.id = $1 AND rs.order_id = $2 AND rs.visit_type = 'delivery' AND rb.state IN ('locked', 'departed')
		`, batchID, orderID).Scan(&courierID); err != nil {
			return httpapi.Conflict("BATCH_NOT_LOCKED", "Rute pengantaran harus dikunci sebelum paket dilepas ke kurir.", nil)
		}

		hID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO handover_records (id, order_id, branch_id, batch_id, kind, container_count, actor_id, occurred_at)
			VALUES ($1, $2, $3, $4, 'dispatch_release', $5, $6, $7)
		`, hID, orderID, branchID, batchID, packageCount, actor.User.ID, now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO custody_events (order_id, branch_id, from_holder, to_holder, holder_user_id, handover_record_id, actor_id, occurred_at)
			VALUES ($1, $2, 'branch', 'courier', $3, $4, $5, $6)
		`, orderID, branchID, courierID, hID, actor.User.ID, now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE orders SET custody_holder = 'courier', handover_status = 'out_for_delivery', version = version + 1
			WHERE id = $1 AND version = $2
		`, orderID, expectedVersion); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "handover.release", "handover.dispatch_release", "order", orderID.String(), "", nil, map[string]any{"batchId": batchID, "packages": packageCount})
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}

// DispatchRecall returns released packages back into branch custody (without restoring expired delivery entitlement).
func (s *Service) DispatchRecall(ctx context.Context, actor identity.EffectiveAccess, orderID, batchID uuid.UUID, packageCount, expectedVersion int, reason string) (orders.OrderDetail, error) {
	if strings.TrimSpace(reason) == "" {
		return orders.OrderDetail{}, httpapi.Unprocessable("REASON_REQUIRED", "Alasan penarikan kembali paket wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var custody string
		var deliveryLost bool
		var version int
		if err := tx.QueryRow(ctx, `
			SELECT branch_id, custody_holder, delivery_eligibility_lost, version FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&branchID, &custody, &deliveryLost, &version); err != nil {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "handover.return", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}
		if custody != "courier" {
			return httpapi.Conflict("INVALID_CUSTODY", "Paket tidak sedang dipegang kurir.", nil)
		}

		hID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO handover_records (id, order_id, branch_id, batch_id, kind, container_count, actor_id, note, occurred_at)
			VALUES ($1, $2, $3, $4, 'dispatch_recall', $5, $6, $7, $8)
		`, hID, orderID, branchID, batchID, packageCount, actor.User.ID, strings.TrimSpace(reason), now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO custody_events (order_id, branch_id, from_holder, to_holder, handover_record_id, actor_id, occurred_at)
			VALUES ($1, $2, 'courier', 'branch', $3, $4, $5)
		`, orderID, branchID, hID, actor.User.ID, now); err != nil {
			return err
		}
		nextStatus := "ready_for_delivery"
		if deliveryLost {
			nextStatus = "self_pickup_required"
		}
		if _, err := tx.Exec(ctx, `
			UPDATE orders SET custody_holder = 'branch', handover_status = $2, version = version + 1
			WHERE id = $1 AND version = $3
		`, orderID, nextStatus, expectedVersion); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "handover.return", "handover.dispatch_recall", "order", orderID.String(), reason, nil, map[string]any{"packages": packageCount})
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}

// CompleteDelivery completes courier delivery with R2 photo proof, re-checking paid state (BR11/T10).
func (s *Service) CompleteDelivery(ctx context.Context, actor identity.EffectiveAccess, orderID, stopID, evidenceMediaID uuid.UUID, packageCount int, recipientName, note string, expectedVersion int) (orders.OrderDetail, error) {
	if packageCount < 1 || strings.TrimSpace(recipientName) == "" {
		return orders.OrderDetail{}, httpapi.Unprocessable("INVALID_DELIVERY_PROOF", "Jumlah paket dan nama penerima wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		if err := media.RequireAvailable(ctx, tx, evidenceMediaID, "delivery_proof"); err != nil {
			return err
		}

		var branchID, courierID, batchID uuid.UUID
		var visitType, stopState string
		err := tx.QueryRow(ctx, `
			SELECT rs.branch_id, rb.courier_id, rs.batch_id, rs.visit_type, rs.state
			FROM route_stops rs
			JOIN route_batches rb ON rb.id = rs.batch_id
			WHERE rs.id = $1 AND rs.order_id = $2 AND rb.state IN ('locked', 'departed')
			FOR UPDATE
		`, stopID, orderID).Scan(&branchID, &courierID, &batchID, &visitType, &stopState)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("STOP_NOT_FOUND", "Kunjungan pengantaran tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if courierID != actor.User.ID {
			return httpapi.Forbidden("NOT_ASSIGNED_COURIER", "Kunjungan pengantaran ini bukan tugas Anda.")
		}
		if err := s.catalog.Require(actor, "visits.execute", &branchID); err != nil {
			return err
		}
		if visitType != "delivery" || (stopState != "assigned" && stopState != "en_route") {
			return httpapi.Conflict("INVALID_STOP_STATE", "Kunjungan pengantaran tidak dalam status aktif.", nil)
		}

		var paymentStatus, custody string
		var expectedPkgs *int
		var version int
		if err := tx.QueryRow(ctx, `
			SELECT payment_status, custody_holder, package_count, version FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&paymentStatus, &custody, &expectedPkgs, &version); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}
		if paymentStatus != "paid" {
			return httpapi.Conflict("PAYMENT_REQUIRED", "Tagihan harus lunas saat serah terima pengantaran.", nil)
		}
		if custody != "courier" {
			return httpapi.Conflict("INVALID_CUSTODY", "Paket harus dilepas ke kurir sebelum diserahterimakan.", nil)
		}
		if expectedPkgs != nil && packageCount != *expectedPkgs {
			return httpapi.Unprocessable("PACKAGE_COUNT_MISMATCH", "Jumlah paket yang diserahkan tidak sesuai paket akhir.", nil)
		}

		if _, err := tx.Exec(ctx, `UPDATE route_stops SET state = 'succeeded', finished_at = $2 WHERE id = $1`, stopID, now); err != nil {
			return err
		}
		var attemptNo int
		_ = tx.QueryRow(ctx, `SELECT coalesce(max(attempt_no), 0) + 1 FROM stop_attempts WHERE stop_id = $1`, stopID).Scan(&attemptNo)
		attemptID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO stop_attempts (id, stop_id, order_id, branch_id, attempt_no, result, actor_id, occurred_at)
			VALUES ($1, $2, $3, $4, $5, 'succeeded', $6, $7)
		`, attemptID, stopID, orderID, branchID, attemptNo, actor.User.ID, now); err != nil {
			return err
		}

		hID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO handover_records (id, order_id, branch_id, batch_id, stop_attempt_id, kind, container_count, actor_id, counterparty_name, note, occurred_at)
			VALUES ($1, $2, $3, $4, $5, 'delivery', $6, $7, $8, $9, $10)
		`, hID, orderID, branchID, batchID, attemptID, packageCount, actor.User.ID, strings.TrimSpace(recipientName), strings.TrimSpace(note), now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `INSERT INTO handover_media (handover_record_id, media_id) VALUES ($1, $2)`, hID, evidenceMediaID); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO custody_events (order_id, branch_id, from_holder, to_holder, handover_record_id, actor_id, occurred_at)
			VALUES ($1, $2, 'courier', 'recipient', $3, $4, $5)
		`, orderID, branchID, hID, actor.User.ID, now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE orders
			SET lifecycle = 'completed', custody_holder = 'recipient', handover_status = 'handed_over',
			    handed_over_at = $2, version = version + 1
			WHERE id = $1 AND version = $3
		`, orderID, now, expectedVersion); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `UPDATE slot_reservations SET status = 'consumed' WHERE order_id = $1 AND purpose = 'delivery' AND status = 'active'`, orderID); err != nil {
			return err
		}
		evPayload, _ := json.Marshal(map[string]any{"recipientName": strings.TrimSpace(recipientName), "packages": packageCount})
		_, _ = tx.Exec(ctx, `
			INSERT INTO order_events (order_id, branch_id, event_type, customer_visible, actor_id, actor_side, payload)
			VALUES ($1, $2, 'HandoverRecorded', true, $3, 'staff', $4::jsonb)
		`, orderID, branchID, actor.User.ID, string(evPayload))

		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "visits.execute", "handover.delivery.complete", "order", orderID.String(), "", nil, map[string]any{"recipient": recipientName, "packages": packageCount})
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}

// ReceiveFailedReturn acknowledges physical return of failed delivery packages to branch custody (T13).
func (s *Service) ReceiveFailedReturn(ctx context.Context, actor identity.EffectiveAccess, orderID, stopID uuid.UUID, packageCount int, note string, expectedVersion int) (orders.OrderDetail, error) {
	if packageCount < 1 {
		return orders.OrderDetail{}, httpapi.Unprocessable("INVALID_PACKAGE_COUNT", "Jumlah paket yang diterima kembali minimal 1.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var custody string
		var deliveryLost bool
		var expectedPkgs *int
		var version int
		if err := tx.QueryRow(ctx, `
			SELECT branch_id, custody_holder, delivery_eligibility_lost, package_count, version
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&branchID, &custody, &deliveryLost, &expectedPkgs, &version); err != nil {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "handover.return", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}
		if custody != "courier" {
			return httpapi.Conflict("INVALID_CUSTODY", "Paket tidak sedang pada kurir.", nil)
		}
		if expectedPkgs != nil && packageCount != *expectedPkgs {
			return httpapi.Unprocessable("PACKAGE_COUNT_MISMATCH", "Jumlah paket kembali harus sesuai jumlah paket akhir.", nil)
		}

		// Verify the delivery stop actually failed.
		var stopState string
		if err := tx.QueryRow(ctx, `SELECT state FROM route_stops WHERE id = $1 AND order_id = $2`, stopID, orderID).Scan(&stopState); err != nil || stopState != "failed" {
			return httpapi.Conflict("STOP_NOT_FAILED", "Hanya kunjungan pengantaran gagal yang memerlukan penerimaan kembali.", nil)
		}

		hID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO handover_records (id, order_id, branch_id, kind, container_count, actor_id, note, occurred_at)
			VALUES ($1, $2, $3, 'failed_return', $4, $5, $6, $7)
		`, hID, orderID, branchID, packageCount, actor.User.ID, strings.TrimSpace(note), now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO custody_events (order_id, branch_id, from_holder, to_holder, handover_record_id, actor_id, occurred_at)
			VALUES ($1, $2, 'courier', 'branch', $3, $4, $5)
		`, orderID, branchID, hID, actor.User.ID, now); err != nil {
			return err
		}
		// Release old delivery slot reservation so redelivery can be scheduled cleanly.
		_, _ = tx.Exec(ctx, `
			UPDATE slot_reservations SET status = 'released', released_reason = 'delivery_failed_returned', released_by = $2, released_at = $3
			WHERE order_id = $1 AND purpose = 'delivery' AND status = 'active'
		`, orderID, actor.User.ID, now)

		nextStatus := "ready_for_delivery"
		if deliveryLost {
			nextStatus = "self_pickup_required"
		}
		if _, err := tx.Exec(ctx, `
			UPDATE orders SET custody_holder = 'branch', handover_status = $2, delivery_slot_id = NULL, version = version + 1
			WHERE id = $1 AND version = $3
		`, orderID, nextStatus, expectedVersion); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "handover.return", "handover.failed_return", "order", orderID.String(), note, nil, map[string]any{"packages": packageCount})
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}

// CompleteBranchHandover hands over a paid order at the branch counter (self-pickup or expired delivery, BR13).
func (s *Service) CompleteBranchHandover(ctx context.Context, actor identity.EffectiveAccess, orderID, evidenceMediaID uuid.UUID, packageCount int, recipientName, note string, expectedVersion int) (orders.OrderDetail, error) {
	if packageCount < 1 || strings.TrimSpace(recipientName) == "" {
		return orders.OrderDetail{}, httpapi.Unprocessable("INVALID_HANDOVER", "Jumlah paket dan nama penerima wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		if err := media.RequireAvailable(ctx, tx, evidenceMediaID, "branch_handover_proof"); err != nil {
			return err
		}

		var branchID uuid.UUID
		var paymentStatus, custody string
		var readyAt *time.Time
		var expectedPkgs *int
		var version int
		if err := tx.QueryRow(ctx, `
			SELECT branch_id, payment_status, custody_holder, ready_at, package_count, version
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&branchID, &paymentStatus, &custody, &readyAt, &expectedPkgs, &version); err != nil {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err := s.catalog.Require(actor, "handover.branch", &branchID); err != nil {
			return err
		}
		if version != expectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}
		if readyAt == nil {
			return httpapi.Unprocessable("ORDER_NOT_READY", "Pesanan belum selesai dikemas.", nil)
		}
		if paymentStatus != "paid" {
			return httpapi.Conflict("PAYMENT_REQUIRED", "Tagihan harus lunas sebelum penyerahan di cabang.", nil)
		}
		if custody != "branch" {
			return httpapi.Conflict("INVALID_CUSTODY", "Paket tidak berada di cabang.", nil)
		}
		if expectedPkgs != nil && packageCount != *expectedPkgs {
			return httpapi.Unprocessable("PACKAGE_COUNT_MISMATCH", "Jumlah paket yang diserahkan tidak sesuai paket akhir.", nil)
		}

		hID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO handover_records (id, order_id, branch_id, kind, container_count, actor_id, counterparty_name, note, occurred_at)
			VALUES ($1, $2, $3, 'branch_handover', $4, $5, $6, $7, $8)
		`, hID, orderID, branchID, packageCount, actor.User.ID, strings.TrimSpace(recipientName), strings.TrimSpace(note), now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `INSERT INTO handover_media (handover_record_id, media_id) VALUES ($1, $2)`, hID, evidenceMediaID); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO custody_events (order_id, branch_id, from_holder, to_holder, handover_record_id, actor_id, occurred_at)
			VALUES ($1, $2, 'branch', 'recipient', $3, $4, $5)
		`, orderID, branchID, hID, actor.User.ID, now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE orders
			SET lifecycle = 'completed', custody_holder = 'recipient', handover_status = 'handed_over',
			    handed_over_at = $2, version = version + 1
			WHERE id = $1 AND version = $3
		`, orderID, now, expectedVersion); err != nil {
			return err
		}
		evPayload, _ := json.Marshal(map[string]any{"recipientName": strings.TrimSpace(recipientName), "packages": packageCount, "channel": "branch"})
		_, _ = tx.Exec(ctx, `
			INSERT INTO order_events (order_id, branch_id, event_type, customer_visible, actor_id, actor_side, payload)
			VALUES ($1, $2, 'HandoverRecorded', true, $3, 'staff', $4::jsonb)
		`, orderID, branchID, actor.User.ID, string(evPayload))

		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "handover.branch", "handover.branch.complete", "order", orderID.String(), "", nil, map[string]any{"recipient": recipientName, "packages": packageCount})
	})
	if err != nil {
		return orders.OrderDetail{}, err
	}
	return s.orderSvc.GetStaffOrder(ctx, actor, orderID)
}
