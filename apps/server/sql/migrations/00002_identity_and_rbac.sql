-- +goose Up
-- Identity, Sessions, OTP, TOTP, and Dynamic Branch-Scoped RBAC
-- Owned by module: identity

CREATE TABLE users (
  id uuid PRIMARY KEY,
  user_type text NOT NULL CHECK (user_type IN ('customer', 'staff')),
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  phone_e164 text,
  email citext,
  password_hash text,
  phone_verified_at timestamptz,
  email_verified_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  access_revision integer NOT NULL DEFAULT 1 CHECK (access_revision >= 1),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT users_contact_required CHECK (phone_e164 IS NOT NULL OR email IS NOT NULL),
  CONSTRAINT users_staff_requires_email CHECK (user_type <> 'staff' OR email IS NOT NULL),
  CONSTRAINT users_phone_e164_format CHECK (phone_e164 IS NULL OR phone_e164 ~ '^\+[1-9][0-9]{7,14}$')
);

CREATE UNIQUE INDEX uq_users_customer_phone ON users (phone_e164)
  WHERE user_type = 'customer' AND phone_e164 IS NOT NULL;
CREATE UNIQUE INDEX uq_users_customer_email ON users (email)
  WHERE user_type = 'customer' AND email IS NOT NULL;
CREATE UNIQUE INDEX uq_users_staff_email ON users (email)
  WHERE user_type = 'staff' AND email IS NOT NULL;
CREATE INDEX idx_users_type_active ON users (user_type, active);

CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE sessions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  audience text NOT NULL CHECK (audience IN ('customer', 'staff')),
  token_hash bytea NOT NULL UNIQUE,
  csrf_token_hash bytea NOT NULL,
  totp_verified_at timestamptz,
  ip_address inet,
  user_agent text,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sessions_expiry_after_create CHECK (expires_at > created_at)
);

CREATE INDEX idx_sessions_user_active ON sessions (user_id, audience)
  WHERE revoked_at IS NULL;
CREATE INDEX idx_sessions_expires_at ON sessions (expires_at)
  WHERE revoked_at IS NULL;

CREATE TABLE otp_challenges (
  id uuid PRIMARY KEY,
  channel text NOT NULL CHECK (channel IN ('whatsapp', 'email')),
  destination text NOT NULL CHECK (length(btrim(destination)) > 0),
  purpose text NOT NULL CHECK (purpose IN ('customer_login', 'phone_verify', 'email_verify')),
  code_hash bytea NOT NULL,
  attempts integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  max_attempts integer NOT NULL DEFAULT 5 CHECK (max_attempts BETWEEN 1 AND 10),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  ip_address inet,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT otp_expiry_after_create CHECK (expires_at > created_at)
);

CREATE INDEX idx_otp_challenges_lookup ON otp_challenges (destination, channel, created_at DESC)
  WHERE consumed_at IS NULL;

CREATE TABLE staff_totp_secrets (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  secret_ciphertext bytea NOT NULL,
  recovery_codes_hashes jsonb NOT NULL DEFAULT '[]'::jsonb,
  enabled_at timestamptz,
  last_used_step bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_staff_totp_updated_at
  BEFORE UPDATE ON staff_totp_secrets
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE permissions (
  id text PRIMARY KEY CHECK (id ~ '^[a-z0-9_]+\.[a-z0-9_]+$'),
  module_id text NOT NULL,
  module_name text NOT NULL,
  group_name text NOT NULL,
  domain_name text NOT NULL,
  label text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('read', 'create', 'update', 'archive', 'action')),
  is_global boolean NOT NULL DEFAULT false,
  requires text[] NOT NULL DEFAULT '{}'::text[]
);

CREATE TABLE roles (
  id uuid PRIMARY KEY,
  slug text UNIQUE,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  description text NOT NULL DEFAULT '',
  template_key text,
  active boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX uq_roles_active_name ON roles (lower(btrim(name)))
  WHERE active = true;

CREATE TRIGGER trg_roles_updated_at
  BEFORE UPDATE ON roles
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE role_permissions (
  role_id uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id text NOT NULL REFERENCES permissions(id),
  PRIMARY KEY (role_id, permission_id)
);

-- Branch FK is added in 00003_branches_and_catalog.sql after `branches` exists.
-- branch_id IS NULL means explicit organization-wide scope ('*').
-- Pairs (role_id, branch_id) are never mixed across grants.
CREATE TABLE user_role_grants (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES roles(id),
  branch_id uuid,
  active boolean NOT NULL DEFAULT true,
  granted_by uuid REFERENCES users(id),
  revoked_by uuid REFERENCES users(id),
  revoked_at timestamptz,
  revoke_reason text,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT grants_revoked_state CHECK (
    (active = true AND revoked_at IS NULL)
    OR (active = false AND revoked_at IS NOT NULL)
  )
);

CREATE UNIQUE INDEX uq_user_role_grants_active_branch ON user_role_grants (user_id, role_id, branch_id)
  WHERE active = true AND branch_id IS NOT NULL;
CREATE UNIQUE INDEX uq_user_role_grants_active_global ON user_role_grants (user_id, role_id)
  WHERE active = true AND branch_id IS NULL;
CREATE INDEX idx_user_role_grants_user ON user_role_grants (user_id) WHERE active = true;
CREATE INDEX idx_user_role_grants_branch ON user_role_grants (branch_id) WHERE active = true;

CREATE TRIGGER trg_user_role_grants_updated_at
  BEFORE UPDATE ON user_role_grants
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- +goose Down
DROP TABLE IF EXISTS user_role_grants;
DROP TABLE IF EXISTS role_permissions;
DROP TABLE IF EXISTS roles;
DROP TABLE IF EXISTS permissions;
DROP TABLE IF EXISTS staff_totp_secrets;
DROP TABLE IF EXISTS otp_challenges;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS users;
