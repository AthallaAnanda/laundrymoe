package orders

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/branch"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/catalog"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/customer"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/media"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type Service struct {
	pool      *pgxpool.Pool
	branchSvc *branch.Service
	catSvc    *catalog.Service
	idStore   *identity.Store
	catalog   *identity.CatalogIndex
	clk       clock.Clock
}

func NewService(pool *pgxpool.Pool, branchSvc *branch.Service, catSvc *catalog.Service, idCat *identity.CatalogIndex, clk clock.Clock) *Service {
	return &Service{
		pool:      pool,
		branchSvc: branchSvc,
		catSvc:    catSvc,
		idStore:   identity.NewStore(pool),
		catalog:   idCat,
		clk:       clk,
	}
}

// CreateOrder atomically validates coverage, locks slot capacity (SELECT ... FOR UPDATE -> T01),
// verifies unattended photo availability (T10), snapshots address & rates (T04), and confirms the order.
func (s *Service) CreateOrder(ctx context.Context, principal identity.Principal, in CreateOrderInput) (OrderDetail, error) {
	if in.BagCount < 1 || in.BagCount > 50 {
		return OrderDetail{}, httpapi.Unprocessable("INVALID_BAG_COUNT", "Jumlah kantong minimal 1 dan maksimal 50.", nil)
	}
	if len(in.RequestedLines) == 0 {
		return OrderDetail{}, httpapi.Unprocessable("EMPTY_LINES", "Pilih minimal satu layanan.", nil)
	}
	if in.PickupHandoverMode != "direct" && in.PickupHandoverMode != "deposit" && in.PickupHandoverMode != "unattended" {
		return OrderDetail{}, httpapi.Unprocessable("INVALID_HANDOVER_MODE", "Mode serah terima jemput tidak valid.", nil)
	}
	if in.ReturnMethod != "delivery" && in.ReturnMethod != "branch" {
		return OrderDetail{}, httpapi.Unprocessable("INVALID_RETURN_METHOD", "Metode pengembalian harus delivery atau branch.", nil)
	}
	if in.PickupHandoverMode == "unattended" && in.HandoverPhotoMediaID == nil {
		return OrderDetail{}, httpapi.Unprocessable("UNATTENDED_PHOTO_REQUIRED", "Penjemputan tanpa tatap muka wajib melampirkan foto lokasi kantong.", map[string][]string{"handoverPhotoMediaId": {"Wajib untuk pickup unattended"}})
	}

	// 1. Load pickup address & enforce pin-first verification.
	var pickupAddr customer.Address
	var lat, lng *float64
	err := s.pool.QueryRow(ctx, `
		SELECT id, customer_id, label, kind, address_line, street, building, unit, floor,
		       landmark_note, recipient_name, recipient_phone, lat, lng,
		       coordinate_source, verification_status, is_default, version
		FROM customer_addresses
		WHERE id = $1 AND customer_id = $2 AND archived_at IS NULL
	`, in.PickupAddressID, principal.User.ID).Scan(
		&pickupAddr.ID, &pickupAddr.CustomerID, &pickupAddr.Label, &pickupAddr.Kind, &pickupAddr.AddressLine,
		&pickupAddr.Street, &pickupAddr.Building, &pickupAddr.Unit, &pickupAddr.Floor,
		&pickupAddr.LandmarkNote, &pickupAddr.RecipientName, &pickupAddr.RecipientPhone, &lat, &lng,
		&pickupAddr.CoordinateSource, &pickupAddr.VerificationStatus, &pickupAddr.IsDefault, &pickupAddr.Version,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return OrderDetail{}, httpapi.NotFound("ADDRESS_NOT_FOUND", "Alamat jemput tidak ditemukan.")
	}
	if err != nil {
		return OrderDetail{}, err
	}
	if lat == nil || lng == nil || pickupAddr.VerificationStatus != "verified" {
		return OrderDetail{}, httpapi.Unprocessable("ADDRESS_UNPINNED", "Alamat belum memiliki pin lokasi terverifikasi dan belum dapat dipesan.", nil)
	}
	pickupAddr.Location = &branch.GeoPoint{Lat: *lat, Lng: *lng}

	// 2. Authoritative server-side PostGIS coverage check (never trust client branchId).
	cov, err := s.branchSvc.CheckCoverage(ctx, *pickupAddr.Location)
	if err != nil {
		return OrderDetail{}, err
	}
	if !cov.Covered || len(cov.EligibleBranches) == 0 {
		return OrderDetail{}, httpapi.Unprocessable("OUT_OF_COVERAGE", "Alamat berada di luar area jangkauan cabang aktif LaundryMoe.", nil)
	}
	branchID := cov.EligibleBranches[0].BranchID
	coverageVersionID := cov.EligibleBranches[0].CoverageVersionID

	now := s.clk.Now()
	var createdID uuid.UUID

	err = db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		// 3. Verify unattended handover photo is uploaded & available (T10).
		if in.HandoverPhotoMediaID != nil {
			if err := media.RequireAvailable(ctx, tx, *in.HandoverPhotoMediaID, "address_handover"); err != nil {
				return err
			}
		}

		// 4. Snapshot active services & effective branch rates (T04).
		type snappedLine struct {
			serviceID   uuid.UUID
			name, unit  string
			priceIDr    int64
			estQty      *float64
			estAmount   *int64
			notes       string
		}
		snapped := make([]snappedLine, 0, len(in.RequestedLines))
		extraBulk := 0
		maxDurHours := 48
		for _, rl := range in.RequestedLines {
			var name, unit string
			var price int64
			var loadUnits, durHours int
			err := tx.QueryRow(ctx, `
				SELECT s.name, s.unit, s.bag_load_units, s.estimated_duration_hours, r.price_idr
				FROM services s
				JOIN branch_rates r
				  ON r.service_id = s.id AND r.branch_id = $1 AND r.active = true
				 AND r.effective_period @> $2::timestamptz
				WHERE s.id = $3 AND s.active = true
			`, branchID, now, rl.ServiceID).Scan(&name, &unit, &loadUnits, &durHours, &price)
			if errors.Is(err, pgx.ErrNoRows) {
				return httpapi.Unprocessable("SERVICE_RATE_UNAVAILABLE", "Layanan belum tersedia atau belum memiliki tarif aktif pada cabang ini.", nil)
			}
			if err != nil {
				return err
			}
			if loadUnits > 1 {
				extraBulk += loadUnits - 1
			}
			if durHours > maxDurHours {
				maxDurHours = durHours
			}
			var estAmt *int64
			if rl.EstimatedQty != nil && *rl.EstimatedQty > 0 {
				v := int64(math.Round(*rl.EstimatedQty * float64(price)))
				estAmt = &v
			}
			snapped = append(snapped, snappedLine{
				serviceID: rl.ServiceID,
				name:      name,
				unit:      unit,
				priceIDr:  price,
				estQty:    rl.EstimatedQty,
				estAmount: estAmt,
				notes:     strings.TrimSpace(rl.Notes),
			})
		}

		loadUnits := ComputeLoadUnits(in.BagCount, extraBulk)

		// 5. Lock pickup slot row (SELECT ... FOR UPDATE) to guarantee zero oversell under concurrency (T01).
		var slotBranchID uuid.UUID
		var slotType string
		var startsAt, cutoffAt time.Time
		var maxStops, maxUnits, resStops, resUnits int
		var closed bool
		err := tx.QueryRow(ctx, `
			SELECT branch_id, slot_type, starts_at, cutoff_at, max_stops, max_units, reserved_stops, reserved_units, closed
			FROM slots
			WHERE id = $1
			FOR UPDATE
		`, in.PickupSlotID).Scan(&slotBranchID, &slotType, &startsAt, &cutoffAt, &maxStops, &maxUnits, &resStops, &resUnits, &closed)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("SLOT_NOT_FOUND", "Slot jemput tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if slotBranchID != branchID || (slotType != "pickup" && slotType != "both") {
			return httpapi.Unprocessable("SLOT_BRANCH_MISMATCH", "Slot tidak sesuai dengan cabang cakupan alamat Anda.", nil)
		}
		if closed || !now.Before(cutoffAt) {
			return httpapi.Conflict("SLOT_CLOSED", "Slot penjemputan sudah ditutup atau melewati batas cutoff.", nil)
		}
		if resStops+1 > maxStops || resUnits+loadUnits > maxUnits {
			return httpapi.Conflict("SLOT_CAPACITY_EXCEEDED", "Slot ini sudah penuh. Pilih jadwal lain.", nil)
		}

		if _, err := tx.Exec(ctx, `
			UPDATE slots
			SET reserved_stops = reserved_stops + 1, reserved_units = reserved_units + $2, version = version + 1
			WHERE id = $1
		`, in.PickupSlotID, loadUnits); err != nil {
			return err
		}

		// 6. Insert order, reservation, snapshots, containers, and initial timeline event.
		orderID := uuid.Must(uuid.NewV7())
		createdID = orderID
		publicNum := FormatPublicOrderNumber(now, orderID)
		etaAt := startsAt.Add(time.Duration(maxDurHours) * time.Hour)

		var promoCode *string
		if in.PromoCode != nil && strings.TrimSpace(*in.PromoCode) != "" {
			c := strings.ToUpper(strings.TrimSpace(*in.PromoCode))
			promoCode = &c
		}

		if _, err := tx.Exec(ctx, `
			INSERT INTO orders (
				id, public_number, customer_id, branch_id, coverage_version_id, policy_version_id,
				lifecycle, pricing_status, payment_status, handover_status, custody_holder,
				pickup_handover_mode, return_method, pickup_slot_id, pickup_at, eta_at,
				bag_count, customer_note, promo_code, repeat_frequency
			) VALUES (
				$1, $2, $3, $4, $5, $6,
				'confirmed', 'estimated', 'unpaid', 'not_ready', 'customer',
				$7, $8, $9, $10, $11,
				$12, $13, $14, $15
			)
		`, orderID, publicNum, principal.User.ID, branchID, coverageVersionID, in.AcceptedPolicyVersionID,
			in.PickupHandoverMode, in.ReturnMethod, in.PickupSlotID, startsAt, etaAt,
			in.BagCount, strings.TrimSpace(in.CustomerNote), promoCode, in.RepeatFrequency); err != nil {
			return err
		}

		resID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO slot_reservations (id, slot_id, order_id, purpose, stops, units, status)
			VALUES ($1, $2, $3, 'pickup', 1, $4, 'active')
		`, resID, in.PickupSlotID, orderID, loadUnits); err != nil {
			return err
		}

		snapID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO order_address_snapshots (
				id, order_id, purpose, source_address_id, label, kind, address_line,
				street, building, unit, floor, landmark_note, recipient_name, recipient_phone,
				lat, lng, location, instructions, handover_photo_media_id
			) VALUES (
				$1, $2, 'pickup', $3, $4, $5, $6,
				$7, $8, $9, $10, $11, $12, $13,
				$14, $15, ST_SetSRID(ST_MakePoint($15, $14), 4326)::geography, $16, $17
			)
		`, snapID, orderID, pickupAddr.ID, pickupAddr.Label, pickupAddr.Kind, pickupAddr.AddressLine,
			pickupAddr.Street, pickupAddr.Building, pickupAddr.Unit, pickupAddr.Floor, pickupAddr.LandmarkNote,
			pickupAddr.RecipientName, pickupAddr.RecipientPhone, pickupAddr.Location.Lat, pickupAddr.Location.Lng,
			strings.TrimSpace(in.CustomerNote), in.HandoverPhotoMediaID); err != nil {
			return err
		}

		for _, sl := range snapped {
			lineID := uuid.Must(uuid.NewV7())
			if _, err := tx.Exec(ctx, `
				INSERT INTO order_requested_lines (
					id, order_id, service_id, service_name_snapshot, unit_snapshot,
					unit_price_snapshot_idr, estimated_qty, estimated_amount_idr, notes
				) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			`, lineID, orderID, sl.serviceID, sl.name, sl.unit, sl.priceIDr, sl.estQty, sl.estAmount, sl.notes); err != nil {
				return err
			}
		}

		for seq := 1; seq <= in.BagCount; seq++ {
			cid := uuid.Must(uuid.NewV7())
			code := fmt.Sprintf("%s-B%02d", publicNum, seq)
			if _, err := tx.Exec(ctx, `
				INSERT INTO order_containers (id, order_id, branch_id, kind, sequence_no, code)
				VALUES ($1, $2, $3, 'bag', $4, $5)
			`, cid, orderID, branchID, seq, code); err != nil {
				return err
			}
		}

		evPayload, _ := json.Marshal(map[string]any{"publicNumber": publicNum, "bagCount": in.BagCount, "pickupSlotId": in.PickupSlotID})
		if _, err := tx.Exec(ctx, `
			INSERT INTO order_events (order_id, branch_id, event_type, customer_visible, actor_id, actor_side, payload)
			VALUES ($1, $2, 'OrderConfirmed', true, $3, 'customer', $4::jsonb)
		`, orderID, branchID, principal.User.ID, string(evPayload)); err != nil {
			return err
		}

		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &principal.User.ID, principal.User.Name, &branchID, "", "order.create", "order", orderID.String(), "", nil, map[string]any{"publicNumber": publicNum, "branchId": branchID, "slotId": in.PickupSlotID})
	})
	if err != nil {
		return OrderDetail{}, err
	}
	return s.GetCustomerOrder(ctx, principal.User.ID, createdID)
}

