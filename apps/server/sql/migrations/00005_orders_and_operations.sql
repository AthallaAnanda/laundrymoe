-- +goose Up
-- Orders, Address Snapshots, Requested/Actual Service Lines, Intake, Containers, Jobs, QC, Print Logs, Timeline
-- Owned by modules: orders, operations

CREATE TABLE orders (
  id uuid PRIMARY KEY,
  public_number text NOT NULL UNIQUE CHECK (public_number ~ '^LM-[0-9]{6}-[0-9A-Z]{4,8}$'),
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  coverage_version_id uuid REFERENCES branch_coverage_versions(id) ON DELETE RESTRICT,
  policy_version_id uuid REFERENCES policy_versions(id) ON DELETE RESTRICT,

  -- Separated status dimensions (Blueprint §7.2 + PAYMENTS.md)
  lifecycle text NOT NULL DEFAULT 'confirmed'
    CHECK (lifecycle IN ('confirmed', 'in_fulfillment', 'completed', 'cancelled')),
  pricing_status text NOT NULL DEFAULT 'estimated'
    CHECK (pricing_status IN ('estimated', 'finalized')),
  payment_status text NOT NULL DEFAULT 'unpaid'
    CHECK (payment_status IN ('unpaid', 'pending', 'paid')),
  handover_status text NOT NULL DEFAULT 'not_ready'
    CHECK (handover_status IN (
      'not_ready', 'ready_unpaid', 'ready_for_delivery', 'ready_for_branch_pickup',
      'scheduled', 'out_for_delivery', 'delivery_failed', 'self_pickup_required',
      'handed_over', 'return_required', 'returned'
    )),
  custody_holder text NOT NULL DEFAULT 'customer'
    CHECK (custody_holder IN ('customer', 'courier', 'branch', 'recipient')),

  -- Fulfillment preferences & pickup
  pickup_handover_mode text NOT NULL DEFAULT 'direct'
    CHECK (pickup_handover_mode IN ('direct', 'deposit', 'unattended')),
  return_method text NOT NULL DEFAULT 'delivery'
    CHECK (return_method IN ('delivery', 'branch')),
  pickup_slot_id uuid REFERENCES slots(id) ON DELETE RESTRICT,
  delivery_slot_id uuid REFERENCES slots(id) ON DELETE RESTRICT,
  pickup_at timestamptz NOT NULL,
  eta_at timestamptz,

  -- Physical counts & storage
  bag_count integer NOT NULL CHECK (bag_count >= 1),
  package_count integer CHECK (package_count IS NULL OR package_count >= 1),
  storage_location text NOT NULL DEFAULT '',
  pickup_code text NOT NULL DEFAULT '',
  customer_note text NOT NULL DEFAULT '',

  -- Promo & repeat preferences (never auto-booked in background)
  promo_code text,
  promo_snapshot jsonb,
  repeat_frequency text CHECK (repeat_frequency IS NULL OR repeat_frequency IN ('weekly', 'biweekly', 'monthly')),
  repeat_schedule jsonb,
  repeat_parent_order_id uuid REFERENCES orders(id) ON DELETE SET NULL,
  repeat_paused boolean NOT NULL DEFAULT false,

  -- Readiness, 24h delivery payment deadline, payment summary
  ready_at timestamptz,
  delivery_payment_deadline timestamptz,
  delivery_eligibility_lost boolean NOT NULL DEFAULT false,
  paid_at timestamptz,
  payment_source text CHECK (payment_source IS NULL OR payment_source IN ('doku', 'legacy')),
  handed_over_at timestamptz,

  -- Cancellation metadata
  cancelled_at timestamptz,
  cancelled_by uuid REFERENCES users(id),
  cancelled_by_side text CHECK (cancelled_by_side IS NULL OR cancelled_by_side IN ('customer', 'staff')),
  cancel_reason text,
  return_disposition text CHECK (return_disposition IS NULL OR return_disposition IN ('return_pending', 'returned')),

  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT orders_delivery_deadline_24h CHECK (
    ready_at IS NULL
    OR return_method <> 'delivery'
    OR (delivery_payment_deadline = ready_at + interval '24 hours')
  ),
  CONSTRAINT orders_branch_no_delivery_deadline CHECK (
    return_method <> 'branch' OR delivery_payment_deadline IS NULL
  ),
  CONSTRAINT orders_cancelled_state CHECK (
    (lifecycle = 'cancelled' AND cancelled_at IS NOT NULL)
    OR (lifecycle <> 'cancelled' AND cancelled_at IS NULL)
  )
);

