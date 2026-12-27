package orders

import (
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/catalog"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/customer"
)

const CancellationLeadHours = 2

type OrderSummary struct {
	ID                      uuid.UUID  `json:"id"`
	PublicNumber            string     `json:"publicNumber"`
	BranchID                uuid.UUID  `json:"branchId"`
	CustomerID              uuid.UUID  `json:"customerId"`
	CustomerName            string     `json:"customerName,omitempty"`
	Lifecycle               string     `json:"lifecycle"`
	PricingStatus           string     `json:"pricingStatus"`
	PaymentStatus           string     `json:"paymentStatus"`
	HandoverStatus          string     `json:"handoverStatus"`
	CustodyHolder           string     `json:"custodyHolder"`
	CustomerPhase           int        `json:"customerPhase"`
	ReturnMethod            string     `json:"returnMethod"`
	BagCount                int        `json:"bagCount"`
	PackageCount            *int       `json:"packageCount"`
	StorageLocation         string     `json:"storageLocation"`
	PickupAt                time.Time  `json:"pickupAt"`
	EtaAt                   *time.Time `json:"etaAt"`
	ReadyAt                 *time.Time `json:"readyAt"`
	DeliveryPaymentDeadline *time.Time `json:"deliveryPaymentDeadline"`
	DeliveryEligibilityLost bool       `json:"deliveryEligibilityLost"`
	PaidAt                  *time.Time `json:"paidAt"`
	HandedOverAt            *time.Time `json:"handedOverAt"`
	Version                 int        `json:"version"`
	CreatedAt               time.Time  `json:"createdAt"`
}

type OrderContainer struct {
	ID         uuid.UUID `json:"id"`
	OrderID    uuid.UUID `json:"orderId"`
	Kind       string    `json:"kind"`
	SequenceNo int       `json:"sequenceNo"`
	Code       string    `json:"code"`
	QRPayload  string    `json:"qrPayload"`
}

type OrderEvent struct {
	ID         int64          `json:"id"`
	EventType  string         `json:"eventType"`
	ActorSide  string         `json:"actorSide"`
	Payload    map[string]any `json:"payload"`
	OccurredAt time.Time      `json:"occurredAt"`
}

type OrderDetail struct {
	OrderSummary
	PickupAddress        *customer.Address   `json:"pickupAddress,omitempty"`
	DeliveryAddress      *customer.Address   `json:"deliveryAddress,omitempty"`
	RequestedLines       []catalog.PriceLine `json:"requestedLines"`
	Containers           []OrderContainer    `json:"containers"`
	CanSelfCancel        bool                `json:"canSelfCancel"`
	CancellationDeadline *time.Time          `json:"cancellationDeadline,omitempty"`
	Events               []OrderEvent        `json:"events"`
}

type CreateOrderInput struct {
	PickupAddressID         uuid.UUID  `json:"pickupAddressId"`
	DeliveryAddressID       *uuid.UUID `json:"deliveryAddressId"`
	PickupSlotID            uuid.UUID  `json:"pickupSlotId"`
	RequestedLines          []struct {
		ServiceID    uuid.UUID `json:"serviceId"`
		EstimatedQty *float64  `json:"estimatedQty"`
		Notes        string    `json:"notes"`
	} `json:"requestedLines"`
	BagCount                int        `json:"bagCount"`
	PickupHandoverMode      string     `json:"pickupHandoverMode"`
	HandoverPhotoMediaID    *uuid.UUID `json:"handoverPhotoMediaId"`
	ReturnMethod            string     `json:"returnMethod"`
	PromoCode               *string    `json:"promoCode"`
	RepeatFrequency         *string    `json:"repeatFrequency"`
	CustomerNote            string     `json:"customerNote"`
	AcceptedPolicyVersionID uuid.UUID  `json:"acceptedPolicyVersionId"`
}

// ComputeLoadUnits mirrors workflow.ts loadUnits: base bag count + extra load units for bulky items.
func ComputeLoadUnits(bagCount int, extraBulkUnits int) int {
	total := bagCount + extraBulkUnits
	if total < 1 {
		return 1
	}
	return total
}

// CheckCustomerCancellationEligibility mirrors src/cancellationPolicy.ts.
func CheckCustomerCancellationEligibility(o OrderSummary, hasLockedBatch bool, now time.Time) (bool, string, time.Time) {
	deadline := o.PickupAt.Add(-CancellationLeadHours * time.Hour)
	if o.Lifecycle == "cancelled" {
		return false, "Pesanan sudah dibatalkan.", deadline
	}
	if o.Lifecycle != "confirmed" || o.CustodyHolder != "customer" {
		return false, "Penjemputan sudah berjalan. Pembatalan mandiri tidak tersedia.", deadline
	}
	if hasLockedBatch {
		return false, "Pesanan sudah masuk jadwal pelaksanaan kurir. Hubungi cabang untuk membahas pembatalan.", deadline
	}
	if o.PricingStatus != "estimated" || o.PaymentStatus != "unpaid" {
		return false, "Pesanan sudah memiliki proses tagihan atau pembayaran. Hubungi cabang.", deadline
	}
	if now.After(deadline) {
		return false, "Batas pembatalan sudah lewat. Pembatalan mandiri tersedia paling lambat 2 jam sebelum awal jadwal jemput.", deadline
	}
	return true, "", deadline
}

// ProjectCustomerPhase derives the 0..9 customer timeline index from separated status dimensions.
func ProjectCustomerPhase(o OrderSummary) int {
	switch {
	case o.HandoverStatus == "handed_over" || o.Lifecycle == "completed":
		return 9
	case o.HandoverStatus == "out_for_delivery":
		return 8
	case o.HandoverStatus == "scheduled":
		return 7
	case o.ReadyAt != nil:
		return 6
	case o.PricingStatus == "finalized":
		return 5
	case o.CustodyHolder == "branch":
		return 3
	case o.CustodyHolder == "courier":
		return 2
	default:
		return 0
	}
}

func FormatPublicOrderNumber(now time.Time, id uuid.UUID) string {
	short := fmt.Sprintf("%04X", uint16(id[14])<<8|uint16(id[15]))
	return fmt.Sprintf("LM-%s-%s", now.UTC().Format("060102"), short)
}
