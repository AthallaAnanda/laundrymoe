package identity

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/clock"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/config"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/db"
	"github.com/laundrymoe/pwa-laundrymoe/apps/server/internal/platform/httpapi"
)

const (
	otpTTL         = 5 * time.Minute
	otpMaxAttempts = 5
	otpResendSecs  = 45
)

type Service struct {
	pool    *pgxpool.Pool
	store   *Store
	catalog *CatalogIndex
	sender  OTPSender
	clk     clock.Clock
	cfg     config.Config
}

func NewService(ctx context.Context, pool *pgxpool.Pool, sender OTPSender, clk clock.Clock, cfg config.Config) (*Service, error) {
	store := NewStore(pool)
	perms, err := store.LoadPermissions(ctx)
	if err != nil {
		return nil, err
	}
	return &Service{
		pool:    pool,
		store:   store,
		catalog: NewCatalogIndex(perms),
		sender:  sender,
		clk:     clk,
		cfg:     cfg,
	}, nil
}

func (s *Service) Catalog() *CatalogIndex { return s.catalog }

// --- Customer OTP Auth ---

type RequestOTPInput struct {
	Channel     string `json:"channel"`
	Destination string `json:"destination"`
	Purpose     string `json:"purpose"`
}

type RequestOTPResult struct {
	ChallengeID        uuid.UUID `json:"challengeId"`
	Channel            string    `json:"channel"`
	ExpiresAt          time.Time `json:"expiresAt"`
	ResendAfterSeconds int       `json:"resendAfterSeconds"`
}

func (s *Service) RequestCustomerOTP(ctx context.Context, in RequestOTPInput, ip string) (RequestOTPResult, error) {
	if in.Channel != "whatsapp" && in.Channel != "email" {
		return RequestOTPResult{}, httpapi.Unprocessable("INVALID_CHANNEL", "Kanal OTP harus whatsapp atau email.", nil)
	}
	if in.Purpose == "" {
		in.Purpose = "customer_login"
	}
	dest := strings.TrimSpace(in.Destination)
	if in.Channel == "whatsapp" {
		norm, err := NormalizeIndonesianPhone(dest)
		if err != nil {
			return RequestOTPResult{}, httpapi.Unprocessable("INVALID_PHONE", err.Error(), map[string][]string{"destination": {err.Error()}})
		}
		dest = norm
	} else if !strings.Contains(dest, "@") {
		return RequestOTPResult{}, httpapi.Unprocessable("INVALID_EMAIL", "Format email tidak valid.", map[string][]string{"destination": {"Format email tidak valid"}})
	}

	code, err := GenerateOTPCode()
	if err != nil {
		return RequestOTPResult{}, err
	}
	challengeID := uuid.Must(uuid.NewV7())
	now := s.clk.Now()
	expiresAt := now.Add(otpTTL)
	hash := HashOTP(s.cfg.OTPPepper, challengeID.String(), code)

	var ipParam any
	if ip != "" {
		ipParam = ip
	}
	_, err = s.pool.Exec(ctx, `
		INSERT INTO otp_challenges (id, channel, destination, purpose, code_hash, max_attempts, expires_at, ip_address, created_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
	`, challengeID, in.Channel, dest, in.Purpose, hash, otpMaxAttempts, expiresAt, ipParam, now)
	if err != nil {
		return RequestOTPResult{}, fmt.Errorf("persist otp challenge: %w", err)
	}

	if err := s.sender.SendOTP(ctx, in.Channel, dest, code); err != nil {
		return RequestOTPResult{}, &httpapi.AppError{Status: 503, Code: "OTP_DELIVERY_FAILED", Message: "Gagal mengirim kode OTP. Coba lagi atau gunakan fallback email."}
	}

	return RequestOTPResult{
		ChallengeID:        challengeID,
		Channel:            in.Channel,
		ExpiresAt:          expiresAt,
		ResendAfterSeconds: otpResendSecs,
	}, nil
}

type VerifyOTPInput struct {
	ChallengeID uuid.UUID `json:"challengeId"`
	Code        string    `json:"code"`
	Name        string    `json:"name"`
}

type AuthSessionIssued struct {
	User          User
	SessionToken  string
	CSRFToken     string
	ExpiresAt     time.Time
	IsNewCustomer bool
}

