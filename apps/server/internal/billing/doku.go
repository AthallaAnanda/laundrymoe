package billing

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/google/uuid"
)

type ProviderCheckoutRequest struct {
	MerchantReference string
	RequestID         string
	AmountIDr         int64
	InvoiceNumber     string
	CustomerName      string
	CustomerEmail     string
	CallbackURL       string
	ExpiryMinutes     int
}

type ProviderCheckoutResult struct {
	CheckoutURL string
	ExpiresAt   time.Time
	RawResponse json.RawMessage
}

type ProviderStatusResult struct {
	MerchantReference string
	Status            string // SUCCESS | PENDING | FAILED | EXPIRED
	AmountIDr         int64
	Channel           string
	PaidAt            *time.Time
	RawResponse       json.RawMessage
}

// PaymentProvider abstracts DOKU Checkout + Status Inquiry so dev/staging runs safely before merchant credentials exist.
type PaymentProvider interface {
	CreateCheckout(ctx context.Context, req ProviderCheckoutRequest) (ProviderCheckoutResult, error)
	QueryStatus(ctx context.Context, merchantReference string) (ProviderStatusResult, error)
}

type DemoDOKUProvider struct {
	NowFn func() time.Time
}

func (d *DemoDOKUProvider) CreateCheckout(_ context.Context, req ProviderCheckoutRequest) (ProviderCheckoutResult, error) {
	now := time.Now().UTC()
	if d.NowFn != nil {
		now = d.NowFn().UTC()
	}
	mins := req.ExpiryMinutes
	if mins <= 0 {
		mins = 15
	}
	exp := now.Add(time.Duration(mins) * time.Minute)
	checkoutURL := fmt.Sprintf("https://sandbox.doku.com/checkout/v1/demo/%s", req.MerchantReference)
	raw, _ := json.Marshal(map[string]any{
		"mode":              "demo",
		"merchantReference": req.MerchantReference,
		"checkoutUrl":       checkoutURL,
		"expiresAt":         exp.Format(time.RFC3339),
	})
	return ProviderCheckoutResult{
		CheckoutURL: checkoutURL,
		ExpiresAt:   exp,
		RawResponse: raw,
	}, nil
}

func (d *DemoDOKUProvider) QueryStatus(_ context.Context, merchantReference string) (ProviderStatusResult, error) {
	raw, _ := json.Marshal(map[string]any{
		"mode":              "demo",
		"merchantReference": merchantReference,
		"status":            "PENDING",
	})
	return ProviderStatusResult{
		MerchantReference: merchantReference,
		Status:            "PENDING",
		RawResponse:       raw,
	}, nil
}

// DOKUHTTPProvider calls the real DOKU Checkout v1 & Orders Status v1 APIs signed with HMAC-SHA256.
type DOKUHTTPProvider struct {
	BaseURL    string // https://api-sandbox.doku.com or https://api.doku.com
	ClientID   string
	SecretKey  string
	HTTPClient *http.Client
	NowFn      func() time.Time
}

const dokuCheckoutPath = "/checkout/v1/payment"

