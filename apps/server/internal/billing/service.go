package billing

import (
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/media"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/config"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

const DeliveryDeadlineHours = 24

// Contract shapes matching docs/api/payments.openapi.json 1:1.
type PriceLine struct {
	Label string  `json:"label"`
	Qty   float64 `json:"qty"`
	Unit  string  `json:"unit"`
	Price int64   `json:"price"`
}

type Invoice struct {
	ID       string      `json:"id"`
	Number   string      `json:"number"`
	IssuedAt time.Time   `json:"issuedAt"`
	Currency string      `json:"currency"`
	Lines    []PriceLine `json:"lines"`
	Subtotal int64       `json:"subtotal"`
	Discount int64       `json:"discount"`
	Total    int64       `json:"total"`
}

type Checkout struct {
	ID        string    `json:"id"`
	InvoiceID string    `json:"invoiceId"`
	Status    string    `json:"status"`
	URL       *string   `json:"url,omitempty"`
	ExpiresAt time.Time `json:"expiresAt"`
}

type PaymentSnapshot struct {
	OrderID                 string     `json:"orderId"`
	InvoiceID               string     `json:"invoiceId"`
	Payment                 string     `json:"payment"`
	Source                  string     `json:"source"`
	PaidAt                  *time.Time `json:"paidAt,omitempty"`
	Amount                  *int64     `json:"amount,omitempty"`
	Reference               *string    `json:"reference,omitempty"`
	Method                  *string    `json:"method,omitempty"`
	Checkout                *Checkout  `json:"checkout,omitempty"`
	ReadyAt                 *time.Time `json:"readyAt,omitempty"`
	DeliveryPaymentDeadline *time.Time `json:"deliveryPaymentDeadline,omitempty"`
	DeliveryEligibilityLost bool       `json:"deliveryEligibilityLost"`
	ServerTime              time.Time  `json:"serverTime"`
}

type BillingSnapshot struct {
	OrderID                 string     `json:"orderId"`
	Stage                   int        `json:"stage"`
	Pricing                 string     `json:"pricing"`
	Invoice                 Invoice    `json:"invoice"`
	Payment                 string     `json:"payment"`
	ReadyAt                 *time.Time `json:"readyAt,omitempty"`
	DeliveryPaymentDeadline *time.Time `json:"deliveryPaymentDeadline,omitempty"`
}

type InspectionRequest struct {
	Bags            int    `json:"bags"`
	Condition       string `json:"condition"`
	EvidenceID      string `json:"evidenceId"`
	ExpectedVersion *int   `json:"expectedVersion"`
	Quantities      []struct {
		ServiceID string  `json:"serviceId"`
		Quantity  float64 `json:"quantity"`
	} `json:"quantities"`
}

type DokuNotification struct {
	Transaction struct {
		Status            string     `json:"status"`
		Date              *time.Time `json:"date"`
		OriginalRequestID string     `json:"original_request_id"`
		Channel           string     `json:"channel"`
	} `json:"transaction"`
	Order struct {
		InvoiceNumber string `json:"invoice_number"`
		Amount        int64  `json:"amount"`
	} `json:"order"`
}

type ReconciliationCase struct {
	ID                uuid.UUID  `json:"id"`
	BranchID          uuid.UUID  `json:"branchId"`
	InvoiceID         *uuid.UUID `json:"invoiceId"`
	Source            string     `json:"source"`
	ExpectedAmountIDr int64      `json:"expectedAmountIdr"`
	ObservedAmountIDr int64      `json:"observedAmountIdr"`
	State             string     `json:"state"`
	ResolutionNote    *string    `json:"resolutionNote"`
	CreatedAt         time.Time  `json:"createdAt"`
	ResolvedAt        *time.Time `json:"resolvedAt"`
}

type Service struct {
	pool     *pgxpool.Pool
	provider PaymentProvider
	idStore  *identity.Store
	catalog  *identity.CatalogIndex
	clk      clock.Clock
	cfg      config.Config
}

func NewService(pool *pgxpool.Pool, provider PaymentProvider, idCat *identity.CatalogIndex, clk clock.Clock, cfg config.Config) *Service {
	return &Service{
		pool:     pool,
		provider: provider,
		idStore:  identity.NewStore(pool),
		catalog:  idCat,
		clk:      clk,
		cfg:      cfg,
	}
}

// FinalizeInspection records actual inspected weights/counts, issues the final immutable invoice,
// and opens queued production jobs for every service line in one atomic transaction (PAYMENTS.md).
func (s *Service) FinalizeInspection(ctx context.Context, actor identity.EffectiveAccess, orderID uuid.UUID, in InspectionRequest) (BillingSnapshot, error) {
	if in.Bags < 1 || len(in.Quantities) == 0 || strings.TrimSpace(in.Condition) == "" || strings.TrimSpace(in.EvidenceID) == "" {
		return BillingSnapshot{}, httpapi.Unprocessable("INVALID_INSPECTION", "Jumlah kantong, kuantitas aktual, kondisi, dan bukti inspeksi wajib diisi.", nil)
	}

	now := s.clk.Now()
	var out BillingSnapshot

	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var publicNum, lifecycle, pricingStatus, paymentStatus, custody, returnMethod string
		var version int
		var promoSnapshot []byte
		err := tx.QueryRow(ctx, `
			SELECT branch_id, public_number, lifecycle, pricing_status, payment_status,
			       custody_holder, return_method, version, promo_snapshot
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&branchID, &publicNum, &lifecycle, &pricingStatus, &paymentStatus, &custody, &returnMethod, &version, &promoSnapshot)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "inspection.finalize", &branchID); err != nil {
			return err
		}
		if in.ExpectedVersion != nil && version != *in.ExpectedVersion {
			return httpapi.Conflict("VERSION_CONFLICT", "Pesanan telah berubah.", &version)
		}
		if lifecycle == "cancelled" || lifecycle == "completed" {
			return httpapi.Conflict("ORDER_TERMINAL", "Pesanan sudah berada pada status akhir.", nil)
		}
		if pricingStatus == "finalized" {
			return httpapi.Conflict("ALREADY_FINALIZED", "Inspeksi dan invoice pesanan ini sudah diterbitkan.", nil)
		}
		if custody != "branch" {
			return httpapi.Conflict("NOT_AT_BRANCH", "Kantong harus diterima di cabang sebelum inspeksi difinalisasi.", nil)
		}

		// Block finalization if an unresolved bag discrepancy exists (workflow.ts).
		var openDisc int
		if err := tx.QueryRow(ctx, `SELECT count(*) FROM order_bag_discrepancies WHERE order_id = $1 AND status = 'open'`, orderID).Scan(&openDisc); err != nil {
			return err
		}
		if openDisc > 0 {
			return httpapi.Conflict("OPEN_BAG_DISCREPANCY", "Selesaikan selisih kantong melalui Admin sebelum inspeksi diterbitkan.", nil)
		}

		// If evidenceId is a media UUID, ensure upload completed (T10).
		var evidenceMediaID *uuid.UUID
		if parsedMedia, err := uuid.Parse(in.EvidenceID); err == nil {
			if err := media.RequireAvailable(ctx, tx, parsedMedia, "inspection_proof"); err != nil {
				return err
			}
			evidenceMediaID = &parsedMedia
		}

		var lines []PriceLine
		var subtotal int64
		var maxPickupFee int64

		for idx, q := range in.Quantities {
			if q.Quantity <= 0 {
				return httpapi.Unprocessable("INVALID_QUANTITY", "Kuantitas aktual harus lebih dari 0.", nil)
			}
			svcID, err := uuid.Parse(q.ServiceID)
			if err != nil {
				return httpapi.Unprocessable("INVALID_SERVICE_ID", "serviceId tidak valid.", nil)
			}

			// Prefer snapped unit price from order_requested_lines (T04); fallback to active branch rate.
			var svcName, unit string
			var unitPrice int64
			err = tx.QueryRow(ctx, `
				SELECT service_name_snapshot, unit_snapshot, unit_price_snapshot_idr
				FROM order_requested_lines WHERE order_id = $1 AND service_id = $2
			`, orderID, svcID).Scan(&svcName, &unit, &unitPrice)
			if errors.Is(err, pgx.ErrNoRows) {
				err = tx.QueryRow(ctx, `
					SELECT s.name, s.unit, r.price_idr
					FROM services s
					JOIN branch_rates r ON r.service_id = s.id AND r.branch_id = $1 AND r.active = true AND r.effective_period @> $2::timestamptz
					WHERE s.id = $3
				`, branchID, now, svcID).Scan(&svcName, &unit, &unitPrice)
			}
			if err != nil {
				return httpapi.Unprocessable("SERVICE_RATE_MISSING", "Tarif layanan tidak ditemukan untuk inspeksi.", nil)
			}

			var fee int64
			_ = tx.QueryRow(ctx, `
				SELECT pickup_fee_idr FROM branch_rates
				WHERE branch_id = $1 AND service_id = $2 AND active = true AND effective_period @> $3::timestamptz
			`, branchID, svcID, now).Scan(&fee)
			if fee > maxPickupFee {
				maxPickupFee = fee
			}

			lineAmt := int64(math.Round(q.Quantity * float64(unitPrice)))
			subtotal += lineAmt

			slID := uuid.Must(uuid.NewV7())
			if _, err := tx.Exec(ctx, `
				INSERT INTO order_service_lines (id, order_id, branch_id, service_id, service_name_snapshot, unit_snapshot, unit_price_snapshot_idr, actual_qty, line_amount_idr)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			`, slID, orderID, branchID, svcID, svcName, unit, unitPrice, q.Quantity, lineAmt); err != nil {
				return err
			}

			// Open queued production job per actual service line (no customer approval gate).
			jobID := uuid.Must(uuid.NewV7())
			if _, err := tx.Exec(ctx, `
				INSERT INTO laundry_jobs (id, order_id, branch_id, service_line_id, service_id, status, rework_count)
				VALUES ($1, $2, $3, $4, $5, 'queued', 0)
			`, jobID, orderID, branchID, slID, svcID); err != nil {
				return err
			}

			lines = append(lines, PriceLine{Label: svcName, Qty: q.Quantity, Unit: unit, Price: unitPrice})
			_ = idx
		}

		if maxPickupFee > 0 {
			feeLabel := "Biaya jemput-antar"
			if returnMethod == "branch" {
				feeLabel = "Biaya jemput"
			}
			subtotal += maxPickupFee
			lines = append(lines, PriceLine{Label: feeLabel, Qty: 1, Unit: "", Price: maxPickupFee})
		}

		var discount int64
		if len(promoSnapshot) > 0 {
			var snap struct {
				Amount int64 `json:"amount"`
			}
			if json.Unmarshal(promoSnapshot, &snap) == nil && snap.Amount > 0 {
				discount = min(snap.Amount, subtotal)
			}
		}
		total := subtotal - discount

		invID := uuid.Must(uuid.NewV7())
		invNumber := fmt.Sprintf("INV-%s-%04X", now.UTC().Format("060102"), uint16(invID[14])<<8|uint16(invID[15]))
		if _, err := tx.Exec(ctx, `
			INSERT INTO invoices (id, order_id, branch_id, number, version_no, status, currency, subtotal_idr, discount_idr, total_idr, issued_by, issued_at)
			VALUES ($1, $2, $3, $4, 1, 'active', 'IDR', $5, $6, $7, $8, $9)
		`, invID, orderID, branchID, invNumber, subtotal, discount, total, actor.User.ID, now); err != nil {
			return err
		}

		for i, pl := range lines {
			itemType := "service"
			if pl.Unit == "" {
				itemType = "pickup_fee"
			}
			amt := int64(math.Round(pl.Qty * float64(pl.Price)))
			if _, err := tx.Exec(ctx, `
				INSERT INTO invoice_lines (id, invoice_id, item_type, label, qty, unit, unit_price_idr, amount_idr, sort_order)
				VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
			`, uuid.Must(uuid.NewV7()), invID, itemType, pl.Label, pl.Qty, pl.Unit, pl.Price, amt, i+1); err != nil {
				return err
			}
		}

		// Record inspection details on order_intakes
		if _, err := tx.Exec(ctx, `
			UPDATE order_intakes
			SET inspected_by = $2, inspected_at = $3, inspection_condition = $4, inspection_evidence_media_id = $5
			WHERE order_id = $1
		`, orderID, actor.User.ID, now, strings.TrimSpace(in.Condition), evidenceMediaID); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `
			UPDATE orders SET pricing_status = 'finalized', lifecycle = 'in_fulfillment', bag_count = $2, version = version + 1
			WHERE id = $1
		`, orderID, in.Bags); err != nil {
			return err
		}

		evPayload, _ := json.Marshal(map[string]any{"invoiceId": invID, "invoiceNumber": invNumber, "total": total})
		if _, err := tx.Exec(ctx, `
			INSERT INTO order_events (order_id, branch_id, event_type, customer_visible, actor_id, actor_side, payload)
			VALUES ($1, $2, 'PriceVersionIssued', true, $3, 'staff', $4::jsonb)
		`, orderID, branchID, actor.User.ID, string(evPayload)); err != nil {
			return err
		}

		out = BillingSnapshot{
			OrderID: orderID.String(),
			Stage:   5,
			Pricing: "finalized",
			Invoice: Invoice{
				ID:       invID.String(),
				Number:   invNumber,
				IssuedAt: now,
				Currency: "IDR",
				Lines:    lines,
				Subtotal: subtotal,
				Discount: discount,
				Total:    total,
			},
			Payment: paymentStatus,
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "inspection.finalize", "order.inspection.finalize", "order", orderID.String(), "", nil, map[string]any{"invoiceId": invID, "total": total})
	})
	return out, err
}

// MarkOrderReady validates ALL service jobs are QC-packed (T06) and stamps ready_at + 24h deadline ONCE.
func (s *Service) MarkOrderReady(ctx context.Context, actor identity.EffectiveAccess, orderID uuid.UUID) (BillingSnapshot, error) {
	now := s.clk.Now()
	var out BillingSnapshot

	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var pricingStatus, paymentStatus, returnMethod string
		var deliveryLost bool
		var readyAt, deadline *time.Time
		err := tx.QueryRow(ctx, `
			SELECT branch_id, pricing_status, payment_status, return_method,
			       delivery_eligibility_lost, ready_at, delivery_payment_deadline
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&branchID, &pricingStatus, &paymentStatus, &returnMethod, &deliveryLost, &readyAt, &deadline)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "packing.confirm", &branchID); err != nil {
			return err
		}
		if pricingStatus != "finalized" {
			return httpapi.Conflict("NOT_FINALIZED", "Inspeksi dan invoice belum diterbitkan.", nil)
		}

		// T06: Every active job MUST be packed with passed QC.
		var totalJobs, unpackedJobs int
		if err := tx.QueryRow(ctx, `
			SELECT count(*), count(*) FILTER (WHERE status <> 'packed' OR coalesce(last_qc_passed, false) = false)
			FROM laundry_jobs WHERE order_id = $1 AND status <> 'cancelled'
		`, orderID).Scan(&totalJobs, &unpackedJobs); err != nil {
			return err
		}
		if totalJobs == 0 || unpackedJobs > 0 {
			return httpapi.Unprocessable("JOBS_NOT_ALL_PACKED", "Seluruh layanan harus lolos QC dan dikemas sebelum pesanan siap.", nil)
		}

		// Ready clock is set ONCE and immutable on repeat calls (PAYMENTS.md).
		if readyAt == nil {
			r := now
			readyAt = &r
			if returnMethod == "delivery" {
				d := r.Add(DeliveryDeadlineHours * time.Hour)
				deadline = &d
			}
			nextHandover := "ready_unpaid"
			if paymentStatus == "paid" {
				if returnMethod == "delivery" && !deliveryLost {
					nextHandover = "ready_for_delivery"
				} else {
					nextHandover = "ready_for_branch_pickup"
				}
			}
			if _, err := tx.Exec(ctx, `
				UPDATE orders
				SET ready_at = $2, delivery_payment_deadline = $3, handover_status = $4, version = version + 1
				WHERE id = $1
			`, orderID, readyAt, deadline, nextHandover); err != nil {
				return err
			}
			evPayload, _ := json.Marshal(map[string]any{"readyAt": readyAt, "deliveryPaymentDeadline": deadline})
			if _, err := tx.Exec(ctx, `
				INSERT INTO order_events (order_id, branch_id, event_type, customer_visible, actor_id, actor_side, payload)
				VALUES ($1, $2, 'AllLinesPacked', true, $3, 'staff', $4::jsonb)
			`, orderID, branchID, actor.User.ID, string(evPayload)); err != nil {
				return err
			}
		}

		inv, err := s.loadActiveInvoiceTx(ctx, tx, orderID)
		if err != nil {
			return err
		}
		out = BillingSnapshot{
			OrderID:                 orderID.String(),
			Stage:                   6,
			Pricing:                 "finalized",
			Invoice:                 inv,
			Payment:                 paymentStatus,
			ReadyAt:                 readyAt,
			DeliveryPaymentDeadline: deadline,
		}
		return nil
	})
	return out, err
}

