#!/usr/bin/env python3
"""Validate Phase F0 deliverables: OpenAPI 3.1 modular contract + PostgreSQL goose migrations."""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from typing import Any

import yaml

ROOT = Path(__file__).resolve().parent.parent
API_ROOT = ROOT / "api" / "openapi.yaml"
MIGRATIONS_DIR = ROOT / "apps" / "server" / "sql" / "migrations"
PAYMENTS_SPEC = ROOT / "docs" / "api" / "payments.openapi.json"
PAYMENT_FIXTURES = ROOT / "docs" / "api" / "payment-fixtures.json"

HTTP_METHODS = {"get", "put", "post", "delete", "options", "head", "patch", "trace"}


def load_yaml(path: Path, cache: dict[Path, Any]) -> Any:
    path = path.resolve()
    if path not in cache:
        with path.open("r", encoding="utf-8") as fh:
            cache[path] = yaml.safe_load(fh)
    return cache[path]


def resolve_pointer(doc: Any, pointer: str) -> Any:
    if pointer in ("", "/"):
        return doc
    if not pointer.startswith("/"):
        raise ValueError(f"Invalid JSON pointer: {pointer}")
    cur = doc
    for raw_part in pointer.lstrip("/").split("/"):
        part = raw_part.replace("~1", "/").replace("~0", "~")
        if isinstance(cur, dict) and part in cur:
            cur = cur[part]
        elif isinstance(cur, list) and part.isdigit() and int(part) < len(cur):
            cur = cur[int(part)]
        else:
            raise KeyError(f"Pointer segment '{part}' not found while resolving '{pointer}'")
    return cur


def resolve_ref(base_file: Path, ref: str, cache: dict[Path, Any]) -> tuple[Path, Any]:
    if "#" in ref:
        file_part, ptr = ref.split("#", 1)
    else:
        file_part, ptr = ref, ""
    target_file = (base_file.parent / file_part).resolve() if file_part else base_file.resolve()
    if not target_file.exists():
        raise FileNotFoundError(f"Ref file not found: {ref} (from {base_file})")
    doc = load_yaml(target_file, cache)
    return target_file, resolve_pointer(doc, ptr)


def walk_refs(node: Any, current_file: Path, cache: dict[Path, Any], seen: set[tuple[Path, str]], errors: list[str]) -> None:
    if isinstance(node, dict):
        if "$ref" in node and isinstance(node["$ref"], str):
            ref = node["$ref"]
            key = (current_file, ref)
            if key not in seen:
                seen.add(key)
                try:
                    target_file, target_node = resolve_ref(current_file, ref, cache)
                    walk_refs(target_node, target_file, cache, seen, errors)
                except Exception as exc:
                    errors.append(f"Broken $ref '{ref}' in {current_file.relative_to(ROOT)}: {exc}")
        for v in node.values():
            walk_refs(v, current_file, cache, seen, errors)
    elif isinstance(node, list):
        for item in node:
            walk_refs(item, current_file, cache, seen, errors)


