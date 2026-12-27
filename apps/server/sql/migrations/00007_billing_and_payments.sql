-- +goose Up
-- Billing, Invoices, DOKU Checkout & Webhooks, Verified Receipts, Reversals, Smartlink Reconciliation, Refunds
-- Owned by module: billing

CREATE TABLE invoices (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  number text NOT NULL UNIQUE CHECK (number ~ '^INV-[0-9]{6}-[0-9A-Z]{4,8}$'),
  version_no integer NOT NULL DEFAULT 1 CHECK (version_no >= 1),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'superseded', 'void')),
  currency text NOT NULL DEFAULT 'IDR' CHECK (currency = 'IDR'),
  subtotal_idr bigint NOT NULL CHECK (subtotal_idr >= 0),
  discount_idr bigint NOT NULL DEFAULT 0 CHECK (discount_idr >= 0 AND discount_idr <= subtotal_idr),
  total_idr bigint NOT NULL CHECK (total_idr = subtotal_idr - discount_idr),
  issued_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  issued_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, version_no)
);

CREATE UNIQUE INDEX uq_invoices_active_order ON invoices (order_id)
  WHERE status = 'active';
CREATE INDEX idx_invoices_branch_issued ON invoices (branch_id, issued_at DESC);

CREATE TABLE invoice_lines (
  id uuid PRIMARY KEY,
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  service_line_id uuid REFERENCES order_service_lines(id) ON DELETE RESTRICT,
  item_type text NOT NULL CHECK (item_type IN ('service', 'pickup_fee', 'delivery_fee', 'surcharge')),
  label text NOT NULL CHECK (length(btrim(label)) > 0),
  qty numeric(8,3) NOT NULL CHECK (qty > 0),
  unit text NOT NULL DEFAULT '',
  unit_price_idr bigint NOT NULL CHECK (unit_price_idr >= 0),
  amount_idr bigint NOT NULL CHECK (amount_idr >= 0),
  sort_order integer NOT NULL DEFAULT 0
);

CREATE TABLE invoice_adjustments (
  id uuid PRIMARY KEY,
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  kind text NOT NULL CHECK (kind IN ('debit', 'credit')),
  amount_idr bigint NOT NULL CHECK (amount_idr > 0),
  reason text NOT NULL CHECK (length(btrim(reason)) > 0),
  approved_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_invoice_adjustments_append_only
  BEFORE UPDATE OR DELETE ON invoice_adjustments
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

-- One unresolved/pending checkout per invoice; merchant_reference <= 30 alphanumeric chars for DOKU.
CREATE TABLE payment_checkouts (
  id uuid PRIMARY KEY,
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  provider text NOT NULL DEFAULT 'doku' CHECK (provider IN ('doku', 'demo')),
  merchant_reference text NOT NULL UNIQUE CHECK (merchant_reference ~ '^[A-Za-z0-9]{1,30}$'),
  request_id text NOT NULL UNIQUE,
  request_payload_hash bytea NOT NULL,
  amount_idr bigint NOT NULL CHECK (amount_idr >= 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'expired')),
  checkout_url text,
  expires_at timestamptz NOT NULL,
  provider_response jsonb,
  created_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT checkouts_pending_requires_https_url CHECK (
    status <> 'pending' OR (checkout_url IS NOT NULL AND checkout_url ~ '^https://')
  )
);

CREATE UNIQUE INDEX uq_payment_checkouts_pending_invoice ON payment_checkouts (invoice_id)
  WHERE status = 'pending';
CREATE INDEX idx_payment_checkouts_order ON payment_checkouts (order_id, created_at DESC);

CREATE TRIGGER trg_payment_checkouts_updated_at
  BEFORE UPDATE ON payment_checkouts
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE doku_webhook_events (
  id uuid PRIMARY KEY,
  client_id text NOT NULL,
  request_id text NOT NULL,
  request_timestamp text NOT NULL,
  signature_header text NOT NULL,
  raw_body bytea NOT NULL,
  merchant_reference text,
  provider_status text,
  provider_amount_idr bigint,
  provider_paid_at timestamptz,
  processing_state text NOT NULL DEFAULT 'received'
    CHECK (processing_state IN ('received', 'processed', 'quarantined', 'ignored_duplicate')),
  quarantine_reason text,
  received_at timestamptz NOT NULL DEFAULT now(),
  processed_at timestamptz,
  UNIQUE (client_id, request_id)
);

CREATE INDEX idx_doku_webhooks_state ON doku_webhook_events (processing_state, received_at);