func (s *Service) GetInvoice(ctx context.Context, principal identity.Principal, orderID uuid.UUID) (Invoice, error) {
	var customerID, branchID uuid.UUID
	err := s.pool.QueryRow(ctx, `SELECT customer_id, branch_id FROM orders WHERE id = $1`, orderID).Scan(&customerID, &branchID)
	if errors.Is(err, pgx.ErrNoRows) {
		return Invoice{}, httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
	}
	if err != nil {
		return Invoice{}, err
	}
	if principal.Session.Audience == identity.AudienceCustomer {
		if customerID != principal.User.ID {
			return Invoice{}, httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
	} else if principal.Access != nil {
		if err := s.catalog.Require(*principal.Access, "invoices.read", &branchID); err != nil {
			return Invoice{}, err
		}
	}
	return s.loadActiveInvoice(ctx, orderID)
}

// CreateCheckout creates or reuses the single active pending DOKU checkout for an invoice.
// Always uses the server-stored invoice total (never accepts a browser amount) and remains usable after 24h delivery expiry.
func (s *Service) CreateCheckout(ctx context.Context, principal identity.Principal, orderID uuid.UUID) (Checkout, error) {
	now := s.clk.Now()
	var out Checkout

	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var customerID, branchID uuid.UUID
		var paymentStatus string
		err := tx.QueryRow(ctx, `
			SELECT customer_id, branch_id, payment_status FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&customerID, &branchID, &paymentStatus)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if customerID != principal.User.ID {
			return httpapi.Forbidden("ORDER_FORBIDDEN", "Anda tidak berhak membayar pesanan ini.")
		}
		if paymentStatus == "paid" {
			return httpapi.Conflict("ALREADY_PAID", "Tagihan ini sudah lunas.", nil)
		}

		inv, err := s.loadActiveInvoiceTx(ctx, tx, orderID)
		if err != nil {
			return err
		}
		invUUID := uuid.MustParse(inv.ID)

		// Reuse active unexpired pending checkout (one unresolved checkout per invoice).
		var existID uuid.UUID
		var existStatus string
		var existURL *string
		var existExp time.Time
		err = tx.QueryRow(ctx, `
			SELECT id, status, checkout_url, expires_at
			FROM payment_checkouts
			WHERE invoice_id = $1 AND status = 'pending'
			FOR UPDATE
		`, invUUID).Scan(&existID, &existStatus, &existURL, &existExp)
		if err == nil {
			if existExp.After(now) {
				out = Checkout{ID: existID.String(), InvoiceID: inv.ID, Status: existStatus, URL: existURL, ExpiresAt: existExp}
				return nil
			}
			// Expire stale pending checkout so a replacement checkout can be issued.
			if _, err := tx.Exec(ctx, `UPDATE payment_checkouts SET status = 'expired' WHERE id = $1`, existID); err != nil {
				return err
			}
		} else if !errors.Is(err, pgx.ErrNoRows) {
			return err
		}

		var attemptCount int
		_ = tx.QueryRow(ctx, `SELECT count(*) FROM payment_checkouts WHERE invoice_id = $1`, invUUID).Scan(&attemptCount)
		merchantRef := MakeMerchantReference(orderID, attemptCount+1)
		reqID := uuid.Must(uuid.NewV7()).String()
		payloadHash := sha256.Sum256([]byte(fmt.Sprintf("%s:%d:%s", inv.ID, inv.Total, merchantRef)))

		custEmail := "pelanggan@laundrymoe.id"
		if principal.User.Email != nil && *principal.User.Email != "" {
			custEmail = *principal.User.Email
		}

		// Call provider (for demo/sandbox or live DOKU)
		provRes, err := s.provider.CreateCheckout(ctx, ProviderCheckoutRequest{
			MerchantReference: merchantRef,
			RequestID:         reqID,
			AmountIDr:         inv.Total,
			InvoiceNumber:     inv.Number,
			CustomerName:      principal.User.Name,
			CustomerEmail:     custEmail,
			CallbackURL:       fmt.Sprintf("https://%s/orders/%s?paymentOrder=%s", s.cfg.CustomerHost, orderID.String(), orderID.String()),
			ExpiryMinutes:     15,
		})
		if err != nil {
			return &httpapi.AppError{Status: 503, Code: "PAYMENT_PROVIDER_UNAVAILABLE", Message: "Pembayaran online belum tersedia. Coba lagi nanti."}
		}

		checkoutID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO payment_checkouts (
				id, invoice_id, order_id, branch_id, provider, merchant_reference, request_id,
				request_payload_hash, amount_idr, status, checkout_url, expires_at, provider_response, created_by
			) VALUES ($1, $2, $3, $4, 'doku', $5, $6, $7, $8, 'pending', $9, $10, $11::jsonb, $12)
		`, checkoutID, invUUID, orderID, branchID, merchantRef, reqID, payloadHash[:], inv.Total, provRes.CheckoutURL, provRes.ExpiresAt, string(provRes.RawResponse), principal.User.ID); err != nil {
			return err
		}

		if _, err := tx.Exec(ctx, `UPDATE orders SET payment_status = 'pending', version = version + 1 WHERE id = $1 AND payment_status = 'unpaid'`, orderID); err != nil {
			return err
		}

		u := provRes.CheckoutURL
		out = Checkout{
			ID:        checkoutID.String(),
			InvoiceID: inv.ID,
			Status:    "pending",
			URL:       &u,
			ExpiresAt: provRes.ExpiresAt,
		}
		return nil
	})
	return out, err
}

