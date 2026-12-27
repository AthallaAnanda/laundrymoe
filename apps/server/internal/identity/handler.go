package identity

import (
	"log/slog"
	"net"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/config"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

type Handler struct {
	svc    *Service
	cfg    config.Config
	logger *slog.Logger
}

func NewHandler(svc *Service, cfg config.Config, logger *slog.Logger) *Handler {
	return &Handler{svc: svc, cfg: cfg, logger: logger}
}

// SessionMiddleware authenticates host-only session cookies strictly for the expected audience.
func (h *Handler) SessionMiddleware(audience string) func(http.Handler) http.Handler {
	cookieName := CustomerSessionCookie
	if audience == AudienceStaff {
		cookieName = StaffSessionCookie
	}
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			cookie, err := r.Cookie(cookieName)
			if err != nil || cookie.Value == "" {
				httpapi.WriteError(w, r, h.logger, httpapi.Unauthorized("UNAUTHENTICATED", "Silakan masuk terlebih dahulu."))
				return
			}
			principal, err := h.svc.AuthenticateSession(r.Context(), cookie.Value, audience)
			if err != nil {
				httpapi.WriteError(w, r, h.logger, err)
				return
			}
			next.ServeHTTP(w, r.WithContext(WithPrincipal(r.Context(), principal)))
		})
	}
}

func (h *Handler) setSessionCookie(w http.ResponseWriter, name, token string, maxAgeSeconds int) {
	// Host-only cookie: intentionally omits Domain attribute so customer and staff sessions are isolated.
	http.SetCookie(w, &http.Cookie{
		Name:     name,
		Value:    token,
		Path:     "/",
		MaxAge:   maxAgeSeconds,
		HttpOnly: true,
		Secure:   h.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}

func (h *Handler) clearSessionCookie(w http.ResponseWriter, name string) {
	http.SetCookie(w, &http.Cookie{
		Name:     name,
		Value:    "",
		Path:     "/",
		MaxAge:   -1,
		HttpOnly: true,
		Secure:   h.cfg.CookieSecure,
		SameSite: http.SameSiteLaxMode,
	})
}

// --- Customer Auth Handlers ---

func (h *Handler) HandleCustomerOTPRequest(w http.ResponseWriter, r *http.Request) {
	var in RequestOTPInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.RequestCustomerOTP(r.Context(), in, clientIP(r))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, res)
}

func (h *Handler) HandleCustomerOTPVerify(w http.ResponseWriter, r *http.Request) {
	var in VerifyOTPInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	issued, err := h.svc.VerifyCustomerOTP(r.Context(), in, clientIP(r), r.UserAgent())
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	h.setSessionCookie(w, CustomerSessionCookie, issued.SessionToken, int(h.cfg.CustomerSessionTTL.Seconds()))
	httpapi.WriteData(w, http.StatusOK, map[string]any{
		"customer":      issued.User,
		"csrfToken":     issued.CSRFToken,
		"isNewCustomer": issued.IsNewCustomer,
	})
}

func (h *Handler) HandleCustomerLogout(w http.ResponseWriter, r *http.Request) {
	p, ok := PrincipalFromContext(r.Context())
	if !ok {
		httpapi.WriteError(w, r, h.logger, httpapi.Unauthorized("UNAUTHENTICATED", "Sesi tidak ditemukan."))
		return
	}
	_ = h.svc.Logout(r.Context(), p.Session.ID)
	h.clearSessionCookie(w, CustomerSessionCookie)
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) HandleCustomerMe(w http.ResponseWriter, r *http.Request) {
	p, ok := PrincipalFromContext(r.Context())
	if !ok {
		httpapi.WriteError(w, r, h.logger, httpapi.Unauthorized("UNAUTHENTICATED", "Sesi tidak ditemukan."))
		return
	}
	httpapi.WriteData(w, http.StatusOK, p.User)
}

// --- Staff Auth & RBAC Handlers ---

func (h *Handler) HandleStaffLogin(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Email    string `json:"email"`
		Password string `json:"password"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	issued, err := h.svc.LoginStaff(r.Context(), in.Email, in.Password, clientIP(r), r.UserAgent())
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	h.setSessionCookie(w, StaffSessionCookie, issued.SessionToken, int(h.cfg.StaffSessionTTL.Seconds()))
	requiresTOTP := false
	if acc, err := h.svc.ComputeEffectiveAccess(r.Context(), issued.User.ID); err == nil {
		requiresTOTP = RequiresTOTP(acc) && h.svc.HasEnrolledTOTP(r.Context(), issued.User.ID)
	}
	httpapi.WriteData(w, http.StatusOK, map[string]any{
		"requiresTotp": requiresTOTP,
		"csrfToken":    issued.CSRFToken,
		"user":         issued.User,
	})
}

func (h *Handler) HandleStaffTOTPVerify(w http.ResponseWriter, r *http.Request) {
	p, ok := PrincipalFromContext(r.Context())
	if !ok {
		httpapi.WriteError(w, r, h.logger, httpapi.Unauthorized("UNAUTHENTICATED", "Sesi staf tidak ditemukan."))
		return
	}
	var in struct {
		Code string `json:"code"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	acc, err := h.svc.VerifyStaffTOTP(r.Context(), p, in.Code)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, acc)
}

