-- +goose Up
-- Dispatch Batches, Stops, Field Attempts, Handover Records, Route Branch Handover, Custody Trail
-- Owned by modules: routing, handover

CREATE TABLE route_batches (
  id uuid PRIMARY KEY,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  slot_id uuid NOT NULL REFERENCES slots(id) ON DELETE RESTRICT,
  courier_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  vehicle_id uuid REFERENCES vehicles(id) ON DELETE RESTRICT,
  vehicle_label text NOT NULL DEFAULT '',
  state text NOT NULL DEFAULT 'draft'
    CHECK (state IN ('draft', 'locked', 'departed', 'completed', 'cancelled')),
  locked_at timestamptz,
  locked_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  departed_at timestamptz,
  completed_at timestamptz,
  cancelled_at timestamptz,
  cancelled_by uuid REFERENCES users(id) ON DELETE RESTRICT,
  cancel_reason text,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT batches_cancel_fields CHECK (
    (state = 'cancelled' AND cancelled_at IS NOT NULL AND length(btrim(coalesce(cancel_reason, ''))) > 0)
    OR (state <> 'cancelled' AND cancelled_at IS NULL)
  )
);

-- One active route per courier per slot (matches workflow.ts invariant)
CREATE UNIQUE INDEX uq_route_batches_courier_slot_active ON route_batches (courier_id, slot_id)
  WHERE state IN ('draft', 'locked', 'departed');
CREATE INDEX idx_route_batches_branch_state ON route_batches (branch_id, state, created_at DESC);

CREATE TRIGGER trg_route_batches_updated_at
  BEFORE UPDATE ON route_batches
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE route_stops (
  id uuid PRIMARY KEY,
  batch_id uuid NOT NULL REFERENCES route_batches(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  visit_type text NOT NULL CHECK (visit_type IN ('pickup', 'delivery', 'return')),
  sequence_no integer NOT NULL CHECK (sequence_no >= 1),
  state text NOT NULL DEFAULT 'scheduled'
    CHECK (state IN ('scheduled', 'assigned', 'en_route', 'succeeded', 'failed', 'cancelled')),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (batch_id, order_id, visit_type),
  UNIQUE (batch_id, sequence_no)
);

-- An order cannot be active in two batches simultaneously for the same visit_type.
CREATE UNIQUE INDEX uq_route_stops_order_active ON route_stops (order_id, visit_type)
  WHERE state IN ('scheduled', 'assigned', 'en_route');
CREATE INDEX idx_route_stops_batch_seq ON route_stops (batch_id, sequence_no);

CREATE TRIGGER trg_route_stops_updated_at
  BEFORE UPDATE ON route_stops
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE stop_attempts (
  id uuid PRIMARY KEY,
  stop_id uuid NOT NULL REFERENCES route_stops(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  attempt_no integer NOT NULL CHECK (attempt_no >= 1),
  result text NOT NULL CHECK (result IN ('started', 'succeeded', 'failed')),
  reason text NOT NULL DEFAULT '',
  client_event_id text,
  device_occurred_at timestamptz,
  actor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (stop_id, attempt_no)
);

CREATE UNIQUE INDEX uq_stop_attempts_client_event ON stop_attempts (stop_id, client_event_id)
  WHERE client_event_id IS NOT NULL;

CREATE TABLE route_branch_handovers (
  id uuid PRIMARY KEY,
  batch_id uuid NOT NULL UNIQUE REFERENCES route_batches(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  courier_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  received_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  recipient_name text NOT NULL CHECK (length(btrim(recipient_name)) > 0),
  proof_media_id uuid,
  received_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE handover_records (
  id uuid PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  batch_id uuid REFERENCES route_batches(id) ON DELETE RESTRICT,
  stop_attempt_id uuid REFERENCES stop_attempts(id) ON DELETE RESTRICT,
  route_branch_handover_id uuid REFERENCES route_branch_handovers(id) ON DELETE RESTRICT,
  kind text NOT NULL CHECK (kind IN (
    'pickup', 'intake', 'dispatch_release', 'dispatch_recall',
    'failed_return', 'delivery', 'branch_handover', 'cancel_return'
  )),
  container_count integer NOT NULL CHECK (container_count >= 1),
  actor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  counterparty_name text NOT NULL DEFAULT '',
  note text NOT NULL DEFAULT '',
  lat double precision,
  lng double precision,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_handover_records_order ON handover_records (order_id, occurred_at);

CREATE TRIGGER trg_handover_records_append_only
  BEFORE UPDATE OR DELETE ON handover_records
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

CREATE TABLE custody_events (
  id bigserial PRIMARY KEY,
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE RESTRICT,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  from_holder text NOT NULL CHECK (from_holder IN ('customer', 'courier', 'branch', 'recipient')),
  to_holder text NOT NULL CHECK (to_holder IN ('customer', 'courier', 'branch', 'recipient')),
  holder_user_id uuid REFERENCES users(id) ON DELETE RESTRICT,
  handover_record_id uuid REFERENCES handover_records(id) ON DELETE RESTRICT,
  actor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_custody_events_order ON custody_events (order_id, id);

CREATE TRIGGER trg_custody_events_append_only
  BEFORE UPDATE OR DELETE ON custody_events
  FOR EACH ROW EXECUTE FUNCTION forbid_append_only_mutation();

-- +goose Down
DROP TABLE IF EXISTS custody_events;
DROP TABLE IF EXISTS handover_records;
DROP TABLE IF EXISTS route_branch_handovers;
DROP TABLE IF EXISTS stop_attempts;
DROP TABLE IF EXISTS route_stops;
DROP TABLE IF EXISTS route_batches;
