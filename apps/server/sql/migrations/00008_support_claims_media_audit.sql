-- +goose Up
-- Private Media (R2), Claims, Support Requests, Notifications, Web Push, Audit Log, Idempotency, Platform Ops
-- Owned by modules: claims, notifications, audit, platform

CREATE TABLE media (
  id uuid PRIMARY KEY,
  owner_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  branch_id uuid REFERENCES branches(id) ON DELETE RESTRICT,
  purpose text NOT NULL CHECK (purpose IN (
    'address_handover', 'pickup_proof', 'intake_condition', 'inspection_proof',
    'delivery_proof', 'branch_handover_proof', 'route_handover_proof',
    'claim_evidence', 'support_evidence', 'refund_proof'
  )),
  object_key text NOT NULL UNIQUE,
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  size_bytes integer NOT NULL CHECK (size_bytes > 0 AND size_bytes <= 5242880),
  sha256_hex text CHECK (sha256_hex IS NULL OR sha256_hex ~ '^[a-f0-9]{64}$'),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'available', 'quarantined', 'deleted')),
  expires_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_media_pending_gc ON media (status, expires_at) WHERE status = 'pending';

-- Wire media FKs from earlier migrations now that `media` exists
ALTER TABLE order_address_snapshots
  ADD CONSTRAINT fk_order_address_snapshots_media FOREIGN KEY (handover_photo_media_id) REFERENCES media(id) ON DELETE RESTRICT;
ALTER TABLE order_intakes
  ADD CONSTRAINT fk_order_intakes_evidence_media FOREIGN KEY (evidence_media_id) REFERENCES media(id) ON DELETE RESTRICT,
  ADD CONSTRAINT fk_order_intakes_inspection_media FOREIGN KEY (inspection_evidence_media_id) REFERENCES media(id) ON DELETE RESTRICT;
ALTER TABLE route_branch_handovers
  ADD CONSTRAINT fk_route_branch_handovers_media FOREIGN KEY (proof_media_id) REFERENCES media(id) ON DELETE RESTRICT;
ALTER TABLE refunds
  ADD CONSTRAINT fk_refunds_proof_media FOREIGN KEY (execution_proof_media_id) REFERENCES media(id) ON DELETE RESTRICT;

CREATE TABLE handover_media (
  handover_record_id uuid NOT NULL REFERENCES handover_records(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES media(id) ON DELETE RESTRICT,
  PRIMARY KEY (handover_record_id, media_id)
);

CREATE TABLE claims (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  category text NOT NULL CHECK (length(btrim(category)) > 0),
  note text NOT NULL CHECK (length(btrim(note)) > 0),
  affected_service_ids uuid[] NOT NULL DEFAULT '{}'::uuid[],
  status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'need_info', 'reviewing', 'approved', 'rejected', 'refunded')),
  escalated boolean NOT NULL DEFAULT false,
  escalated_at timestamptz,
  escalated_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  decision_note text,
  decided_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  decided_at timestamptz,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_claims_branch_status ON claims (branch_id, status, submitted_at DESC);

CREATE TRIGGER trg_claims_updated_at
  BEFORE UPDATE ON claims
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

ALTER TABLE refunds
  ADD CONSTRAINT fk_refunds_claim FOREIGN KEY (claim_id) REFERENCES claims(id) ON DELETE RESTRICT;

CREATE TABLE claim_media (
  claim_id uuid NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES media(id) ON DELETE RESTRICT,
  PRIMARY KEY (claim_id, media_id)
);

