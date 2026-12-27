package branch

import "testing"

func TestValidateCoverageRadiusAndPolygon(t *testing.T) {
	r := 5000
	if _, err := ValidateCoverage("radius", &r, nil); err != nil {
		t.Fatalf("expected valid 5km radius, got %v", err)
	}
	badR := 50
	if _, err := ValidateCoverage("radius", &badR, nil); err == nil {
		t.Fatalf("expected radius <100m to fail")
	}

	validPoly := &GeoMultiPolygon{
		Type: "MultiPolygon",
		Coordinates: [][][][]float64{
			{
				{
					{112.73, -7.25},
					{112.76, -7.25},
					{112.76, -7.28},
					{112.73, -7.28},
					{112.73, -7.25},
				},
			},
		},
	}
	raw, err := ValidateCoverage("polygon", nil, validPoly)
	if err != nil || raw == "" {
		t.Fatalf("expected valid closed MultiPolygon, got err=%v", err)
	}

	unclosedPoly := &GeoMultiPolygon{
		Type: "MultiPolygon",
		Coordinates: [][][][]float64{
			{
				{
					{112.73, -7.25},
					{112.76, -7.25},
					{112.76, -7.28},
					{112.73, -7.28},
				},
			},
		},
	}
	if _, err := ValidateCoverage("polygon", nil, unclosedPoly); err == nil {
		t.Fatalf("expected unclosed polygon ring to fail")
	}
}

func TestValidateCode(t *testing.T) {
	code, err := ValidateCode(" sby-pusat ")
	if err != nil || code != "SBY-PUSAT" {
		t.Fatalf("expected SBY-PUSAT, got %q (err=%v)", code, err)
	}
	if _, err := ValidateCode("bad code!"); err == nil {
		t.Fatalf("expected invalid branch code to fail")
	}
}
