package httpapi

import (
	"bytes"
	"context"
	"crypto/sha256"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"strings"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// IdempotencyStore persists idempotent mutation responses in PostgreSQL (`idempotency_keys`).
type IdempotencyStore struct {
	Pool *pgxpool.Pool
}

type cachedResponse struct {
	RequestHash []byte
	StatusCode  int
	Body        json.RawMessage
}

func (s *IdempotencyStore) Middleware(actorScopeFn func(r *http.Request) string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			if r.Method == http.MethodGet || r.Method == http.MethodHead || r.Method == http.MethodOptions {
				next.ServeHTTP(w, r)
				return
			}
			key := strings.TrimSpace(r.Header.Get("Idempotency-Key"))
			if key == "" {
				next.ServeHTTP(w, r)
				return
			}
			if len(key) > 128 {
				WriteError(w, r, nil, BadRequest("INVALID_IDEMPOTENCY_KEY", "Idempotency-Key maksimal 128 karakter."))
				return
			}

			bodyBytes, err := io.ReadAll(io.LimitReader(r.Body, 1<<20))
			if err != nil {
				WriteError(w, r, nil, BadRequest("BODY_READ_ERROR", "Gagal membaca payload permintaan."))
				return
			}
			r.Body = io.NopCloser(bytes.NewReader(bodyBytes))

			hash := sha256.Sum256(bodyBytes)
			scope := actorScopeFn(r)
			routeKey := r.Method + " " + r.URL.Path

			if existing, ok, err := s.lookup(r.Context(), scope, routeKey, key); err == nil && ok {
				if !bytes.Equal(existing.RequestHash, hash[:]) {
					WriteError(w, r, nil, Conflict("IDEMPOTENCY_CONFLICT", "Idempotency-Key sudah dipakai untuk payload berbeda.", nil))
					return
				}
				w.Header().Set("Content-Type", "application/json; charset=utf-8")
				w.Header().Set("Idempotency-Replayed", "true")
				w.WriteHeader(existing.StatusCode)
				_, _ = w.Write(existing.Body)
				return
			}

			rec := &responseRecorder{ResponseWriter: w, status: http.StatusOK}
			next.ServeHTTP(rec, r)

			if rec.status >= 200 && rec.status < 300 && json.Valid(rec.buf.Bytes()) {
				_ = s.save(r.Context(), scope, routeKey, key, hash[:], rec.status, rec.buf.Bytes())
			}
		})
	}
}

func (s *IdempotencyStore) lookup(ctx context.Context, scope, routeKey, key string) (cachedResponse, bool, error) {
	var out cachedResponse
	err := s.Pool.QueryRow(ctx, `
		SELECT request_hash, status_code, response_body
		FROM idempotency_keys
		WHERE actor_scope = $1 AND route_key = $2 AND key = $3 AND expires_at > now()
	`, scope, routeKey, key).Scan(&out.RequestHash, &out.StatusCode, &out.Body)
	if errors.Is(err, pgx.ErrNoRows) {
		return out, false, nil
	}
	return out, err == nil, err
}

func (s *IdempotencyStore) save(ctx context.Context, scope, routeKey, key string, hash []byte, status int, body []byte) error {
	_, err := s.Pool.Exec(ctx, `
		INSERT INTO idempotency_keys (actor_scope, route_key, key, request_hash, status_code, response_body)
		VALUES ($1, $2, $3, $4, $5, $6::jsonb)
		ON CONFLICT (actor_scope, route_key, key) DO NOTHING
	`, scope, routeKey, key, hash, status, string(body))
	return err
}

type responseRecorder struct {
	http.ResponseWriter
	status int
	buf    bytes.Buffer
}

func (r *responseRecorder) WriteHeader(code int) {
	r.status = code
	r.ResponseWriter.WriteHeader(code)
}

func (r *responseRecorder) Write(p []byte) (int, error) {
	r.buf.Write(p)
	return r.ResponseWriter.Write(p)
}