func (s *Service) VerifyCustomerOTP(ctx context.Context, in VerifyOTPInput, ip, ua string) (AuthSessionIssued, error) {
	if len(in.Code) != 6 {
		return AuthSessionIssued{}, httpapi.Unauthorized("OTP_INVALID", "Kode OTP harus 6 digit.")
	}
	var out AuthSessionIssued
	now := s.clk.Now()

	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var channel, dest string
		var codeHash []byte
		var attempts, maxAttempts int
		var expiresAt time.Time
		var consumedAt *time.Time

		err := tx.QueryRow(ctx, `
			SELECT channel, destination, code_hash, attempts, max_attempts, expires_at, consumed_at
			FROM otp_challenges
			WHERE id = $1
			FOR UPDATE
		`, in.ChallengeID).Scan(&channel, &dest, &codeHash, &attempts, &maxAttempts, &expiresAt, &consumedAt)
		if errors.Is(err, pgx.ErrNoRows) || consumedAt != nil || now.After(expiresAt) {
			return httpapi.Unauthorized("OTP_EXPIRED", "Kode OTP tidak berlaku atau sudah kedaluwarsa.")
		}
		if err != nil {
			return err
		}
		if attempts >= maxAttempts {
			return httpapi.TooManyRequests("OTP_MAX_ATTEMPTS", "Terlalu banyak percobaan OTP. Minta kode baru.")
		}
		if !VerifyOTP(s.cfg.OTPPepper, in.ChallengeID.String(), in.Code, codeHash) {
			_, _ = tx.Exec(ctx, `UPDATE otp_challenges SET attempts = attempts + 1 WHERE id = $1`, in.ChallengeID)
			return httpapi.Unauthorized("OTP_INVALID", "Kode OTP salah.")
		}

		if _, err := tx.Exec(ctx, `UPDATE otp_challenges SET consumed_at = $2, attempts = attempts + 1 WHERE id = $1`, in.ChallengeID, now); err != nil {
			return err
		}

		user, err := s.store.GetCustomerByContact(ctx, tx, channel, dest)
		if errors.Is(err, pgx.ErrNoRows) {
			out.IsNewCustomer = true
			name := strings.TrimSpace(in.Name)
			if name == "" {
				name = "Pelanggan LaundryMoe"
			}
			userID := uuid.Must(uuid.NewV7())
			var phonePtr, emailPtr *string
			var phoneVer, emailVer *time.Time
			if channel == "whatsapp" {
				phonePtr = &dest
				phoneVer = &now
			} else {
				emailPtr = &dest
				emailVer = &now
			}
			err = tx.QueryRow(ctx, `
				INSERT INTO users (id, user_type, name, phone_e164, email, phone_verified_at, email_verified_at, active)
				VALUES ($1, 'customer', $2, $3, $4, $5, $6, true)
				RETURNING id, user_type, name, phone_e164, email::text, password_hash, phone_verified_at, email_verified_at, active, access_revision, version, created_at
			`, userID, name, phonePtr, emailPtr, phoneVer, emailVer).Scan(
				&user.ID, &user.UserType, &user.Name, &user.PhoneE164, &user.Email, &user.PasswordHash,
				&user.PhoneVerifiedAt, &user.EmailVerifiedAt, &user.Active, &user.AccessRevision, &user.Version, &user.CreatedAt,
			)
			if err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, `INSERT INTO customer_profiles (user_id) VALUES ($1) ON CONFLICT DO NOTHING`, user.ID); err != nil {
				return err
			}
		} else if err != nil {
			return err
		} else if !user.Active {
			return httpapi.Forbidden("ACCOUNT_INACTIVE", "Akun tidak aktif.")
		}

		sessToken, tokenHash, err := GenerateOpaqueToken()
		if err != nil {
			return err
		}
		csrfToken, csrfHash, err := GenerateOpaqueToken()
		if err != nil {
			return err
		}
		exp := now.Add(s.cfg.CustomerSessionTTL)
		sess := Session{
			ID:            uuid.Must(uuid.NewV7()),
			UserID:        user.ID,
			Audience:      AudienceCustomer,
			CSRFTokenHash: csrfHash,
			ExpiresAt:     exp,
		}
		if err := s.store.CreateSession(ctx, tx, sess, tokenHash, ip, ua); err != nil {
			return err
		}
		out.User = user
		out.SessionToken = sessToken
		out.CSRFToken = csrfToken
		out.ExpiresAt = exp
		return nil
	})
	return out, err
}

// --- Staff Auth & Session Lookup ---

