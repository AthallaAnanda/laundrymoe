package notifications

import (
	"fmt"
	"log/slog"
	"net/http"
	"strconv"
	"time"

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

func (h *Handler) HandleListInbox(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	limit, _ := strconv.Atoi(r.URL.Query().Get("limit"))
	items, err := h.svc.ListInbox(r.Context(), p.User.ID, limit)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteJSON(w, http.StatusOK, map[string]any{
		"data": items,
		"meta": map[string]any{"hasMore": false, "nextCursor": nil},
	})
}

func (h *Handler) HandleMarkRead(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	notifID, err := uuid.Parse(chi.URLParam(r, "notificationId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "notificationId tidak valid."))
		return
	}
	if err := h.svc.MarkRead(r.Context(), p.User.ID, notifID); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) HandleRegisterPush(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in PushSubscriptionInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	if err := h.svc.RegisterPushSubscription(r.Context(), p, in, r.UserAgent()); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) HandleUnregisterPush(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in struct {
		Endpoint string `json:"endpoint"`
	}
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	if err := h.svc.UnregisterPushSubscription(r.Context(), p.User.ID, in.Endpoint); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

func (h *Handler) HandleCustomerOrderEvents(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	orderID, err := uuid.Parse(chi.URLParam(r, "orderId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "orderId tidak valid."))
		return
	}
	lastID, _ := strconv.ParseInt(r.Header.Get("Last-Event-ID"), 10, 64)
	h.streamSSE(w, r, lastID, func(after int64) ([]SSEEvent, error) {
		return h.svc.PollCustomerOrderEvents(r.Context(), p.User.ID, orderID, after)
	})
}

func (h *Handler) HandleStaffBoardEvents(w http.ResponseWriter, r *http.Request) {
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
	lastID, _ := strconv.ParseInt(r.Header.Get("Last-Event-ID"), 10, 64)
	h.streamSSE(w, r, lastID, func(after int64) ([]SSEEvent, error) {
		return h.svc.PollStaffBoardEvents(r.Context(), *p.Access, branchFilter, after)
	})
}

func (h *Handler) streamSSE(w http.ResponseWriter, r *http.Request, lastID int64, poll func(after int64) ([]SSEEvent, error)) {
	flusher, ok := w.(http.Flusher)
	if !ok {
		httpapi.WriteError(w, r, h.logger, &httpapi.AppError{Status: 500, Code: "STREAM_UNSUPPORTED", Message: "Streaming tidak didukung."})
		return
	}
	initial, err := poll(lastID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}

	w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Accel-Buffering", "no")
	w.WriteHeader(http.StatusOK)

	for _, ev := range initial {
		_, _ = fmt.Fprint(w, FormatSSE(ev))
		lastID = ev.ID
	}
	flusher.Flush()

	pollTicker := time.NewTicker(3 * time.Second)
	pingTicker := time.NewTicker(20 * time.Second)
	defer pollTicker.Stop()
	defer pingTicker.Stop()

	for {
		select {
		case <-r.Context().Done():
			return
		case <-pingTicker.C:
			_, _ = fmt.Fprint(w, ": keepalive\n\n")
			flusher.Flush()
		case <-pollTicker.C:
			events, err := poll(lastID)
			if err != nil {
				return
			}
			for _, ev := range events {
				_, _ = fmt.Fprint(w, FormatSSE(ev))
				lastID = ev.ID
			}
			if len(events) > 0 {
				flusher.Flush()
			}
		}
	}
}
