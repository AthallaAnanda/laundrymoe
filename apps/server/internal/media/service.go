package media

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/identity"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

const (
	MaxUploadBytes = 5 * 1024 * 1024 // 5 MiB
	UploadIntentTTL = 15 * time.Minute
	SignedViewTTL   = 5 * time.Minute
)

var allowedMIME = map[string]string{
	"image/jpeg":      "jpg",
	"image/png":       "png",
	"image/webp":      "webp",
	"application/pdf": "pdf",
}

var allowedPurpose = map[string]bool{
	"address_handover":      true,
	"pickup_proof":          true,
	"intake_condition":      true,
	"inspection_proof":      true,
	"delivery_proof":        true,
	"branch_handover_proof": true,
	"route_handover_proof":  true,
	"claim_evidence":        true,
	"support_evidence":      true,
	"refund_proof":          true,
}

type MediaObject struct {
	ID        uuid.UUID `json:"id"`
	OwnerID   uuid.UUID `json:"-"`
	BranchID  *uuid.UUID `json:"-"`
	Purpose   string    `json:"purpose"`
	ObjectKey string    `json:"-"`
	MIMEType  string    `json:"mimeType"`
	SizeBytes int       `json:"sizeBytes"`
	Status    string    `json:"status"`
	CreatedAt time.Time `json:"createdAt"`
}

type UploadIntentInput struct {
	Purpose   string     `json:"purpose"`
	MIMEType  string     `json:"mimeType"`
	SizeBytes int        `json:"sizeBytes"`
	BranchID  *uuid.UUID `json:"branchId"`
}

type UploadIntentResponse struct {
	MediaID         uuid.UUID         `json:"mediaId"`
	UploadURL       string            `json:"uploadUrl"`
	UploadMethod    string            `json:"uploadMethod"`
	RequiredHeaders map[string]string `json:"requiredHeaders"`
	ExpiresAt       time.Time         `json:"expiresAt"`
}

type Service struct {
	pool    *pgxpool.Pool
	storage ObjectStorage
	catalog *identity.CatalogIndex
	clk     clock.Clock
}

func NewService(pool *pgxpool.Pool, storage ObjectStorage, catalog *identity.CatalogIndex, clk clock.Clock) *Service {
	return &Service{pool: pool, storage: storage, catalog: catalog, clk: clk}
}

func (s *Service) CreateUploadIntent(ctx context.Context, principal identity.Principal, in UploadIntentInput) (UploadIntentResponse, error) {
	if !allowedPurpose[in.Purpose] {
		return UploadIntentResponse{}, httpapi.Unprocessable("INVALID_MEDIA_PURPOSE", "Tujuan unggahan media tidak valid.", nil)
	}
	ext, ok := allowedMIME[strings.ToLower(strings.TrimSpace(in.MIMEType))]
	if !ok {
		return UploadIntentResponse{}, httpapi.Unprocessable("UNSUPPORTED_MIME", "Format file harus JPG, PNG, WebP, atau PDF.", nil)
	}
	if in.SizeBytes <= 0 || in.SizeBytes > MaxUploadBytes {
		return UploadIntentResponse{}, httpapi.Unprocessable("FILE_TOO_LARGE", "Ukuran file maksimal 5 MB.", nil)
	}
	if principal.Session.Audience == identity.AudienceStaff && in.BranchID != nil && principal.Access != nil {
		if err := s.catalog.Require(*principal.Access, "orders.read", in.BranchID); err != nil {
			return UploadIntentResponse{}, err
		}
	}

	mediaID := uuid.Must(uuid.NewV7())
	now := s.clk.Now()
	expiresAt := now.Add(UploadIntentTTL)
	// Random UUID object key prevents enumeration and hides customer/branch identifiers.
	objectKey := fmt.Sprintf("private/%s/%s.%s", now.Format("2006/01"), mediaID.String(), ext)

	putURL, headers, err := s.storage.PresignPut(ctx, objectKey, in.MIMEType, in.SizeBytes, UploadIntentTTL)
	if err != nil {
		return UploadIntentResponse{}, &httpapi.AppError{Status: 503, Code: "STORAGE_UNAVAILABLE", Message: "Layanan penyimpanan bukti sedang tidak tersedia."}
	}

	_, err = s.pool.Exec(ctx, `
		INSERT INTO media (id, owner_id, branch_id, purpose, object_key, mime_type, size_bytes, status, expires_at, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $8, $9)
	`, mediaID, principal.User.ID, in.BranchID, in.Purpose, objectKey, in.MIMEType, in.SizeBytes, expiresAt, now)
	if err != nil {
		return UploadIntentResponse{}, err
	}

	return UploadIntentResponse{
		MediaID:         mediaID,
		UploadURL:       putURL,
		UploadMethod:    http.MethodPut,
		RequiredHeaders: headers,
		ExpiresAt:       expiresAt,
	}, nil
}