func (s *Service) LoginStaff(ctx context.Context, email, password, ip, ua string) (AuthSessionIssued, error) {
	user, err := s.store.GetStaffByEmail(ctx, strings.TrimSpace(email))
	if errors.Is(err, pgx.ErrNoRows) || !user.Active || user.PasswordHash == nil || !VerifyPassword(password, *user.PasswordHash) {
		return AuthSessionIssued{}, httpapi.Unauthorized("INVALID_CREDENTIALS", "Email atau kata sandi salah.")
	}
	if err != nil {
		return AuthSessionIssued{}, err
	}

	sessToken, tokenHash, err := GenerateOpaqueToken()
	if err != nil {
		return AuthSessionIssued{}, err
	}
	csrfToken, csrfHash, err := GenerateOpaqueToken()
	if err != nil {
		return AuthSessionIssued{}, err
	}
	now := s.clk.Now()
	exp := now.Add(s.cfg.StaffSessionTTL)
	sess := Session{
		ID:            uuid.Must(uuid.NewV7()),
		UserID:        user.ID,
		Audience:      AudienceStaff,
		CSRFTokenHash: csrfHash,
		ExpiresAt:     exp,
	}

	if err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		return s.store.CreateSession(ctx, tx, sess, tokenHash, ip, ua)
	}); err != nil {
		return AuthSessionIssued{}, err
	}

	return AuthSessionIssued{
		User:         user,
		SessionToken: sessToken,
		CSRFToken:    csrfToken,
		ExpiresAt:    exp,
	}, nil
}

func (s *Service) Logout(ctx context.Context, sessionID uuid.UUID) error {
	return s.store.RevokeSession(ctx, sessionID, s.clk.Now())
}

// HasEnrolledTOTP reports whether the staff user has an active TOTP enrollment.
func (s *Service) HasEnrolledTOTP(ctx context.Context, userID uuid.UUID) bool {
	var enrolled bool
	err := s.pool.QueryRow(ctx, `
		SELECT EXISTS(
			SELECT 1 FROM staff_totp_secrets
			WHERE user_id = $1 AND enabled_at IS NOT NULL
		)
	`, userID).Scan(&enrolled)
	return err == nil && enrolled
}

// VerifyStaffTOTP completes MFA verification on a staff session and persists replay-protected last_used_step.
func (s *Service) VerifyStaffTOTP(ctx context.Context, principal Principal, code string) (EffectiveAccess, error) {
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var secretBytes []byte
		var lastStep *int64
		err := tx.QueryRow(ctx, `
			SELECT secret_ciphertext, last_used_step
			FROM staff_totp_secrets
			WHERE user_id = $1 AND enabled_at IS NOT NULL
			FOR UPDATE
		`, principal.User.ID).Scan(&secretBytes, &lastStep)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.Unprocessable("TOTP_NOT_ENROLLED", "MFA TOTP belum diaktifkan untuk akun ini.", nil)
		}
		if err != nil {
			return err
		}
		plainSecret, err := DecryptTOTPSecret(s.cfg.TOTPEncryptionKey, secretBytes)
		if err != nil {
			return err
		}
		matchedStep, ok := VerifyTOTPCode(plainSecret, code, now, lastStep)
		if !ok {
			return httpapi.Unauthorized("TOTP_INVALID", "Kode autentikator tidak valid atau sudah digunakan.")
		}
		if _, err := tx.Exec(ctx, `UPDATE staff_totp_secrets SET last_used_step = $2 WHERE user_id = $1`, principal.User.ID, matchedStep); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `UPDATE sessions SET totp_verified_at = $2 WHERE id = $1`, principal.Session.ID, now); err != nil {
			return err
		}
		return s.store.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &principal.User.ID, principal.User.Name, nil, "", "staff.totp.verify", "session", principal.Session.ID.String(), "", nil, map[string]any{"verified": true})
	})
	if err != nil {
		return EffectiveAccess{}, err
	}
	return s.ComputeEffectiveAccess(ctx, principal.User.ID)
}

func (s *Service) AuthenticateSession(ctx context.Context, rawToken, audience string) (Principal, error) {
	if rawToken == "" {
		return Principal{}, httpapi.Unauthorized("UNAUTHENTICATED", "Sesi tidak ditemukan.")
	}
	sess, user, err := s.store.LookupSessionByToken(ctx, HashToken(rawToken), audience, s.clk.Now())
	if errors.Is(err, pgx.ErrNoRows) {
		return Principal{}, httpapi.Unauthorized("SESSION_EXPIRED", "Sesi sudah berakhir atau dicabut.")
	}
	if err != nil {
		return Principal{}, err
	}
	p := Principal{Session: sess, User: user}
	if audience == AudienceStaff {
		acc, err := s.ComputeEffectiveAccess(ctx, user.ID)
		if err != nil {
			return Principal{}, err
		}
		p.Access = &acc
	}
	return p, nil
}

func (s *Service) ComputeEffectiveAccess(ctx context.Context, userID uuid.UUID) (EffectiveAccess, error) {
	user, err := s.store.GetUserByID(ctx, nil, userID)
	if errors.Is(err, pgx.ErrNoRows) {
		return EffectiveAccess{}, httpapi.NotFound("USER_NOT_FOUND", "Pengguna tidak ditemukan.")
	}
	if err != nil {
		return EffectiveAccess{}, err
	}
	grants, rolesByID, branchNames, err := s.store.LoadUserAccessData(ctx, nil, userID)
	if err != nil {
		return EffectiveAccess{}, err
	}
	return s.catalog.ComputeEffectiveAccess(user, grants, rolesByID, branchNames), nil
}

