import { useState, type ReactNode } from 'react'
import { AlertCircle, LockKeyhole, ShieldCheck, X } from 'lucide-react'
import { can, getUserWorkImpact, useAccessContext, usePrototype } from '@laundrymoe/domain/prototype'
import { effectivePermissions, permissionSources } from '@laundrymoe/domain/access/rbac'
import { moduleCatalog, permissionGroups, withRequiredPermissions } from '@laundrymoe/domain/access/catalog'
import type { AccessState, RoleAssignment } from '@laundrymoe/domain/access/types'
import { branches } from '@laundrymoe/domain/store'
import { Action, Badge, Empty, inputClass } from '@laundrymoe/ui/kit'
import type { Run } from '../Workspace'

export type AccessPage = 'users' | 'roles' | 'assignments' | 'effective'
export type ViewProps = { branchId: string; run: Run }
export const branchName = (id: string) => id === '*' ? 'Semua cabang (global)' : branches.find(b => b.id === id)?.name.replace('LaundryMoe ', '') ?? id
export const roleName = (access: AccessState, id: string) => access.roles.find(r => r.id === id)?.name ?? 'Role tidak tersedia'
export const matchesScope = (grant: RoleAssignment, id: string) => grant.branchIds.includes('*') || grant.branchIds.includes(id)
export function visibleAccessUsers(access:AccessState,branchIds:string[]) {
  if(can('users.read','*'))return access.users
  return access.users.filter(user=>{
    const grants=access.assignments.filter(g=>g.userId===user.id)
    return !grants.length||grants.some(g=>branchIds.some(id=>matchesScope(g,id)))
  })
}

// Subscribing to both stores makes identity switches and grant changes reactive.
// Shell "all" is a view filter; only the explicit "*" is an authority scope.
export function useAccessView(branchId: string, permission: string) {
  useAccessContext()
  const access = usePrototype(s => s.access)
  const visibleBranches = branches.filter(b => (branchId === 'all' || branchId === '*' || branchId === b.id) && can(permission, b.id))
  const readableBranches = visibleBranches.filter(b => can('access.read', b.id) && can('users.read', b.id) && can('roles.read', b.id))
  const grants = access.assignments.filter(g => readableBranches.some(b => matchesScope(g, b.id)))
  return { access, visibleBranches, readableBranches, grants }
}

export function grantEditable(grant: RoleAssignment, access: AccessState) {
  const role = access.roles.find(r => r.id === grant.roleId)
  return Boolean(role) && grant.branchIds.length > 0 && grant.branchIds.every(id =>
    can('access.assign', id) && can('access.read', id) && can('users.read', id) && can('roles.read', id)
      && withRequiredPermissions(role!.permissions).every(permission => can(permission, id)),
  )
}

export function ScopeLabels({ grant, branchIds }: { grant: RoleAssignment; branchIds: string[] }) {
  const globalVisible = grant.branchIds.includes('*') && can('access.read', '*') && can('users.read', '*') && can('roles.read', '*')
  const ids = globalVisible ? ['*'] : branchIds.filter(id => matchesScope(grant, id))
  return <div className="am-chips">{ids.map(id => <Badge key={id}>{branchName(id)}</Badge>)}</div>
}

export function Header({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <header className="am-heading">
    <div>
      <p className="am-eyebrow">Pengguna & akses</p>
      <h2>{title}</h2>
      <p className="am-muted">{description}</p>
    </div>
    {action}
  </header>
}

export function ReadOnly({ children = 'Anda dapat melihat data. Perubahan memerlukan izin pengelolaan pada cakupan ini.' }: { children?: ReactNode }) {
  return <div className="am-notice"><LockKeyhole size={16} aria-hidden="true" /><p>{children}</p></div>
}

export function NoRead() {
  return <Empty title="Akses tampilan tidak tersedia" detail="Pilih cabang yang dapat Anda lihat dari pemilih cabang workspace." />
}

export function SelectFilter({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: { value: string; label: string }[] }) {
  return <select aria-label={label} className={inputClass} value={value} onChange={e => onChange(e.target.value)}>
    <option value="">{label}</option>
    {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
  </select>
}

export function FilterSummary({ count, noun, filters, reset }: { count: number; noun: string; filters: { label: string; clear: () => void }[]; reset: () => void }) {
  return <div className="am-results" aria-live="polite">
    <span>{count} {noun}</span>
    <div className="am-chips">{filters.map(f =>
      <button className="am-filter-chip" key={f.label} onClick={f.clear} aria-label={`Hapus filter ${f.label}`}>
        {f.label}<X size={14} />
      </button>,
    )}</div>
    {filters.length > 0 && <button className="am-text-button" onClick={reset}>Reset filter</button>}
  </div>
}

export function useCommand(run: Run) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const execute = (command: () => void) => {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      run(() => {
        try { command() }
        catch (cause) {
          setError(cause instanceof Error ? cause.message : 'Perubahan belum tersimpan. Coba lagi.')
          throw cause
        }
      })
    } finally { setBusy(false) }
  }
  return { busy, error, execute }
}

