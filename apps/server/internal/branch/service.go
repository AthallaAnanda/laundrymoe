package branch

import (
	"context"
	"encoding/json"
	"errors"
	"strings"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type Service struct {
	pool     *pgxpool.Pool
	store    *Store
	idStore  *identity.Store
	catalog  *identity.CatalogIndex
	clk      clock.Clock
}

func NewService(pool *pgxpool.Pool, catalog *identity.CatalogIndex, clk clock.Clock) *Service {
	return &Service{
		pool:    pool,
		store:   NewStore(pool),
		idStore: identity.NewStore(pool),
		catalog: catalog,
		clk:     clk,
	}
}

func (s *Service) ListPublicBranches(ctx context.Context) ([]Branch, error) {
	return s.store.ListPublicActive(ctx)
}

func (s *Service) CheckCoverage(ctx context.Context, p GeoPoint) (CoverageCheckResult, error) {
	if err := ValidatePoint(p); err != nil {
		return CoverageCheckResult{}, err
	}
	eligible, err := s.store.CheckCoverage(ctx, p)
	if err != nil {
		return CoverageCheckResult{}, err
	}
	if len(eligible) == 0 {
		reason := "Alamat di luar area jangkauan cabang aktif LaundryMoe."
		return CoverageCheckResult{
			Covered:          false,
			Reason:           &reason,
			EligibleBranches: []EligibleBranch{},
		}, nil
	}
	rec := eligible[0].BranchID
	return CoverageCheckResult{
		Covered:             true,
		RecommendedBranchID: &rec,
		EligibleBranches:    eligible,
	}, nil
}

func (s *Service) ListStaffBranches(ctx context.Context, actor identity.EffectiveAccess, statusFilter string) ([]Branch, error) {
	isGlobal, branchIDs := s.catalog.AuthorizedBranchIDs(actor, "branches.read")
	if !isGlobal && len(branchIDs) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin branches.read diperlukan.")
	}
	return s.store.ListScoped(ctx, isGlobal, branchIDs, statusFilter)
}

func (s *Service) GetStaffBranch(ctx context.Context, actor identity.EffectiveAccess, branchID uuid.UUID) (Branch, error) {
	if err := s.catalog.Require(actor, "branches.read", &branchID); err != nil {
		return Branch{}, err
	}
	b, err := s.store.GetByID(ctx, nil, branchID)
	if errors.Is(err, pgx.ErrNoRows) {
		return Branch{}, httpapi.NotFound("BRANCH_NOT_FOUND", "Cabang tidak ditemukan.")
	}
	return b, err
}

type CreateBranchInput struct {
	Code           string           `json:"code"`
	Name           string           `json:"name"`
	Timezone       string           `json:"timezone"`
	AddressText    string           `json:"addressText"`
	Phone          string           `json:"phone"`
	Location       GeoPoint         `json:"location"`
	CoverageType   string           `json:"coverageType"`
	RadiusMeters   *int             `json:"radiusMeters"`
	Coverage       *GeoMultiPolygon `json:"coverage"`
	Priority       *int             `json:"priority"`
	OperatingHours map[string]any   `json:"operatingHours"`
}