def validate_openapi() -> None:
    cache: dict[Path, Any] = {}
    errors: list[str] = []
    root_doc = load_yaml(API_ROOT, cache)
    if root_doc.get("openapi") != "3.1.0":
        errors.append(f"Expected openapi 3.1.0, got {root_doc.get('openapi')}")

    # Walk and resolve every $ref across the entire tree
    seen: set[tuple[Path, str]] = set()
    walk_refs(root_doc, API_ROOT, cache, seen, errors)

    schemes = set((root_doc.get("components") or {}).get("securitySchemes", {}).keys())
    op_ids: dict[str, str] = {}
    endpoint_count = 0

    for path_key, path_item in (root_doc.get("paths") or {}).items():
        if not path_key.startswith("/"):
            errors.append(f"Path must start with '/': {path_key}")
        cur_file = API_ROOT
        resolved = path_item
        if isinstance(path_item, dict) and "$ref" in path_item:
            cur_file, resolved = resolve_ref(API_ROOT, path_item["$ref"], cache)
        if not isinstance(resolved, dict):
            errors.append(f"Path item {path_key} did not resolve to object")
            continue
        for method, op in resolved.items():
            if method not in HTTP_METHODS:
                continue
            endpoint_count += 1
            op_id = op.get("operationId")
            if not op_id:
                errors.append(f"Missing operationId on {method.upper()} {path_key}")
            elif op_id in op_ids:
                errors.append(f"Duplicate operationId '{op_id}' on {path_key} and {op_ids[op_id]}")
            else:
                op_ids[op_id] = f"{method.upper()} {path_key}"

            if not op.get("responses"):
                errors.append(f"Missing responses on {method.upper()} {path_key}")
            if not op.get("tags"):
                errors.append(f"Missing tags on {method.upper()} {path_key}")

            for sec_req in op.get("security", []):
                for scheme_name in sec_req.keys():
                    if scheme_name not in schemes:
                        errors.append(f"Unknown securityScheme '{scheme_name}' on {op_id}")

    # Parity check against docs/api/payments.openapi.json
    legacy_payments = json.loads(PAYMENTS_SPEC.read_text(encoding="utf-8"))
    billing_schemas = load_yaml(ROOT / "api" / "schemas" / "billing_support.yaml", cache)
    for name in ("PriceLine", "Invoice", "Checkout", "PaymentSnapshot", "BillingSnapshot", "InspectionRequest", "DokuNotification"):
        expected = legacy_payments["components"]["schemas"][name]
        actual = billing_schemas.get(name)
        if not actual:
            errors.append(f"Missing payment contract schema '{name}' in billing_support.yaml")
            continue
        exp_req = set(expected.get("required", []))
        act_req = set(actual.get("required", []))
        if exp_req != act_req:
            errors.append(f"Schema '{name}' required mismatch: expected {sorted(exp_req)}, got {sorted(act_req)}")
        exp_props = set(expected.get("properties", {}).keys())
        act_props = set(actual.get("properties", {}).keys())
        if not exp_props.issubset(act_props):
            errors.append(f"Schema '{name}' missing properties from payments.openapi.json: {sorted(exp_props - act_props)}")

    # Validate payment fixtures required keys against billing schemas
    fixtures = json.loads(PAYMENT_FIXTURES.read_text(encoding="utf-8"))
    fixture_map = {
        "invoice": "Invoice",
        "pendingCheckout": "Checkout",
        "paidSnapshot": "PaymentSnapshot",
        "expiredDeliverySnapshot": "PaymentSnapshot",
    }
    for fkey, schema_name in fixture_map.items():
        if fkey in fixtures:
            req = set(billing_schemas[schema_name]["required"])
            missing = req - set(fixtures[fkey].keys())
            if missing:
                errors.append(f"Fixture '{fkey}' missing required fields for {schema_name}: {sorted(missing)}")

    if errors:
        print("OPENAPI VALIDATION FAILED:")
        for e in errors:
            print(f"  - {e}")
        sys.exit(1)

    print(f"OpenAPI OK: {len(root_doc['paths'])} paths, {endpoint_count} operations, {len(seen)} verified $refs, payment contract parity verified.")


def parse_goose_sql(sql: str) -> tuple[str, str]:
    up_lines: list[str] = []
    down_lines: list[str] = []
    mode = None
    for line in sql.splitlines():
        stripped = line.strip()
        if stripped == "-- +goose Up":
            mode = "up"
            continue
        if stripped == "-- +goose Down":
            mode = "down"
            continue
        if stripped in ("-- +goose StatementBegin", "-- +goose StatementEnd"):
            continue
        if mode == "up":
            up_lines.append(line)
        elif mode == "down":
            down_lines.append(line)
    return "\n".join(up_lines), "\n".join(down_lines)


def adapt_for_local_no_postgis(sql: str) -> str:
    """When PostGIS package is absent locally, substitute geography(Point/MultiPolygon) with stub domain for DDL check."""
    sql = re.sub(r"CREATE EXTENSION IF NOT EXISTS postgis;", "-- postgis stubbed locally", sql)
    sql = re.sub(r"geography\((?:Point|MultiPolygon),\s*4326\)", "geography_stub", sql)
    sql = re.sub(r"CREATE INDEX [^\n]+ USING GIST \([^\n]+;", "-- gist index on geography stubbed locally", sql)
    return sql


