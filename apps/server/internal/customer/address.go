package customer

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strings"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/branch"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type Address struct {
	ID                 uuid.UUID        `json:"id"`
	CustomerID         uuid.UUID        `json:"-"`
	Label              string           `json:"label"`
	Kind               string           `json:"kind"`
	AddressLine        string           `json:"addressLine"`
	Street             string           `json:"street"`
	Building           string           `json:"building"`
	Unit               string           `json:"unit"`
	Floor              string           `json:"floor"`
	LandmarkNote       string           `json:"landmarkNote"`
	RecipientName      string           `json:"recipientName"`
	RecipientPhone     string           `json:"recipientPhone"`
	Location           *branch.GeoPoint `json:"location"`
	CoordinateSource   string           `json:"coordinateSource"`
	VerificationStatus string           `json:"verificationStatus"`
	IsDefault          bool             `json:"isDefault"`
	Version            int              `json:"version"`
}

type CreateAddressInput struct {
	Label            string           `json:"label"`
	Kind             string           `json:"kind"`
	AddressLine      string           `json:"addressLine"`
	Street           string           `json:"street"`
	Building         string           `json:"building"`
	Unit             string           `json:"unit"`
	Floor            string           `json:"floor"`
	LandmarkNote     string           `json:"landmarkNote"`
	RecipientName    string           `json:"recipientName"`
	RecipientPhone   string           `json:"recipientPhone"`
	Location         *branch.GeoPoint `json:"location"`
	CoordinateSource string           `json:"coordinateSource"`
	IsDefault        bool             `json:"isDefault"`
}

type UpdateAddressInput struct {
	ExpectedVersion int              `json:"expectedVersion"`
	Label           *string          `json:"label"`
	Kind            *string          `json:"kind"`
	AddressLine     *string          `json:"addressLine"`
	Street          *string          `json:"street"`
	Building        *string          `json:"building"`
	Unit            *string          `json:"unit"`
	Floor           *string          `json:"floor"`
	LandmarkNote    *string          `json:"landmarkNote"`
	RecipientName   *string          `json:"recipientName"`
	RecipientPhone  *string          `json:"recipientPhone"`
	Location        *branch.GeoPoint `json:"location"`
	IsDefault       *bool            `json:"isDefault"`
}

type Service struct {
	pool *pgxpool.Pool
	clk  clock.Clock
}

func NewService(pool *pgxpool.Pool, clk clock.Clock) *Service {
	return &Service{pool: pool, clk: clk}
}

func scanAddress(row pgx.Row) (Address, error) {
	var a Address
	var lat, lng *float64
	err := row.Scan(
		&a.ID, &a.CustomerID, &a.Label, &a.Kind, &a.AddressLine,
		&a.Street, &a.Building, &a.Unit, &a.Floor, &a.LandmarkNote,
		&a.RecipientName, &a.RecipientPhone, &lat, &lng,
		&a.CoordinateSource, &a.VerificationStatus, &a.IsDefault, &a.Version,
	)
	if err != nil {
		return Address{}, err
	}
	if lat != nil && lng != nil {
		a.Location = &branch.GeoPoint{Lat: *lat, Lng: *lng}
	}
	return a, nil
}

const addressSelect = `
	id, customer_id, label, kind, address_line,
	street, building, unit, floor, landmark_note,
	recipient_name, recipient_phone, lat, lng,
	coordinate_source, verification_status, is_default, version
`

