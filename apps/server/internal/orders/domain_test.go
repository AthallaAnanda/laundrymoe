package orders

import (
	"testing"
	"time"

	"github.com/google/uuid"
)

func TestCustomerCancellationEligibility(t *testing.T) {
	pickup := time.Date(2026, 11, 28, 3, 0, 0, 0, time.UTC) // 10:00 WIB
	base := OrderSummary{
		ID:            uuid.Must(uuid.NewV7()),
		Lifecycle:     "confirmed",
		PricingStatus: "estimated",
		PaymentStatus: "unpaid",
		CustodyHolder: "customer",
		PickupAt:      pickup,
	}

	if ok, _, _ := CheckCustomerCancellationEligibility(base, false, pickup.Add(-3*time.Hour)); !ok {
		t.Fatalf("expected cancellation allowed 3h before pickup")
	}
	if ok, _, _ := CheckCustomerCancellationEligibility(base, false, pickup.Add(-90*time.Minute)); ok {
		t.Fatalf("expected cancellation blocked <2h before pickup")
	}
	if ok, _, _ := CheckCustomerCancellationEligibility(base, true, pickup.Add(-3*time.Hour)); ok {
		t.Fatalf("expected cancellation blocked when in locked dispatch batch")
	}

	pickedUp := base
	pickedUp.CustodyHolder = "courier"
	if ok, _, _ := CheckCustomerCancellationEligibility(pickedUp, false, pickup.Add(-3*time.Hour)); ok {
		t.Fatalf("expected cancellation blocked once courier holds custody")
	}
}

func TestComputeLoadUnits(t *testing.T) {
	if got := ComputeLoadUnits(2, 1); got != 3 {
		t.Fatalf("expected 3 units for 2 bags + 1 bulky item, got %d", got)
	}
}