// ReschedulePickup atomically locks old & new slots in deterministic UUID order (deadlock-free),
// validates cutoff & capacity, releases the old reservation, and reserves the new slot.
func (s *Service) ReschedulePickup(ctx context.Context, actorUserID uuid.UUID, actorName, actorSide string, orderID, newSlotID uuid.UUID, expectedVersion int, reason string) (OrderDetail, error) {
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var o OrderSummary
		var oldSlotID uuid.UUID
		err := tx.QueryRow(ctx, `
			SELECT id, public_number, branch_id, customer_id, lifecycle, pricing_status, payment_status,
			       handover_status, custody_holder, return_method, bag_count, pickup_at, version, pickup_slot_id
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(
			&o.ID, &o.PublicNumber, &o.BranchID, &o.CustomerID, &o.Lifecycle, &o.PricingStatus, &o.PaymentStatus,
			&o.HandoverStatus, &o.CustodyHolder, &o.ReturnMethod, &o.BagCount, &o.PickupAt, &o.Version, &oldSlotID,
		)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if actorSide == "customer" && o.CustomerID != actorUserID {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if o.Version != expectedVersion {
			v := o.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah. Muat ulang terlebih dahulu.", &v)
		}
		if o.Lifecycle != "confirmed" || o.CustodyHolder != "customer" {
			return httpapi.Conflict("RESCHEDULE_NOT_ALLOWED", "Penjemputan sudah berjalan sehingga jadwal tidak dapat diubah.", nil)
		}
		if oldSlotID == newSlotID {
			return httpapi.Unprocessable("SAME_SLOT", "Pilih slot jadwal baru yang berbeda.", nil)
		}

		// Lock both slots in deterministic UUID string order to prevent deadlocks (Blueprint §11.6).
		firstID, secondID := oldSlotID, newSlotID
		if secondID.String() < firstID.String() {
			firstID, secondID = secondID, firstID
		}
		if _, err := tx.Exec(ctx, `SELECT id FROM slots WHERE id IN ($1, $2) ORDER BY id FOR UPDATE`, firstID, secondID); err != nil {
			return err
		}

		var resID uuid.UUID
		var units int
		err = tx.QueryRow(ctx, `
			SELECT id, units FROM slot_reservations
			WHERE order_id = $1 AND purpose = 'pickup' AND status = 'active'
			FOR UPDATE
		`, orderID).Scan(&resID, &units)
		if errors.Is(err, pgx.ErrNoRows) {
			units = o.BagCount
		} else if err != nil {
			return err
		}

		var newBranchID uuid.UUID
		var newStartsAt, newCutoffAt time.Time
		var maxStops, maxUnits, resStops, resUnits int
		var closed bool
		err = tx.QueryRow(ctx, `
			SELECT branch_id, starts_at, cutoff_at, max_stops, max_units, reserved_stops, reserved_units, closed
			FROM slots WHERE id = $1
		`, newSlotID).Scan(&newBranchID, &newStartsAt, &newCutoffAt, &maxStops, &maxUnits, &resStops, &resUnits, &closed)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("SLOT_NOT_FOUND", "Slot tujuan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if newBranchID != o.BranchID {
			return httpapi.Unprocessable("SLOT_BRANCH_MISMATCH", "Slot tujuan harus pada cabang yang sama.", nil)
		}
		if closed || !now.Before(newCutoffAt) {
			return httpapi.Conflict("SLOT_CLOSED", "Slot tujuan sudah ditutup atau melewati cutoff.", nil)
		}
		if resStops+1 > maxStops || resUnits+units > maxUnits {
			return httpapi.Conflict("SLOT_CAPACITY_EXCEEDED", "Slot tujuan sudah penuh.", nil)
		}

		if resID != uuid.Nil {
			if _, err := tx.Exec(ctx, `
				UPDATE slot_reservations SET status = 'released', released_reason = 'rescheduled', released_by = $2, released_at = $3
				WHERE id = $1
			`, resID, actorUserID, now); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `
				UPDATE slots SET reserved_stops = GREATEST(0, reserved_stops - 1), reserved_units = GREATEST(0, reserved_units - $2), version = version + 1
				WHERE id = $1
			`, oldSlotID, units); err != nil {
				return err
			}
		}

		if _, err := tx.Exec(ctx, `
			UPDATE slots SET reserved_stops = reserved_stops + 1, reserved_units = reserved_units + $2, version = version + 1
			WHERE id = $1
		`, newSlotID, units); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			INSERT INTO slot_reservations (id, slot_id, order_id, purpose, stops, units, status)
			VALUES ($1, $2, $3, 'pickup', 1, $4, 'active')
		`, uuid.Must(uuid.NewV7()), newSlotID, orderID, units); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE orders SET pickup_slot_id = $2, pickup_at = $3, version = version + 1
			WHERE id = $1 AND version = $4
		`, orderID, newSlotID, newStartsAt, expectedVersion); err != nil {
			return err
		}

		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actorUserID, actorName, &o.BranchID, "", "order.pickup.reschedule", "order", orderID.String(), reason, map[string]any{"slotId": oldSlotID}, map[string]any{"slotId": newSlotID})
	})
	if err != nil {
		return OrderDetail{}, err
	}
	return s.loadOrderDetail(ctx, orderID)
}

// StaffReschedulePickup enforces branch-scoped scheduling.pickup permission before delegating to ReschedulePickup.
func (s *Service) StaffReschedulePickup(ctx context.Context, actor identity.EffectiveAccess, orderID, newSlotID uuid.UUID, expectedVersion int, reason string) (OrderDetail, error) {
	var branchID uuid.UUID
	err := s.pool.QueryRow(ctx, `SELECT branch_id FROM orders WHERE id = $1`, orderID).Scan(&branchID)
	if errors.Is(err, pgx.ErrNoRows) {
		return OrderDetail{}, httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
	}
	if err != nil {
		return OrderDetail{}, err
	}
	if err := s.catalog.Require(actor, "scheduling.pickup", &branchID); err != nil {
		return OrderDetail{}, err
	}
	return s.ReschedulePickup(ctx, actor.User.ID, actor.User.Name, "staff", orderID, newSlotID, expectedVersion, reason)
}

// UpdateHandoverPreference allows customers to switch between delivery and branch self-pickup where permitted.
// BR12: Switching to delivery NEVER restores lost delivery entitlement (delivery_eligibility_lost = true).
func (s *Service) UpdateHandoverPreference(ctx context.Context, principal identity.Principal, orderID uuid.UUID, returnMethod string, deliveryAddressID *uuid.UUID, expectedVersion int) (OrderDetail, error) {
	if returnMethod != "delivery" && returnMethod != "branch" {
		return OrderDetail{}, httpapi.Unprocessable("INVALID_RETURN_METHOD", "Metode pengembalian harus delivery atau branch.", nil)
	}
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var lifecycle, paymentStatus, handoverStatus, currentMethod string
		var deliveryLost bool
		var readyAt *time.Time
		var version int
		err := tx.QueryRow(ctx, `
			SELECT branch_id, lifecycle, payment_status, handover_status, return_method,
			       delivery_eligibility_lost, ready_at, version
			FROM orders WHERE id = $1 AND customer_id = $2 FOR UPDATE
		`, orderID, principal.User.ID).Scan(&branchID, &lifecycle, &paymentStatus, &handoverStatus, &currentMethod, &deliveryLost, &readyAt, &version)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if version != expectedVersion {
			v := version
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &v)
		}
		if lifecycle == "completed" || lifecycle == "cancelled" || handoverStatus == "scheduled" || handoverStatus == "out_for_delivery" || handoverStatus == "handed_over" {
			return httpapi.Conflict("HANDOVER_LOCKED", "Metode pengembalian tidak dapat diubah pada tahap ini.", nil)
		}
		if returnMethod == "delivery" && deliveryLost {
			return httpapi.Unprocessable("DELIVERY_ELIGIBILITY_LOST", "Hak layanan antar sudah gugur (lewat 24 jam sejak siap). Cucian harus diambil di cabang.", nil)
		}

		// Optional delivery address update (must belong to customer)
		if returnMethod == "delivery" && deliveryAddressID != nil {
			var addrExists bool
			if err := tx.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM customer_addresses WHERE id = $1 AND customer_id = $2 AND archived_at IS NULL)`, *deliveryAddressID, principal.User.ID).Scan(&addrExists); err != nil {
				return err
			}
			if !addrExists {
				return httpapi.Unprocessable("ADDRESS_NOT_FOUND", "Alamat pengantaran tidak ditemukan.", nil)
			}
		}

		var nextDeadline *time.Time
		nextHandover := handoverStatus
		if returnMethod == "branch" {
			// Clear delivery_payment_deadline to satisfy DB CHECK orders_branch_no_delivery_deadline.
			nextDeadline = nil
			if readyAt != nil && paymentStatus == "paid" {
				nextHandover = "ready_for_branch_pickup"
			}
		} else {
			if readyAt != nil {
				d := readyAt.Add(24 * time.Hour)
				nextDeadline = &d
				if paymentStatus == "paid" {
					nextHandover = "ready_for_delivery"
				}
			}
		}

		if _, err := tx.Exec(ctx, `
			UPDATE orders
			SET return_method = $2, delivery_payment_deadline = $3, handover_status = $4, version = version + 1
			WHERE id = $1 AND version = $5
		`, orderID, returnMethod, nextDeadline, nextHandover, expectedVersion); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &principal.User.ID, principal.User.Name, &branchID, "", "order.handover_preference.update", "order", orderID.String(), "", map[string]any{"returnMethod": currentMethod}, map[string]any{"returnMethod": returnMethod})
	})
	if err != nil {
		return OrderDetail{}, err
	}
	return s.GetCustomerOrder(ctx, principal.User.ID, orderID)
}