func (s *Service) GetPaymentSnapshot(ctx context.Context, principal identity.Principal, orderID uuid.UUID) (PaymentSnapshot, error) {
	var customerID, branchID uuid.UUID
	var paymentStatus string
	var paidAt, readyAt, deadline *time.Time
	var deliveryLost bool
	err := s.pool.QueryRow(ctx, `
		SELECT customer_id, branch_id, payment_status, paid_at, ready_at, delivery_payment_deadline, delivery_eligibility_lost
		FROM orders WHERE id = $1
	`, orderID).Scan(&customerID, &branchID, &paymentStatus, &paidAt, &readyAt, &deadline, &deliveryLost)
	if errors.Is(err, pgx.ErrNoRows) {
		return PaymentSnapshot{}, httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
	}
	if err != nil {
		return PaymentSnapshot{}, err
	}
	if principal.Session.Audience == identity.AudienceCustomer {
		if customerID != principal.User.ID {
			return PaymentSnapshot{}, httpapi.NotFound("ORDER_NOT_FOUND", "Pesanan tidak ditemukan.")
		}
	} else if principal.Access != nil {
		if err := s.catalog.Require(*principal.Access, "payments.read", &branchID); err != nil {
			return PaymentSnapshot{}, err
		}
	}

	inv, err := s.loadActiveInvoice(ctx, orderID)
	if err != nil {
		return PaymentSnapshot{}, err
	}
	now := s.clk.Now()
	if !deliveryLost && paymentStatus != "paid" && deadline != nil && !now.Before(*deadline) {
		deliveryLost = true
	}

	snap := PaymentSnapshot{
		OrderID:                 orderID.String(),
		InvoiceID:               inv.ID,
		Payment:                 paymentStatus,
		Source:                  "doku",
		ReadyAt:                 readyAt,
		DeliveryPaymentDeadline: deadline,
		DeliveryEligibilityLost: deliveryLost,
		ServerTime:              now,
	}

	// Attach latest checkout if any
	var cID, cStatus string
	var cURL *string
	var cExp time.Time
	if err := s.pool.QueryRow(ctx, `
		SELECT id::text, status, checkout_url, expires_at
		FROM payment_checkouts WHERE invoice_id = $1::uuid ORDER BY created_at DESC LIMIT 1
	`, inv.ID).Scan(&cID, &cStatus, &cURL, &cExp); err == nil {
		snap.Checkout = &Checkout{ID: cID, InvoiceID: inv.ID, Status: cStatus, URL: cURL, ExpiresAt: cExp}
	}

	if paymentStatus == "paid" {
		var amt int64
		var ref, method string
		var rPaidAt time.Time
		if err := s.pool.QueryRow(ctx, `
			SELECT amount_idr, provider_reference, method, paid_at
			FROM payment_receipts WHERE invoice_id = $1::uuid ORDER BY verified_at DESC LIMIT 1
		`, inv.ID).Scan(&amt, &ref, &method, &rPaidAt); err == nil {
			snap.PaidAt = &rPaidAt
			snap.Amount = &amt
			snap.Reference = &ref
			snap.Method = &method
		}
	}

	return snap, nil
}