// --- RBAC Management Commands ---

func (s *Service) ListPermissions(ctx context.Context, actor EffectiveAccess) ([]PermissionDef, error) {
	if err := s.catalog.Require(actor, "roles.read", nil); err != nil {
		// Allow users who hold roles.read on any concrete branch too.
		if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "roles.read"); !isGlobal && len(branches) == 0 {
			return nil, err
		}
	}
	return s.store.LoadPermissions(ctx)
}

func (s *Service) ListStaffUsers(ctx context.Context, actor EffectiveAccess) ([]User, error) {
	isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "users.read")
	if !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin users.read diperlukan.")
	}
	var rows pgx.Rows
	var err error
	if isGlobal {
		rows, err = s.pool.Query(ctx, `
			SELECT id, user_type, name, phone_e164, email::text, active, access_revision, version, created_at
			FROM users WHERE user_type = 'staff' ORDER BY created_at DESC
		`)
	} else {
		rows, err = s.pool.Query(ctx, `
			SELECT DISTINCT u.id, u.user_type, u.name, u.phone_e164, u.email::text, u.active, u.access_revision, u.version, u.created_at
			FROM users u
			JOIN user_role_grants g ON g.user_id = u.id AND g.active = true
			WHERE u.user_type = 'staff' AND g.branch_id = ANY($1)
			ORDER BY u.created_at DESC
		`, branches)
	}
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []User{}
	for rows.Next() {
		var u User
		if err := rows.Scan(&u.ID, &u.UserType, &u.Name, &u.PhoneE164, &u.Email, &u.Active, &u.AccessRevision, &u.Version, &u.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, u)
	}
	return out, rows.Err()
}

type CreateStaffUserInput struct {
	Name              string  `json:"name"`
	Email             string  `json:"email"`
	PhoneE164         *string `json:"phoneE164"`
	TemporaryPassword string  `json:"temporaryPassword"`
}

func (s *Service) CreateStaffUser(ctx context.Context, actor EffectiveAccess, in CreateStaffUserInput) (User, error) {
	if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "users.create"); !isGlobal && len(branches) == 0 {
		return User{}, httpapi.Forbidden("PERMISSION_DENIED", "Izin users.create diperlukan.")
	}
	if strings.TrimSpace(in.Name) == "" || !strings.Contains(in.Email, "@") || len(in.TemporaryPassword) < 12 {
		return User{}, httpapi.Unprocessable("INVALID_USER_INPUT", "Nama, email valid, dan kata sandi minimal 12 karakter wajib diisi.", nil)
	}
	pwHash, err := HashPassword(in.TemporaryPassword)
	if err != nil {
		return User{}, err
	}
	var out User
	err = db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		id := uuid.Must(uuid.NewV7())
		err := tx.QueryRow(ctx, `
			INSERT INTO users (id, user_type, name, email, phone_e164, password_hash, active)
			VALUES ($1, 'staff', $2, $3, $4, $5, true)
			RETURNING id, user_type, name, phone_e164, email::text, active, access_revision, version, created_at
		`, id, strings.TrimSpace(in.Name), strings.TrimSpace(in.Email), in.PhoneE164, pwHash).Scan(
			&out.ID, &out.UserType, &out.Name, &out.PhoneE164, &out.Email, &out.Active, &out.AccessRevision, &out.Version, &out.CreatedAt,
		)
		if err != nil {
			return httpapi.Conflict("EMAIL_ALREADY_EXISTS", "Email staf sudah terdaftar.", nil)
		}
		return s.store.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, nil, "users.create", "user.create", "user", out.ID.String(), "", nil, out)
	})
	return out, err
}

