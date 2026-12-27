package branch

import (
	"encoding/json"
	"fmt"
	"regexp"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

var branchCodeRe = regexp.MustCompile(`^[A-Z0-9][A-Z0-9_-]{1,23}$`)

type GeoPoint struct {
	Lat float64 `json:"lat"`
	Lng float64 `json:"lng"`
}

type GeoMultiPolygon struct {
	Type        string          `json:"type"`
	Coordinates [][][][]float64 `json:"coordinates"`
}

type Branch struct {
	ID                uuid.UUID        `json:"id"`
	Code              string           `json:"code"`
	Name              string           `json:"name"`
	Timezone          string           `json:"timezone"`
	AddressText       string           `json:"addressText"`
	Phone             string           `json:"phone"`
	Location          GeoPoint         `json:"location"`
	CoverageType      string           `json:"coverageType"` // "radius" | "polygon"
	RadiusMeters      *int             `json:"radiusMeters"`
	Coverage          *GeoMultiPolygon `json:"coverage"`
	CoverageVersionNo int              `json:"coverageVersionNo"`
	Priority          int              `json:"priority"`
	OperatingHours    map[string]any   `json:"operatingHours"`
	Status            string           `json:"status"` // "active" | "inactive" | "archived"
	Version           int              `json:"version"`
	CreatedAt         time.Time        `json:"createdAt"`
	UpdatedAt         time.Time        `json:"updatedAt"`
}

type CoverageVersion struct {
	ID                   uuid.UUID        `json:"id"`
	BranchID             uuid.UUID        `json:"branchId"`
	VersionNo            int              `json:"versionNo"`
	CoverageType         string           `json:"coverageType"`
	RadiusMeters         *int             `json:"radiusMeters"`
	Coverage             *GeoMultiPolygon `json:"coverage"`
	Priority             int              `json:"priority"`
	Reason               string           `json:"reason"`
	AffectedAddressCount int              `json:"affectedAddressCount"`
	CreatedAt            time.Time        `json:"createdAt"`
}

type CoveragePreview struct {
	CurrentCoveredAddresses int `json:"currentCoveredAddresses"`
	NextCoveredAddresses    int `json:"nextCoveredAddresses"`
	NewlyUncoveredAddresses int `json:"newlyUncoveredAddresses"`
	NewlyCoveredAddresses   int `json:"newlyCoveredAddresses"`
}

type EligibleBranch struct {
	BranchID          uuid.UUID `json:"branchId"`
	Code              string    `json:"code"`
	Name              string    `json:"name"`
	DistanceMeters    float64   `json:"distanceMeters"`
	Priority          int       `json:"priority"`
	CoverageVersionID uuid.UUID `json:"coverageVersionId"`
}

type CoverageCheckResult struct {
	Covered             bool             `json:"covered"`
	Reason              *string          `json:"reason"`
	RecommendedBranchID *uuid.UUID       `json:"recommendedBranchId"`
	EligibleBranches    []EligibleBranch `json:"eligibleBranches"`
}

func ValidatePoint(p GeoPoint) error {
	if p.Lat < -90 || p.Lat > 90 || p.Lng < -180 || p.Lng > 180 {
		return httpapi.Unprocessable("INVALID_COORDINATE", "Koordinat lat/lng di luar batas valid.", nil)
	}
	return nil
}

func ValidateCoverage(covType string, radius *int, poly *GeoMultiPolygon) (string, error) {
	switch covType {
	case "radius":
		if radius == nil || *radius < 100 || *radius > 100000 {
			return "", httpapi.Unprocessable("INVALID_RADIUS", "Radius cakupan harus antara 100 dan 100.000 meter.", map[string][]string{"radiusMeters": {"Harus antara 100 dan 100000 meter"}})
		}
		return "", nil
	case "polygon":
		if poly == nil || poly.Type != "MultiPolygon" || len(poly.Coordinates) == 0 {
			return "", httpapi.Unprocessable("INVALID_POLYGON", "GeoJSON MultiPolygon wajib diisi untuk cakupan polygon.", map[string][]string{"coverage": {"Harus bertipe MultiPolygon"}})
		}
		for _, polygon := range poly.Coordinates {
			if len(polygon) == 0 {
				return "", httpapi.Unprocessable("INVALID_POLYGON", "Polygon tidak boleh kosong.", nil)
			}
			for _, ring := range polygon {
				if len(ring) < 4 {
					return "", httpapi.Unprocessable("INVALID_POLYGON", "Ring polygon minimal memiliki 4 titik tertutup.", nil)
				}
				first, last := ring[0], ring[len(ring)-1]
				if len(first) != 2 || len(last) != 2 || first[0] != last[0] || first[1] != last[1] {
					return "", httpapi.Unprocessable("INVALID_POLYGON", "Ring polygon harus tertutup (titik pertama = titik terakhir).", nil)
				}
				for _, pt := range ring {
					if len(pt) != 2 || pt[0] < -180 || pt[0] > 180 || pt[1] < -90 || pt[1] > 90 {
						return "", httpapi.Unprocessable("INVALID_POLYGON", "Koordinat polygon [lng, lat] tidak valid.", nil)
					}
				}
			}
		}
		raw, err := json.Marshal(poly)
		if err != nil {
			return "", fmt.Errorf("marshal polygon: %w", err)
		}
		return string(raw), nil
	default:
		return "", httpapi.Unprocessable("INVALID_COVERAGE_TYPE", "coverageType harus radius atau polygon.", nil)
	}
}

func ValidateCode(code string) (string, error) {
	norm := strings.ToUpper(strings.TrimSpace(code))
	if !branchCodeRe.MatchString(norm) {
		return "", httpapi.Unprocessable("INVALID_BRANCH_CODE", "Kode cabang harus 2–24 karakter alfanumerik huruf besar/tanda hubung.", map[string][]string{"code": {"Format kode tidak valid"}})
	}
	return norm, nil
}