// ReceiveDOKUWebhook verifies HMAC-SHA256 over exact rawBody, durably deduplicates by (client_id, request_id),
// quarantines amount/reference mismatches without marking paid (T07/T18), never downgrades SUCCESS,
// and restores delivery eligibility when late webhook carries on-time paidAt <= delivery_payment_deadline (T08).
func (s *Service) ReceiveDOKUWebhook(ctx context.Context, clientID, requestID, timestamp, requestTarget, signature string, rawBody []byte) error {
	if !VerifyDOKUWebhookSignature(s.cfg.DOKUClientID, s.cfg.DOKUSecretKey, clientID, requestID, timestamp, requestTarget, rawBody, signature) {
		return httpapi.Unauthorized("INVALID_SIGNATURE", "Signature webhook DOKU tidak valid.")
	}

	var notif DokuNotification
	if err := json.Unmarshal(rawBody, &notif); err != nil {
		return httpapi.BadRequest("INVALID_WEBHOOK_JSON", "Payload webhook tidak valid.")
	}

	now := s.clk.Now()
	return db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		eventID := uuid.Must(uuid.NewV7())
		var insertedID uuid.UUID
		err := tx.QueryRow(ctx, `
			INSERT INTO doku_webhook_events (
				id, client_id, request_id, request_timestamp, signature_header, raw_body,
				merchant_reference, provider_status, provider_amount_idr, provider_paid_at, processing_state, received_at
			) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, 'received', $11)
			ON CONFLICT (client_id, request_id) DO NOTHING
			RETURNING id
		`, eventID, clientID, requestID, timestamp, signature, rawBody,
			notif.Order.InvoiceNumber, notif.Transaction.Status, notif.Order.Amount, notif.Transaction.Date, now).Scan(&insertedID)
		if errors.Is(err, pgx.ErrNoRows) {
			// Safe duplicate acknowledgement (T18).
			return nil
		}
		if err != nil {
			return err
		}

		// Lookup checkout + active invoice by merchant_reference
		var checkoutID, invoiceID, orderID, branchID uuid.UUID
		var expectedAmt int64
		var checkoutStatus string
		err = tx.QueryRow(ctx, `
			SELECT pc.id, pc.invoice_id, pc.order_id, pc.branch_id, i.total_idr, pc.status
			FROM payment_checkouts pc
			JOIN invoices i ON i.id = pc.invoice_id AND i.status = 'active'
			WHERE pc.merchant_reference = $1
			FOR UPDATE OF pc
		`, notif.Order.InvoiceNumber).Scan(&checkoutID, &invoiceID, &orderID, &branchID, &expectedAmt, &checkoutStatus)
		if errors.Is(err, pgx.ErrNoRows) {
			_, _ = tx.Exec(ctx, `UPDATE doku_webhook_events SET processing_state = 'quarantined', quarantine_reason = 'unknown_merchant_reference', processed_at = $2 WHERE id = $1`, eventID, now)
			return nil
		}
		if err != nil {
			return err
		}

		// Quarantine amount mismatch without marking paid (T07 / T18).
		if notif.Order.Amount != expectedAmt {
			_, _ = tx.Exec(ctx, `UPDATE doku_webhook_events SET processing_state = 'quarantined', quarantine_reason = 'amount_mismatch', processed_at = $2 WHERE id = $1`, eventID, now)
			_, _ = tx.Exec(ctx, `
				INSERT INTO reconciliation_cases (id, branch_id, invoice_id, webhook_event_id, source, expected_amount_idr, observed_amount_idr, state)
				VALUES ($1, $2, $3, $4, 'doku_webhook', $5, $6, 'open')
			`, uuid.Must(uuid.NewV7()), branchID, invoiceID, eventID, expectedAmt, notif.Order.Amount)
			return nil
		}

		// Lock order to inspect current payment status and deadline atomically (T08).
		var currentPayment, returnMethod, handoverStatus string
		var readyAt, deadline *time.Time
		if err := tx.QueryRow(ctx, `
			SELECT payment_status, return_method, handover_status, ready_at, delivery_payment_deadline
			FROM orders WHERE id = $1 FOR UPDATE
		`, orderID).Scan(&currentPayment, &returnMethod, &handoverStatus, &readyAt, &deadline); err != nil {
			return err
		}

		// SUCCESS can NEVER be downgraded by out-of-order PENDING/FAILED/EXPIRED (T18).
		if currentPayment == "paid" {
			_, _ = tx.Exec(ctx, `UPDATE doku_webhook_events SET processing_state = 'ignored_duplicate', processed_at = $2 WHERE id = $1`, eventID, now)
			return nil
		}

		switch notif.Transaction.Status {
		case "SUCCESS":
			if notif.Transaction.Date == nil {
				_, _ = tx.Exec(ctx, `UPDATE doku_webhook_events SET processing_state = 'quarantined', quarantine_reason = 'missing_provider_paid_at', processed_at = $2 WHERE id = $1`, eventID, now)
				return nil
			}
			paidAt := notif.Transaction.Date.UTC()
			method := notif.Transaction.Channel
			if method == "" {
				method = "DOKU"
			}
			receiptNo := fmt.Sprintf("RCP-%s-%04X", now.UTC().Format("060102"), uint16(eventID[14])<<8|uint16(eventID[15]))
			if _, err := tx.Exec(ctx, `
				INSERT INTO payment_receipts (id, invoice_id, order_id, branch_id, checkout_id, webhook_event_id, receipt_no, source, method, provider_reference, amount_idr, paid_at, verified_at)
				VALUES ($1, $2, $3, $4, $5, $6, $7, 'doku', $8, $9, $10, $11, $12)
				ON CONFLICT (provider_reference) DO NOTHING
			`, uuid.Must(uuid.NewV7()), invoiceID, orderID, branchID, checkoutID, eventID, receiptNo, method, notif.Order.InvoiceNumber, notif.Order.Amount, paidAt, now); err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `UPDATE payment_checkouts SET status = 'succeeded' WHERE id = $1`, checkoutID); err != nil {
				return err
			}

			// T08: Evaluate delivery eligibility strictly against provider paidAt <= delivery_payment_deadline.
			deliveryLost := false
			if returnMethod == "delivery" && deadline != nil && paidAt.After(*deadline) {
				deliveryLost = true
			}
			nextHandover := handoverStatus
			if readyAt != nil && (handoverStatus == "ready_unpaid" || handoverStatus == "self_pickup_required") {
				if returnMethod == "delivery" && !deliveryLost {
					nextHandover = "ready_for_delivery"
				} else if returnMethod == "branch" {
					nextHandover = "ready_for_branch_pickup"
				} else {
					nextHandover = "self_pickup_required"
				}
			}

			if _, err := tx.Exec(ctx, `
				UPDATE orders
				SET payment_status = 'paid', paid_at = $2, payment_source = 'doku',
				    delivery_eligibility_lost = $3, handover_status = $4, version = version + 1
				WHERE id = $1
			`, orderID, paidAt, deliveryLost, nextHandover); err != nil {
				return err
			}

			evPayload, _ := json.Marshal(map[string]any{"receiptNo": receiptNo, "amount": notif.Order.Amount, "paidAt": paidAt, "deliveryEligibilityLost": deliveryLost})
			_, _ = tx.Exec(ctx, `
				INSERT INTO order_events (order_id, branch_id, event_type, customer_visible, actor_side, payload)
				VALUES ($1, $2, 'ReceiptVerified', true, 'system', $3::jsonb)
			`, orderID, branchID, string(evPayload))

		case "FAILED", "EXPIRED":
			nextStatus := strings.ToLower(notif.Transaction.Status)
			_, _ = tx.Exec(ctx, `UPDATE payment_checkouts SET status = $2 WHERE id = $1 AND status = 'pending'`, checkoutID, nextStatus)
			_, _ = tx.Exec(ctx, `UPDATE orders SET payment_status = 'unpaid', version = version + 1 WHERE id = $1 AND payment_status = 'pending'`, orderID)
		}

		_, err = tx.Exec(ctx, `UPDATE doku_webhook_events SET processing_state = 'processed', processed_at = $2 WHERE id = $1`, eventID, now)
		return err
	})
}