CREATE INDEX idx_orders_branch_lifecycle ON orders (branch_id, lifecycle, created_at DESC);
CREATE INDEX idx_orders_customer_created ON orders (customer_id, created_at DESC);
CREATE INDEX idx_orders_deadline_scan ON orders (delivery_payment_deadline)
  WHERE ready_at IS NOT NULL
    AND return_method = 'delivery'
    AND payment_status <> 'paid'
    AND delivery_eligibility_lost = false
    AND lifecycle NOT IN ('completed', 'cancelled');
CREATE INDEX idx_orders_handover_status ON orders (branch_id, handover_status);

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

ALTER TABLE slot_reservations
  ADD CONSTRAINT fk_slot_reservations_order
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT;

CREATE TABLE order_address_snapshots (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  purpose text NOT NULL CHECK (purpose IN ('pickup', 'delivery')),
  source_address_id uuid REFERENCES customer_addresses(id) ON DELETE SET NULL,
  label text NOT NULL,
  kind text NOT NULL DEFAULT 'house' CHECK (kind IN ('house', 'apartment', 'office')),
  address_line text NOT NULL,
  street text NOT NULL DEFAULT '',
  building text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT '',
  floor text NOT NULL DEFAULT '',
  landmark_note text NOT NULL DEFAULT '',
  recipient_name text NOT NULL,
  recipient_phone text NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  location geography(Point, 4326) NOT NULL,
  instructions text NOT NULL DEFAULT '',
  handover_photo_media_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, purpose)
);

CREATE TABLE order_requested_lines (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  service_name_snapshot text NOT NULL,
  unit_snapshot text NOT NULL,
  unit_price_snapshot_idr bigint NOT NULL CHECK (unit_price_snapshot_idr >= 0),
  estimated_qty numeric(8,3) CHECK (estimated_qty IS NULL OR estimated_qty > 0),
  estimated_amount_idr bigint CHECK (estimated_amount_idr IS NULL OR estimated_amount_idr >= 0),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, service_id)
);

CREATE TABLE order_service_lines (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  service_name_snapshot text NOT NULL,
  unit_snapshot text NOT NULL,
  unit_price_snapshot_idr bigint NOT NULL CHECK (unit_price_snapshot_idr >= 0),
  actual_qty numeric(8,3) NOT NULL CHECK (actual_qty > 0),
  line_amount_idr bigint NOT NULL CHECK (line_amount_idr >= 0),
  instructions text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, service_id)
);

CREATE TRIGGER trg_order_service_lines_updated_at
  BEFORE UPDATE ON order_service_lines
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE order_intakes (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  received_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  expected_bags integer NOT NULL CHECK (expected_bags >= 1),
  actual_bags integer NOT NULL CHECK (actual_bags >= 1),
  condition_notes text NOT NULL DEFAULT '',
  evidence_media_id uuid,
  received_at timestamptz NOT NULL DEFAULT now(),
  inspected_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  inspected_at timestamptz,
  inspection_condition text NOT NULL DEFAULT '',
  inspection_evidence_media_id uuid
);