CREATE TABLE payment_receipts (
  id uuid PRIMARY KEY,
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  checkout_id uuid REFERENCES payment_checkouts(id) ON DELETE RESTRICT,
  webhook_event_id uuid REFERENCES doku_webhook_events(id) ON DELETE RESTRICT,
  receipt_no text NOT NULL UNIQUE,
  source text NOT NULL CHECK (source IN ('doku', 'legacy')),
  method text NOT NULL CHECK (length(btrim(method)) > 0),
  provider_reference text NOT NULL UNIQUE,
  amount_idr bigint NOT NULL CHECK (amount_idr >= 0),
  paid_at timestamptz NOT NULL,
  verified_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_payment_receipts_invoice ON payment_receipts (invoice_id);

CREATE TRIGGER trg_payment_receipts_append_only
  BEFORE UPDATE OR DELETE ON payment_receipts
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

CREATE TABLE receipt_reversals (
  id uuid PRIMARY KEY,
  receipt_id uuid NOT NULL REFERENCES payment_receipts(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  amount_idr bigint NOT NULL CHECK (amount_idr > 0),
  reason text NOT NULL CHECK (length(btrim(reason)) > 0),
  approved_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_receipt_reversals_append_only
  BEFORE UPDATE OR DELETE ON receipt_reversals
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

-- Smartlink manual reconciliation (does NOT confer paid state)
CREATE TABLE pos_references (
  id uuid PRIMARY KEY,
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  provider text NOT NULL DEFAULT 'smartlink' CHECK (provider IN ('smartlink', 'manual_pos')),
  outlet_code text NOT NULL CHECK (length(btrim(outlet_code)) > 0),
  transaction_id text NOT NULL CHECK (length(btrim(transaction_id)) > 0),
  observed_amount_idr bigint NOT NULL CHECK (observed_amount_idr >= 0),
  match_status text NOT NULL CHECK (match_status IN ('matched', 'discrepancy')),
  recorded_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, outlet_code, transaction_id)
);

CREATE INDEX idx_pos_references_invoice ON pos_references (invoice_id);

CREATE TABLE reconciliation_cases (
  id uuid PRIMARY KEY,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  invoice_id uuid REFERENCES invoices(id) ON DELETE RESTRICT,
  pos_reference_id uuid REFERENCES pos_references(id) ON DELETE RESTRICT,
  webhook_event_id uuid REFERENCES doku_webhook_events(id) ON DELETE RESTRICT,
  source text NOT NULL CHECK (source IN ('smartlink', 'doku_webhook', 'doku_settlement')),
  expected_amount_idr bigint NOT NULL CHECK (expected_amount_idr >= 0),
  observed_amount_idr bigint NOT NULL CHECK (observed_amount_idr >= 0),
  state text NOT NULL DEFAULT 'open' CHECK (state IN ('open', 'investigating', 'reconciled')),
  resolution_note text,
  resolved_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_reconciliation_cases_updated_at
  BEFORE UPDATE ON reconciliation_cases
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- Claim FK added in 00008_support_claims_media_audit.sql.
-- Approval (refunds.approve) is strictly separated from execution proof (refunds.record).
CREATE TABLE refunds (
  id uuid PRIMARY KEY,
  receipt_id uuid NOT NULL REFERENCES payment_receipts(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  claim_id uuid,
  status text NOT NULL DEFAULT 'proposed'
    CHECK (status IN ('proposed', 'approved', 'rejected', 'succeeded', 'failed')),
  proposed_amount_idr bigint NOT NULL CHECK (proposed_amount_idr > 0),
  proposed_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  proposed_reason text NOT NULL CHECK (length(btrim(proposed_reason)) > 0),
  proposed_at timestamptz NOT NULL DEFAULT now(),
  approved_amount_idr bigint CHECK (approved_amount_idr IS NULL OR approved_amount_idr > 0),
  approved_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  approved_at timestamptz,
  decision_note text,
  executed_amount_idr bigint CHECK (executed_amount_idr IS NULL OR executed_amount_idr > 0),
  execution_reference text,
  execution_proof_media_id uuid,
  executed_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  executed_at timestamptz,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT refunds_approved_requires_amount CHECK (
    status NOT IN ('approved', 'succeeded')
    OR (approved_amount_idr IS NOT NULL AND approved_by IS NOT NULL AND approved_at IS NOT NULL)
  ),
  CONSTRAINT refunds_succeeded_matches_approved CHECK (
    status <> 'succeeded'
    OR (executed_amount_idr = approved_amount_idr AND executed_by IS NOT NULL AND executed_at IS NOT NULL AND execution_proof_media_id IS NOT NULL)
  )
);

CREATE INDEX idx_refunds_branch_status ON refunds (branch_id, status);

CREATE TRIGGER trg_refunds_updated_at
  BEFORE UPDATE ON refunds
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- +goose Down
DROP TABLE IF EXISTS refunds;
DROP TABLE IF EXISTS reconciliation_cases;
DROP TABLE IF EXISTS pos_references;
DROP TABLE IF EXISTS receipt_reversals;
DROP TABLE IF EXISTS payment_receipts;
DROP TABLE IF EXISTS doku_webhook_events;
DROP TABLE IF EXISTS payment_checkouts;
DROP TABLE IF EXISTS invoice_adjustments;
DROP TABLE IF EXISTS invoice_lines;
DROP TABLE IF EXISTS invoices;