// EvaluateDeliveryDeadlines runs every minute in `lmoe worker` to mark unpaid ready delivery orders
// past their 24h deadline as `self_pickup_required` (BR12 / PAYMENTS.md).
func (s *Service) EvaluateDeliveryDeadlines(ctx context.Context) (int, error) {
	now := s.clk.Now()
	updated := 0
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		rows, err := tx.Query(ctx, `
			SELECT id, branch_id
			FROM orders
			WHERE ready_at IS NOT NULL
			  AND return_method = 'delivery'
			  AND payment_status <> 'paid'
			  AND delivery_eligibility_lost = false
			  AND delivery_payment_deadline <= $1
			  AND lifecycle NOT IN ('completed', 'cancelled')
			FOR UPDATE SKIP LOCKED
			LIMIT 100
		`, now)
		if err != nil {
			return err
		}
		type target struct{ id, branchID uuid.UUID }
		var targets []target
		for rows.Next() {
			var t target
			if err := rows.Scan(&t.id, &t.branchID); err != nil {
				rows.Close()
				return err
			}
			targets = append(targets, t)
		}
		rows.Close()

		for _, t := range targets {
			if _, err := tx.Exec(ctx, `
				UPDATE orders
				SET delivery_eligibility_lost = true, handover_status = 'self_pickup_required', version = version + 1
				WHERE id = $1
			`, t.id); err != nil {
				return err
			}
			_, _ = tx.Exec(ctx, `
				INSERT INTO order_events (order_id, branch_id, event_type, customer_visible, actor_side, payload)
				VALUES ($1, $2, 'DeliveryEntitlementExpired', true, 'system', '{}'::jsonb)
			`, t.id, t.branchID)
			updated++
		}
		return nil
	})
	return updated, err
}