CREATE TABLE claim_events (
  id uuid PRIMARY KEY,
  claim_id uuid NOT NULL REFERENCES claims(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  actor_side text NOT NULL CHECK (actor_side IN ('customer', 'staff')),
  status_snapshot text NOT NULL,
  message text NOT NULL CHECK (length(btrim(message)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_claim_events_append_only
  BEFORE UPDATE OR DELETE ON claim_events
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

CREATE TABLE support_requests (
  id uuid PRIMARY KEY,
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  order_id uuid REFERENCES orders(id) ON DELETE RESTRICT,
  branch_id uuid REFERENCES branches(id) ON DELETE RESTRICT,
  category text NOT NULL CHECK (length(btrim(category)) > 0),
  note text NOT NULL CHECK (length(btrim(note)) > 0),
  status text NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('submitted', 'reviewing', 'need_info', 'resolved')),
  decision_note text,
  resolved_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  resolved_at timestamptz,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_support_requests_branch_status ON support_requests (branch_id, status, created_at DESC);
CREATE INDEX idx_support_requests_customer ON support_requests (customer_id, created_at DESC);

CREATE TRIGGER trg_support_requests_updated_at
  BEFORE UPDATE ON support_requests
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE support_request_media (
  support_request_id uuid NOT NULL REFERENCES support_requests(id) ON DELETE CASCADE,
  media_id uuid NOT NULL REFERENCES media(id) ON DELETE RESTRICT,
  PRIMARY KEY (support_request_id, media_id)
);

CREATE TABLE support_request_events (
  id uuid PRIMARY KEY,
  support_request_id uuid NOT NULL REFERENCES support_requests(id) ON DELETE CASCADE,
  actor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  actor_side text NOT NULL CHECK (actor_side IN ('customer', 'staff')),
  status_snapshot text NOT NULL,
  message text NOT NULL CHECK (length(btrim(message)) > 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_support_request_events_append_only
  BEFORE UPDATE OR DELETE ON support_request_events
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

CREATE TABLE notifications (
  id uuid PRIMARY KEY,
  recipient_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_key text NOT NULL,
  dedupe_key text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('inbox', 'web_push', 'whatsapp', 'email')),
  title text NOT NULL,
  body text NOT NULL,
  deep_link text NOT NULL DEFAULT '',
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  delivery_state text NOT NULL DEFAULT 'queued'
    CHECK (delivery_state IN ('queued', 'sent', 'failed')),
  provider_reference text,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (recipient_id, channel, dedupe_key)
);

CREATE INDEX idx_notifications_inbox ON notifications (recipient_id, created_at DESC)
  WHERE channel = 'inbox';

CREATE TABLE push_subscriptions (
  id uuid PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  audience text NOT NULL CHECK (audience IN ('customer', 'staff')),
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth_secret text NOT NULL,
  user_agent text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_push_subscriptions_user ON push_subscriptions (user_id, audience);

CREATE TABLE audit_logs (
  id bigserial PRIMARY KEY,
  request_id text NOT NULL DEFAULT '',
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_name text NOT NULL DEFAULT '',
  branch_id uuid REFERENCES branches(id) ON DELETE RESTRICT,
  permission_id text,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  reason text NOT NULL DEFAULT '',
  before_state jsonb,
  after_state jsonb,
  ip_address inet,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_branch_time ON audit_logs (branch_id, occurred_at DESC);
CREATE INDEX idx_audit_logs_target ON audit_logs (target_type, target_id, occurred_at DESC);

CREATE TRIGGER trg_audit_logs_append_only
  BEFORE UPDATE OR DELETE ON audit_logs
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

CREATE TABLE idempotency_keys (
  actor_scope text NOT NULL,
  route_key text NOT NULL,
  key text NOT NULL CHECK (length(key) BETWEEN 1 AND 128),
  request_hash bytea NOT NULL,
  status_code integer NOT NULL CHECK (status_code BETWEEN 100 AND 599),
  response_body jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours'),
  PRIMARY KEY (actor_scope, route_key, key)
);

CREATE INDEX idx_idempotency_keys_expires ON idempotency_keys (expires_at);

CREATE TABLE incidents (
  id uuid PRIMARY KEY,
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  severity text NOT NULL CHECK (severity IN ('sev1', 'sev2', 'sev3', 'sev4')),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'investigating', 'mitigated', 'resolved')),
  owner_id uuid REFERENCES users(id) ON DELETE SET NULL,
  summary text NOT NULL DEFAULT '',
  created_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  resolved_at timestamptz,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_incidents_updated_at
  BEFORE UPDATE ON incidents
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE readiness_items (
  id uuid PRIMARY KEY,
  category text NOT NULL CHECK (category IN ('backup_restore', 'release', 'uat', 'security', 'pilot')),
  code text NOT NULL UNIQUE,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'passed', 'blocked')),
  evidence_note text NOT NULL DEFAULT '',
  updated_by uuid REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- +goose Down
DROP TABLE IF EXISTS readiness_items;
DROP TABLE IF EXISTS incidents;
DROP TABLE IF EXISTS idempotency_keys;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS push_subscriptions;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS support_request_events;
DROP TABLE IF EXISTS support_request_media;
DROP TABLE IF EXISTS support_requests;
DROP TABLE IF EXISTS claim_events;
DROP TABLE IF EXISTS claim_media;
ALTER TABLE refunds DROP CONSTRAINT IF EXISTS fk_refunds_claim;
DROP TABLE IF EXISTS claims;
DROP TABLE IF EXISTS handover_media;
ALTER TABLE refunds DROP CONSTRAINT IF EXISTS fk_refunds_proof_media;
ALTER TABLE route_branch_handovers DROP CONSTRAINT IF EXISTS fk_route_branch_handovers_media;
ALTER TABLE order_intakes
  DROP CONSTRAINT IF EXISTS fk_order_intakes_inspection_media,
  DROP CONSTRAINT IF EXISTS fk_order_intakes_evidence_media;
ALTER TABLE order_address_snapshots DROP CONSTRAINT IF EXISTS fk_order_address_snapshots_media;
DROP TABLE IF EXISTS media;