func (s *Service) CompleteUpload(ctx context.Context, principal identity.Principal, mediaID uuid.UUID, sha256Hex string) (MediaObject, error) {
	var m MediaObject
	err := s.pool.QueryRow(ctx, `
		SELECT id, owner_id, branch_id, purpose, object_key, mime_type, size_bytes, status, created_at
		FROM media WHERE id = $1
	`, mediaID).Scan(&m.ID, &m.OwnerID, &m.BranchID, &m.Purpose, &m.ObjectKey, &m.MIMEType, &m.SizeBytes, &m.Status, &m.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return MediaObject{}, httpapi.NotFound("MEDIA_NOT_FOUND", "Media tidak ditemukan.")
	}
	if err != nil {
		return MediaObject{}, err
	}
	if m.OwnerID != principal.User.ID {
		return MediaObject{}, httpapi.Forbidden("MEDIA_FORBIDDEN", "Anda tidak berhak menyelesaikan unggahan ini.")
	}
	if m.Status == "available" {
		return m, nil
	}

	exists, actualSize, err := s.storage.HeadObject(ctx, m.ObjectKey)
	if err != nil {
		return MediaObject{}, &httpapi.AppError{Status: 503, Code: "STORAGE_CHECK_FAILED", Message: "Gagal memverifikasi file pada penyimpanan."}
	}
	if !exists || actualSize <= 0 || actualSize > MaxUploadBytes {
		return MediaObject{}, httpapi.Unprocessable("UPLOAD_INCOMPLETE", "File bukti belum selesai diunggah ke penyimpanan.", nil)
	}

	var shaPtr *string
	if strings.TrimSpace(sha256Hex) != "" {
		h := strings.ToLower(strings.TrimSpace(sha256Hex))
		shaPtr = &h
	}
	now := s.clk.Now()
	err = s.pool.QueryRow(ctx, `
		UPDATE media
		SET status = 'available', size_bytes = $2, sha256_hex = coalesce($3, sha256_hex), completed_at = $4
		WHERE id = $1
		RETURNING id, owner_id, branch_id, purpose, object_key, mime_type, size_bytes, status, created_at
	`, mediaID, int(actualSize), shaPtr, now).Scan(&m.ID, &m.OwnerID, &m.BranchID, &m.Purpose, &m.ObjectKey, &m.MIMEType, &m.SizeBytes, &m.Status, &m.CreatedAt)
	return m, err
}