func (s *Service) ArchiveStaffUser(ctx context.Context, actor EffectiveAccess, targetUserID uuid.UUID, active bool, expectedVersion int, reason string) (User, error) {
	if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "users.archive"); !isGlobal && len(branches) == 0 {
		return User{}, httpapi.Forbidden("PERMISSION_DENIED", "Izin users.archive diperlukan.")
	}
	var out User
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		before, err := s.store.GetUserByID(ctx, tx, targetUserID)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("USER_NOT_FOUND", "Pengguna tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if before.Version != expectedVersion {
			v := before.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Data pengguna telah berubah. Muat ulang sebelum menyimpan.", &v)
		}
		if !active {
			remaining, err := s.store.CountActiveGlobalAccessAdmins(ctx, tx, &targetUserID, nil)
			if err != nil {
				return err
			}
			if remaining < 1 {
				return httpapi.Conflict("LAST_GLOBAL_ADMIN", "Minimal satu pengelola akses global aktif harus tetap ada.", nil)
			}
		}
		err = tx.QueryRow(ctx, `
			UPDATE users
			SET active = $2, access_revision = access_revision + 1, version = version + 1
			WHERE id = $1 AND version = $3
			RETURNING id, user_type, name, phone_e164, email::text, active, access_revision, version, created_at
		`, targetUserID, active, expectedVersion).Scan(
			&out.ID, &out.UserType, &out.Name, &out.PhoneE164, &out.Email, &out.Active, &out.AccessRevision, &out.Version, &out.CreatedAt,
		)
		if err != nil {
			return err
		}
		if !active {
			if err := s.store.RevokeAllUserSessions(ctx, tx, targetUserID, now); err != nil {
				return err
			}
		}
		return s.store.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, nil, "users.archive", "user.archive", "user", out.ID.String(), reason, before, out)
	})
	return out, err
}

type CreateRoleInput struct {
	Name        string   `json:"name"`
	Description string   `json:"description"`
	Permissions []string `json:"permissions"`
}

func (s *Service) CreateRole(ctx context.Context, actor EffectiveAccess, in CreateRoleInput) (Role, error) {
	if err := s.catalog.Require(actor, "roles.create", nil); err != nil {
		return Role{}, err
	}
	closed, err := s.catalog.PermissionClosure(in.Permissions)
	if err != nil {
		return Role{}, err
	}
	if err := s.catalog.CheckDelegationCeiling(actor, closed, nil); err != nil {
		return Role{}, err
	}
	var out Role
	err = db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		roleID := uuid.Must(uuid.NewV7())
		err := tx.QueryRow(ctx, `
			INSERT INTO roles (id, name, description, active, created_by)
			VALUES ($1, $2, $3, true, $4)
			RETURNING id, slug, name, description, template_key, active, version, created_at
		`, roleID, strings.TrimSpace(in.Name), strings.TrimSpace(in.Description), actor.User.ID).Scan(
			&out.ID, &out.Slug, &out.Name, &out.Description, &out.TemplateKey, &out.Active, &out.Version, &out.CreatedAt,
		)
		if err != nil {
			return httpapi.Conflict("ROLE_NAME_EXISTS", "Nama role aktif sudah digunakan.", nil)
		}
		for _, pid := range closed {
			if _, err := tx.Exec(ctx, `INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)`, roleID, pid); err != nil {
				return err
			}
		}
		out.Permissions = closed
		return s.store.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, nil, "roles.create", "role.create", "role", out.ID.String(), "", nil, out)
	})
	return out, err
}

// EnrollStaffTOTP generates a fresh TOTP secret, encrypts it with AES-256-GCM, and stores it for a staff user.
func (s *Service) EnrollStaffTOTP(ctx context.Context, principal Principal) (secret string, otpAuthURI string, err error) {
	secret, err = GenerateTOTPSecret()
	if err != nil {
		return "", "", err
	}
	sealed, err := EncryptTOTPSecret(s.cfg.TOTPEncryptionKey, secret)
	if err != nil {
		return "", "", err
	}
	now := s.clk.Now()
	err = db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `
			INSERT INTO staff_totp_secrets (user_id, secret_ciphertext, enabled_at, updated_at)
			VALUES ($1, $2, $3, $3)
			ON CONFLICT (user_id) DO UPDATE SET
				secret_ciphertext = EXCLUDED.secret_ciphertext,
				enabled_at = EXCLUDED.enabled_at,
				last_used_step = NULL,
				updated_at = EXCLUDED.updated_at
		`, principal.User.ID, sealed, now); err != nil {
			return err
		}
		return s.store.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &principal.User.ID, principal.User.Name, nil, "", "staff.totp.enroll", "user", principal.User.ID.String(), "", nil, map[string]any{"enrolled": true})
	})
	if err != nil {
		return "", "", err
	}
	email := principal.User.Name
	if principal.User.Email != nil && *principal.User.Email != "" {
		email = *principal.User.Email
	}
	return secret, BuildTOTPURI("LaundryMoe", email, secret), nil
}

type UpdateRoleInput struct {
	ExpectedVersion int      `json:"expectedVersion"`
	Name            *string  `json:"name"`
	Description     *string  `json:"description"`
	Permissions     []string `json:"permissions"`
}