// RecordSmartlinkPOSReference records manual Smartlink reference and reconciliation status.
// Explicitly NEVER changes invoice/order paid state (PAYMENTS.md / F20).
func (s *Service) RecordSmartlinkPOSReference(ctx context.Context, actor identity.EffectiveAccess, invoiceID uuid.UUID, provider, outletCode, txID string, observedAmount int64) (ReconciliationCase, error) {
	if strings.TrimSpace(outletCode) == "" || strings.TrimSpace(txID) == "" || observedAmount < 0 {
		return ReconciliationCase{}, httpapi.Unprocessable("INVALID_POS_REF", "Kode outlet, nomor transaksi, dan nominal wajib valid.", nil)
	}
	if provider == "" {
		provider = "smartlink"
	}
	var out ReconciliationCase
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var expectedTotal int64
		err := tx.QueryRow(ctx, `SELECT branch_id, total_idr FROM invoices WHERE id = $1`, invoiceID).Scan(&branchID, &expectedTotal)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("INVOICE_NOT_FOUND", "Invoice tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "reconciliation.update", &branchID); err != nil {
			return err
		}

		matchStatus := "matched"
		caseState := "reconciled"
		if observedAmount != expectedTotal {
			matchStatus = "discrepancy"
			caseState = "open"
		}

		posID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO pos_references (id, invoice_id, branch_id, provider, outlet_code, transaction_id, observed_amount_idr, match_status, recorded_by)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		`, posID, invoiceID, branchID, provider, strings.TrimSpace(outletCode), strings.TrimSpace(txID), observedAmount, matchStatus, actor.User.ID); err != nil {
			return httpapi.Conflict("DUPLICATE_POS_REFERENCE", "Referensi transaksi Smartlink/POS tersebut sudah tercatat.", nil)
		}

		caseID := uuid.Must(uuid.NewV7())
		var resolvedAt *time.Time
		if caseState == "reconciled" {
			t := s.clk.Now()
			resolvedAt = &t
		}
		err = tx.QueryRow(ctx, `
			INSERT INTO reconciliation_cases (id, branch_id, invoice_id, pos_reference_id, source, expected_amount_idr, observed_amount_idr, state, resolved_at)
			VALUES ($1, $2, $3, $4, 'smartlink', $5, $6, $7, $8)
			RETURNING id, branch_id, invoice_id, source, expected_amount_idr, observed_amount_idr, state, resolution_note, created_at, resolved_at
		`, caseID, branchID, invoiceID, posID, expectedTotal, observedAmount, caseState, resolvedAt).Scan(
			&out.ID, &out.BranchID, &out.InvoiceID, &out.Source, &out.ExpectedAmountIDr, &out.ObservedAmountIDr, &out.State, &out.ResolutionNote, &out.CreatedAt, &out.ResolvedAt,
		)
		if err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "reconciliation.update", "reconciliation.pos_reference", "invoice", invoiceID.String(), "", nil, out)
	})
	return out, err
}

type InvoiceAdjustment struct {
	ID         uuid.UUID `json:"id"`
	InvoiceID  uuid.UUID `json:"invoiceId"`
	BranchID   uuid.UUID `json:"branchId"`
	Kind       string    `json:"kind"`
	AmountIDr  int64     `json:"amountIdr"`
	Reason     string    `json:"reason"`
	ApprovedBy uuid.UUID `json:"approvedBy"`
	CreatedAt  time.Time `json:"createdAt"`
}

func (s *Service) CreateInvoiceAdjustment(ctx context.Context, actor identity.EffectiveAccess, invoiceID uuid.UUID, kind string, amountIDr int64, reason string) (InvoiceAdjustment, error) {
	if (kind != "debit" && kind != "credit") || amountIDr <= 0 || strings.TrimSpace(reason) == "" {
		return InvoiceAdjustment{}, httpapi.Unprocessable("INVALID_ADJUSTMENT", "Jenis penyesuaian (debit/credit), nominal > 0, dan alasan wajib diisi.", nil)
	}
	var out InvoiceAdjustment
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		err := tx.QueryRow(ctx, `SELECT branch_id FROM invoices WHERE id = $1`, invoiceID).Scan(&branchID)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("INVOICE_NOT_FOUND", "Invoice tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "invoices.read", &branchID); err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "reconciliation.update", &branchID); err != nil {
			return err
		}

		adjID := uuid.Must(uuid.NewV7())
		err = tx.QueryRow(ctx, `
			INSERT INTO invoice_adjustments (id, invoice_id, branch_id, kind, amount_idr, reason, approved_by)
			VALUES ($1, $2, $3, $4, $5, $6, $7)
			RETURNING id, invoice_id, branch_id, kind, amount_idr, reason, approved_by, created_at
		`, adjID, invoiceID, branchID, kind, amountIDr, strings.TrimSpace(reason), actor.User.ID).Scan(
			&out.ID, &out.InvoiceID, &out.BranchID, &out.Kind, &out.AmountIDr, &out.Reason, &out.ApprovedBy, &out.CreatedAt,
		)
		if err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "reconciliation.update", "invoice.adjustment.create", "invoice", invoiceID.String(), reason, nil, out)
	})
	return out, err
}

func (s *Service) ListReconciliationCases(ctx context.Context, actor identity.EffectiveAccess, branchFilter *uuid.UUID, state string) ([]ReconciliationCase, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "reconciliation.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin reconciliation.read diperlukan.")
	}
	if branchFilter != nil {
		if err := s.catalog.Require(actor, "reconciliation.read", branchFilter); err != nil {
			return nil, err
		}
		isGlobal = false
		branches = []uuid.UUID{*branchFilter}
	}
	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `
			SELECT id, branch_id, invoice_id, source, expected_amount_idr, observed_amount_idr, state, resolution_note, created_at, resolved_at
			FROM reconciliation_cases
			WHERE ($1 = '' OR state = $1)
			ORDER BY created_at DESC LIMIT 100
		`, state)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT id, branch_id, invoice_id, source, expected_amount_idr, observed_amount_idr, state, resolution_note, created_at, resolved_at
			FROM reconciliation_cases
			WHERE branch_id = ANY($1) AND ($2 = '' OR state = $2)
			ORDER BY created_at DESC LIMIT 100
		`, branches, state)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []ReconciliationCase{}
	for rows.Next() {
		var rc ReconciliationCase
		if err := rows.Scan(&rc.ID, &rc.BranchID, &rc.InvoiceID, &rc.Source, &rc.ExpectedAmountIDr, &rc.ObservedAmountIDr, &rc.State, &rc.ResolutionNote, &rc.CreatedAt, &rc.ResolvedAt); err != nil {
			return nil, err
		}
		out = append(out, rc)
	}
	return out, rows.Err()
}