func (s *Service) CancelByCustomer(ctx context.Context, principal identity.Principal, orderID uuid.UUID, expectedVersion int, reason string) (OrderDetail, error) {
	if strings.TrimSpace(reason) == "" {
		return OrderDetail{}, httpapi.Unprocessable("REASON_REQUIRED", "Alasan pembatalan wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var o OrderSummary
		var pickupSlotID *uuid.UUID
		err := tx.QueryRow(ctx, `
			SELECT id, public_number, branch_id, customer_id, lifecycle, pricing_status, payment_status,
			       handover_status, custody_holder, return_method, bag_count, pickup_at, version, pickup_slot_id
			FROM orders WHERE id = $1 AND customer_id = $2 FOR UPDATE
		`, orderID, principal.User.ID).Scan(
			&o.ID, &o.PublicNumber, &o.BranchID, &o.CustomerID, &o.Lifecycle, &o.PricingStatus, &o.PaymentStatus,
			&o.HandoverStatus, &o.CustodyHolder, &o.ReturnMethod, &o.BagCount, &o.PickupAt, &o.Version, &pickupSlotID,
		)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if o.Version != expectedVersion {
			v := o.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &v)
		}

		var lockedBatches int
		if err := tx.QueryRow(ctx, `
			SELECT count(*) FROM route_stops rs
			JOIN route_batches rb ON rb.id = rs.batch_id
			WHERE rs.order_id = $1 AND rs.state IN ('scheduled', 'assigned', 'en_route')
			  AND rb.state IN ('locked', 'departed')
		`, orderID).Scan(&lockedBatches); err != nil {
			return err
		}
		allowed, msg, _ := CheckCustomerCancellationEligibility(o, lockedBatches > 0, now)
		if !allowed {
			return httpapi.Unprocessable("CANCELLATION_NOT_ALLOWED", msg, nil)
		}

		if err := s.releaseActiveReservations(ctx, tx, orderID, principal.User.ID, "customer_cancelled", now); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			UPDATE orders
			SET lifecycle = 'cancelled', cancelled_at = $2, cancelled_by = $3,
			    cancelled_by_side = 'customer', cancel_reason = $4, version = version + 1
			WHERE id = $1 AND version = $5
		`, orderID, now, principal.User.ID, strings.TrimSpace(reason), expectedVersion); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &principal.User.ID, principal.User.Name, &o.BranchID, "", "order.cancel.customer", "order", orderID.String(), reason, o, map[string]any{"lifecycle": "cancelled"})
	})
	if err != nil {
		return OrderDetail{}, err
	}
	return s.GetCustomerOrder(ctx, principal.User.ID, orderID)
}

func (s *Service) CancelByStaff(ctx context.Context, actor identity.EffectiveAccess, orderID uuid.UUID, expectedVersion int, reason string) (OrderDetail, error) {
	if strings.TrimSpace(reason) == "" {
		return OrderDetail{}, httpapi.Unprocessable("REASON_REQUIRED", "Alasan pembatalan wajib diisi.", nil)
	}
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var o OrderSummary
		err := tx.QueryRow(ctx, `
			SELECT id, public_number, branch_id, customer_id, lifecycle, pricing_status, payment_status,
			       handover_status, custody_holder, return_method, bag_count, pickup_at, version
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(
			&o.ID, &o.PublicNumber, &o.BranchID, &o.CustomerID, &o.Lifecycle, &o.PricingStatus, &o.PaymentStatus,
			&o.HandoverStatus, &o.CustodyHolder, &o.ReturnMethod, &o.BagCount, &o.PickupAt, &o.Version,
		)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "orders.cancel", &o.BranchID); err != nil {
			return err
		}
		if o.Version != expectedVersion {
			v := o.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &v)
		}
		if o.Lifecycle == "completed" || o.Lifecycle == "cancelled" {
			return httpapi.Conflict("ORDER_TERMINAL", "Pesanan sudah berada pada status akhir.", nil)
		}

		if err := s.releaseActiveReservations(ctx, tx, orderID, actor.User.ID, "staff_cancelled", now); err != nil {
			return err
		}

		// BR21 / T11: Cancelling after pickup custody never erases the obligation to return physical laundry.
		nextHandover := o.HandoverStatus
		var nextDisp *string
		if o.CustodyHolder == "courier" || o.CustodyHolder == "branch" {
			nextHandover = "return_required"
			d := "return_pending"
			nextDisp = &d
		}

		if _, err := tx.Exec(ctx, `
			UPDATE orders
			SET lifecycle = 'cancelled', handover_status = $2, return_disposition = $3,
			    cancelled_at = $4, cancelled_by = $5, cancelled_by_side = 'staff',
			    cancel_reason = $6, version = version + 1
			WHERE id = $1 AND version = $7
		`, orderID, nextHandover, nextDisp, now, actor.User.ID, strings.TrimSpace(reason), expectedVersion); err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &o.BranchID, "orders.cancel", "order.cancel.staff", "order", orderID.String(), reason, o, map[string]any{"lifecycle": "cancelled", "handoverStatus": nextHandover})
	})
	if err != nil {
		return OrderDetail{}, err
	}
	return s.loadOrderDetail(ctx, orderID)
}

