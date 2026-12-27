-- +goose Up
-- Branches (CRUD + PostGIS radius/polygon coverage), Catalog, Pricing, Fleet, Policies, Templates
-- Owned by modules: branch, catalog

CREATE TABLE branches (
  id uuid PRIMARY KEY,
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,23}$'),
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  timezone text NOT NULL DEFAULT 'Asia/Jakarta',
  address_text text NOT NULL CHECK (length(btrim(address_text)) > 0),
  phone text NOT NULL DEFAULT '',
  lat double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  location geography(Point, 4326) NOT NULL,
  coverage_type text NOT NULL CHECK (coverage_type IN ('radius', 'polygon')),
  radius_m integer CHECK (radius_m IS NULL OR radius_m BETWEEN 100 AND 100000),
  coverage geography(MultiPolygon, 4326),
  coverage_version_no integer NOT NULL DEFAULT 1 CHECK (coverage_version_no >= 1),
  priority integer NOT NULL DEFAULT 100,
  operating_hours jsonb NOT NULL DEFAULT '{}'::jsonb,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'archived')),
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  archived_at timestamptz,
  CONSTRAINT branches_coverage_matches_type CHECK (
    (coverage_type = 'radius' AND radius_m IS NOT NULL)
    OR (coverage_type = 'polygon' AND coverage IS NOT NULL)
  ),
  CONSTRAINT branches_archived_timestamp CHECK (
    (status = 'archived' AND archived_at IS NOT NULL)
    OR (status <> 'archived' AND archived_at IS NULL)
  )
);

CREATE INDEX idx_branches_status_priority ON branches (status, priority DESC);
CREATE INDEX idx_branches_location_gist ON branches USING GIST (location);
CREATE INDEX idx_branches_coverage_gist ON branches USING GIST (coverage) WHERE coverage IS NOT NULL;

CREATE TRIGGER trg_branches_updated_at
  BEFORE UPDATE ON branches
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

ALTER TABLE user_role_grants
  ADD CONSTRAINT fk_user_role_grants_branch
  FOREIGN KEY (branch_id) REFERENCES branches(id) ON DELETE RESTRICT;

CREATE TABLE branch_coverage_versions (
  id uuid PRIMARY KEY,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  version_no integer NOT NULL CHECK (version_no >= 1),
  coverage_type text NOT NULL CHECK (coverage_type IN ('radius', 'polygon')),
  radius_m integer CHECK (radius_m IS NULL OR radius_m BETWEEN 100 AND 100000),
  coverage geography(MultiPolygon, 4326),
  priority integer NOT NULL,
  reason text NOT NULL DEFAULT '',
  affected_address_count integer NOT NULL DEFAULT 0 CHECK (affected_address_count >= 0),
  changed_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (branch_id, version_no)
);

CREATE INDEX idx_branch_coverage_versions_branch ON branch_coverage_versions (branch_id, version_no DESC);