def validate_migrations() -> None:
    files = sorted(MIGRATIONS_DIR.glob("*.sql"))
    if not files:
        print("No migration files found!")
        sys.exit(1)

    initdb = shutil.which("initdb")
    pg_ctl = shutil.which("pg_ctl")
    psql = shutil.which("psql")
    if not (initdb and pg_ctl and psql):
        print("PostgreSQL binaries not found; skipping live DB check.")
        return

    tmpdir = Path(tempfile.mkdtemp(prefix="lmoe-pg-"))
    pgdata = tmpdir / "data"
    sockdir = tmpdir / "sock"
    sockdir.mkdir()
    logfile = tmpdir / "pg.log"

    def run_psql(sql: str, expect_fail: bool = False) -> subprocess.CompletedProcess[str]:
        res = subprocess.run(
            [psql, "-h", str(sockdir), "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-q", "-t", "-A"],
            input=sql,
            text=True,
            capture_output=True,
        )
        if expect_fail and res.returncode == 0:
            raise RuntimeError(f"Expected SQL failure but succeeded:\n{sql}")
        if not expect_fail and res.returncode != 0:
            raise RuntimeError(f"SQL failed:\n{res.stderr}\n--- SQL snippet ---\n{sql[:600]}")
        return res

    try:
        subprocess.run([initdb, "-D", str(pgdata), "-A", "trust", "--encoding=UTF8", "--no-locale"], check=True, capture_output=True)
        subprocess.run(
            [pg_ctl, "-D", str(pgdata), "-l", str(logfile), "-o", f"-k {sockdir} -h ''", "start"],
            check=True,
            capture_output=True,
        )

        has_postgis = run_psql("SELECT EXISTS(SELECT 1 FROM pg_available_extensions WHERE name = 'postgis');").stdout.strip() == "t"
        if not has_postgis:
            run_psql("CREATE DOMAIN geography_stub AS text;")

        # Apply all Up migrations in order
        for f in files:
            up_sql, _ = parse_goose_sql(f.read_text(encoding="utf-8"))
            if not up_sql.strip():
                raise RuntimeError(f"{f.name} has empty -- +goose Up section")
            if not has_postgis:
                up_sql = adapt_for_local_no_postgis(up_sql)
            run_psql(up_sql)

        # Verify seed counts & append-only triggers
        perm_count = int(run_psql("SELECT count(*) FROM permissions;").stdout.strip())
        role_count = int(run_psql("SELECT count(*) FROM roles;").stdout.strip())
        rp_count = int(run_psql("SELECT count(*) FROM role_permissions;").stdout.strip())
        table_count = int(run_psql("SELECT count(*) FROM pg_tables WHERE schemaname = 'public';").stdout.strip())
        if perm_count != 99 or role_count != 5 or rp_count != 185:
            raise RuntimeError(f"Unexpected seed counts: perms={perm_count}, roles={role_count}, role_perms={rp_count}")

        # Verify append-only trigger blocks UPDATE and DELETE on audit_logs
        run_psql("INSERT INTO audit_logs (action, target_type, target_id) VALUES ('test.init', 'system', '0');")
        run_psql("UPDATE audit_logs SET action = 'tampered' WHERE target_id = '0';", expect_fail=True)
        run_psql("DELETE FROM audit_logs WHERE target_id = '0';", expect_fail=True)

        # Apply all Down migrations in reverse order
        for f in reversed(files):
            _, down_sql = parse_goose_sql(f.read_text(encoding="utf-8"))
            if not down_sql.strip():
                raise RuntimeError(f"{f.name} has empty -- +goose Down section")
            run_psql(down_sql)

        remaining = run_psql("SELECT tablename FROM pg_tables WHERE schemaname = 'public';").stdout.strip()
        if remaining:
            raise RuntimeError(f"Tables left over after full Down migration:\n{remaining}")

        mode_note = "full PostGIS" if has_postgis else "PostgreSQL 18 DDL (PostGIS extension not installed locally; geography type stubbed)"
        print(
            f"Migrations OK ({mode_note}): {len(files)} migrations Up+Down clean, "
            f"{table_count} tables, {perm_count} permissions, {role_count} role templates, append-only trigger verified."
        )
    finally:
        subprocess.run([pg_ctl, "-D", str(pgdata), "-m", "immediate", "stop"], capture_output=True)
        shutil.rmtree(tmpdir, ignore_errors=True)


if __name__ == "__main__":
    validate_openapi()
    validate_migrations()
