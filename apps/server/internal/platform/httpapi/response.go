package httpapi

import (
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"

	"github.com/google/uuid"
)

type ctxKey string

const requestIDKey ctxKey = "request_id"

// ErrorResponse matches api/components/common.yaml#/schemas/ErrorResponse.
type ErrorResponse struct {
	Code           string              `json:"code"`
	Message        string              `json:"message"`
	Fields         map[string][]string `json:"fields,omitempty"`
	CurrentVersion *int                `json:"currentVersion,omitempty"`
	RequestID      string              `json:"requestId,omitempty"`
}

// AppError represents a domain or HTTP error mapped directly to ErrorResponse.
type AppError struct {
	Status         int
	Code           string
	Message        string
	Fields         map[string][]string
	CurrentVersion *int
}

func (e *AppError) Error() string { return e.Code + ": " + e.Message }

func BadRequest(code, msg string) *AppError {
	return &AppError{Status: http.StatusBadRequest, Code: code, Message: msg}
}

func Unauthorized(code, msg string) *AppError {
	return &AppError{Status: http.StatusUnauthorized, Code: code, Message: msg}
}

func Forbidden(code, msg string) *AppError {
	return &AppError{Status: http.StatusForbidden, Code: code, Message: msg}
}

func NotFound(code, msg string) *AppError {
	return &AppError{Status: http.StatusNotFound, Code: code, Message: msg}
}

func Conflict(code, msg string, currentVersion *int) *AppError {
	return &AppError{Status: http.StatusConflict, Code: code, Message: msg, CurrentVersion: currentVersion}
}

func Unprocessable(code, msg string, fields map[string][]string) *AppError {
	return &AppError{Status: http.StatusUnprocessableEntity, Code: code, Message: msg, Fields: fields}
}

func TooManyRequests(code, msg string) *AppError {
	return &AppError{Status: http.StatusTooManyRequests, Code: code, Message: msg}
}

func RequestIDMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		id := r.Header.Get("X-Request-Id")
		if id == "" || len(id) > 64 {
			id = uuid.Must(uuid.NewV7()).String()
		}
		w.Header().Set("X-Request-Id", id)
		ctx := context.WithValue(r.Context(), requestIDKey, id)
		next.ServeHTTP(w, r.WithContext(ctx))
	})
}

func RequestIDFromContext(ctx context.Context) string {
	if v, ok := ctx.Value(requestIDKey).(string); ok {
		return v
	}
	return ""
}

func NoStorePrivateAPI(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Pragma", "no-cache")
		next.ServeHTTP(w, r)
	})
}

func WriteJSON(w http.ResponseWriter, status int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(payload)
}

func WriteData(w http.ResponseWriter, status int, data any) {
	WriteJSON(w, status, map[string]any{"data": data})
}

func WriteError(w http.ResponseWriter, r *http.Request, logger *slog.Logger, err error) {
	reqID := RequestIDFromContext(r.Context())
	var appErr *AppError
	if errors.As(err, &appErr) {
		WriteJSON(w, appErr.Status, ErrorResponse{
			Code:           appErr.Code,
			Message:        appErr.Message,
			Fields:         appErr.Fields,
			CurrentVersion: appErr.CurrentVersion,
			RequestID:      reqID,
		})
		return
	}
	if logger != nil {
		logger.ErrorContext(r.Context(), "unhandled server error", "err", err, "request_id", reqID, "path", r.URL.Path)
	}
	WriteJSON(w, http.StatusInternalServerError, ErrorResponse{
		Code:      "INTERNAL_ERROR",
		Message:   "Terjadi kesalahan internal. Silakan coba lagi.",
		RequestID: reqID,
	})
}

// DecodeJSON decodes a single JSON object with a 1 MiB body limit and rejects unknown fields.
func DecodeJSON(r *http.Request, dst any) error {
	limited := io.LimitReader(r.Body, 1<<20)
	dec := json.NewDecoder(limited)
	dec.DisallowUnknownFields()
	if err := dec.Decode(dst); err != nil {
		return BadRequest("INVALID_JSON", "Payload JSON tidak valid.")
	}
	return nil
}
