package identity

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Store struct {
	pool *pgxpool.Pool
}

func NewStore(pool *pgxpool.Pool) *Store {
	return &Store{pool: pool}
}

type queryer interface {
	Query(ctx context.Context, sql string, args ...any) (pgx.Rows, error)
	QueryRow(ctx context.Context, sql string, args ...any) pgx.Row
}

func (s *Store) LoadPermissions(ctx context.Context) ([]PermissionDef, error) {
	rows, err := s.pool.Query(ctx, `
		SELECT id, module_id, module_name, group_name, domain_name, label, kind, is_global, requires
		FROM permissions
		ORDER BY id
	`)
	if err != nil {
		return nil, fmt.Errorf("load permissions: %w", err)
	}
	defer rows.Close()
	var out []PermissionDef
	for rows.Next() {
		var p PermissionDef
		if err := rows.Scan(&p.ID, &p.ModuleID, &p.ModuleName, &p.GroupName, &p.DomainName, &p.Label, &p.Kind, &p.IsGlobal, &p.Requires); err != nil {
			return nil, err
		}
		if p.Requires == nil {
			p.Requires = []string{}
		}
		out = append(out, p)
	}
	return out, rows.Err()
}

func (s *Store) GetUserByID(ctx context.Context, q queryer, id uuid.UUID) (User, error) {
	if q == nil {
		q = s.pool
	}
	var u User
	err := q.QueryRow(ctx, `
		SELECT id, user_type, name, phone_e164, email::text, password_hash,
		       phone_verified_at, email_verified_at, active, access_revision, version, created_at
		FROM users
		WHERE id = $1
	`, id).Scan(
		&u.ID, &u.UserType, &u.Name, &u.PhoneE164, &u.Email, &u.PasswordHash,
		&u.PhoneVerifiedAt, &u.EmailVerifiedAt, &u.Active, &u.AccessRevision, &u.Version, &u.CreatedAt,
	)
	return u, err
}

func (s *Store) GetStaffByEmail(ctx context.Context, email string) (User, error) {
	var u User
	err := s.pool.QueryRow(ctx, `
		SELECT id, user_type, name, phone_e164, email::text, password_hash,
		       phone_verified_at, email_verified_at, active, access_revision, version, created_at
		FROM users
		WHERE user_type = 'staff' AND email = $1
	`, email).Scan(
		&u.ID, &u.UserType, &u.Name, &u.PhoneE164, &u.Email, &u.PasswordHash,
		&u.PhoneVerifiedAt, &u.EmailVerifiedAt, &u.Active, &u.AccessRevision, &u.Version, &u.CreatedAt,
	)
	return u, err
}

func (s *Store) GetCustomerByContact(ctx context.Context, tx pgx.Tx, channel, destination string) (User, error) {
	col := "phone_e164"
	if channel == "email" {
		col = "email"
	}
	var u User
	err := tx.QueryRow(ctx, fmt.Sprintf(`
		SELECT id, user_type, name, phone_e164, email::text, password_hash,
		       phone_verified_at, email_verified_at, active, access_revision, version, created_at
		FROM users
		WHERE user_type = 'customer' AND %s = $1
	`, col), destination).Scan(
		&u.ID, &u.UserType, &u.Name, &u.PhoneE164, &u.Email, &u.PasswordHash,
		&u.PhoneVerifiedAt, &u.EmailVerifiedAt, &u.Active, &u.AccessRevision, &u.Version, &u.CreatedAt,
	)
	return u, err
}

func (s *Store) CreateSession(ctx context.Context, tx pgx.Tx, sess Session, tokenHash []byte, ip, ua string) error {
	var ipParam any
	if ip != "" {
		ipParam = ip
	}
	_, err := tx.Exec(ctx, `
		INSERT INTO sessions (id, user_id, audience, token_hash, csrf_token_hash, ip_address, user_agent, expires_at)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
	`, sess.ID, sess.UserID, sess.Audience, tokenHash, sess.CSRFTokenHash, ipParam, ua, sess.ExpiresAt)
	return err
}

