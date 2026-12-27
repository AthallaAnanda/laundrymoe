package routing

import (
	"log/slog"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/orders"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type Handler struct {
	svc      *Service
	orderSvc *orders.Service
	logger   *slog.Logger
}

func NewHandler(svc *Service, orderSvc *orders.Service, logger *slog.Logger) *Handler {
	return &Handler{svc: svc, orderSvc: orderSvc, logger: logger}
}

func (h *Handler) HandleListBatches(w http.ResponseWriter, r *http.Request) {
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
	items, err := h.svc.ListBatches(r.Context(), *p.Access, branchFilter, r.URL.Query().Get("state"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleCreateBatch(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in CreateBatchInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CreateBatch(r.Context(), *p.Access, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, res)
}

func (h *Handler) HandleLockBatch(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	batchID, err := uuid.Parse(chi.URLParam(r, "batchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "batchId tidak valid."))
		return
	}
	var in struct {
		ExpectedVersion int `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.LockBatch(r.Context(), *p.Access, batchID, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleDepartBatch(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	batchID, err := uuid.Parse(chi.URLParam(r, "batchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "batchId tidak valid."))
		return
	}
	var in struct {
		ExpectedVersion int `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.DepartBatch(r.Context(), *p.Access, batchID, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleCancelBatch(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	batchID, err := uuid.Parse(chi.URLParam(r, "batchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "batchId tidak valid."))
		return
	}
	var in struct {
		ExpectedVersion int    `json:"expectedVersion"`
		Reason          string `json:"reason"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CancelBatch(r.Context(), *p.Access, batchID, in.ExpectedVersion, in.Reason)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleRouteBranchHandover(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	batchID, err := uuid.Parse(chi.URLParam(r, "batchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "batchId tidak valid."))
		return
	}
	var in RouteBranchHandoverInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.RecordRouteBranchHandover(r.Context(), *p.Access, batchID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleListCourierVisits(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	items, err := h.svc.ListCourierVisits(r.Context(), *p.Access)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleVisitStart(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in struct {
		StopID        uuid.UUID `json:"stopId"`
		ClientEventID string    `json:"clientEventId"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	if err := h.svc.StartVisit(r.Context(), *p.Access, orderID, in.StopID, in.ClientEventID); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	detail, err := h.orderSvc.GetStaffOrder(r.Context(), *p.Access, orderID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, detail)
}

func (h *Handler) HandleVisitPickup(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in VisitCompleteInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	if err := h.svc.CompletePickup(r.Context(), *p.Access, orderID, in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	detail, err := h.orderSvc.GetStaffOrder(r.Context(), *p.Access, orderID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, detail)
}

func (h *Handler) HandleVisitFail(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in struct {
		StopID        uuid.UUID `json:"stopId"`
		Reason        string    `json:"reason"`
		ClientEventID string    `json:"clientEventId"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	if err := h.svc.FailVisit(r.Context(), *p.Access, orderID, in.StopID, in.Reason, in.ClientEventID); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	detail, err := h.orderSvc.GetStaffOrder(r.Context(), *p.Access, orderID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, detail)
}