func (s *Service) releaseActiveReservations(ctx context.Context, tx pgx.Tx, orderID, actorID uuid.UUID, reason string, now time.Time) error {
	rows, err := tx.Query(ctx, `
		SELECT id, slot_id, stops, units FROM slot_reservations
		WHERE order_id = $1 AND status = 'active' FOR UPDATE
	`, orderID)
	if err != nil {
		return err
	}
	type rel struct {
		id, slotID   uuid.UUID
		stops, units int
	}
	var toRelease []rel
	for rows.Next() {
		var r rel
		if err := rows.Scan(&r.id, &r.slotID, &r.stops, &r.units); err != nil {
			rows.Close()
			return err
		}
		toRelease = append(toRelease, r)
	}
	rows.Close()
	for _, r := range toRelease {
		if _, err := tx.Exec(ctx, `
			UPDATE slot_reservations SET status = 'released', released_reason = $2, released_by = $3, released_at = $4
			WHERE id = $1
		`, r.id, reason, actorID, now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `
			UPDATE slots SET reserved_stops = GREATEST(0, reserved_stops - $2), reserved_units = GREATEST(0, reserved_units - $3), version = version + 1
			WHERE id = $1
		`, r.slotID, r.stops, r.units); err != nil {
			return err
		}
	}
	return nil
}