func (s *Service) ListAddresses(ctx context.Context, customerID uuid.UUID) ([]Address, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT `+addressSelect+`
		FROM customer_addresses
		WHERE customer_id = $1 AND archived_at IS NULL
		ORDER BY is_default DESC, created_at DESC
	`, customerID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Address{}
	for rows.Next() {
		a, err := scanAddress(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, a)
	}
	return out, rows.Err()
}

func (s *Service) CreateAddress(ctx context.Context, customerID uuid.UUID, in CreateAddressInput) (Address, error) {
	if strings.TrimSpace(in.Label) == "" || strings.TrimSpace(in.AddressLine) == "" || strings.TrimSpace(in.RecipientName) == "" || strings.TrimSpace(in.RecipientPhone) == "" {
		return Address{}, httpapi.Unprocessable("INVALID_ADDRESS", "Label, alamat, nama penerima, dan nomor telepon wajib diisi.", nil)
	}
	kind := in.Kind
	if kind == "" {
		kind = "house"
	}
	if kind != "house" && kind != "apartment" && kind != "office" {
		return Address{}, httpapi.Unprocessable("INVALID_ADDRESS_KIND", "Jenis alamat tidak valid.", nil)
	}

	var latPtr, lngPtr *float64
	coordSource := "manual_pending"
	verifyStatus := "pending"
	if in.Location != nil {
		if err := branch.ValidatePoint(*in.Location); err != nil {
			return Address{}, err
		}
		lat, lng := in.Location.Lat, in.Location.Lng
		latPtr, lngPtr = &lat, &lng
		coordSource = in.CoordinateSource
		if coordSource == "" || coordSource == "manual_pending" {
			coordSource = "pin"
		}
		verifyStatus = "verified"
	}

	var out Address
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		if in.IsDefault {
			if _, err := tx.Exec(ctx, `UPDATE customer_addresses SET is_default = false WHERE customer_id = $1 AND is_default = true`, customerID); err != nil {
				return err
			}
		}
		id := uuid.Must(uuid.NewV7())
		row := tx.QueryRow(ctx, `
			INSERT INTO customer_addresses (
				id, customer_id, label, kind, address_line, street, building, unit, floor,
				landmark_note, recipient_name, recipient_phone, lat, lng, location,
				coordinate_source, verification_status, is_default
			) VALUES (
				$1, $2, $3, $4, $5, $6, $7, $8, $9,
				$10, $11, $12, $13, $14,
				CASE WHEN $13::double precision IS NOT NULL AND $14::double precision IS NOT NULL
				     THEN ST_SetSRID(ST_MakePoint($14, $13), 4326)::geography
				     ELSE NULL END,
				$15, $16, $17
			)
			RETURNING `+addressSelect,
			id, customerID, strings.TrimSpace(in.Label), kind, strings.TrimSpace(in.AddressLine),
			strings.TrimSpace(in.Street), strings.TrimSpace(in.Building), strings.TrimSpace(in.Unit), strings.TrimSpace(in.Floor),
			strings.TrimSpace(in.LandmarkNote), strings.TrimSpace(in.RecipientName), strings.TrimSpace(in.RecipientPhone),
			latPtr, lngPtr, coordSource, verifyStatus, in.IsDefault,
		)
		var err error
		out, err = scanAddress(row)
		return err
	})
	return out, err
}

func (s *Service) UpdateAddress(ctx context.Context, customerID, addressID uuid.UUID, in UpdateAddressInput) (Address, error) {
	if in.Location != nil {
		if err := branch.ValidatePoint(*in.Location); err != nil {
			return Address{}, err
		}
	}
	var out Address
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		before, err := scanAddress(tx.QueryRow(ctx, `
			SELECT `+addressSelect+` FROM customer_addresses
			WHERE id = $1 AND customer_id = $2 AND archived_at IS NULL FOR UPDATE
		`, addressID, customerID))
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ADDRESS_NOT_FOUND", "Alamat tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if before.Version != in.ExpectedVersion {
			v := before.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Alamat telah diubah di sesi lain.", &v)
		}

		label := pickStr(in.Label, before.Label)
		kind := pickStr(in.Kind, before.Kind)
		line := pickStr(in.AddressLine, before.AddressLine)
		street := pickStr(in.Street, before.Street)
		building := pickStr(in.Building, before.Building)
		unit := pickStr(in.Unit, before.Unit)
		floor := pickStr(in.Floor, before.Floor)
		landmark := pickStr(in.LandmarkNote, before.LandmarkNote)
		recipName := pickStr(in.RecipientName, before.RecipientName)
		recipPhone := pickStr(in.RecipientPhone, before.RecipientPhone)
		isDef := before.IsDefault
		if in.IsDefault != nil {
			isDef = *in.IsDefault
		}
		loc := before.Location
		coordSrc := before.CoordinateSource
		verStatus := before.VerificationStatus
		if in.Location != nil {
			loc = in.Location
			coordSrc = "pin"
			verStatus = "verified"
		}
		var latPtr, lngPtr *float64
		if loc != nil {
			lat, lng := loc.Lat, loc.Lng
			latPtr, lngPtr = &lat, &lng
		}

		if isDef {
			if _, err := tx.Exec(ctx, `UPDATE customer_addresses SET is_default = false WHERE customer_id = $1 AND id <> $2`, customerID, addressID); err != nil {
				return err
			}
		}

		out, err = scanAddress(tx.QueryRow(ctx, `
			UPDATE customer_addresses
			SET label = $3, kind = $4, address_line = $5, street = $6, building = $7, unit = $8,
			    floor = $9, landmark_note = $10, recipient_name = $11, recipient_phone = $12,
			    lat = $13, lng = $14,
			    location = CASE WHEN $13::double precision IS NOT NULL AND $14::double precision IS NOT NULL
			                    THEN ST_SetSRID(ST_MakePoint($14, $13), 4326)::geography
			                    ELSE NULL END,
			    coordinate_source = $15, verification_status = $16, is_default = $17, version = version + 1
			WHERE id = $1 AND customer_id = $2 AND version = $18
			RETURNING `+addressSelect,
			addressID, customerID, label, kind, line, street, building, unit, floor, landmark,
			recipName, recipPhone, latPtr, lngPtr, coordSrc, verStatus, isDef, in.ExpectedVersion,
		))
		return err
	})
	return out, err
}

func (s *Service) ArchiveAddress(ctx context.Context, customerID, addressID uuid.UUID) error {
	tag, err := s.pool.Exec(ctx, `
		UPDATE customer_addresses SET archived_at = $3, is_default = false
		WHERE id = $1 AND customer_id = $2 AND archived_at IS NULL
	`, addressID, customerID, s.clk.Now())
	if err != nil {
		return err
	}
	if tag.RowsAffected() == 0 {
		return httpapi.NotFound("ADDRESS_NOT_FOUND", "Alamat tidak ditemukan.")
	}
	return nil
}

func pickStr(in *string, fallback string) string {
	if in == nil {
		return fallback
	}
	return strings.TrimSpace(*in)
}

type Handler struct {
	svc    *Service
	logger *slog.Logger
}

func NewHandler(svc *Service, logger *slog.Logger) *Handler {
	return &Handler{svc: svc, logger: logger}
}

func (h *Handler) HandleListAddresses(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	items, err := h.svc.ListAddresses(r.Context(), p.User.ID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleCreateAddress(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in CreateAddressInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	a, err := h.svc.CreateAddress(r.Context(), p.User.ID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, a)
}

func (h *Handler) HandleUpdateAddress(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	addrID, err := uuid.Parse(chi.URLParam(r, "addressId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "addressId tidak valid."))
		return
	}
	var in UpdateAddressInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	a, err := h.svc.UpdateAddress(r.Context(), p.User.ID, addrID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, a)
}

func (h *Handler) HandleArchiveAddress(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	addrID, err := uuid.Parse(chi.URLParam(r, "addressId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "addressId tidak valid."))
		return
	}
	if err := h.svc.ArchiveAddress(r.Context(), p.User.ID, addrID); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