func (s *Service) GetSignedURL(ctx context.Context, principal identity.Principal, mediaID uuid.UUID) (string, time.Time, error) {
	var m MediaObject
	err := s.pool.QueryRow(ctx, `
		SELECT id, owner_id, branch_id, purpose, object_key, mime_type, size_bytes, status, created_at
		FROM media WHERE id = $1
	`, mediaID).Scan(&m.ID, &m.OwnerID, &m.BranchID, &m.Purpose, &m.ObjectKey, &m.MIMEType, &m.SizeBytes, &m.Status, &m.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) || m.Status != "available" {
		return "", time.Time{}, httpapi.NotFound("MEDIA_NOT_FOUND", "Media tidak ditemukan.")
	}
	if err != nil {
		return "", time.Time{}, err
	}

	authorized := m.OwnerID == principal.User.ID
	if !authorized && principal.Session.Audience == identity.AudienceStaff && principal.Access != nil {
		if m.BranchID != nil {
			authorized = s.catalog.Can(*principal.Access, "orders.read", m.BranchID)
		} else {
			isGlobal, _ := s.catalog.AuthorizedBranchIDs(*principal.Access, "orders.read")
			authorized = isGlobal
		}
	}
	if !authorized {
		return "", time.Time{}, httpapi.Forbidden("MEDIA_FORBIDDEN", "Akses bukti foto tidak diizinkan.")
	}

	u, err := s.storage.PresignGet(ctx, m.ObjectKey, SignedViewTTL)
	if err != nil {
		return "", time.Time{}, &httpapi.AppError{Status: 503, Code: "STORAGE_UNAVAILABLE", Message: "Gagal membuat tautan media."}
	}
	return u, s.clk.Now().Add(SignedViewTTL), nil
}

// RequireAvailable verifies inside a transaction that a proof photo exists and completed upload (T10).
func RequireAvailable(ctx context.Context, tx pgx.Tx, mediaID uuid.UUID, expectedPurpose string) error {
	var status, purpose string
	err := tx.QueryRow(ctx, `SELECT status, purpose FROM media WHERE id = $1`, mediaID).Scan(&status, &purpose)
	if errors.Is(err, pgx.ErrNoRows) || status != "available" {
		return httpapi.Unprocessable("MEDIA_NOT_AVAILABLE", "Foto bukti wajib selesai diunggah sebelum konfirmasi.", map[string][]string{"evidenceMediaId": {"Bukti belum tersedia di penyimpanan"}})
	}
	if err != nil {
		return err
	}
	if expectedPurpose != "" && purpose != expectedPurpose {
		return httpapi.Unprocessable("MEDIA_PURPOSE_MISMATCH", "Jenis bukti foto tidak sesuai untuk tindakan ini.", nil)
	}
	return nil
}

type Handler struct {
	svc    *Service
	logger *slog.Logger
}

func NewHandler(svc *Service, logger *slog.Logger) *Handler {
	return &Handler{svc: svc, logger: logger}
}

func (h *Handler) HandleCreateUploadIntent(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	var in UploadIntentInput
	if err := httpapi.DecodeJSON(r, &in); err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	res, err := h.svc.CreateUploadIntent(r.Context(), p, in)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusCreated, res)
}

func (h *Handler) HandleCompleteUpload(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	mediaID, err := uuid.Parse(chi.URLParam(r, "mediaId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "mediaId tidak valid."))
		return
	}
	var in struct {
		SHA256Hex string `json:"sha256Hex"`
	}
	_ = httpapi.DecodeJSON(r, &in)
	obj, err := h.svc.CompleteUpload(r.Context(), p, mediaID, in.SHA256Hex)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, obj)
}

func (h *Handler) HandleGetSignedURL(w http.ResponseWriter, r *http.Request) {
	p, _ := identity.PrincipalFromContext(r.Context())
	mediaID, err := uuid.Parse(chi.URLParam(r, "mediaId"))
	if err != nil {
		httpapi.WriteError(w, r, h.logger, httpapi.BadRequest("INVALID_UUID", "mediaId tidak valid."))
		return
	}
	u, exp, err := h.svc.GetSignedURL(r.Context(), p, mediaID)
	if err != nil {
		httpapi.WriteError(w, r, h.logger, err)
		return
	}
	httpapi.WriteData(w, http.StatusOK, map[string]any{"url": u, "expiresAt": exp})
}