func (s *Service) ResolveReconciliationCase(ctx context.Context, actor identity.EffectiveAccess, caseID uuid.UUID, note string) (ReconciliationCase, error) {
	if strings.TrimSpace(note) == "" {
		return ReconciliationCase{}, httpapi.Unprocessable("NOTE_REQUIRED", "Catatan penyelesaian rekonsiliasi wajib diisi.", nil)
	}
	now := s.clk.Now()
	var out ReconciliationCase
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var branchID uuid.UUID
		var currentState string
		err := tx.QueryRow(ctx, `SELECT branch_id, state FROM reconciliation_cases WHERE id = $1 FOR UPDATE`, caseID).Scan(&branchID, &currentState)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("RECONCILIATION_NOT_FOUND", "Kasus rekonsiliasi tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "reconciliation.update", &branchID); err != nil {
			return err
		}
		if currentState == "reconciled" {
			return httpapi.Conflict("ALREADY_RECONCILED", "Kasus rekonsiliasi sudah selesai.", nil)
		}
		err = tx.QueryRow(ctx, `
			UPDATE reconciliation_cases
			SET state = 'reconciled', resolution_note = $2, resolved_by = $3, resolved_at = $4, updated_at = $4
			WHERE id = $1
			RETURNING id, branch_id, invoice_id, source, expected_amount_idr, observed_amount_idr, state, resolution_note, created_at, resolved_at
		`, caseID, strings.TrimSpace(note), actor.User.ID, now).Scan(
			&out.ID, &out.BranchID, &out.InvoiceID, &out.Source, &out.ExpectedAmountIDr, &out.ObservedAmountIDr, &out.State, &out.ResolutionNote, &out.CreatedAt, &out.ResolvedAt,
		)
		if err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "reconciliation.update", "reconciliation.resolve", "reconciliation_case", caseID.String(), note, map[string]any{"state": currentState}, out)
	})
	return out, err
}