func (s *Service) UpdateRole(ctx context.Context, actor EffectiveAccess, roleID uuid.UUID, in UpdateRoleInput) (Role, error) {
	if err := s.catalog.Require(actor, "roles.update", nil); err != nil {
		return Role{}, err
	}
	var closedPerms []string
	if in.Permissions != nil {
		var err error
		closedPerms, err = s.catalog.PermissionClosure(in.Permissions)
		if err != nil {
			return Role{}, err
		}
		if err := s.catalog.CheckDelegationCeiling(actor, closedPerms, nil); err != nil {
			return Role{}, err
		}
	}

	var out Role
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var before Role
		err := tx.QueryRow(ctx, `
			SELECT r.id, r.slug, r.name, r.description, r.template_key, r.active, r.version, r.created_at,
			       coalesce(array_agg(rp.permission_id ORDER BY rp.permission_id) FILTER (WHERE rp.permission_id IS NOT NULL), '{}'::text[])
			FROM roles r
			LEFT JOIN role_permissions rp ON rp.role_id = r.id
			WHERE r.id = $1
			GROUP BY r.id
			FOR UPDATE OF r
		`, roleID).Scan(&before.ID, &before.Slug, &before.Name, &before.Description, &before.TemplateKey, &before.Active, &before.Version, &before.CreatedAt, &before.Permissions)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ROLE_NOT_FOUND", "Role tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if before.Version != in.ExpectedVersion {
			v := before.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Role telah diubah oleh pengguna lain.", &v)
		}

		nextName := before.Name
		if in.Name != nil && strings.TrimSpace(*in.Name) != "" {
			nextName = strings.TrimSpace(*in.Name)
		}
		nextDesc := before.Description
		if in.Description != nil {
			nextDesc = strings.TrimSpace(*in.Description)
		}

		err = tx.QueryRow(ctx, `
			UPDATE roles SET name = $2, description = $3, version = version + 1, updated_at = now()
			WHERE id = $1 AND version = $4
			RETURNING id, slug, name, description, template_key, active, version, created_at
		`, roleID, nextName, nextDesc, in.ExpectedVersion).Scan(
			&out.ID, &out.Slug, &out.Name, &out.Description, &out.TemplateKey, &out.Active, &out.Version, &out.CreatedAt,
		)
		if err != nil {
			return httpapi.Conflict("ROLE_NAME_EXISTS", "Nama role aktif sudah digunakan.", nil)
		}

		if in.Permissions != nil {
			if _, err := tx.Exec(ctx, `DELETE FROM role_permissions WHERE role_id = $1`, roleID); err != nil {
				return err
			}
			for _, pid := range closedPerms {
				if _, err := tx.Exec(ctx, `INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)`, roleID, pid); err != nil {
					return err
				}
			}
			out.Permissions = closedPerms
		} else {
			out.Permissions = before.Permissions
		}

		// Bump access_revision for every user holding an active grant for this role.
		if _, err := tx.Exec(ctx, `
			UPDATE users SET access_revision = access_revision + 1
			WHERE id IN (SELECT user_id FROM user_role_grants WHERE role_id = $1 AND active = true)
		`, roleID); err != nil {
			return err
		}
		return s.store.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, nil, "roles.update", "role.update", "role", out.ID.String(), "", before, out)
	})
	return out, err
}

func (s *Service) ArchiveRole(ctx context.Context, actor EffectiveAccess, roleID uuid.UUID, active bool, expectedVersion int, reason string) (Role, error) {
	if err := s.catalog.Require(actor, "roles.archive", nil); err != nil {
		return Role{}, err
	}
	var out Role
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var before Role
		err := tx.QueryRow(ctx, `
			SELECT r.id, r.slug, r.name, r.description, r.template_key, r.active, r.version, r.created_at,
			       coalesce(array_agg(rp.permission_id ORDER BY rp.permission_id) FILTER (WHERE rp.permission_id IS NOT NULL), '{}'::text[])
			FROM roles r
			LEFT JOIN role_permissions rp ON rp.role_id = r.id
			WHERE r.id = $1
			GROUP BY r.id
			FOR UPDATE OF r
		`, roleID).Scan(&before.ID, &before.Slug, &before.Name, &before.Description, &before.TemplateKey, &before.Active, &before.Version, &before.CreatedAt, &before.Permissions)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("ROLE_NOT_FOUND", "Role tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if before.Version != expectedVersion {
			v := before.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Role telah diubah oleh pengguna lain.", &v)
		}

		if !active {
			// Protect last global access administrator: ensure archiving this role doesn't leave 0 global admins.
			var remaining int
			if err := tx.QueryRow(ctx, `
				SELECT count(DISTINCT g.user_id)
				FROM user_role_grants g
				JOIN users u ON u.id = g.user_id AND u.active = true
				JOIN roles r ON r.id = g.role_id AND r.active = true AND r.id <> $1
				JOIN role_permissions rp ON rp.role_id = r.id AND rp.permission_id = 'access.assign'
				WHERE g.active = true AND g.branch_id IS NULL
			`, roleID).Scan(&remaining); err != nil {
				return err
			}
			if remaining < 1 {
				return httpapi.Conflict("LAST_GLOBAL_ADMIN", "Tidak dapat mengarsipkan role yang menopang pengelola akses global terakhir.", nil)
			}
		}

		err = tx.QueryRow(ctx, `
			UPDATE roles SET active = $2, version = version + 1, updated_at = now()
			WHERE id = $1 AND version = $3
			RETURNING id, slug, name, description, template_key, active, version, created_at
		`, roleID, active, expectedVersion).Scan(
			&out.ID, &out.Slug, &out.Name, &out.Description, &out.TemplateKey, &out.Active, &out.Version, &out.CreatedAt,
		)
		if err != nil {
			return err
		}
		out.Permissions = before.Permissions

		if _, err := tx.Exec(ctx, `
			UPDATE users SET access_revision = access_revision + 1
			WHERE id IN (SELECT user_id FROM user_role_grants WHERE role_id = $1 AND active = true)
		`, roleID); err != nil {
			return err
		}
		return s.store.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, nil, "roles.archive", "role.archive", "role", out.ID.String(), reason, before, out)
	})
	return out, err
}

