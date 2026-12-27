package httpapi

import (
	"net"
	"net/http"
	"strings"
)

// HostRouter enforces ADR-0002 subdomain audience isolation:
// customer host serves customer routes only, staff host serves staff routes only,
// and webhook host serves DOKU webhook routes only. Health routes work on any host.
type HostRouter struct {
	CustomerHost string
	StaffHost    string
	WebhookHost  string
	Customer     http.Handler
	Staff        http.Handler
	Webhook      http.Handler
	Health       http.Handler
	AllowDevHost bool
}

func (h *HostRouter) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.URL.Path == "/healthz" || r.URL.Path == "/readyz" {
		h.Health.ServeHTTP(w, r)
		return
	}

	host := normalizeHost(r.Host)
	switch host {
	case h.CustomerHost:
		h.Customer.ServeHTTP(w, r)
	case h.StaffHost:
		h.Staff.ServeHTTP(w, r)
	case h.WebhookHost:
		h.Webhook.ServeHTTP(w, r)
	default:
		// In local development, localhost/127.0.0.1 can route by path prefix for convenience.
		if h.AllowDevHost && (host == "localhost" || host == "127.0.0.1") {
			switch {
			case strings.HasPrefix(r.URL.Path, "/webhooks/"):
				h.Webhook.ServeHTTP(w, r)
			case strings.HasPrefix(r.URL.Path, "/api/v1/staff/"):
				h.Staff.ServeHTTP(w, r)
			default:
				h.Customer.ServeHTTP(w, r)
			}
			return
		}
		WriteJSON(w, http.StatusMisdirectedRequest, ErrorResponse{
			Code:      "UNKNOWN_HOST",
			Message:   "Host tidak dikenali.",
			RequestID: RequestIDFromContext(r.Context()),
		})
	}
}

func normalizeHost(raw string) string {
	raw = strings.ToLower(strings.TrimSpace(raw))
	if host, _, err := net.SplitHostPort(raw); err == nil {
		return host
	}
	return raw
}