func (s *Store) LookupSessionByToken(ctx context.Context, tokenHash []byte, audience string, now time.Time) (Session, User, error) {
	var sess Session
	var u User
	var totpAt *time.Time
	err := s.pool.QueryRow(ctx, `
		SELECT s.id, s.user_id, s.audience, s.csrf_token_hash, s.totp_verified_at, s.expires_at,
		       u.id, u.user_type, u.name, u.phone_e164, u.email::text, u.password_hash,
		       u.phone_verified_at, u.email_verified_at, u.active, u.access_revision, u.version, u.created_at
		FROM sessions s
		JOIN users u ON u.id = s.user_id
		WHERE s.token_hash = $1
		  AND s.audience = $2
		  AND s.revoked_at IS NULL
		  AND s.expires_at > $3
		  AND u.active = true
	`, tokenHash, audience, now).Scan(
		&sess.ID, &sess.UserID, &sess.Audience, &sess.CSRFTokenHash, &totpAt, &sess.ExpiresAt,
		&u.ID, &u.UserType, &u.Name, &u.PhoneE164, &u.Email, &u.PasswordHash,
		&u.PhoneVerifiedAt, &u.EmailVerifiedAt, &u.Active, &u.AccessRevision, &u.Version, &u.CreatedAt,
	)
	sess.TOTPVerified = totpAt != nil
	return sess, u, err
}

func (s *Store) RevokeSession(ctx context.Context, sessionID uuid.UUID, now time.Time) error {
	_, err := s.pool.Exec(ctx, `UPDATE sessions SET revoked_at = $2 WHERE id = $1 AND revoked_at IS NULL`, sessionID, now)
	return err
}

func (s *Store) RevokeAllUserSessions(ctx context.Context, tx pgx.Tx, userID uuid.UUID, now time.Time) error {
	_, err := tx.Exec(ctx, `UPDATE sessions SET revoked_at = $2 WHERE user_id = $1 AND revoked_at IS NULL`, userID, now)
	return err
}

func (s *Store) LoadUserAccessData(ctx context.Context, q queryer, userID uuid.UUID) ([]RoleAssignment, map[uuid.UUID]Role, map[uuid.UUID]string, error) {
	if q == nil {
		q = s.pool
	}
	rows, err := q.Query(ctx, `
		SELECT g.id, g.user_id, g.role_id, r.name, g.branch_id, g.active, g.version, g.created_at, g.updated_at
		FROM user_role_grants g
		JOIN roles r ON r.id = g.role_id
		WHERE g.user_id = $1 AND g.active = true
		ORDER BY g.created_at
	`, userID)
	if err != nil {
		return nil, nil, nil, err
	}
	defer rows.Close()

	var grants []RoleAssignment
	roleIDs := map[uuid.UUID]struct{}{}
	branchIDs := map[uuid.UUID]struct{}{}
	for rows.Next() {
		var g RoleAssignment
		if err := rows.Scan(&g.ID, &g.UserID, &g.RoleID, &g.RoleName, &g.BranchID, &g.Active, &g.Version, &g.CreatedAt, &g.UpdatedAt); err != nil {
			return nil, nil, nil, err
		}
		if g.BranchID == nil {
			g.Scope = "global"
		} else {
			g.Scope = "branch"
			branchIDs[*g.BranchID] = struct{}{}
		}
		roleIDs[g.RoleID] = struct{}{}
		grants = append(grants, g)
	}
	if err := rows.Err(); err != nil {
		return nil, nil, nil, err
	}

	rolesByID := map[uuid.UUID]Role{}
	if len(roleIDs) > 0 {
		ids := make([]uuid.UUID, 0, len(roleIDs))
		for id := range roleIDs {
			ids = append(ids, id)
		}
		rRows, err := q.Query(ctx, `
			SELECT r.id, r.slug, r.name, r.description, r.template_key, r.active, r.version, r.created_at,
			       coalesce(array_agg(rp.permission_id ORDER BY rp.permission_id) FILTER (WHERE rp.permission_id IS NOT NULL), '{}'::text[])
			FROM roles r
			LEFT JOIN role_permissions rp ON rp.role_id = r.id
			WHERE r.id = ANY($1)
			GROUP BY r.id
		`, ids)
		if err != nil {
			return nil, nil, nil, err
		}
		defer rRows.Close()
		for rRows.Next() {
			var r Role
			if err := rRows.Scan(&r.ID, &r.Slug, &r.Name, &r.Description, &r.TemplateKey, &r.Active, &r.Version, &r.CreatedAt, &r.Permissions); err != nil {
				return nil, nil, nil, err
			}
			rolesByID[r.ID] = r
		}
		if err := rRows.Err(); err != nil {
			return nil, nil, nil, err
		}
	}

	branchNames := map[uuid.UUID]string{}
	if len(branchIDs) > 0 {
		ids := make([]uuid.UUID, 0, len(branchIDs))
		for id := range branchIDs {
			ids = append(ids, id)
		}
		bRows, err := q.Query(ctx, `SELECT id, name FROM branches WHERE id = ANY($1)`, ids)
		if err != nil {
			return nil, nil, nil, err
		}
		defer bRows.Close()
		for bRows.Next() {
			var id uuid.UUID
			var name string
			if err := bRows.Scan(&id, &name); err != nil {
				return nil, nil, nil, err
			}
			branchNames[id] = name
		}
		if err := bRows.Err(); err != nil {
			return nil, nil, nil, err
		}
	}

	return grants, rolesByID, branchNames, nil
}

