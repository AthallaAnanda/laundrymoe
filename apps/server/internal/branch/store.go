package branch

import (
	"context"
	"encoding/json"
	"errors"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool *pgxpool.Pool
}

func NewStore(pool *pgxpool.Pool) *Store {
	return &Store{pool: pool}
}

const branchSelectCols = `
	id, code, name, timezone, address_text, phone, lat, lng,
	coverage_type, radius_m,
	CASE WHEN coverage IS NOT NULL THEN ST_AsGeoJSON(coverage::geometry) ELSE NULL END,
	coverage_version_no, priority, operating_hours, status, version, created_at, updated_at
`

func scanBranch(row pgx.Row) (Branch, error) {
	var b Branch
	var covJSON *string
	var hoursJSON []byte
	err := row.Scan(
		&b.ID, &b.Code, &b.Name, &b.Timezone, &b.AddressText, &b.Phone, &b.Location.Lat, &b.Location.Lng,
		&b.CoverageType, &b.RadiusMeters, &covJSON,
		&b.CoverageVersionNo, &b.Priority, &hoursJSON, &b.Status, &b.Version, &b.CreatedAt, &b.UpdatedAt,
	)
	if err != nil {
		return Branch{}, err
	}
	if covJSON != nil && *covJSON != "" {
		var mp GeoMultiPolygon
		if err := json.Unmarshal([]byte(*covJSON), &mp); err == nil {
			b.Coverage = &mp
		}
	}
	b.OperatingHours = map[string]any{}
	if len(hoursJSON) > 0 {
		_ = json.Unmarshal(hoursJSON, &b.OperatingHours)
	}
	return b, nil
}

