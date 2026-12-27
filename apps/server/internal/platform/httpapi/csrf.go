package httpapi

import (
	"crypto/sha256"
	"crypto/subtle"
	"net/http"
	"net/url"
	"strings"
)

// CSRFOriginMiddleware validates same-origin Origin header (when present) and compares
// the X-CSRF-Token header against the session-bound SHA-256 hash on state-changing methods.
func CSRFOriginMiddleware(expectedHashFn func(r *http.Request) ([]byte, bool)) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			switch r.Method {
			case http.MethodGet, http.MethodHead, http.MethodOptions:
				next.ServeHTTP(w, r)
				return
			}

			if origin := strings.TrimSpace(r.Header.Get("Origin")); origin != "" {
				parsed, err := url.Parse(origin)
				if err != nil || !strings.EqualFold(parsed.Host, r.Host) {
					WriteError(w, r, nil, Forbidden("UNTRUSTED_ORIGIN", "Origin permintaan tidak diizinkan."))
					return
				}
			}

			expectedHash, hasSession := expectedHashFn(r)
			if !hasSession {
				next.ServeHTTP(w, r)
				return
			}

			provided := strings.TrimSpace(r.Header.Get("X-CSRF-Token"))
			if len(provided) < 16 {
				WriteError(w, r, nil, Forbidden("CSRF_INVALID", "Token CSRF tidak valid."))
				return
			}
			sum := sha256.Sum256([]byte(provided))
			if subtle.ConstantTimeCompare(sum[:], expectedHash) != 1 {
				WriteError(w, r, nil, Forbidden("CSRF_INVALID", "Token CSRF tidak cocok."))
				return
			}
			next.ServeHTTP(w, r)
		})
	}
}