func (p *DOKUHTTPProvider) CreateCheckout(ctx context.Context, req ProviderCheckoutRequest) (ProviderCheckoutResult, error) {
	if p.ClientID == "" || p.SecretKey == "" {
		return ProviderCheckoutResult{}, fmt.Errorf("doku credentials not configured")
	}
	now := time.Now().UTC()
	if p.NowFn != nil {
		now = p.NowFn().UTC()
	}
	mins := req.ExpiryMinutes
	if mins <= 0 {
		mins = 15
	}

	payload := map[string]any{
		"order": map[string]any{
			"amount":         req.AmountIDr,
			"invoice_number": req.MerchantReference,
			"currency":       "IDR",
			"callback_url":   req.CallbackURL,
		},
		"payment": map[string]any{
			"payment_due_date": mins,
		},
		"customer": map[string]any{
			"name":  req.CustomerName,
			"email": req.CustomerEmail,
		},
	}
	bodyBytes, err := json.Marshal(payload)
	if err != nil {
		return ProviderCheckoutResult{}, err
	}

	timestamp := now.Format("2006-01-02T15:04:05Z")
	sig := ComputeDOKUSignature(p.ClientID, p.SecretKey, req.RequestID, timestamp, dokuCheckoutPath, bodyBytes)

	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, strings.TrimRight(p.BaseURL, "/")+dokuCheckoutPath, bytes.NewReader(bodyBytes))
	if err != nil {
		return ProviderCheckoutResult{}, err
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Client-Id", p.ClientID)
	httpReq.Header.Set("Request-Id", req.RequestID)
	httpReq.Header.Set("Request-Timestamp", timestamp)
	httpReq.Header.Set("Signature", sig)

	client := p.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 12 * time.Second}
	}
	resp, err := client.Do(httpReq)
	if err != nil {
		return ProviderCheckoutResult{}, fmt.Errorf("doku checkout request: %w", err)
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return ProviderCheckoutResult{}, err
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return ProviderCheckoutResult{}, fmt.Errorf("doku checkout returned status %d", resp.StatusCode)
	}

	var parsed struct {
		Response struct {
			Payment struct {
				URL string `json:"url"`
			} `json:"payment"`
		} `json:"response"`
	}
	if err := json.Unmarshal(respBytes, &parsed); err != nil || !strings.HasPrefix(parsed.Response.Payment.URL, "https://") {
		return ProviderCheckoutResult{}, fmt.Errorf("doku checkout returned invalid payment url")
	}

	return ProviderCheckoutResult{
		CheckoutURL: parsed.Response.Payment.URL,
		ExpiresAt:   now.Add(time.Duration(mins) * time.Minute),
		RawResponse: respBytes,
	}, nil
}

// QueryStatus polls DOKU's Orders Status v1 endpoint as a webhook-loss fallback.
func (p *DOKUHTTPProvider) QueryStatus(ctx context.Context, merchantReference string) (ProviderStatusResult, error) {
	if p.ClientID == "" || p.SecretKey == "" {
		return ProviderStatusResult{}, fmt.Errorf("doku credentials not configured")
	}
	now := time.Now().UTC()
	if p.NowFn != nil {
		now = p.NowFn().UTC()
	}
	reqID := uuid.Must(uuid.NewV7()).String()
	timestamp := now.Format("2006-01-02T15:04:05Z")
	target := "/orders/v1/status/" + strings.TrimSpace(merchantReference)
	sig := ComputeDOKUGetSignature(p.ClientID, p.SecretKey, reqID, timestamp, target)

	httpReq, err := http.NewRequestWithContext(ctx, http.MethodGet, strings.TrimRight(p.BaseURL, "/")+target, nil)
	if err != nil {
		return ProviderStatusResult{}, err
	}
	httpReq.Header.Set("Client-Id", p.ClientID)
	httpReq.Header.Set("Request-Id", reqID)
	httpReq.Header.Set("Request-Timestamp", timestamp)
	httpReq.Header.Set("Signature", sig)

	client := p.HTTPClient
	if client == nil {
		client = &http.Client{Timeout: 12 * time.Second}
	}
	resp, err := client.Do(httpReq)
	if err != nil {
		return ProviderStatusResult{}, fmt.Errorf("doku status inquiry request: %w", err)
	}
	defer resp.Body.Close()

	respBytes, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return ProviderStatusResult{}, err
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return ProviderStatusResult{}, fmt.Errorf("doku status inquiry returned status %d", resp.StatusCode)
	}

	var parsed struct {
		Order struct {
			InvoiceNumber string `json:"invoice_number"`
			Amount        int64  `json:"amount"`
		} `json:"order"`
		Transaction struct {
			Status string `json:"status"`
			Date   string `json:"date"`
		} `json:"transaction"`
		Channel struct {
			ID string `json:"id"`
		} `json:"channel"`
	}
	if err := json.Unmarshal(respBytes, &parsed); err != nil {
		return ProviderStatusResult{}, fmt.Errorf("parse doku status inquiry: %w", err)
	}
	var paidAt *time.Time
	if parsed.Transaction.Date != "" {
		for _, layout := range []string{time.RFC3339, "20060102150405"} {
			if t, err := time.Parse(layout, parsed.Transaction.Date); err == nil {
				u := t.UTC()
				paidAt = &u
				break
			}
		}
	}
	return ProviderStatusResult{
		MerchantReference: merchantReference,
		Status:            strings.ToUpper(strings.TrimSpace(parsed.Transaction.Status)),
		AmountIDr:         parsed.Order.Amount,
		Channel:           parsed.Channel.ID,
		PaidAt:            paidAt,
		RawResponse:       respBytes,
	}, nil
}