func (s *Service) ListRoles(ctx context.Context, actor EffectiveAccess) ([]Role, error) {
	if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "roles.read"); !isGlobal && len(branches) == 0 {
		return nil, httpapi.Forbidden("PERMISSION_DENIED", "Izin roles.read diperlukan.")
	}
	rows, err := s.pool.Query(ctx, `
		SELECT r.id, r.slug, r.name, r.description, r.template_key, r.active, r.version, r.created_at,
		       coalesce(array_agg(rp.permission_id ORDER BY rp.permission_id) FILTER (WHERE rp.permission_id IS NOT NULL), '{}'::text[])
		FROM roles r
		LEFT JOIN role_permissions rp ON rp.role_id = r.id
		GROUP BY r.id
		ORDER BY r.name
	`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	out := []Role{}
	for rows.Next() {
		var r Role
		if err := rows.Scan(&r.ID, &r.Slug, &r.Name, &r.Description, &r.TemplateKey, &r.Active, &r.Version, &r.CreatedAt, &r.Permissions); err != nil {
			return nil, err
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

type CreateAssignmentInput struct {
	UserID   uuid.UUID  `json:"userId"`
	RoleID   uuid.UUID  `json:"roleId"`
	Scope    string     `json:"scope"`
	BranchID *uuid.UUID `json:"branchId"`
}

func (s *Service) CreateRoleAssignment(ctx context.Context, actor EffectiveAccess, in CreateAssignmentInput) (RoleAssignment, error) {
	if in.Scope == "global" && in.BranchID != nil {
		return RoleAssignment{}, httpapi.Unprocessable("INVALID_SCOPE", "Scope global tidak boleh menyertakan branchId.", nil)
	}
	if in.Scope == "branch" && in.BranchID == nil {
		return RoleAssignment{}, httpapi.Unprocessable("INVALID_SCOPE", "Scope branch wajib menyertakan branchId.", nil)
	}
	if err := s.catalog.Require(actor, "access.assign", in.BranchID); err != nil {
		return RoleAssignment{}, err
	}

	var out RoleAssignment
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var rolePerms []string
		var roleName string
		var roleActive bool
		err := tx.QueryRow(ctx, `
			SELECT r.name, r.active,
			       coalesce(array_agg(rp.permission_id) FILTER (WHERE rp.permission_id IS NOT NULL), '{}'::text[])
			FROM roles r
			LEFT JOIN role_permissions rp ON rp.role_id = r.id
			WHERE r.id = $1
			GROUP BY r.id
		`, in.RoleID).Scan(&roleName, &roleActive, &rolePerms)
		if errors.Is(err, pgx.ErrNoRows) || !roleActive {
			return httpapi.Unprocessable("ROLE_INACTIVE", "Role tidak ditemukan atau tidak aktif.", nil)
		}
		if err != nil {
			return err
		}
		// Enforce delegation ceiling: grantor must hold every permission in the granted role on the target scope.
		var effectiveToGrant []string
		for _, pid := range rolePerms {
			if def, ok := s.catalog.ByID[pid]; ok && def.IsGlobal && in.BranchID != nil {
				continue
			}
			effectiveToGrant = append(effectiveToGrant, pid)
		}
		if err := s.catalog.CheckDelegationCeiling(actor, effectiveToGrant, in.BranchID); err != nil {
			return err
		}

		grantID := uuid.Must(uuid.NewV7())
		err = tx.QueryRow(ctx, `
			INSERT INTO user_role_grants (id, user_id, role_id, branch_id, active, granted_by)
			VALUES ($1, $2, $3, $4, true, $5)
			RETURNING id, user_id, role_id, branch_id, active, version, created_at, updated_at
		`, grantID, in.UserID, in.RoleID, in.BranchID, actor.User.ID).Scan(
			&out.ID, &out.UserID, &out.RoleID, &out.BranchID, &out.Active, &out.Version, &out.CreatedAt, &out.UpdatedAt,
		)
		if err != nil {
			return httpapi.Conflict("GRANT_ALREADY_EXISTS", "Penugasan role-cabang aktif yang sama sudah ada.", nil)
		}
		out.RoleName = roleName
		out.Scope = in.Scope

		if _, err := tx.Exec(ctx, `UPDATE users SET access_revision = access_revision + 1 WHERE id = $1`, in.UserID); err != nil {
			return err
		}
		return s.store.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, in.BranchID, "access.assign", "grant.create", "role_assignment", out.ID.String(), "", nil, out)
	})
	return out, err
}

