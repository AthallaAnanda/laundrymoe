package claims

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

func (h *Handler) HandleSubmitClaim(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	var in CreateClaimInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	c, err := h.svc.SubmitClaim(r.Context(), p, orderID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, c)
}

func (h *Handler) HandleCustomerClaimReply(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	claimID, err := uuid.Parse(chi.URLParam(r, "claimId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "claimId tidak valid."))
		return
	}
	var in struct {
		Message         string `json:"message"`
		ExpectedVersion int    `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	c, err := h.svc.CustomerReplyClaim(r.Context(), p, claimID, in.Message, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, c)
}

func (h *Handler) HandleListStaffClaims(w http.ResponseWriter, r *http.Request) {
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
	items, err := h.svc.ListStaffClaims(r.Context(), *p.Access, branchFilter, r.URL.Query().Get("status"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleInvestigateClaim(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	claimID, err := uuid.Parse(chi.URLParam(r, "claimId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "claimId tidak valid."))
		return
	}
	var in struct {
		Status          string `json:"status"`
		Note            string `json:"note"`
		ExpectedVersion int    `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	c, err := h.svc.InvestigateClaim(r.Context(), *p.Access, claimID, in.Status, in.Note, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, c)
}

func (h *Handler) HandleEscalateClaim(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	claimID, err := uuid.Parse(chi.URLParam(r, "claimId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "claimId tidak valid."))
		return
	}
	var in struct {
		Note            string `json:"note"`
		ExpectedVersion int    `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	c, err := h.svc.EscalateClaim(r.Context(), *p.Access, claimID, in.Note, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, c)
}

func (h *Handler) HandleDecideClaim(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	claimID, err := uuid.Parse(chi.URLParam(r, "claimId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "claimId tidak valid."))
		return
	}
	var in struct {
		Status          string `json:"status"`
		Note            string `json:"note"`
		ExpectedVersion int    `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	c, err := h.svc.DecideClaim(r.Context(), *p.Access, claimID, in.Status, in.Note, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, c)
}

func (h *Handler) HandleListRefunds(w http.ResponseWriter, r *http.Request) {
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
	items, err := h.svc.ListStaffRefunds(r.Context(), *p.Access, branchFilter)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleProposeRefund(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in ProposeRefundInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	ref, err := h.svc.ProposeRefund(r.Context(), *p.Access, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, ref)
}

func (h *Handler) HandleDecideRefund(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	refundID, err := uuid.Parse(chi.URLParam(r, "refundId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "refundId tidak valid."))
		return
	}
	var in DecideRefundInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	ref, err := h.svc.DecideRefund(r.Context(), *p.Access, refundID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, ref)
}

func (h *Handler) HandleExecuteRefund(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	refundID, err := uuid.Parse(chi.URLParam(r, "refundId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "refundId tidak valid."))
		return
	}
	var in RecordRefundExecutionInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	ref, err := h.svc.RecordRefundExecution(r.Context(), *p.Access, refundID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, ref)
}

func (h *Handler) HandleCustomerSupportRequests(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	items, err := h.svc.ListCustomerSupportRequests(r.Context(), p.User.ID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleCreateCustomerSupportRequest(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in struct {
		OrderID  *uuid.UUID  `json:"orderId"`
		Category string      `json:"category"`
		Note     string      `json:"note"`
		MediaIDs []uuid.UUID `json:"mediaIds"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	sr, err := h.svc.CreateSupportRequest(r.Context(), p, in.OrderID, in.Category, in.Note, in.MediaIDs)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, sr)
}

func (h *Handler) HandleStaffSupportRespond(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	reqID, err := uuid.Parse(chi.URLParam(r, "requestId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "requestId tidak valid."))
		return
	}
	var in struct {
		Status          string `json:"status"`
		Message         string `json:"message"`
		ExpectedVersion int    `json:"expectedVersion"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	sr, err := h.svc.RespondSupportRequest(r.Context(), *p.Access, reqID, in.Status, in.Message, in.ExpectedVersion)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, sr)
}