func (s *Service) ListCustomerOrders(ctx context.Context, customerID uuid.UUID, limit int) ([]OrderSummary, error) {
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	rows, err := s.pool.Query(ctx, `
		SELECT id, public_number, branch_id, customer_id, lifecycle, pricing_status, payment_status,
		       handover_status, custody_holder, return_method, bag_count, package_count, storage_location,
		       pickup_at, eta_at, ready_at, delivery_payment_deadline, delivery_eligibility_lost,
		       paid_at, handed_over_at, version, created_at
		FROM orders
		WHERE customer_id = $1
		ORDER BY created_at DESC
		LIMIT $2
	`, customerID, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []OrderSummary{}
	for rows.Next() {
		o, err := scanOrderSummary(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, o)
	}
	return out, rows.Err()
}

func (s *Service) ListStaffOrders(ctx context.Context, actor identity.EffectiveAccess, branchFilter *uuid.UUID, limit int) ([]OrderSummary, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "orders.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin orders.read diperlukan.")
	}
	if branchFilter != nil {
		if err := s.catalog.Require(actor, "orders.read", branchFilter); err != nil {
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
			SELECT id, public_number, branch_id, customer_id, lifecycle, pricing_status, payment_status,
			       handover_status, custody_holder, return_method, bag_count, package_count, storage_location,
			       pickup_at, eta_at, ready_at, delivery_payment_deadline, delivery_eligibility_lost,
			       paid_at, handed_over_at, version, created_at
			FROM orders ORDER BY created_at DESC LIMIT $1
		`, limit)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT id, public_number, branch_id, customer_id, lifecycle, pricing_status, payment_status,
			       handover_status, custody_holder, return_method, bag_count, package_count, storage_location,
			       pickup_at, eta_at, ready_at, delivery_payment_deadline, delivery_eligibility_lost,
			       paid_at, handed_over_at, version, created_at
			FROM orders WHERE branch_id = ANY($1) ORDER BY created_at DESC LIMIT $2
		`, branches, limit)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []OrderSummary{}
	for rows.Next() {
		o, err := scanOrderSummary(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, o)
	}
	return out, rows.Err()
}

