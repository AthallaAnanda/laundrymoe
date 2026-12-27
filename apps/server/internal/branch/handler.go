package branch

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

func (h *Handler) HandleListPublicBranches(w http.ResponseWriter, r *http.Request) {
	items, err := h.svc.ListPublicBranches(r.Context())
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleCoverageCheck(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Location   GeoPoint    `json:"location"`
		ServiceIDs []uuid.UUID `json:"serviceIds"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CheckCoverage(r.Context(), in.Location)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleListStaffBranches(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	items, err := h.svc.ListStaffBranches(r.Context(), *p.Access, r.URL.Query().Get("status"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}

func (h *Handler) HandleCreateStaffBranch(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in CreateBranchInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	b, err := h.svc.CreateBranch(r.Context(), *p.Access, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, b)
}

func (h *Handler) HandleGetStaffBranch(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	branchID, err := uuid.Parse(chi.URLParam(r, "branchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
		return
	}
	b, err := h.svc.GetStaffBranch(r.Context(), *p.Access, branchID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, b)
}

func (h *Handler) HandleUpdateStaffBranch(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	branchID, err := uuid.Parse(chi.URLParam(r, "branchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
		return
	}
	var in UpdateBranchInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	b, err := h.svc.UpdateBranch(r.Context(), *p.Access, branchID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, b)
}

func (h *Handler) HandleArchiveStaffBranch(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	branchID, err := uuid.Parse(chi.URLParam(r, "branchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
		return
	}
	var in struct {
		Active          bool   `json:"active"`
		ExpectedVersion int    `json:"expectedVersion"`
		Reason          string `json:"reason"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	b, err := h.svc.ArchiveBranch(r.Context(), *p.Access, branchID, in.Active, in.ExpectedVersion, in.Reason)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, b)
}

func (h *Handler) HandleUpdateBranchCoverage(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	branchID, err := uuid.Parse(chi.URLParam(r, "branchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
		return
	}
	var in UpdateCoverageInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	b, err := h.svc.UpdateCoverage(r.Context(), *p.Access, branchID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, b)
}

func (h *Handler) HandlePreviewBranchCoverage(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	branchID, err := uuid.Parse(chi.URLParam(r, "branchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
		return
	}
	var in struct {
		CoverageType string           `json:"coverageType"`
		RadiusMeters *int             `json:"radiusMeters"`
		Coverage     *GeoMultiPolygon `json:"coverage"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.PreviewCoverage(r.Context(), *p.Access, branchID, in.CoverageType, in.RadiusMeters, in.Coverage)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleListCoverageVersions(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	branchID, err := uuid.Parse(chi.URLParam(r, "branchId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "branchId tidak valid."))
		return
	}
	items, err := h.svc.ListCoverageVersions(r.Context(), *p.Access, branchID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, items)
}
