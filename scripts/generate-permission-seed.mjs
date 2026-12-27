import { mkdir, writeFile } from 'node:fs/promises'
import { build } from 'vite'

const outPath = 'apps/server/sql/migrations/00009_seed_permissions.sql'

const result = await build({
  configFile: false,
  publicDir: false,
  logLevel: 'silent',
  build: {
    write: false,
    minify: false,
    lib: { entry: 'packages/domain/src/access/catalog.ts', formats: ['es'] },
  },
})
const output = Array.isArray(result) ? result[0] : result
const chunk = output.output.find((item) => item.type === 'chunk')
const catalogMod = await import('data:text/javascript;base64,' + Buffer.from(chunk.code).toString('base64'))

const moduleCatalog = catalogMod.moduleCatalog
const permissionCatalog = catalogMod.permissionCatalog
const permissionIds = catalogMod.permissionIds
const withRequired = catalogMod.withRequiredPermissions

const esc = (s) => `'${String(s).replace(/'/g, "''")}'`
const sqlTextArray = (arr) =>
  arr && arr.length ? `ARRAY[${arr.map(esc).join(', ')}]::text[]` : `'{}'::text[]`

const byModules = (mods) => permissionIds.filter((id) => mods.includes(id.split('.')[0]))

const roleTemplates = [
  {
    id: '01900000-0000-7000-8000-000000000001',
    slug: 'builtin-admin',
    name: 'Admin Cabang',
    templateKey: 'admin',
    description: 'Template awal Admin Cabang',
    permissions: withRequired(
      byModules([
        'orders', 'intake', 'scheduling', 'dispatch', 'handover', 'labels',
        'invoices', 'payments', 'reconciliation', 'support', 'claims', 'refunds',
        'users', 'access', 'reports', 'audit',
      ])
        .filter((id) => !['claims.decide', 'refunds.approve', 'refunds.record'].includes(id))
        .concat(['roles.read', 'qc.rework', 'qc.approve_rework']),
    ),
  },
  {
    id: '01900000-0000-7000-8000-000000000002',
    slug: 'builtin-operator',
    name: 'Operator',
    templateKey: 'operator',
    description: 'Template awal Operator',
    permissions: withRequired(
      byModules(['orders', 'intake', 'inspection', 'production', 'qc', 'packing', 'handover', 'labels']).filter(
        (id) => !['orders.create', 'orders.cancel', 'intake.resolve', 'qc.approve_rework'].includes(id),
      ),
    ),
  },
  {
    id: '01900000-0000-7000-8000-000000000003',
    slug: 'builtin-courier',
    name: 'Kurir',
    templateKey: 'courier',
    description: 'Template awal Kurir',
    permissions: withRequired(byModules(['visits']).filter((id) => id !== 'visits.read_all')),
  },
  {
    id: '01900000-0000-7000-8000-000000000004',
    slug: 'builtin-owner',
    name: 'Owner',
    templateKey: 'owner',
    description: 'Template awal Owner',
    permissions: withRequired([...permissionIds]),
  },
  {
    id: '01900000-0000-7000-8000-000000000005',
    slug: 'builtin-system',
    name: 'Pengelola Sistem',
    templateKey: 'system',
    description: 'Template awal Pengelola Sistem',
    permissions: withRequired(byModules(['monitoring', 'incidents', 'readiness', 'audit'])),
  },
]

const lines = [
  '-- +goose Up',
  `-- Generated from src/access/catalog.ts (${moduleCatalog.length} modules, ${permissionCatalog.length} permissions).`,
  '-- Do not edit by hand; regenerate via `node scripts/generate-permission-seed.mjs`.',
  '',
  'INSERT INTO permissions (id, module_id, module_name, group_name, domain_name, label, kind, is_global, requires)',
  'VALUES',
]

const permRows = []
for (const mod of moduleCatalog) {
  for (const p of mod.permissions) {
    permRows.push(
      `  (${esc(p.id)}, ${esc(mod.id)}, ${esc(mod.name)}, ${esc(mod.group)}, ${esc(mod.domain)}, ${esc(p.label)}, ${esc(p.kind)}, ${p.global ? 'true' : 'false'}, ${sqlTextArray(p.requires)})`,
    )
  }
}
lines.push(permRows.join(',\n'))
lines.push(
  'ON CONFLICT (id) DO UPDATE SET',
  '  module_id = EXCLUDED.module_id,',
  '  module_name = EXCLUDED.module_name,',
  '  group_name = EXCLUDED.group_name,',
  '  domain_name = EXCLUDED.domain_name,',
  '  label = EXCLUDED.label,',
  '  kind = EXCLUDED.kind,',
  '  is_global = EXCLUDED.is_global,',
  '  requires = EXCLUDED.requires;',
  '',
  '-- Default reusable role templates (matching src/access/rbac.ts)',
  'INSERT INTO roles (id, slug, name, description, template_key, active)',
  'VALUES',
  roleTemplates
    .map((r) => `  (${esc(r.id)}, ${esc(r.slug)}, ${esc(r.name)}, ${esc(r.description)}, ${esc(r.templateKey)}, true)`)
    .join(',\n'),
  'ON CONFLICT (slug) DO NOTHING;',
  '',
  'INSERT INTO role_permissions (role_id, permission_id)',
  'VALUES',
)

const rpRows = []
for (const r of roleTemplates) {
  for (const pid of r.permissions) {
    rpRows.push(`  (${esc(r.id)}, ${esc(pid)})`)
  }
}
lines.push(rpRows.join(',\n'))
lines.push(
  'ON CONFLICT (role_id, permission_id) DO NOTHING;',
  '',
  '-- Baseline global policy version (pilot defaults; owner can publish updated versions)',
  `INSERT INTO policy_versions (id, scope, branch_id, version_no, status, values, effective_from)`,
  `VALUES (`,
  `  '01900000-0000-7000-8000-000000000100',`,
  `  'global',`,
  `  NULL,`,
  `  1,`,
  `  'published',`,
  `  '{"pickupCutoffMinutes":90,"cancellationLeadHours":2,"deliveryPaymentDeadlineHours":24,"claimWindowHours":48,"maxPickupDaysAhead":7,"defaultMaxStopsPerSlot":8,"defaultMaxUnitsPerSlot":12}'::jsonb,`,
  `  now()`,
  `) ON CONFLICT (id) DO NOTHING;`,
  '',
  '-- +goose Down',
  `DELETE FROM policy_versions WHERE id = '01900000-0000-7000-8000-000000000100';`,
  `DELETE FROM role_permissions WHERE role_id IN (${roleTemplates.map((r) => esc(r.id)).join(', ')});`,
  `DELETE FROM roles WHERE slug IN (${roleTemplates.map((r) => esc(r.slug)).join(', ')});`,
  `DELETE FROM permissions WHERE id IN (${permissionIds.map(esc).join(', ')});`,
  '',
)

await mkdir('apps/server/sql/migrations', { recursive: true })
await writeFile(outPath, lines.join('\n'))
console.log(`Generated ${outPath}: ${moduleCatalog.length} modules, ${permissionCatalog.length} permissions, ${roleTemplates.length} role templates (${rpRows.length} role_permissions).`)
