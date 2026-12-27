package handover

import (
	"log/slog"
	"net/http"

	"github.com/go-chi/chi/v5"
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

func (h *Handler) HandleScheduleDelivery(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in struct {
		SlotID          uuid.UUID `json:"slotId"`
		ExpectedVersion int       `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.ScheduleDelivery(r.Context(), *p.Access, orderID, in.SlotID, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleDispatchRelease(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in struct {
		BatchID         uuid.UUID `json:"batchId"`
		PackageCount    int       `json:"packageCount"`
		ExpectedVersion int       `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.DispatchRelease(r.Context(), *p.Access, orderID, in.BatchID, in.PackageCount, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleDispatchRecall(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in struct {
		BatchID         uuid.UUID `json:"batchId"`
		PackageCount    int       `json:"packageCount"`
		Reason          string    `json:"reason"`
		ExpectedVersion int       `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.DispatchRecall(r.Context(), *p.Access, orderID, in.BatchID, in.PackageCount, in.ExpectedVersion, in.Reason)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleCompleteDelivery(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in struct {
		StopID          uuid.UUID `json:"stopId"`
		ContainerCount  int       `json:"containerCount"`
		RecipientName   string    `json:"recipientName"`
		EvidenceMediaID uuid.UUID `json:"evidenceMediaId"`
		Note            string    `json:"note"`
		ExpectedVersion int       `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CompleteDelivery(r.Context(), *p.Access, orderID, in.StopID, in.EvidenceMediaID, in.ContainerCount, in.RecipientName, in.Note, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleFailedReturn(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in struct {
		StopID          uuid.UUID `json:"stopId"`
		PackageCount    int       `json:"packageCount"`
		Note            string    `json:"note"`
		ExpectedVersion int       `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.ReceiveFailedReturn(r.Context(), *p.Access, orderID, in.StopID, in.PackageCount, in.Note, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleBranchHandover(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in struct {
		PackageCount    int       `json:"packageCount"`
		RecipientName   string    `json:"recipientName"`
		EvidenceMediaID uuid.UUID `json:"evidenceMediaId"`
		Note            string    `json:"note"`
		ExpectedVersion int       `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CompleteBranchHandover(r.Context(), *p.Access, orderID, in.EvidenceMediaID, in.PackageCount, in.RecipientName, in.Note, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}