export function FormFooter({ busy, error, disabled, onSave, onClose, label = 'Simpan perubahan' }: { busy: boolean; error: string; disabled?: boolean; onSave: () => void; onClose: () => void; label?: string }) {
  return <footer className="am-form-footer">
    {error && <p role="alert" className="am-error"><AlertCircle size={16} />{error}</p>}
    <div className="am-actions">
      <Action secondary disabled={busy} onClick={onClose}>Batal</Action>
      <Action disabled={busy || disabled} onClick={onSave}>{busy ? 'Menyimpan…' : label}</Action>
    </div>
  </footer>
}

export function WorkImpact({ userId, branchIds }: { userId: string; branchIds: string[] }) {
  const impact = getUserWorkImpact(userId).filter(item => branchIds.includes(item.branchId) && can('orders.read', item.branchId))
  const orderCount = new Set(impact.map(item => item.orderId)).size
  return <section className={`am-impact ${impact.length ? 'am-impact-warning' : ''}`}>
    <h3>Pekerjaan aktual</h3>
    {impact.length ? <>
      <p>{orderCount} pesanan masih terkait dengan pengguna ini. Periksa penugasan sebelum mengubah akses.</p>
      <ul>{impact.map(item => <li key={`${item.orderId}-${item.reason}`}>
        <b>{item.code}</b> · {branchName(item.branchId)}<span>{item.reason}</span>
      </li>)}</ul>
    </> : <p>Tidak ada pekerjaan terkait yang dapat ditampilkan pada cakupan Anda.</p>}
  </section>
}

export function EffectivePermissions({ access, userId, branchId, compact = false }: { access: AccessState; userId: string; branchId: string; compact?: boolean }) {
  const permissions = new Set(effectivePermissions(access, userId, branchId))
  const user = access.users.find(u => u.id === userId)
  if (!can('access.read', branchId) || !can('users.read', branchId) || !can('roles.read', branchId)) return <ReadOnly>Izin efektif cabang ini tidak dapat dilihat.</ReadOnly>
  return <section className="am-effective">
    <div className="am-subheading">
      <h3><ShieldCheck size={18} />Izin efektif · {branchName(branchId)}</h3>
      <Badge>{permissions.size} izin</Badge>
    </div>
    {!user?.active && <div className="am-notice">Pengguna nonaktif tidak memiliki akses efektif.</div>}
    {permissions.size === 0 ? <Empty title="Belum memiliki akses efektif" detail="Akses berasal dari penugasan aktif, role aktif, dan pengguna aktif pada cabang ini." /> : permissionGroups.map(group => {
    const modules = moduleCatalog.filter(m => m.group === group && m.permissions.some(p => permissions.has(p.id)))
    if (!modules.length) return null
    return <details key={group} className="am-permission-group" open={!compact}>
      <summary>{group}<Badge>{modules.reduce((sum, m) => sum + m.permissions.filter(p => permissions.has(p.id)).length, 0)} izin</Badge></summary>
      <div>{modules.map(module => <section className="am-effective-module" key={module.id}>
        <h4>{module.name}</h4>
        {module.permissions.filter(p => permissions.has(p.id)).map(p => <div className="am-permission-source" key={p.id}>
          <span>{p.label}</span>
          <div>{permissionSources(access, userId, p.id, branchId).map(source => <span className="am-source" key={source.assignmentId}>
            <b>{source.roleName}</b>
            <small>Grant {source.assignmentId} · {branchName(branchId)}</small>
          </span>)}</div>
        </div>)}
      </section>)}</div>
    </details>
  })}
  </section>
}
