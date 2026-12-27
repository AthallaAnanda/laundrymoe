package httpapi

import (
	"testing"
	"time"
)

func TestRateLimiterBlocksAndResetsWindow(t *testing.T) {
	now := time.Date(2026, 11, 27, 9, 0, 0, 0, time.UTC)
	rl := NewRateLimiter(2, time.Minute, func() time.Time { return now })

	if ok, _ := rl.Allow("10.0.0.1"); !ok {
		t.Fatalf("1st request should pass")
	}
	if ok, _ := rl.Allow("10.0.0.1"); !ok {
		t.Fatalf("2nd request should pass")
	}
	if ok, retry := rl.Allow("10.0.0.1"); ok || retry < 1 {
		t.Fatalf("3rd request should be rate limited, got ok=%v retry=%d", ok, retry)
	}
	// Separate IP remains unaffected
	if ok, _ := rl.Allow("10.0.0.2"); !ok {
		t.Fatalf("other IP should not be rate limited")
	}
	// After window expires, IP is allowed again
	now = now.Add(61 * time.Second)
	if ok, _ := rl.Allow("10.0.0.1"); !ok {
		t.Fatalf("request after window reset should pass")
	}
}