CREATE TABLE services (
  id uuid PRIMARY KEY,
  code text NOT NULL UNIQUE CHECK (code ~ '^[a-z0-9][a-z0-9_-]{1,31}$'),
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  tagline text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (category IN ('kiloan', 'satuan', 'khusus')),
  unit text NOT NULL CHECK (unit IN ('kg', 'item', 'pasang')),
  bag_load_units integer NOT NULL DEFAULT 1 CHECK (bag_load_units BETWEEN 1 AND 12),
  estimated_duration_hours integer NOT NULL DEFAULT 48 CHECK (estimated_duration_hours > 0),
  min_qty numeric(8,3) CHECK (min_qty IS NULL OR min_qty > 0),
  popular boolean NOT NULL DEFAULT false,
  image_url text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 100,
  active boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_services_updated_at
  BEFORE UPDATE ON services
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE branch_rates (
  id uuid PRIMARY KEY,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  service_id uuid NOT NULL REFERENCES services(id) ON DELETE RESTRICT,
  price_idr bigint NOT NULL CHECK (price_idr >= 0),
  min_qty numeric(8,3) CHECK (min_qty IS NULL OR min_qty > 0),
  pickup_fee_idr bigint NOT NULL DEFAULT 5000 CHECK (pickup_fee_idr >= 0),
  effective_from timestamptz NOT NULL,
  effective_to timestamptz,
  effective_period tstzrange GENERATED ALWAYS AS (tstzrange(effective_from, effective_to, '[)')) STORED,
  active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT branch_rates_period_valid CHECK (effective_to IS NULL OR effective_to > effective_from),
  CONSTRAINT branch_rates_no_overlap EXCLUDE USING GIST (
    branch_id WITH =,
    service_id WITH =,
    effective_period WITH &&
  ) WHERE (active = true)
);

CREATE INDEX idx_branch_rates_lookup ON branch_rates (branch_id, service_id, effective_from DESC)
  WHERE active = true;

CREATE TABLE vouchers (
  id uuid PRIMARY KEY,
  code citext NOT NULL UNIQUE,
  title text NOT NULL CHECK (length(btrim(title)) > 0),
  kind text NOT NULL CHECK (kind IN ('percent', 'flat')),
  value integer NOT NULL CHECK (value > 0),
  max_discount_idr bigint CHECK (max_discount_idr IS NULL OR max_discount_idr >= 0),
  min_order_idr bigint NOT NULL DEFAULT 0 CHECK (min_order_idr >= 0),
  new_user_only boolean NOT NULL DEFAULT false,
  branch_id uuid REFERENCES branches(id) ON DELETE RESTRICT,
  valid_from timestamptz NOT NULL DEFAULT now(),
  valid_to timestamptz,
  active boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT vouchers_percent_cap CHECK (kind <> 'percent' OR value <= 100),
  CONSTRAINT vouchers_period_valid CHECK (valid_to IS NULL OR valid_to > valid_from)
);

CREATE TRIGGER trg_vouchers_updated_at
  BEFORE UPDATE ON vouchers
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE vehicles (
  id uuid PRIMARY KEY,
  branch_id uuid NOT NULL REFERENCES branches(id) ON DELETE RESTRICT,
  code text NOT NULL,
  name text NOT NULL CHECK (length(btrim(name)) > 0),
  plate_number text NOT NULL DEFAULT '',
  max_stops integer NOT NULL DEFAULT 8 CHECK (max_stops BETWEEN 1 AND 50),
  max_units integer NOT NULL DEFAULT 12 CHECK (max_units BETWEEN 1 AND 100),
  active boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (branch_id, code)
);

CREATE TRIGGER trg_vehicles_updated_at
  BEFORE UPDATE ON vehicles
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE policy_versions (
  id uuid PRIMARY KEY,
  scope text NOT NULL CHECK (scope IN ('global', 'branch')),
  branch_id uuid REFERENCES branches(id) ON DELETE RESTRICT,
  version_no integer NOT NULL CHECK (version_no >= 1),
  status text NOT NULL CHECK (status IN ('draft', 'published', 'superseded')),
  -- Baseline defaults: cutoff_minutes=90, cancellation_lead_hours=2, delivery_payment_deadline_hours=24, claim_window_hours=48
  values jsonb NOT NULL,
  effective_from timestamptz,
  approved_by uuid REFERENCES users(id),
  created_by uuid REFERENCES users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT policy_scope_branch CHECK (
    (scope = 'global' AND branch_id IS NULL)
    OR (scope = 'branch' AND branch_id IS NOT NULL)
  )
);

CREATE UNIQUE INDEX uq_policy_versions_published_global ON policy_versions (scope)
  WHERE scope = 'global' AND status = 'published';
CREATE UNIQUE INDEX uq_policy_versions_published_branch ON policy_versions (branch_id)
  WHERE scope = 'branch' AND status = 'published';

CREATE TRIGGER trg_policy_versions_updated_at
  BEFORE UPDATE ON policy_versions
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

CREATE TABLE notification_templates (
  id uuid PRIMARY KEY,
  event_key text NOT NULL,
  channel text NOT NULL CHECK (channel IN ('inbox', 'web_push', 'whatsapp', 'email')),
  locale text NOT NULL DEFAULT 'id',
  title_template text NOT NULL,
  body_template text NOT NULL,
  provider_template_name text,
  active boolean NOT NULL DEFAULT true,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (event_key, channel, locale)
);

CREATE TRIGGER trg_notification_templates_updated_at
  BEFORE UPDATE ON notification_templates
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- +goose Down
DROP TABLE IF EXISTS notification_templates;
DROP TABLE IF EXISTS policy_versions;
DROP TABLE IF EXISTS vehicles;
DROP TABLE IF EXISTS vouchers;
DROP TABLE IF EXISTS branch_rates;
DROP TABLE IF EXISTS services;
DROP TABLE IF EXISTS branch_coverage_versions;
ALTER TABLE user_role_grants DROP CONSTRAINT IF EXISTS fk_user_role_grants_branch;
DROP TABLE IF EXISTS branches;