// CountActiveGlobalAccessAdmins counts distinct active staff users who hold a global grant
// with `access.assign` (excluding an optional user or assignment being deactivated/revoked).
func (s *Store) CountActiveGlobalAccessAdmins(ctx context.Context, tx pgx.Tx, excludeUserID, excludeAssignmentID *uuid.UUID) (int, error) {
	var count int
	err := tx.QueryRow(ctx, `
		SELECT count(DISTINCT g.user_id)
		FROM user_role_grants g
		JOIN users u ON u.id = g.user_id AND u.active = true AND u.user_type = 'staff'
		JOIN roles r ON r.id = g.role_id AND r.active = true
		JOIN role_permissions rp ON rp.role_id = r.id AND rp.permission_id = 'access.assign'
		WHERE g.active = true
		  AND g.branch_id IS NULL
		  AND ($1::uuid IS NULL OR g.user_id <> $1)
		  AND ($2::uuid IS NULL OR g.id <> $2)
	`, excludeUserID, excludeAssignmentID).Scan(&count)
	return count, err
}

func (s *Store) GetWorkImpact(ctx context.Context, userID uuid.UUID) (WorkImpact, error) {
	out := WorkImpact{UserID: userID}
	if err := s.pool.QueryRow(ctx, `
		SELECT count(*) FROM laundry_jobs
		WHERE assigned_to = $1 AND status IN ('queued', 'working', 'qc', 'rework')
	`, userID).Scan(&out.ActiveJobCount); err != nil {
		return out, err
	}
	if err := s.pool.QueryRow(ctx, `
		SELECT count(*) FROM route_batches
		WHERE courier_id = $1 AND state IN ('draft', 'locked', 'departed')
	`, userID).Scan(&out.ActiveRouteCount); err != nil {
		return out, err
	}
	if err := s.pool.QueryRow(ctx, `
		SELECT count(DISTINCT order_id) FROM custody_events c
		JOIN orders o ON o.id = c.order_id
		WHERE c.holder_user_id = $1 AND o.custody_holder = 'courier' AND o.lifecycle NOT IN ('completed', 'cancelled')
	`, userID).Scan(&out.CustodyOrderCount); err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return out, err
	}
	return out, nil
}

func (s *Store) AppendAudit(ctx context.Context, tx pgx.Tx, requestID string, actorID *uuid.UUID, actorName string, branchID *uuid.UUID, permissionID, action, targetType, targetID, reason string, beforeState, afterState any) error {
	var bJSON, aJSON []byte
	var err error
	if beforeState != nil {
		if bJSON, err = json.Marshal(beforeState); err != nil {
			return err
		}
	}
	if afterState != nil {
		if aJSON, err = json.Marshal(afterState); err != nil {
			return err
		}
	}
	_, err = tx.Exec(ctx, `
		INSERT INTO audit_logs (request_id, actor_id, actor_name, branch_id, permission_id, action, target_type, target_id, reason, before_state, after_state)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
	`, requestID, actorID, actorName, branchID, permissionID, action, targetType, targetID, reason, bJSON, aJSON)
	return err
}