// ReconcilePendingCheckouts polls DOKU's status inquiry API for stale pending checkouts (> 2m old)
// so missed or delayed webhooks are reconciled idempotently without ever marking unpaid orders paid without verification.
func (s *Service) ReconcilePendingCheckouts(ctx context.Context) (int, error) {
	now := s.clk.Now()
	cutoff := now.Add(-2 * time.Minute)
	rows, err := s.pool.Query(ctx, `
		SELECT pc.id, pc.invoice_id, pc.order_id, pc.branch_id, pc.merchant_reference, i.total_idr, pc.expires_at
		FROM payment_checkouts pc
		JOIN invoices i ON i.id = pc.invoice_id AND i.status = 'active'
		WHERE pc.status = 'pending' AND pc.created_at <= $1
		ORDER BY pc.created_at ASC
		LIMIT 25
	`, cutoff)
	if err != nil {
		return 0, err
	}
	type pendingItem struct {
		checkoutID, invoiceID, orderID, branchID uuid.UUID
		merchantRef                              string
		expectedAmt                              int64
		expiresAt                                time.Time
	}
	var items []pendingItem
	for rows.Next() {
		var it pendingItem
		if err := rows.Scan(&it.checkoutID, &it.invoiceID, &it.orderID, &it.branchID, &it.merchantRef, &it.expectedAmt, &it.expiresAt); err != nil {
			rows.Close()
			return 0, err
		}
		items = append(items, it)
	}
	rows.Close()

	reconciled := 0
	for _, it := range items {
		res, err := s.provider.QueryStatus(ctx, it.merchantRef)
		if err != nil {
			// If checkout is already past expiry and provider is unreachable/demo, expire locally only after grace period.
			if now.After(it.expiresAt.Add(5 * time.Minute)) {
				_, _ = s.pool.Exec(ctx, `UPDATE payment_checkouts SET status = 'expired' WHERE id = $1 AND status = 'pending'`, it.checkoutID)
				_, _ = s.pool.Exec(ctx, `UPDATE orders SET payment_status = 'unpaid', version = version + 1 WHERE id = $1 AND payment_status = 'pending'`, it.orderID)
				reconciled++
			}
			continue
		}

		switch res.Status {
		case "SUCCESS":
			if res.AmountIDr != it.expectedAmt || res.PaidAt == nil {
				_, _ = s.pool.Exec(ctx, `
					INSERT INTO reconciliation_cases (id, branch_id, invoice_id, source, expected_amount_idr, observed_amount_idr, state)
					VALUES ($1, $2, $3, 'doku_settlement', $4, $5, 'open')
				`, uuid.Must(uuid.NewV7()), it.branchID, it.invoiceID, it.expectedAmt, res.AmountIDr)
				continue
			}
			_ = db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
				var currentPayment, returnMethod, handoverStatus string
				var readyAt, deadline *time.Time
				if err := tx.QueryRow(ctx, `
					SELECT payment_status, return_method, handover_status, ready_at, delivery_payment_deadline
					FROM orders WHERE id = $1 FOR UPDATE
				`, it.orderID).Scan(&currentPayment, &returnMethod, &handoverStatus, &readyAt, &deadline); err != nil {
					return err
				}
				if currentPayment == "paid" {
					return nil
				}
				paidAt := res.PaidAt.UTC()
				method := res.Channel
				if method == "" {
					method = "DOKU"
				}
				rcpID := uuid.Must(uuid.NewV7())
				receiptNo := fmt.Sprintf("RCP-%s-%04X", now.UTC().Format("060102"), uint16(rcpID[14])<<8|uint16(rcpID[15]))
				if _, err := tx.Exec(ctx, `
					INSERT INTO payment_receipts (id, invoice_id, order_id, branch_id, checkout_id, receipt_no, source, method, provider_reference, amount_idr, paid_at, verified_at)
					VALUES ($1, $2, $3, $4, $5, $6, 'doku', $7, $8, $9, $10, $11)
					ON CONFLICT (provider_reference) DO NOTHING
				`, rcpID, it.invoiceID, it.orderID, it.branchID, it.checkoutID, receiptNo, method, it.merchantRef, res.AmountIDr, paidAt, now); err != nil {
					return err
				}
				_, _ = tx.Exec(ctx, `UPDATE payment_checkouts SET status = 'succeeded' WHERE id = $1`, it.checkoutID)
				deliveryLost := !IsDeliveryEligibleOnPayment(returnMethod, deadline, paidAt) && returnMethod == "delivery"
				nextHandover := handoverStatus
				if readyAt != nil && (handoverStatus == "ready_unpaid" || handoverStatus == "self_pickup_required") {
					if returnMethod == "delivery" && !deliveryLost {
						nextHandover = "ready_for_delivery"
					} else if returnMethod == "branch" {
						nextHandover = "ready_for_branch_pickup"
					} else {
						nextHandover = "self_pickup_required"
					}
				}
				_, err := tx.Exec(ctx, `
					UPDATE orders
					SET payment_status = 'paid', paid_at = $2, payment_source = 'doku',
					    delivery_eligibility_lost = $3, handover_status = $4, version = version + 1
					WHERE id = $1
				`, it.orderID, paidAt, deliveryLost, nextHandover)
				if err == nil {
					reconciled++
				}
				return err
			})
		case "FAILED", "EXPIRED":
			nextStatus := strings.ToLower(res.Status)
			_, _ = s.pool.Exec(ctx, `UPDATE payment_checkouts SET status = $2 WHERE id = $1 AND status = 'pending'`, it.checkoutID, nextStatus)
			_, _ = s.pool.Exec(ctx, `UPDATE orders SET payment_status = 'unpaid', version = version + 1 WHERE id = $1 AND payment_status = 'pending'`, it.orderID)
			reconciled++
		default:
			if now.After(it.expiresAt.Add(5 * time.Minute)) {
				_, _ = s.pool.Exec(ctx, `UPDATE payment_checkouts SET status = 'expired' WHERE id = $1 AND status = 'pending'`, it.checkoutID)
				_, _ = s.pool.Exec(ctx, `UPDATE orders SET payment_status = 'unpaid', version = version + 1 WHERE id = $1 AND payment_status = 'pending'`, it.orderID)
				reconciled++
			}
		}
	}
	return reconciled, nil
}

func (s *Service) loadActiveInvoice(ctx context.Context, orderID uuid.UUID) (Invoice, error) {
	return s.loadActiveInvoiceQueryer(ctx, s.pool, orderID)
}

func (s *Service) loadActiveInvoiceTx(ctx context.Context, tx pgx.Tx, orderID uuid.UUID) (Invoice, error) {
	return s.loadActiveInvoiceQueryer(ctx, tx, orderID)
}

func (s *Service) loadActiveInvoiceQueryer(ctx context.Context, q interface {
	Query(context.Context, string, ...any) (pgx.Rows, error)
	QueryRow(context.Context, string, ...any) pgx.Row
}, orderID uuid.UUID) (Invoice, error) {
	var inv Invoice
	err := q.QueryRow(ctx, `
		SELECT id::text, number, issued_at, currency, subtotal_idr, discount_idr, total_idr
		FROM invoices WHERE order_id = $1 AND status = 'active'
	`, orderID).Scan(&inv.ID, &inv.Number, &inv.IssuedAt, &inv.Currency, &inv.Subtotal, &inv.Discount, &inv.Total)
	if errors.Is(err, pgx.ErrNoRows) {
		return Invoice{}, httpapi.NotFound("INVOICE_NOT_FOUND", "Invoice belum tersedia.")
	}
	if err != nil {
		return Invoice{}, err
	}
	rows, err := q.Query(ctx, `
		SELECT label, qty::double precision, unit, unit_price_idr
		FROM invoice_lines WHERE invoice_id = $1::uuid ORDER BY sort_order ASC
	`, inv.ID)
	if err != nil {
		return Invoice{}, err
	}
	defer rows.Close()
	inv.Lines = []PriceLine{}
	for rows.Next() {
		var pl PriceLine
		if err := rows.Scan(&pl.Label, &pl.Qty, &pl.Unit, &pl.Price); err != nil {
			return Invoice{}, err
		}
		inv.Lines = append(inv.Lines, pl)
	}
	return inv, rows.Err()
}