func (s *Store) ListPublicActive(ctx context.Context) ([]Branch, error) {
	rows, err := s.pool.Query(ctx, `SELECT `+branchSelectCols+` FROM branches WHERE status = 'active' ORDER BY priority DESC, name ASC`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Branch{}
	for rows.Next() {
		b, err := scanBranch(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, rows.Err()
}

func (s *Store) ListScoped(ctx context.Context, isGlobal bool, branchIDs []uuid.UUID, statusFilter string) ([]Branch, error) {
	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `
			SELECT `+branchSelectCols+`
			FROM branches
			WHERE ($1 = '' OR status = $1)
			ORDER BY priority DESC, name ASC
		`, statusFilter)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT `+branchSelectCols+`
			FROM branches
			WHERE id = ANY($1) AND ($2 = '' OR status = $2)
			ORDER BY priority DESC, name ASC
		`, branchIDs, statusFilter)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Branch{}
	for rows.Next() {
		b, err := scanBranch(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, b)
	}
	return out, rows.Err()
}

func (s *Store) GetByID(ctx context.Context, q interface {
	QueryRow(context.Context, string, ...any) pgx.Row
}, id uuid.UUID) (Branch, error) {
	if q == nil {
		q = s.pool
	}
	return scanBranch(q.QueryRow(ctx, `SELECT `+branchSelectCols+` FROM branches WHERE id = $1`, id))
}

// CheckCoverage queries PostGIS across all active branches supporting both radius (ST_DWithin)
// and MultiPolygon (ST_Covers), ordered by priority DESC then distance ASC (ADR-0003).
func (s *Store) CheckCoverage(ctx context.Context, p GeoPoint) ([]EligibleBranch, error) {
	rows, err := s.pool.Query(ctx, `
		WITH target AS (
			SELECT ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography AS pt
		)
		SELECT b.id, b.code, b.name,
		       ST_Distance(b.location, target.pt) AS distance_m,
		       b.priority,
		       cv.id AS coverage_version_id
		FROM branches b
		CROSS JOIN target
		JOIN branch_coverage_versions cv
		  ON cv.branch_id = b.id AND cv.version_no = b.coverage_version_no
		WHERE b.status = 'active'
		  AND (
			(b.coverage_type = 'radius' AND ST_DWithin(b.location, target.pt, b.radius_m))
			OR (b.coverage_type = 'polygon' AND b.coverage IS NOT NULL AND ST_Covers(b.coverage, target.pt))
		  )
		ORDER BY b.priority DESC, distance_m ASC
	`, p.Lng, p.Lat)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []EligibleBranch{}
	for rows.Next() {
		var eb EligibleBranch
		if err := rows.Scan(&eb.BranchID, &eb.Code, &eb.Name, &eb.DistanceMeters, &eb.Priority, &eb.CoverageVersionID); err != nil {
			return nil, err
		}
		out = append(out, eb)
	}
	return out, rows.Err()
}

// PreviewCoverageImpact dry-runs a proposed radius or polygon against all verified saved customer addresses.
func (s *Store) PreviewCoverageImpact(ctx context.Context, branchID uuid.UUID, nextType string, nextRadius *int, nextPolyGeoJSON string) (CoveragePreview, error) {
	var polyParam *string
	if nextPolyGeoJSON != "" {
		polyParam = &nextPolyGeoJSON
	}
	var out CoveragePreview
	err := s.pool.QueryRow(ctx, `
		WITH b AS (
			SELECT location, coverage_type, radius_m, coverage
			FROM branches WHERE id = $1
		),
		proposed AS (
			SELECT CASE WHEN $2 = 'polygon' AND $4::text IS NOT NULL
			            THEN ST_SetSRID(ST_GeomFromGeoJSON($4::text), 4326)::geography
			            ELSE NULL END AS geom
		),
		eval AS (
			SELECT
				(
					(b.coverage_type = 'radius' AND ST_DWithin(b.location, a.location, b.radius_m))
					OR (b.coverage_type = 'polygon' AND b.coverage IS NOT NULL AND ST_Covers(b.coverage, a.location))
				) AS cur_in,
				(
					($2 = 'radius' AND ST_DWithin(b.location, a.location, $3::int))
					OR ($2 = 'polygon' AND proposed.geom IS NOT NULL AND ST_Covers(proposed.geom, a.location))
				) AS next_in
			FROM customer_addresses a
			CROSS JOIN b
			CROSS JOIN proposed
			WHERE a.archived_at IS NULL AND a.location IS NOT NULL
		)
		SELECT
			count(*) FILTER (WHERE cur_in),
			count(*) FILTER (WHERE next_in),
			count(*) FILTER (WHERE cur_in AND NOT next_in),
			count(*) FILTER (WHERE NOT cur_in AND next_in)
		FROM eval
	`, branchID, nextType, nextRadius, polyParam).Scan(
		&out.CurrentCoveredAddresses,
		&out.NextCoveredAddresses,
		&out.NewlyUncoveredAddresses,
		&out.NewlyCoveredAddresses,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return out, nil
	}
	return out, err
}

func (s *Store) ListCoverageVersions(ctx context.Context, branchID uuid.UUID) ([]CoverageVersion, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, branch_id, version_no, coverage_type, radius_m,
		       CASE WHEN coverage IS NOT NULL THEN ST_AsGeoJSON(coverage::geometry) ELSE NULL END,
		       priority, reason, affected_address_count, created_at
		FROM branch_coverage_versions
		WHERE branch_id = $1
		ORDER BY version_no DESC
	`, branchID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []CoverageVersion{}
	for rows.Next() {
		var cv CoverageVersion
		var covJSON *string
		if err := rows.Scan(&cv.ID, &cv.BranchID, &cv.VersionNo, &cv.CoverageType, &cv.RadiusMeters, &covJSON, &cv.Priority, &cv.Reason, &cv.AffectedAddressCount, &cv.CreatedAt); err != nil {
			return nil, err
		}
		if covJSON != nil && *covJSON != "" {
			var mp GeoMultiPolygon
			if err := json.Unmarshal([]byte(*covJSON), &mp); err == nil {
				cv.Coverage = &mp
			}
		}
		out = append(out, cv)
	}
	return out, rows.Err()
}
