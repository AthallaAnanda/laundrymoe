package catalog

import (
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"math"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type ServiceItem struct {
	ID                     uuid.UUID `json:"id"`
	Code                   string    `json:"code"`
	Name                   string    `json:"name"`
	Tagline                string    `json:"tagline"`
	Category               string    `json:"category"`
	Unit                   string    `json:"unit"`
	BagLoadUnits           int       `json:"bagLoadUnits"`
	EstimatedDurationHours int       `json:"estimatedDurationHours"`
	MinQty                 *float64  `json:"minQty"`
	Popular                bool      `json:"popular"`
	ImageURL               string    `json:"imageUrl"`
	Active                 bool      `json:"active"`
	BranchPriceIDr         *int64    `json:"branchPriceIdr,omitempty"`
	PickupFeeIDr           *int64    `json:"pickupFeeIdr,omitempty"`
}

type BranchRate struct {
	ID            uuid.UUID  `json:"id"`
	BranchID      uuid.UUID  `json:"branchId"`
	ServiceID     uuid.UUID  `json:"serviceId"`
	PriceIDr      int64      `json:"priceIdr"`
	MinQty        *float64   `json:"minQty"`
	PickupFeeIDr  int64      `json:"pickupFeeIdr"`
	EffectiveFrom time.Time  `json:"effectiveFrom"`
	EffectiveTo   *time.Time `json:"effectiveTo"`
	Active        bool       `json:"active"`
}

type Slot struct {
	ID            uuid.UUID `json:"id"`
	BranchID      uuid.UUID `json:"branchId"`
	SlotType      string    `json:"slotType"`
	ServiceDate   string    `json:"serviceDate"`
	StartsAt      time.Time `json:"startsAt"`
	EndsAt        time.Time `json:"endsAt"`
	CutoffAt      time.Time `json:"cutoffAt"`
	Label         string    `json:"label"`
	MaxStops      int       `json:"maxStops"`
	MaxUnits      int       `json:"maxUnits"`
	ReservedStops int       `json:"reservedStops"`
	ReservedUnits int       `json:"reservedUnits"`
	Closed        bool      `json:"closed"`
	Available     bool      `json:"available"`
	Version       int       `json:"version"`
}

type PriceLine struct {
	Label string  `json:"label"`
	Qty   float64 `json:"qty"`
	Unit  string  `json:"unit"`
	Price int64   `json:"price"`
}

type EstimateInput struct {
	BranchID       uuid.UUID `json:"branchId"`
	RequestedLines []struct {
		ServiceID    uuid.UUID `json:"serviceId"`
		EstimatedQty *float64  `json:"estimatedQty"`
	} `json:"requestedLines"`
	ReturnMethod string  `json:"returnMethod"`
	PromoCode    *string `json:"promoCode"`
}

type EstimateResponse struct {
	BranchID           uuid.UUID   `json:"branchId"`
	Lines              []PriceLine `json:"lines"`
	SubtotalIDr        int64       `json:"subtotalIdr"`
	PickupFeeIDr       int64       `json:"pickupFeeIdr"`
	DiscountIDr        int64       `json:"discountIdr"`
	EstimatedTotalIDr  int64       `json:"estimatedTotalIdr"`
	EstimateIncomplete bool        `json:"estimateIncomplete"`
	PromoApplied       *string     `json:"promoApplied"`
	PromoError         *string     `json:"promoError"`
	ExpiresAt          time.Time   `json:"expiresAt"`
}

type Service struct {
	pool    *pgxpool.Pool
	idStore *identity.Store
	catalog *identity.CatalogIndex
	clk     clock.Clock
}

func NewService(pool *pgxpool.Pool, catalog *identity.CatalogIndex, clk clock.Clock) *Service {
	return &Service{pool: pool, idStore: identity.NewStore(pool), catalog: catalog, clk: clk}
}

func (s *Service) ListCatalog(ctx context.Context, branchID *uuid.UUID) ([]ServiceItem, error) {
	now := s.clk.Now()
	var rows pgx.Rows
	var err error
	if branchID == nil {
		// Without a branch, return catalog definitions without promising branch-specific rates (Blueprint §11.2).
		rows, err = s.pool.Query(ctx, `
			SELECT id, code, name, tagline, category, unit, bag_load_units, estimated_duration_hours,
			       min_qty::double precision, popular, image_url, active, NULL::bigint, NULL::bigint
			FROM services
			WHERE active = true
			ORDER BY sort_order ASC, name ASC
		`)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT s.id, s.code, s.name, s.tagline, s.category, s.unit, s.bag_load_units, s.estimated_duration_hours,
			       coalesce(r.min_qty, s.min_qty)::double precision, s.popular, s.image_url, s.active,
			       r.price_idr, r.pickup_fee_idr
			FROM services s
			LEFT JOIN branch_rates r
			  ON r.service_id = s.id AND r.branch_id = $1 AND r.active = true
			 AND r.effective_period @> $2::timestamptz
			WHERE s.active = true
			ORDER BY s.sort_order ASC, s.name ASC
		`, *branchID, now)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []ServiceItem{}
	for rows.Next() {
		var it ServiceItem
		if err := rows.Scan(
			&it.ID, &it.Code, &it.Name, &it.Tagline, &it.Category, &it.Unit, &it.BagLoadUnits,
			&it.EstimatedDurationHours, &it.MinQty, &it.Popular, &it.ImageURL, &it.Active,
			&it.BranchPriceIDr, &it.PickupFeeIDr,
		); err != nil {
			return nil, err
		}
		out = append(out, it)
	}
	return out, rows.Err()
}

func (s *Service) ListSlots(ctx context.Context, branchID uuid.UUID, serviceDate, slotType string) ([]Slot, error) {
	now := s.clk.Now()
	rows, err := s.pool.Query(ctx, `
		SELECT id, branch_id, slot_type, to_char(service_date, 'YYYY-MM-DD'),
		       starts_at, ends_at, cutoff_at, label, max_stops, max_units,
		       reserved_stops, reserved_units, closed, version
		FROM slots
		WHERE branch_id = $1
		  AND ($2 = '' OR service_date = $2::date)
		  AND ($3 = '' OR slot_type = $3 OR slot_type = 'both')
		  AND ends_at > $4
		ORDER BY starts_at ASC
	`, branchID, serviceDate, slotType, now)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Slot{}
	for rows.Next() {
		var sl Slot
		if err := rows.Scan(
			&sl.ID, &sl.BranchID, &sl.SlotType, &sl.ServiceDate,
			&sl.StartsAt, &sl.EndsAt, &sl.CutoffAt, &sl.Label,
			&sl.MaxStops, &sl.MaxUnits, &sl.ReservedStops, &sl.ReservedUnits,
			&sl.Closed, &sl.Version,
		); err != nil {
			return nil, err
		}
		sl.Available = !sl.Closed && now.Before(sl.CutoffAt) && sl.ReservedStops < sl.MaxStops && sl.ReservedUnits < sl.MaxUnits
		out = append(out, sl)
	}
	return out, rows.Err()
}

func (s *Service) ComputeEstimate(ctx context.Context, customerID uuid.UUID, in EstimateInput) (EstimateResponse, error) {
	if len(in.RequestedLines) == 0 {
		return EstimateResponse{}, httpapi.Unprocessable("EMPTY_LINES", "Pilih minimal satu layanan.", nil)
	}
	now := s.clk.Now()
	res := EstimateResponse{
		BranchID:  in.BranchID,
		Lines:     []PriceLine{},
		ExpiresAt: now.Add(30 * time.Minute),
	}

	var pickupFee int64
	for _, rl := range in.RequestedLines {
		var name, unit string
		var price, fee int64
		err := s.pool.QueryRow(ctx, `
			SELECT s.name, s.unit, r.price_idr, r.pickup_fee_idr
			FROM services s
			JOIN branch_rates r
			  ON r.service_id = s.id AND r.branch_id = $1 AND r.active = true
			 AND r.effective_period @> $2::timestamptz
			WHERE s.id = $3 AND s.active = true
		`, in.BranchID, now, rl.ServiceID).Scan(&name, &unit, &price, &fee)
		if errors.Is(err, pgx.ErrNoRows) {
			return EstimateResponse{}, httpapi.Unprocessable("SERVICE_UNAVAILABLE", "Layanan atau tarif cabang tidak tersedia.", nil)
		}
		if err != nil {
			return EstimateResponse{}, err
		}
		if fee > pickupFee {
			pickupFee = fee
		}
		if rl.EstimatedQty == nil || *rl.EstimatedQty <= 0 {
			res.EstimateIncomplete = true
			continue
		}
		lineTotal := int64(math.Round(*rl.EstimatedQty * float64(price)))
		res.SubtotalIDr += lineTotal
		res.Lines = append(res.Lines, PriceLine{Label: name, Qty: *rl.EstimatedQty, Unit: unit, Price: price})
	}
	res.PickupFeeIDr = pickupFee
	if pickupFee > 0 {
		feeLabel := "Biaya jemput-antar"
		if in.ReturnMethod == "branch" {
			feeLabel = "Biaya jemput"
		}
		res.Lines = append(res.Lines, PriceLine{Label: feeLabel, Qty: 1, Unit: "", Price: pickupFee})
	}

	gross := res.SubtotalIDr + res.PickupFeeIDr
	if in.PromoCode != nil && strings.TrimSpace(*in.PromoCode) != "" {
		code := strings.ToUpper(strings.TrimSpace(*in.PromoCode))
		if res.EstimateIncomplete {
			msg := "Isi perkiraan berat semua layanan untuk menggunakan promo"
			res.PromoError = &msg
		} else {
			disc, promoErr, err := s.EvaluateVoucher(ctx, customerID, in.BranchID, code, gross)
			if err != nil {
				return EstimateResponse{}, err
			}
			if promoErr != "" {
				res.PromoError = &promoErr
			} else {
				res.DiscountIDr = disc
				res.PromoApplied = &code
			}
		}
	}
	res.EstimatedTotalIDr = max(int64(0), gross-res.DiscountIDr)
	return res, nil
}

func (s *Service) EvaluateVoucher(ctx context.Context, customerID, branchID uuid.UUID, code string, gross int64) (int64, string, error) {
	var kind string
	var val int
	var maxDisc *int64
	var minOrder int64
	var newUserOnly bool
	now := s.clk.Now()
	err := s.pool.QueryRow(ctx, `
		SELECT kind, value, max_discount_idr, min_order_idr, new_user_only
		FROM vouchers
		WHERE code = $1 AND active = true
		  AND (branch_id IS NULL OR branch_id = $2)
		  AND valid_from <= $3
		  AND (valid_to IS NULL OR valid_to > $3)
	`, code, branchID, now).Scan(&kind, &val, &maxDisc, &minOrder, &newUserOnly)
	if errors.Is(err, pgx.ErrNoRows) {
		return 0, "Kode promo tidak ditemukan", nil
	}
	if err != nil {
		return 0, "", err
	}
	if newUserOnly {
		var prior int
		if err := s.pool.QueryRow(ctx, `SELECT count(*) FROM orders WHERE customer_id = $1 AND lifecycle <> 'cancelled'`, customerID).Scan(&prior); err != nil {
			return 0, "", err
		}
		if prior > 0 {
			return 0, "Promo ini khusus pesanan pertama", nil
		}
	}
	if gross < minOrder {
		return 0, "Minimum pesanan belum terpenuhi untuk promo ini", nil
	}
	var amount int64
	if kind == "flat" {
		amount = int64(val)
	} else {
		amount = int64(math.Round(float64(gross) * float64(val) / 100.0))
	}
	if maxDisc != nil && amount > *maxDisc {
		amount = *maxDisc
	}
	if amount > gross {
		amount = gross
	}
	return amount, "", nil
}

type CreateBranchRateInput struct {
	BranchID      uuid.UUID  `json:"branchId"`
	ServiceID     uuid.UUID  `json:"serviceId"`
	PriceIDr      int64      `json:"priceIdr"`
	MinQty        *float64   `json:"minQty"`
	PickupFeeIDr  int64      `json:"pickupFeeIdr"`
	EffectiveFrom time.Time  `json:"effectiveFrom"`
	EffectiveTo   *time.Time `json:"effectiveTo"`
}

func (s *Service) CreateBranchRate(ctx context.Context, actor identity.EffectiveAccess, in CreateBranchRateInput) (BranchRate, error) {
	if err := s.catalog.Require(actor, "pricing.create", &in.BranchID); err != nil {
		return BranchRate{}, err
	}
	if in.PriceIDr < 0 || in.PickupFeeIDr < 0 {
		return BranchRate{}, httpapi.Unprocessable("INVALID_PRICE", "Tarif tidak boleh negatif.", nil)
	}
	var out BranchRate
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		id := uuid.Must(uuid.NewV7())
		err := tx.QueryRow(ctx, `
			INSERT INTO branch_rates (id, branch_id, service_id, price_idr, min_qty, pickup_fee_idr, effective_from, effective_to, active, created_by)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, true, $9)
			RETURNING id, branch_id, service_id, price_idr, min_qty::double precision, pickup_fee_idr, effective_from, effective_to, active
		`, id, in.BranchID, in.ServiceID, in.PriceIDr, in.MinQty, in.PickupFeeIDr, in.EffectiveFrom, in.EffectiveTo, actor.User.ID).Scan(
			&out.ID, &out.BranchID, &out.ServiceID, &out.PriceIDr, &out.MinQty, &out.PickupFeeIDr, &out.EffectiveFrom, &out.EffectiveTo, &out.Active,
		)
		if err != nil {
			return httpapi.Conflict("RATE_PERIOD_OVERLAP", "Periode tarif cabang tumpang tindih dengan tarif aktif lainnya.", nil)
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &in.BranchID, "pricing.create", "branch_rate.create", "branch_rate", out.ID.String(), "", nil, out)
	})
	return out, err
}

func (s *Service) UpdateSlot(ctx context.Context, actor identity.EffectiveAccess, slotID uuid.UUID, expectedVersion int, maxStops, maxUnits *int, closed *bool) (Slot, error) {
	var out Slot
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var before Slot
		err := tx.QueryRow(ctx, `
			SELECT id, branch_id, slot_type, to_char(service_date, 'YYYY-MM-DD'),
			       starts_at, ends_at, cutoff_at, label, max_stops, max_units,
			       reserved_stops, reserved_units, closed, version
			FROM slots WHERE id = $1 FOR UPDATE
		`, slotID).Scan(
			&before.ID, &before.BranchID, &before.SlotType, &before.ServiceDate,
			&before.StartsAt, &before.EndsAt, &before.CutoffAt, &before.Label,
			&before.MaxStops, &before.MaxUnits, &before.ReservedStops, &before.ReservedUnits,
			&before.Closed, &before.Version,
		)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("SLOT_NOT_FOUND", "Slot tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "scheduling.update", &before.BranchID); err != nil {
			return err
		}
		if before.Version != expectedVersion {
			v := before.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Data slot telah berubah.", &v)
		}
		ms, mu, cl := before.MaxStops, before.MaxUnits, before.Closed
		if maxStops != nil {
			ms = *maxStops
		}
		if maxUnits != nil {
			mu = *maxUnits
		}
		if closed != nil {
			cl = *closed
		}
		if ms < before.ReservedStops || mu < before.ReservedUnits {
			return httpapi.Unprocessable("CAPACITY_BELOW_RESERVED", "Kapasitas baru tidak boleh lebih kecil dari reservasi aktif.", nil)
		}
		err = tx.QueryRow(ctx, `
			UPDATE slots SET max_stops = $2, max_units = $3, closed = $4, version = version + 1
			WHERE id = $1 AND version = $5
			RETURNING id, branch_id, slot_type, to_char(service_date, 'YYYY-MM-DD'),
			          starts_at, ends_at, cutoff_at, label, max_stops, max_units,
			          reserved_stops, reserved_units, closed, version
		`, slotID, ms, mu, cl, expectedVersion).Scan(
			&out.ID, &out.BranchID, &out.SlotType, &out.ServiceDate,
			&out.StartsAt, &out.EndsAt, &out.CutoffAt, &out.Label,
			&out.MaxStops, &out.MaxUnits, &out.ReservedStops, &out.ReservedUnits,
			&out.Closed, &out.Version,
		)
		if err != nil {
			return err
		}
		out.Available = !out.Closed && now.Before(out.CutoffAt) && out.ReservedStops < out.MaxStops && out.ReservedUnits < out.MaxUnits
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &out.BranchID, "scheduling.update", "slot.update", "slot", out.ID.String(), "", before, out)
	})
	return out, err
}

type Handler struct {
	svc    *Service
	logger *slog.Logger
}

func NewHandler(svc *Service, logger *slog.Logger) *Handler {
	return &Handler{svc: svc, logger: logger}
}

func (h *Handler) HandleGetCatalog(w http.ResponseWriter, r *http.Request) {
	var branchID *uuid.UUID
	if raw := r.URL.Query().Get("branchId"); raw != "" {
		id, err := uuid.Parse(raw)
		if err != nil {
			httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
			return
		}
		branchID = &id
	}
	items, err := h.svc.ListCatalog(r.Context(), branchID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleListSlots(w http.ResponseWriter, r *http.Request) {
	branchID, err := uuid.Parse(r.URL.Query().Get("branchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId wajib berupa UUID valid."))
		return
	}
	items, err := h.svc.ListSlots(r.Context(), branchID, r.URL.Query().Get("date"), r.URL.Query().Get("slotType"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleCreateEstimate(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in EstimateInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.ComputeEstimate(r.Context(), p.User.ID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleCreateBranchRate(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in CreateBranchRateInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CreateBranchRate(r.Context(), *p.Access, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, res)
}

func (h *Handler) HandleUpdateSlot(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	slotID, err := uuid.Parse(chi.URLParam(r, "slotId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "slotId tidak valid."))
		return
	}
	var in struct {
		ExpectedVersion int   `json:"expectedVersion"`
		MaxStops        *int  `json:"maxStops"`
		MaxUnits        *int  `json:"maxUnits"`
		Closed          *bool `json:"closed"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.UpdateSlot(r.Context(), *p.Access, slotID, in.ExpectedVersion, in.MaxStops, in.MaxUnits, in.Closed)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

type CreateServiceInput struct {
	Code                   string   `json:"code"`
	Name                   string   `json:"name"`
	Tagline                string   `json:"tagline"`
	Category               string   `json:"category"`
	Unit                   string   `json:"unit"`
	BagLoadUnits           int      `json:"bagLoadUnits"`
	EstimatedDurationHours int      `json:"estimatedDurationHours"`
	MinQty                 *float64 `json:"minQty"`
	Popular                bool     `json:"popular"`
	ImageURL               string   `json:"imageUrl"`
}

type Vehicle struct {
	ID          uuid.UUID `json:"id"`
	BranchID    uuid.UUID `json:"branchId"`
	Code        string    `json:"code"`
	Name        string    `json:"name"`
	PlateNumber string    `json:"plateNumber"`
	MaxStops    int       `json:"maxStops"`
	MaxUnits    int       `json:"maxUnits"`
	Active      bool      `json:"active"`
	Version     int       `json:"version"`
}

type PolicyVersion struct {
	ID            uuid.UUID      `json:"id"`
	Scope         string         `json:"scope"`
	BranchID      *uuid.UUID     `json:"branchId"`
	VersionNo     int            `json:"versionNo"`
	Status        string         `json:"status"`
	Values        map[string]any `json:"values"`
	EffectiveFrom *time.Time     `json:"effectiveFrom"`
	CreatedAt     time.Time      `json:"createdAt"`
}

func (s *Service) ListStaffServices(ctx context.Context, actor identity.EffectiveAccess) ([]ServiceItem, error) {
	if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "services.read"); !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin services.read diperlukan.")
	}
	rows, err := s.pool.Query(ctx, `
		SELECT id, code, name, tagline, category, unit, bag_load_units, estimated_duration_hours,
		       min_qty::double precision, popular, image_url, active
		FROM services
		ORDER BY sort_order ASC, name ASC
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []ServiceItem{}
	for rows.Next() {
		var it ServiceItem
		if err := rows.Scan(&it.ID, &it.Code, &it.Name, &it.Tagline, &it.Category, &it.Unit, &it.BagLoadUnits, &it.EstimatedDurationHours, &it.MinQty, &it.Popular, &it.ImageURL, &it.Active); err != nil {
			return nil, err
		}
		out = append(out, it)
	}
	return out, rows.Err()
}

func (s *Service) CreateStaffService(ctx context.Context, actor identity.EffectiveAccess, in CreateServiceInput) (ServiceItem, error) {
	if err := s.catalog.Require(actor, "services.create", nil); err != nil {
		return ServiceItem{}, err
	}
	code := strings.ToLower(strings.TrimSpace(in.Code))
	if code == "" || strings.TrimSpace(in.Name) == "" {
		return ServiceItem{}, httpapi.Unprocessable("INVALID_SERVICE", "Kode dan nama layanan wajib diisi.", nil)
	}
	if in.BagLoadUnits <= 0 {
		in.BagLoadUnits = 1
	}
	if in.EstimatedDurationHours <= 0 {
		in.EstimatedDurationHours = 48
	}
	var out ServiceItem
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		id := uuid.Must(uuid.NewV7())
		err := tx.QueryRow(ctx, `
			INSERT INTO services (id, code, name, tagline, category, unit, bag_load_units, estimated_duration_hours, min_qty, popular, image_url, active)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true)
			RETURNING id, code, name, tagline, category, unit, bag_load_units, estimated_duration_hours, min_qty::double precision, popular, image_url, active
		`, id, code, strings.TrimSpace(in.Name), strings.TrimSpace(in.Tagline), in.Category, in.Unit, in.BagLoadUnits, in.EstimatedDurationHours, in.MinQty, in.Popular, strings.TrimSpace(in.ImageURL)).Scan(
			&out.ID, &out.Code, &out.Name, &out.Tagline, &out.Category, &out.Unit, &out.BagLoadUnits, &out.EstimatedDurationHours, &out.MinQty, &out.Popular, &out.ImageURL, &out.Active,
		)
		if err != nil {
			return httpapi.Conflict("SERVICE_CODE_EXISTS", "Kode layanan sudah digunakan atau tidak valid.", nil)
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, nil, "services.create", "service.create", "service", out.ID.String(), "", nil, out)
	})
	return out, err
}

func (s *Service) ListVehicles(ctx context.Context, actor identity.EffectiveAccess, branchFilter *uuid.UUID) ([]Vehicle, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "fleet.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin fleet.read diperlukan.")
	}
	if branchFilter != nil {
		if err := s.catalog.Require(actor, "fleet.read", branchFilter); err != nil {
			return nil, err
		}
		isGlobal = false
		branches = []uuid.UUID{*branchFilter}
	}
	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `
			SELECT id, branch_id, code, name, plate_number, max_stops, max_units, active, version
			FROM vehicles ORDER BY name ASC
		`)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT id, branch_id, code, name, plate_number, max_stops, max_units, active, version
			FROM vehicles WHERE branch_id = ANY($1) ORDER BY name ASC
		`, branches)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Vehicle{}
	for rows.Next() {
		var v Vehicle
		if err := rows.Scan(&v.ID, &v.BranchID, &v.Code, &v.Name, &v.PlateNumber, &v.MaxStops, &v.MaxUnits, &v.Active, &v.Version); err != nil {
			return nil, err
		}
		out = append(out, v)
	}
	return out, rows.Err()
}

