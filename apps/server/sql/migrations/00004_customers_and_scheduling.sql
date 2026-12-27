-- +goose Up
-- Customer Profiles, Pin-First Addresses, Slots, and Capacity Reservations
-- Owned by modules: customer, scheduling

CREATE TABLE customer_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  preferred_branch_id uuid REFERENCES branches(id) ON DELETE SET NULL,
  marketing_opt_in boolean NOT NULL DEFAULT false,
  notification_prefs jsonb NOT NULL DEFAULT '{"inbox":true,"webPush":true,"whatsapp":true,"email":true}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_customer_profiles_updated_at
  BEFORE UPDATE ON customer_profiles
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE customer_addresses (
  id uuid PRIMARY KEY,
  customer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (length(btrim(label)) > 0),
  kind text NOT NULL DEFAULT 'house' CHECK (kind IN ('house', 'apartment', 'office')),
  address_line text NOT NULL CHECK (length(btrim(address_line)) > 0),
  street text NOT NULL DEFAULT '',
  building text NOT NULL DEFAULT '',
  unit text NOT NULL DEFAULT '',
  floor text NOT NULL DEFAULT '',
  landmark_note text NOT NULL DEFAULT '',
  recipient_name text NOT NULL CHECK (length(btrim(recipient_name)) > 0),
  recipient_phone text NOT NULL CHECK (length(btrim(recipient_phone)) > 0),
  lat double precision CHECK (lat IS NULL OR lat BETWEEN -90 AND 90),
  lng double precision CHECK (lng IS NULL OR lng BETWEEN -180 AND 180),
  location geography(Point, 4326),
  coordinate_source text NOT NULL DEFAULT 'pin' CHECK (coordinate_source IN ('pin', 'gps', 'manual_pending')),
  verification_status text NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('verified', 'pending')),
  is_default boolean NOT NULL DEFAULT false,
  archived_at timestamptz,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT addresses_pin_consistency CHECK (
    (lat IS NOT NULL AND lng IS NOT NULL AND location IS NOT NULL)
    OR (lat IS NULL AND lng IS NULL AND location IS NULL AND verification_status = 'pending')
  )
);

CREATE INDEX idx_customer_addresses_customer ON customer_addresses (customer_id, created_at DESC)
  WHERE archived_at IS NULL;
CREATE INDEX idx_customer_addresses_location_gist ON customer_addresses USING GIST (location)
  WHERE location IS NOT NULL AND archived_at IS NULL;

CREATE TRIGGER trg_customer_addresses_updated_at
  BEFORE UPDATE ON customer_addresses
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE slots (
  id uuid PRIMARY KEY,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  slot_type text NOT NULL CHECK (slot_type IN ('pickup', 'delivery', 'both')),
  service_date date NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  cutoff_at timestamptz NOT NULL,
  label text NOT NULL CHECK (length(btrim(label)) > 0),
  max_stops integer NOT NULL DEFAULT 8 CHECK (max_stops >= 1),
  max_units integer NOT NULL DEFAULT 12 CHECK (max_units >= 1),
  reserved_stops integer NOT NULL DEFAULT 0 CHECK (reserved_stops >= 0),
  reserved_units integer NOT NULL DEFAULT 0 CHECK (reserved_units >= 0),
  closed boolean NOT NULL DEFAULT false,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT slots_window_valid CHECK (ends_at > starts_at AND cutoff_at <= starts_at),
  CONSTRAINT slots_capacity_valid CHECK (reserved_stops <= max_stops AND reserved_units <= max_units),
  UNIQUE (branch_id, slot_type, starts_at, ends_at)
);

CREATE INDEX idx_slots_branch_date ON slots (branch_id, service_date, starts_at)
  WHERE closed = false;

CREATE TRIGGER trg_slots_updated_at
  BEFORE UPDATE ON slots
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- order_id FK added in 00005_orders_and_operations.sql
CREATE TABLE slot_reservations (
  id uuid PRIMARY KEY,
  slot_id uuid NOT NULL REFERENCES slots(id) ON DELETE RESTRICT,
  order_id uuid NOT NULL,
  purpose text NOT NULL CHECK (purpose IN ('pickup', 'delivery')),
  stops integer NOT NULL DEFAULT 1 CHECK (stops >= 1),
  units integer NOT NULL CHECK (units >= 1),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'consumed', 'released')),
  released_reason text,
  released_by uuid REFERENCES users(id),
  released_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT reservations_released_state CHECK (
    (status = 'released' AND released_at IS NOT NULL)
    OR (status <> 'released' AND released_at IS NULL)
  )
);

CREATE UNIQUE INDEX uq_slot_reservations_active ON slot_reservations (order_id, purpose)
  WHERE status = 'active';
CREATE INDEX idx_slot_reservations_slot_active ON slot_reservations (slot_id)
  WHERE status = 'active';

CREATE TRIGGER trg_slot_reservations_updated_at
  BEFORE UPDATE ON slot_reservations
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- +goose Down
DROP TABLE IF EXISTS slot_reservations;
DROP TABLE IF EXISTS slots;
DROP TABLE IF EXISTS customer_addresses;
DROP TABLE IF EXISTS customer_profiles;