CREATE TABLE order_bag_discrepancies (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  expected_bags integer NOT NULL CHECK (expected_bags >= 1),
  actual_bags integer NOT NULL CHECK (actual_bags >= 1),
  reason text NOT NULL CHECK (length(btrim(reason)) > 0),
  reported_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  reported_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  decision text,
  resolved_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  resolved_at timestamptz,
  CONSTRAINT discrepancy_resolved_fields CHECK (
    (status = 'open' AND resolved_at IS NULL AND resolved_by IS NULL)
    OR (status = 'resolved' AND resolved_at IS NOT NULL AND resolved_by IS NOT NULL AND length(btrim(coalesce(decision, ''))) > 0)
  )
);

CREATE UNIQUE INDEX uq_order_bag_discrepancies_open ON order_bag_discrepancies (order_id)
  WHERE status = 'open';

CREATE TABLE order_containers (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  kind text NOT NULL CHECK (kind IN ('bag', 'package')),
  sequence_no integer NOT NULL CHECK (sequence_no >= 1),
  code text NOT NULL UNIQUE CHECK (length(btrim(code)) > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id, kind, sequence_no)
);

CREATE INDEX idx_order_containers_branch ON order_containers (branch_id, order_id);

CREATE TABLE laundry_jobs (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  service_line_id uuid NOT NULL UNIQUE REFERENCES order_service_lines(id) ON DELETE CASCADE,
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'working', 'qc', 'rework', 'packed', 'on_hold', 'cancelled')),
  rework_count integer NOT NULL DEFAULT 0 CHECK (rework_count >= 0),
  assigned_to uuid REFERENCES users(id) ON DELETE SET NULL,
  last_qc_passed boolean,
  last_qc_at timestamptz,
  last_qc_by uuid REFERENCES users(id) ON DELETE SET NULL,
  last_qc_note text,
  eta_at timestamptz,
  packed_at timestamptz,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT jobs_packed_requires_qc_pass CHECK (
    status <> 'packed' OR last_qc_passed = true
  )
);

CREATE INDEX idx_laundry_jobs_branch_status ON laundry_jobs (branch_id, status, eta_at);
CREATE INDEX idx_laundry_jobs_order ON laundry_jobs (order_id);

CREATE TRIGGER trg_laundry_jobs_updated_at
  BEFORE UPDATE ON laundry_jobs
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE qc_checks (
  id uuid PRIMARY KEY,
  job_id uuid NOT NULL REFERENCES laundry_jobs(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  attempt_no integer NOT NULL CHECK (attempt_no >= 1),
  passed boolean NOT NULL,
  checklist jsonb NOT NULL DEFAULT '{}'::jsonb,
  note text NOT NULL DEFAULT '',
  inspector_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  rework_approved_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  checked_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, attempt_no)
);

CREATE TABLE container_print_logs (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  kind text NOT NULL CHECK (kind IN ('bag', 'package')),
  container_ids uuid[] NOT NULL,
  is_reprint boolean NOT NULL DEFAULT false,
  requested_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  requested_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_container_print_logs_append_only
  BEFORE UPDATE OR DELETE ON container_print_logs
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

CREATE TABLE order_events (
  id bigserial PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  event_type text NOT NULL,
  customer_visible boolean NOT NULL DEFAULT true,
  actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
  actor_side text NOT NULL CHECK (actor_side IN ('customer', 'staff', 'system')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_order_events_order ON order_events (order_id, id);

CREATE TRIGGER trg_order_events_append_only
  BEFORE UPDATE OR DELETE ON order_events
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

-- +goose Down
DROP TABLE IF EXISTS order_events;
DROP TABLE IF EXISTS container_print_logs;
DROP TABLE IF EXISTS qc_checks;
DROP TABLE IF EXISTS laundry_jobs;
DROP TABLE IF EXISTS order_containers;
DROP TABLE IF EXISTS order_bag_discrepancies;
DROP TABLE IF EXISTS order_intakes;
DROP TABLE IF EXISTS order_service_lines;
DROP TABLE IF EXISTS order_requested_lines;
DROP TABLE IF EXISTS order_address_snapshots;
ALTER TABLE slot_reservations DROP CONSTRAINT IF EXISTS fk_slot_reservations_order;
DROP TABLE IF EXISTS orders;