// ComputeDOKUSignature computes DOKU's standard POST/webhook HMACSHA256=<base64> signature over exact raw body bytes.
func ComputeDOKUSignature(clientID, secretKey, requestID, timestamp, requestTarget string, rawBody []byte) string {
	digestSum := sha256.Sum256(rawBody)
	digestB64 := base64.StdEncoding.EncodeToString(digestSum[:])
	component := fmt.Sprintf("Client-Id:%s\nRequest-Id:%s\nRequest-Timestamp:%s\nRequest-Target:%s\nDigest:%s",
		clientID, requestID, timestamp, requestTarget, digestB64)
	mac := hmac.New(sha256.New, []byte(secretKey))
	mac.Write([]byte(component))
	return "HMACSHA256=" + base64.StdEncoding.EncodeToString(mac.Sum(nil))
}

// ComputeDOKUGetSignature computes DOKU's GET signature (no Digest component for bodyless GET requests).
func ComputeDOKUGetSignature(clientID, secretKey, requestID, timestamp, requestTarget string) string {
	component := fmt.Sprintf("Client-Id:%s\nRequest-Id:%s\nRequest-Timestamp:%s\nRequest-Target:%s",
		clientID, requestID, timestamp, requestTarget)
	mac := hmac.New(sha256.New, []byte(secretKey))
	mac.Write([]byte(component))
	return "HMACSHA256=" + base64.StdEncoding.EncodeToString(mac.Sum(nil))
}

// VerifyDOKUWebhookSignature performs constant-time verification over raw body bytes (T18).
func VerifyDOKUWebhookSignature(expectedClientID, secretKey, headerClientID, requestID, timestamp, requestTarget string, rawBody []byte, signatureHeader string) bool {
	if expectedClientID == "" || secretKey == "" || headerClientID == "" || requestID == "" || timestamp == "" || signatureHeader == "" {
		return false
	}
	if !hmac.Equal([]byte(expectedClientID), []byte(headerClientID)) {
		return false
	}
	expectedSig := ComputeDOKUSignature(expectedClientID, secretKey, requestID, timestamp, requestTarget, rawBody)
	return hmac.Equal([]byte(expectedSig), []byte(strings.TrimSpace(signatureHeader)))
}

// MakeMerchantReference builds a unique alphanumeric DOKU reference <= 30 characters.
func MakeMerchantReference(orderID uuid.UUID, attemptNo int) string {
	hexPart := strings.ToUpper(strings.ReplaceAll(orderID.String(), "-", ""))
	// "LMOE" (4) + 18 hex chars + "A" (1) + up to 4 digits = <= 27 chars (strictly <= 30 alphanumeric)
	return fmt.Sprintf("LMOE%sA%d", hexPart[len(hexPart)-18:], attemptNo)
}

// IsDeliveryEligibleOnPayment evaluates BR11 / T08:
// A verified provider paidAt <= deliveryPaymentDeadline preserves (or restores) delivery eligibility.
func IsDeliveryEligibleOnPayment(returnMethod string, deadline *time.Time, paidAt time.Time) bool {
	if returnMethod != "delivery" {
		return false
	}
	if deadline == nil {
		return true
	}
	return !paidAt.After(*deadline)
}