func (h *Handler) HandleStaffLogout(w http.ResponseWriter, r *http.Request) {
	p, ok := PrincipalFromContext(r.Context())
	if !ok {
		httpapi.WriteError(w, r, h.logger, httpapi.Unauthorized("UNAUTHENTICATED", "Sesi tidak ditemukan."))
		return
	}
	_ = h.svc.Logout(r.Context(), p.Session.ID)
	h.clearSessionCookie(w, StaffSessionCookie)
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) HandleStaffMeAccess(w http.ResponseWriter, r *http.Request) {
	p, ok := PrincipalFromContext(r.Context())
	if !ok || p.Access == nil {
		httpapi.WriteError(w, r, h.logger, httpapi.Unauthorized("UNAUTHENTICATED", "Sesi staf tidak ditemukan."))
		return
	}
	httpapi.WriteData(w, http.StatusOK, p.Access)
}

func (h *Handler) HandleListPermissions(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	perms, err := h.svc.ListPermissions(r.Context(), *p.Access)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, perms)
}

func (h *Handler) HandleListUsers(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	users, err := h.svc.ListStaffUsers(r.Context(), *p.Access)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, users)
}

func (h *Handler) HandleCreateUser(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	var in CreateStaffUserInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	u, err := h.svc.CreateStaffUser(r.Context(), *p.Access, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, u)
}

func (h *Handler) HandleArchiveUser(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	userID, err := uuid.Parse(chi.URLParam(r, "userId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "userId tidak valid."))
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
	u, err := h.svc.ArchiveStaffUser(r.Context(), *p.Access, userID, in.Active, in.ExpectedVersion, in.Reason)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, u)
}

func (h *Handler) HandleUserEffectiveAccess(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	if isGlobal, branches := h.svc.Catalog().AuthorizedBranchIDs(*p.Access, "access.read"); !isGlobal && len(branches) == 0 {
		httpapi.WriteError(w, r, h.logger, httpapi.Forbidden("PERMISSION_DENIED", "Izin access.read diperlukan."))
		return
	}
	userID, err := uuid.Parse(chi.URLParam(r, "userId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "userId tidak valid."))
		return
	}
	acc, err := h.svc.ComputeEffectiveAccess(r.Context(), userID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, acc)
}

func (h *Handler) HandleUserWorkImpact(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	userID, err := uuid.Parse(chi.URLParam(r, "userId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "userId tidak valid."))
		return
	}
	impact, err := h.svc.GetWorkImpact(r.Context(), *p.Access, userID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, impact)
}

func (h *Handler) HandleListRoles(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	roles, err := h.svc.ListRoles(r.Context(), *p.Access)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, roles)
}

func (h *Handler) HandleCreateRole(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	var in CreateRoleInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	role, err := h.svc.CreateRole(r.Context(), *p.Access, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, role)
}

func (h *Handler) HandleUpdateRole(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	roleID, err := uuid.Parse(chi.URLParam(r, "roleId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "roleId tidak valid."))
		return
	}
	var in UpdateRoleInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	role, err := h.svc.UpdateRole(r.Context(), *p.Access, roleID, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, role)
}

func (h *Handler) HandleArchiveRole(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	roleID, err := uuid.Parse(chi.URLParam(r, "roleId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "roleId tidak valid."))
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
	role, err := h.svc.ArchiveRole(r.Context(), *p.Access, roleID, in.Active, in.ExpectedVersion, in.Reason)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, role)
}

func (h *Handler) HandleCreateRoleAssignment(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	var in CreateAssignmentInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	grant, err := h.svc.CreateRoleAssignment(r.Context(), *p.Access, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, grant)
}

func (h *Handler) HandleRevokeRoleAssignment(w http.ResponseWriter, r *http.Request) {
	p, _ := PrincipalFromContext(r.Context())
	assignmentID, err := uuid.Parse(chi.URLParam(r, "assignmentId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "assignmentId tidak valid."))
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
	grant, err := h.svc.RevokeRoleAssignment(r.Context(), *p.Access, assignmentID, in.ExpectedVersion, in.Reason)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, grant)
}

func clientIP(r *http.Request) string {
	host, _, err := net.SplitHostPort(r.RemoteAddr)
	if err == nil {
		return host
	}
	return r.RemoteAddr
}