func (s *Service) ListPolicyVersions(ctx context.Context, actor identity.EffectiveAccess) ([]PolicyVersion, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "policies.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin policies.read diperlukan.")
	}
	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `
			SELECT id, scope, branch_id, version_no, status, values, effective_from, created_at
			FROM policy_versions ORDER BY scope ASC, version_no DESC
		`)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT id, scope, branch_id, version_no, status, values, effective_from, created_at
			FROM policy_versions WHERE scope = 'global' OR branch_id = ANY($1)
			ORDER BY scope ASC, version_no DESC
		`, branches)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []PolicyVersion{}
	for rows.Next() {
		var pv PolicyVersion
		var raw []byte
		if err := rows.Scan(&pv.ID, &pv.Scope, &pv.BranchID, &pv.VersionNo, &pv.Status, &raw, &pv.EffectiveFrom, &pv.CreatedAt); err != nil {
			return nil, err
		}
		_ = json.Unmarshal(raw, &pv.Values)
		out = append(out, pv)
	}
	return out, rows.Err()
}

func (s *Service) CreatePolicyVersion(ctx context.Context, actor identity.EffectiveAccess, scope string, branchID *uuid.UUID, status string, values map[string]any, effectiveFrom *time.Time) (PolicyVersion, error) {
	if scope != "global" && scope != "branch" {
		return PolicyVersion{}, httpapi.Unprocessable("INVALID_SCOPE", "Scope kebijakan harus global atau branch.", nil)
	}
	if scope == "global" && branchID != nil {
		return PolicyVersion{}, httpapi.Unprocessable("INVALID_SCOPE", "Kebijakan global tidak boleh memiliki branchId.", nil)
	}
	if scope == "branch" && branchID == nil {
		return PolicyVersion{}, httpapi.Unprocessable("INVALID_SCOPE", "Kebijakan cabang wajib menyertakan branchId.", nil)
	}
	if err := s.catalog.Require(actor, "policies.update", branchID); err != nil {
		return PolicyVersion{}, err
	}
	if status == "" {
		status = "published"
	}
	if status != "draft" && status != "published" {
		return PolicyVersion{}, httpapi.Unprocessable("INVALID_STATUS", "Status kebijakan harus draft atau published.", nil)
	}
	if len(values) == 0 {
		return PolicyVersion{}, httpapi.Unprocessable("EMPTY_VALUES", "Nilai kebijakan wajib diisi.", nil)
	}
	now := s.clk.Now()
	if status == "published" && effectiveFrom == nil {
		effectiveFrom = &now
	}
	rawValues, _ := json.Marshal(values)
	var out PolicyVersion
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var nextVer int
		if scope == "global" {
			_ = tx.QueryRow(ctx, `SELECT coalesce(max(version_no), 0) + 1 FROM policy_versions WHERE scope = 'global'`).Scan(&nextVer)
			if status == "published" {
				_, _ = tx.Exec(ctx, `UPDATE policy_versions SET status = 'superseded', updated_at = $1 WHERE scope = 'global' AND status = 'published'`, now)
			}
		} else {
			_ = tx.QueryRow(ctx, `SELECT coalesce(max(version_no), 0) + 1 FROM policy_versions WHERE scope = 'branch' AND branch_id = $1`, *branchID).Scan(&nextVer)
			if status == "published" {
				_, _ = tx.Exec(ctx, `UPDATE policy_versions SET status = 'superseded', updated_at = $1 WHERE scope = 'branch' AND branch_id = $2 AND status = 'published'`, now, *branchID)
			}
		}
		var approvedBy *uuid.UUID
		if status == "published" {
			approvedBy = &actor.User.ID
		}
		id := uuid.Must(uuid.NewV7())
		var stored []byte
		err := tx.QueryRow(ctx, `
			INSERT INTO policy_versions (id, scope, branch_id, version_no, status, values, effective_from, approved_by, created_by)
			VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)
			RETURNING id, scope, branch_id, version_no, status, values, effective_from, created_at
		`, id, scope, branchID, nextVer, status, string(rawValues), effectiveFrom, approvedBy, actor.User.ID).Scan(
			&out.ID, &out.Scope, &out.BranchID, &out.VersionNo, &out.Status, &stored, &out.EffectiveFrom, &out.CreatedAt,
		)
		if err != nil {
			return err
		}
		_ = json.Unmarshal(stored, &out.Values)
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, branchID, "policies.update", "policy.create", "policy_version", out.ID.String(), "", nil, out)
	})
	return out, err
}

func (h *Handler) HandleListStaffServices(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	items, err := h.svc.ListStaffServices(r.Context(), *p.Access)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleCreateStaffService(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in CreateServiceInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CreateStaffService(r.Context(), *p.Access, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, res)
}

func (h *Handler) HandleListVehicles(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var branchFilter *uuid.UUID
	if raw := r.URL.Query().Get("branchId"); raw != "" {
		id, err := uuid.Parse(raw)
		if err != nil {
			httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
			return
		}
		branchFilter = &id
	}
	items, err := h.svc.ListVehicles(r.Context(), *p.Access, branchFilter)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleListPolicies(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	items, err := h.svc.ListPolicyVersions(r.Context(), *p.Access)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleCreatePolicy(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in struct {
		Scope         string         `json:"scope"`
		BranchID      *uuid.UUID     `json:"branchId"`
		Status        string         `json:"status"`
		Values        map[string]any `json:"values"`
		EffectiveFrom *time.Time     `json:"effectiveFrom"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CreatePolicyVersion(r.Context(), *p.Access, in.Scope, in.BranchID, in.Status, in.Values, in.EffectiveFrom)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, res)
}
