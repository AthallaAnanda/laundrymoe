package billing

import (
	"context"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/google/uuid"
)

// T18: DOKU HMAC-SHA256 webhook signature verification over exact raw body.
func TestVerifyDOKUWebhookSignature(t *testing.T) {
	clientID := "BRN-0200-123456"
	secret := "SK-test-secret-key"
	reqID := "req-1001"
	ts := "2026-11-27T07:00:00Z"
	target := "/webhooks/doku/notifications"
	body := []byte(`{"transaction":{"status":"SUCCESS","original_request_id":"req-1001"},"order":{"invoice_number":"LMOE1234A1","amount":85000}}`)

	sig := ComputeDOKUSignature(clientID, secret, reqID, ts, target, body)
	if !VerifyDOKUWebhookSignature(clientID, secret, clientID, reqID, ts, target, body, sig) {
		t.Fatalf("expected valid DOKU signature to pass")
	}

	// Tampered amount must fail
	tampered := []byte(`{"transaction":{"status":"SUCCESS","original_request_id":"req-1001"},"order":{"invoice_number":"LMOE1234A1","amount":1000}}`)
	if VerifyDOKUWebhookSignature(clientID, secret, clientID, reqID, ts, target, tampered, sig) {
		t.Fatalf("expected tampered body to fail signature check")
	}

	// Wrong client ID must fail
	if VerifyDOKUWebhookSignature(clientID, secret, "BRN-WRONG", reqID, ts, target, body, sig) {
		t.Fatalf("expected wrong client ID to fail signature check")
	}
}

func TestDOKUHTTPProvider_QueryStatusSignsGETRequest(t *testing.T) {
	clientID := "BRN-0200-123456"
	secret := "SK-test-secret-key"
	merchantRef := "LMOE1234567890ABCDA1"

	var gotSig, gotReqID, gotTS, gotTarget string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		gotSig = r.Header.Get("Signature")
		gotReqID = r.Header.Get("Request-Id")
		gotTS = r.Header.Get("Request-Timestamp")
		gotTarget = r.URL.Path
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{"order":{"invoice_number":"LMOE1234567890ABCDA1","amount":85000},"transaction":{"status":"SUCCESS","date":"2026-11-27T08:15:00Z"},"channel":{"id":"QRIS"}}`))
	}))
	defer srv.Close()

	prov := &DOKUHTTPProvider{
		BaseURL:    srv.URL,
		ClientID:   clientID,
		SecretKey:  secret,
		HTTPClient: srv.Client(),
		NowFn:      func() time.Time { return time.Date(2026, 11, 27, 8, 20, 0, 0, time.UTC) },
	}
	res, err := prov.QueryStatus(context.Background(), merchantRef)
	if err != nil {
		t.Fatalf("QueryStatus failed: %v", err)
	}
	expectedSig := ComputeDOKUGetSignature(clientID, secret, gotReqID, gotTS, gotTarget)
	if gotSig != expectedSig {
		t.Fatalf("GET signature mismatch: got %q want %q", gotSig, expectedSig)
	}
	if res.Status != "SUCCESS" || res.AmountIDr != 85000 || res.Channel != "QRIS" || res.PaidAt == nil {
		t.Fatalf("unexpected inquiry result: %+v", res)
	}
}

// T08: Late-arriving webhook with on-time provider paidAt preserves/restores delivery eligibility.
func TestDeliveryEligibilityOnTimeAndLatePayment(t *testing.T) {
	readyAt := time.Date(2026, 11, 27, 8, 0, 0, 0, time.UTC)
	deadline := readyAt.Add(24 * time.Hour)

	if !IsDeliveryEligibleOnPayment("delivery", &deadline, deadline) {
		t.Fatalf("expected exact-deadline payment to keep delivery eligibility")
	}
	if IsDeliveryEligibleOnPayment("delivery", &deadline, deadline.Add(time.Second)) {
		t.Fatalf("expected payment 1s past deadline to lose delivery eligibility")
	}
	if IsDeliveryEligibleOnPayment("branch", nil, readyAt.Add(time.Hour)) {
		t.Fatalf("branch pickup orders never have delivery eligibility")
	}
}

func TestMakeMerchantReferenceConstraints(t *testing.T) {
	ref := MakeMerchantReference(uuid.Must(uuid.NewV7()), 1)
	if len(ref) == 0 || len(ref) > 30 {
		t.Fatalf("merchant reference length out of range: %q (%d)", ref, len(ref))
	}
	for _, r := range ref {
		if !((r >= 'A' && r <= 'Z') || (r >= '0' && r <= '9')) {
			t.Fatalf("non-alphanumeric char in merchant reference: %q", ref)
		}
	}
}