func (s *Service) CreateBranch(ctx context.Context, actor identity.EffectiveAccess, in CreateBranchInput) (Branch, error) {
	// Creating a brand-new branch requires global branches.create authority.
	if err := s.catalog.Require(actor, "branches.create", nil); err != nil {
		return Branch{}, err
	}
	code, err := ValidateCode(in.Code)
	if err != nil {
		return Branch{}, err
	}
	if strings.TrimSpace(in.Name) == "" || strings.TrimSpace(in.AddressText) == "" {
		return Branch{}, httpapi.Unprocessable("INVALID_BRANCH_INPUT", "Nama dan alamat cabang wajib diisi.", nil)
	}
	if err := ValidatePoint(in.Location); err != nil {
		return Branch{}, err
	}
	polyJSON, err := ValidateCoverage(in.CoverageType, in.RadiusMeters, in.Coverage)
	if err != nil {
		return Branch{}, err
	}
	tz := strings.TrimSpace(in.Timezone)
	if tz == "" {
		tz = "Asia/Jakarta"
	}
	prio := 100
	if in.Priority != nil {
		prio = *in.Priority
	}
	hours := in.OperatingHours
	if hours == nil {
		hours = map[string]any{}
	}
	hoursBytes, err := json.Marshal(hours)
	if err != nil {
		return Branch{}, err
	}

	var polyParam *string
	if polyJSON != "" {
		polyParam = &polyJSON
	}

	var created Branch
	err = db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		branchID := uuid.Must(uuid.NewV7())
		_, err := tx.Exec(ctx, `
			INSERT INTO branches (
				id, code, name, timezone, address_text, phone, lat, lng, location,
				coverage_type, radius_m, coverage, coverage_version_no, priority, operating_hours, status, created_by
			) VALUES (
				$1, $2, $3, $4, $5, $6, $7, $8,
				ST_SetSRID(ST_MakePoint($8, $7), 4326)::geography,
				$9, $10,
				CASE WHEN $11::text IS NOT NULL THEN ST_SetSRID(ST_GeomFromGeoJSON($11::text), 4326)::geography ELSE NULL END,
				1, $12, $13::jsonb, 'active', $14
			)
		`, branchID, code, strings.TrimSpace(in.Name), tz, strings.TrimSpace(in.AddressText), strings.TrimSpace(in.Phone),
			in.Location.Lat, in.Location.Lng, in.CoverageType, in.RadiusMeters, polyParam, prio, string(hoursBytes), actor.User.ID)
		if err != nil {
			return httpapi.Conflict("BRANCH_CODE_EXISTS", "Kode cabang sudah digunakan.", nil)
		}

		cvID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO branch_coverage_versions (
				id, branch_id, version_no, coverage_type, radius_m, coverage, priority, reason, affected_address_count, changed_by
			) VALUES (
				$1, $2, 1, $3, $4,
				CASE WHEN $5::text IS NOT NULL THEN ST_SetSRID(ST_GeomFromGeoJSON($5::text), 4326)::geography ELSE NULL END,
				$6, 'Initial branch coverage', 0, $7
			)
		`, cvID, branchID, in.CoverageType, in.RadiusMeters, polyParam, prio, actor.User.ID); err != nil {
			return err
		}

		created, err = s.store.GetByID(ctx, tx, branchID)
		if err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "branches.create", "branch.create", "branch", branchID.String(), "", nil, created)
	})
	return created, err
}

type UpdateBranchInput struct {
	ExpectedVersion int            `json:"expectedVersion"`
	Name            *string        `json:"name"`
	AddressText     *string        `json:"addressText"`
	Phone           *string        `json:"phone"`
	Location        *GeoPoint      `json:"location"`
	Priority        *int           `json:"priority"`
	OperatingHours  map[string]any `json:"operatingHours"`
	Status          *string        `json:"status"`
}

func (s *Service) UpdateBranch(ctx context.Context, actor identity.EffectiveAccess, branchID uuid.UUID, in UpdateBranchInput) (Branch, error) {
	if err := s.catalog.Require(actor, "branches.update", &branchID); err != nil {
		return Branch{}, err
	}
	if in.Location != nil {
		if err := ValidatePoint(*in.Location); err != nil {
			return Branch{}, err
		}
	}
	if in.Status != nil && *in.Status != "active" && *in.Status != "inactive" {
		return Branch{}, httpapi.Unprocessable("INVALID_STATUS", "Gunakan endpoint archive untuk mengarsipkan cabang.", nil)
	}

	var updated Branch
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		before, err := s.store.GetByID(ctx, tx, branchID)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("BRANCH_NOT_FOUND", "Cabang tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if before.Status == "archived" {
			return httpapi.Conflict("BRANCH_ARCHIVED", "Cabang yang diarsipkan harus diaktifkan ulang sebelum diubah.", nil)
		}
		if before.Version != in.ExpectedVersion {
			v := before.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Data cabang telah berubah.", &v)
		}

		name := before.Name
		if in.Name != nil && strings.TrimSpace(*in.Name) != "" {
			name = strings.TrimSpace(*in.Name)
		}
		addr := before.AddressText
		if in.AddressText != nil && strings.TrimSpace(*in.AddressText) != "" {
			addr = strings.TrimSpace(*in.AddressText)
		}
		phone := before.Phone
		if in.Phone != nil {
			phone = strings.TrimSpace(*in.Phone)
		}
		loc := before.Location
		if in.Location != nil {
			loc = *in.Location
		}
		prio := before.Priority
		if in.Priority != nil {
			prio = *in.Priority
		}
		hours := before.OperatingHours
		if in.OperatingHours != nil {
			hours = in.OperatingHours
		}
		hoursBytes, err := json.Marshal(hours)
		if err != nil {
			return err
		}
		status := before.Status
		if in.Status != nil {
			status = *in.Status
		}

		tag, err := tx.Exec(ctx, `
			UPDATE branches
			SET name = $2, address_text = $3, phone = $4,
			    lat = $5, lng = $6, location = ST_SetSRID(ST_MakePoint($6, $5), 4326)::geography,
			    priority = $7, operating_hours = $8::jsonb, status = $9, version = version + 1
			WHERE id = $1 AND version = $10
		`, branchID, name, addr, phone, loc.Lat, loc.Lng, prio, string(hoursBytes), status, in.ExpectedVersion)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return httpapi.Conflict("VERSION_CONFLICT", "Data cabang telah berubah.", nil)
		}

		updated, err = s.store.GetByID(ctx, tx, branchID)
		if err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "branches.update", "branch.update", "branch", branchID.String(), "", before, updated)
	})
	return updated, err
}

func (s *Service) ArchiveBranch(ctx context.Context, actor identity.EffectiveAccess, branchID uuid.UUID, active bool, expectedVersion int, reason string) (Branch, error) {
	if err := s.catalog.Require(actor, "branches.archive", &branchID); err != nil {
		return Branch{}, err
	}
	var updated Branch
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		before, err := s.store.GetByID(ctx, tx, branchID)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("BRANCH_NOT_FOUND", "Cabang tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if before.Version != expectedVersion {
			v := before.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Data cabang telah berubah.", &v)
		}

		nextStatus := "archived"
		var archivedAt any = now
		if active {
			nextStatus = "active"
			archivedAt = nil
		}
		tag, err := tx.Exec(ctx, `
			UPDATE branches
			SET status = $2, archived_at = $3, version = version + 1
			WHERE id = $1 AND version = $4
		`, branchID, nextStatus, archivedAt, expectedVersion)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return httpapi.Conflict("VERSION_CONFLICT", "Data cabang telah berubah.", nil)
		}
		updated, err = s.store.GetByID(ctx, tx, branchID)
		if err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "branches.archive", "branch.archive", "branch", branchID.String(), reason, before, updated)
	})
	return updated, err
}

type UpdateCoverageInput struct {
	ExpectedVersion int              `json:"expectedVersion"`
	CoverageType    string           `json:"coverageType"`
	RadiusMeters    *int             `json:"radiusMeters"`
	Coverage        *GeoMultiPolygon `json:"coverage"`
	Priority        *int             `json:"priority"`
	Reason          string           `json:"reason"`
}

func (s *Service) PreviewCoverage(ctx context.Context, actor identity.EffectiveAccess, branchID uuid.UUID, covType string, radius *int, poly *GeoMultiPolygon) (CoveragePreview, error) {
	if err := s.catalog.Require(actor, "branches.update", &branchID); err != nil {
		return CoveragePreview{}, err
	}
	polyJSON, err := ValidateCoverage(covType, radius, poly)
	if err != nil {
		return CoveragePreview{}, err
	}
	return s.store.PreviewCoverageImpact(ctx, branchID, covType, radius, polyJSON)
}

func (s *Service) UpdateCoverage(ctx context.Context, actor identity.EffectiveAccess, branchID uuid.UUID, in UpdateCoverageInput) (Branch, error) {
	if err := s.catalog.Require(actor, "branches.update", &branchID); err != nil {
		return Branch{}, err
	}
	if strings.TrimSpace(in.Reason) == "" {
		return Branch{}, httpapi.Unprocessable("REASON_REQUIRED", "Alasan perubahan cakupan wajib diisi.", nil)
	}
	polyJSON, err := ValidateCoverage(in.CoverageType, in.RadiusMeters, in.Coverage)
	if err != nil {
		return Branch{}, err
	}
	preview, err := s.store.PreviewCoverageImpact(ctx, branchID, in.CoverageType, in.RadiusMeters, polyJSON)
	if err != nil {
		return Branch{}, err
	}
	var polyParam *string
	if polyJSON != "" {
		polyParam = &polyJSON
	}

	var updated Branch
	err = db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		before, err := s.store.GetByID(ctx, tx, branchID)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("BRANCH_NOT_FOUND", "Cabang tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if before.Version != in.ExpectedVersion {
			v := before.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Data cabang telah berubah.", &v)
		}
		prio := before.Priority
		if in.Priority != nil {
			prio = *in.Priority
		}
		nextCovVer := before.CoverageVersionNo + 1

		tag, err := tx.Exec(ctx, `
			UPDATE branches
			SET coverage_type = $2,
			    radius_m = $3,
			    coverage = CASE WHEN $4::text IS NOT NULL THEN ST_SetSRID(ST_GeomFromGeoJSON($4::text), 4326)::geography ELSE NULL END,
			    coverage_version_no = $5,
			    priority = $6,
			    version = version + 1
			WHERE id = $1 AND version = $7
		`, branchID, in.CoverageType, in.RadiusMeters, polyParam, nextCovVer, prio, in.ExpectedVersion)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return httpapi.Conflict("VERSION_CONFLICT", "Data cabang telah berubah.", nil)
		}

		cvID := uuid.Must(uuid.NewV7())
		if _, err := tx.Exec(ctx, `
			INSERT INTO branch_coverage_versions (
				id, branch_id, version_no, coverage_type, radius_m, coverage, priority, reason, affected_address_count, changed_by
			) VALUES (
				$1, $2, $3, $4, $5,
				CASE WHEN $6::text IS NOT NULL THEN ST_SetSRID(ST_GeomFromGeoJSON($6::text), 4326)::geography ELSE NULL END,
				$7, $8, $9, $10
			)
		`, cvID, branchID, nextCovVer, in.CoverageType, in.RadiusMeters, polyParam, prio, strings.TrimSpace(in.Reason), preview.NewlyUncoveredAddresses, actor.User.ID); err != nil {
			return err
		}

		updated, err = s.store.GetByID(ctx, tx, branchID)
		if err != nil {
			return err
		}
		return s.idStore.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, &branchID, "branches.update", "branch.coverage.update", "branch", branchID.String(), in.Reason, before, updated)
	})
	return updated, err
}

func (s *Service) ListCoverageVersions(ctx context.Context, actor identity.EffectiveAccess, branchID uuid.UUID) ([]CoverageVersion, error) {
	if err := s.catalog.Require(actor, "branches.read", &branchID); err != nil {
		return nil, err
	}
	return s.store.ListCoverageVersions(ctx, branchID)
}