func (s *Service) GetCustomerOrder(ctx context.Context, customerID, orderID uuid.UUID) (OrderDetail, error) {
	d, err := s.loadOrderDetail(ctx, orderID)
	if err != nil {
		return OrderDetail{}, err
	}
	if d.CustomerID != customerID {
		return OrderDetail{}, httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
	}
	return d, nil
}

func (s *Service) GetStaffOrder(ctx context.Context, actor identity.EffectiveAccess, orderID uuid.UUID) (OrderDetail, error) {
	d, err := s.loadOrderDetail(ctx, orderID)
	if err != nil {
		return OrderDetail{}, err
	}
	if err := s.catalog.Require(actor, "orders.read", &d.BranchID); err != nil {
		return OrderDetail{}, err
	}
	return d, nil
}

func (s *Service) loadOrderDetail(ctx context.Context, orderID uuid.UUID) (OrderDetail, error) {
	o, err := scanOrderSummary(s.pool.QueryRow(ctx, `
		SELECT id, public_number, branch_id, customer_id, lifecycle, pricing_status, payment_status,
		       handover_status, custody_holder, return_method, bag_count, package_count, storage_location,
		       pickup_at, eta_at, ready_at, delivery_payment_deadline, delivery_eligibility_lost,
		       paid_at, handed_over_at, version, created_at
		FROM orders WHERE id = $1
	`, orderID))
	if errors.Is(err, pgx.ErrNoRows) {
		return OrderDetail{}, httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
	}
	if err != nil {
		return OrderDetail{}, err
	}

	canCancel, _, deadline := CheckCustomerCancellationEligibility(o, false, s.clk.Now())
	detail := OrderDetail{
		OrderSummary:         o,
		RequestedLines:       []catalog.PriceLine{},
		Containers:           []OrderContainer{},
		Events:               []OrderEvent{},
		CanSelfCancel:        canCancel,
		CancellationDeadline: &deadline,
	}

	lRows, err := s.pool.Query(ctx, `
		SELECT service_name_snapshot, coalesce(estimated_qty::double precision, 1), unit_snapshot, unit_price_snapshot_idr
		FROM order_requested_lines WHERE order_id = $1 ORDER BY created_at
	`, orderID)
	if err == nil {
		defer lRows.Close()
		for lRows.Next() {
			var pl catalog.PriceLine
			if err := lRows.Scan(&pl.Label, &pl.Qty, &pl.Unit, &pl.Price); err == nil {
				detail.RequestedLines = append(detail.RequestedLines, pl)
			}
		}
	}

	cRows, err := s.pool.Query(ctx, `
		SELECT id, order_id, kind, sequence_no, code
		FROM order_containers WHERE order_id = $1 ORDER BY kind, sequence_no
	`, orderID)
	if err == nil {
		defer cRows.Close()
		for cRows.Next() {
			var c OrderContainer
			if err := cRows.Scan(&c.ID, &c.OrderID, &c.Kind, &c.SequenceNo, &c.Code); err == nil {
				c.QRPayload = fmt.Sprintf("laundrymoe://container/%s", c.Code)
				detail.Containers = append(detail.Containers, c)
			}
		}
	}
	return detail, nil
}

func scanOrderSummary(row pgx.Row) (OrderSummary, error) {
	var o OrderSummary
	err := row.Scan(
		&o.ID, &o.PublicNumber, &o.BranchID, &o.CustomerID, &o.Lifecycle, &o.PricingStatus, &o.PaymentStatus,
		&o.HandoverStatus, &o.CustodyHolder, &o.ReturnMethod, &o.BagCount, &o.PackageCount, &o.StorageLocation,
		&o.PickupAt, &o.EtaAt, &o.ReadyAt, &o.DeliveryPaymentDeadline, &o.DeliveryEligibilityLost,
		&o.PaidAt, &o.HandedOverAt, &o.Version, &o.CreatedAt,
	)
	if err != nil {
		return OrderSummary{}, err
	}
	o.CustomerPhase = ProjectCustomerPhase(o)
	return o, nil
}