func (s *Service) RevokeRoleAssignment(ctx context.Context, actor EffectiveAccess, assignmentID uuid.UUID, expectedVersion int, reason string) (RoleAssignment, error) {
	if strings.TrimSpace(reason) == "" {
		return RoleAssignment{}, httpapi.Unprocessable("REASON_REQUIRED", "Alasan pencabutan akses wajib diisi.", nil)
	}
	var out RoleAssignment
	now := s.clk.Now()
	err := db.WithTx(ctx, s.pool, func(tx pgx.Tx) error {
		var before RoleAssignment
		err := tx.QueryRow(ctx, `
			SELECT g.id, g.user_id, g.role_id, r.name, g.branch_id, g.active, g.version, g.created_at, g.updated_at
			FROM user_role_grants g
			JOIN roles r ON r.id = g.role_id
			WHERE g.id = $1
			FOR UPDATE
		`, assignmentID).Scan(&before.ID, &before.UserID, &before.RoleID, &before.RoleName, &before.BranchID, &before.Active, &before.Version, &before.CreatedAt, &before.UpdatedAt)
		if errors.Is(err, pgx.ErrNoRows) {
			return httpapi.NotFound("GRANT_NOT_FOUND", "Penugasan akses tidak ditemukan.")
		}
		if err != nil {
			return err
		}
		if err := s.catalog.Require(actor, "access.assign", before.BranchID); err != nil {
			return err
		}
		if before.Version != expectedVersion {
			v := before.Version
			return httpapi.Conflict("VERSION_CONFLICT", "Penugasan akses telah berubah.", &v)
		}
		if !before.Active {
			return httpapi.Conflict("ALREADY_REVOKED", "Penugasan akses sudah dicabut.", nil)
		}

		if before.BranchID == nil {
			remaining, err := s.store.CountActiveGlobalAccessAdmins(ctx, tx, nil, &assignmentID)
			if err != nil {
				return err
			}
			if remaining < 1 {
				return httpapi.Conflict("LAST_GLOBAL_ADMIN", "Tidak dapat mencabut pengelola akses global terakhir.", nil)
			}
		}

		err = tx.QueryRow(ctx, `
			UPDATE user_role_grants
			SET active = false, revoked_by = $2, revoked_at = $3, revoke_reason = $4, version = version + 1
			WHERE id = $1 AND version = $5
			RETURNING id, user_id, role_id, branch_id, active, version, created_at, updated_at
		`, assignmentID, actor.User.ID, now, reason, expectedVersion).Scan(
			&out.ID, &out.UserID, &out.RoleID, &out.BranchID, &out.Active, &out.Version, &out.CreatedAt, &out.UpdatedAt,
		)
		if err != nil {
			return err
		}
		out.RoleName = before.RoleName
		if out.BranchID == nil {
			out.Scope = "global"
		} else {
			out.Scope = "branch"
		}
		if _, err := tx.Exec(ctx, `UPDATE users SET access_revision = access_revision + 1 WHERE id = $1`, out.UserID); err != nil {
			return err
		}
		return s.store.AppendAudit(ctx, tx, httpapi.RequestIDFromContext(ctx), &actor.User.ID, actor.User.Name, out.BranchID, "access.assign", "grant.revoke", "role_assignment", out.ID.String(), reason, before, out)
	})
	return out, err
}

func (s *Service) GetWorkImpact(ctx context.Context, actor EffectiveAccess, targetUserID uuid.UUID) (WorkImpact, error) {
	if isGlobal, branches := s.catalog.AuthorizedBranchIDs(actor, "users.read"); !isGlobal && len(branches) == 0 {
		return WorkImpact{}, httpapi.Forbidden("PERMISSION_DENIED", "Izin users.read diperlukan.")
	}
	return s.store.GetWorkImpact(ctx, targetUserID)
}
