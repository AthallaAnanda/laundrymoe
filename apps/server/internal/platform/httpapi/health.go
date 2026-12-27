package httpapi

import (
	"context"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
)

func NewHealthRouter(pool *pgxpool.Pool, clk clock.Clock) http.Handler {
	r := chi.NewRouter()
	r.Get("/healthz", func(w http.ResponseWriter, _ *http.Request) {
		WriteJSON(w, http.StatusOK, map[string]any{
			"status":     "ok",
			"checks":     map[string]string{"process": "ok"},
			"serverTime": clk.Now().Format(time.RFC3339),
		})
	})
	r.Get("/readyz", func(w http.ResponseWriter, req *http.Request) {
		ctx, cancel := context.WithTimeout(req.Context(), 2*time.Second)
		defer cancel()
		checks := map[string]string{"postgres": "ok"}
		status := "ok"
		code := http.StatusOK
		if err := pool.Ping(ctx); err != nil {
			checks["postgres"] = "down"
			status = "down"
			code = http.StatusServiceUnavailable
		}
		WriteJSON(w, code, map[string]any{
			"status":     status,
			"checks":     checks,
			"serverTime": clk.Now().Format(time.RFC3339),
		})
	})
	return r
}
