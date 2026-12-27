package reporting

import (
	"log/slog"
	"net/http"
	"strconv"
	"time"

	"github.com/google/uuid"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type Handler struct {
	svc    *Service
	logger *slog.Logger
}

func NewHandler(svc *Service, logger *slog.Logger) *Handler {
	return &Handler{svc: svc, logger: logger}
}

func (h *Handler) HandleReportsSummary(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var branchFilter *uuid.UUID
	if raw := r.URL.Query().Get("branchId"); raw != "" {
		id, err := uuid.Parse(raw)
		if err != nil {
			httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
			return
		}
		branchFilter = &id
	}
	fromDate, err := time.Parse("2006-01-02", r.URL.Query().Get("from"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_DATE", "Parameter from (YYYY-MM-DD) wajib valid."))
		return
	}
	toDate, err := time.Parse("2006-01-02", r.URL.Query().Get("to"))
	if err != nil || toDate.Before(fromDate) {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_DATE", "Parameter to (YYYY-MM-DD) wajib >= from."))
		return
	}
	res, err := h.svc.GetSummary(r.Context(), *p.Access, branchFilter, fromDate, toDate)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleAuditLogs(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var branchFilter *uuid.UUID
	if raw := r.URL.Query().Get("branchId"); raw != "" {
		id, err := uuid.Parse(raw)
		if err != nil {
			httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
			return
		}
		branchFilter = &id
	}
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	items, err := h.svc.ListAuditLogs(r.Context(), *p.Access, branchFilter, r.URL.Query().Get("targetType"), r.URL.Query().Get("targetId"), limit)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteJSON(w, http.StatusOK, map[string]any{
		"data": items,
		"meta": map[string]any{"hasMore": false, "nextCursor": nil},
	})
}

func (h *Handler) HandleListIncidents(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	items, err := h.svc.ListIncidents(r.Context(), *p.Access)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleCreateIncident(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in struct {
		Title    string `json:"title"`
		Severity string `json:"severity"`
		Summary  string `json:"summary"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CreateIncident(r.Context(), *p.Access, in.Title, in.Severity, in.Summary)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, res)
}

func (h *Handler) HandleListReadiness(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	items, err := h.svc.ListReadinessItems(r.Context(), *p.Access)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}
