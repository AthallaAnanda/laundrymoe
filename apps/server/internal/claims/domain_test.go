package claims

import (
	"testing"
	"time"
)

func TestClaimWindow48Hours(t *testing.T) {
	handedOver := time.Date(2026, 11, 25, 10, 0, 0, 0, time.UTC)
	if IsLateClaim(handedOver, handedOver.Add(48*time.Hour)) {
		t.Fatalf("expected claim at exact 48h boundary to be on time")
	}
	if !IsLateClaim(handedOver, handedOver.Add(48*time.Hour+time.Second)) {
		t.Fatalf("expected claim 1s past 48h to require escalation")
	}
}
