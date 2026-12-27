import { permissionCatalog, permissionIds } from './catalog'
import type { AccessState, AccessRole, RoleAssignment } from './types'

const known = new Set(permissionIds)
/** Write-time validation is deliberately strict; the catalog helper is permissive. */
export function permissionClosure(ids: string[]): string[] {
  const result = new Set<string>()
  const add = (id: string) => {
    if (!known.has(id)) throw new Error(`Permission tidak dikenal: ${id}`)
    if (result.has(id)) return
    result.add(id)
    permissionCatalog.find(permission => permission.id === id)?.requires?.forEach(add)
  }
  ids.forEach(add)
  return [...result]
}

function matchingAssignments(access: AccessState, userId: string, branchId: string): RoleAssignment[] {
  if (!branchId || branchId === 'all' || !access.users.some(user => user.id === userId && user.active)) return []
  return access.assignments.filter(grant => grant.active && grant.userId === userId
    && (grant.branchIds.includes('*') || branchId !== '*' && grant.branchIds.includes(branchId)))
}
function rolePermissions(role: AccessRole): string[] {
  return permissionClosure(role.permissions.filter(id => known.has(id)))
}
export function effectivePermissions(access: AccessState, userId: string, branchId: string): string[] {
  const result = new Set<string>()
  for (const grant of matchingAssignments(access, userId, branchId)) {
    const role = access.roles.find(role => role.id === grant.roleId && role.active)
    if (role) rolePermissions(role).forEach(id => {
      if (!permissionCatalog.find(item => item.id === id)?.global || grant.branchIds.includes('*')) result.add(id)
    })
  }
  return [...result]
}
export function accessCan(access: AccessState, userId: string, permission: string, branchId: string): boolean {
  if (!known.has(permission)) return false
  // Organization-wide actions cannot be authorized by a concrete branch grant.
  const scope = permissionCatalog.find(item => item.id === permission)?.global ? '*' : branchId
  if (branchId === 'all' || !branchId) return false
  return effectivePermissions(access, userId, scope).includes(permission)
}
export function permissionSources(access: AccessState, userId: string, permission: string, branchId: string): { assignmentId: string; roleId: string; roleName: string; branchIds: string[] }[] {
  if (!known.has(permission) || branchId === 'all') return []
  const scope = permissionCatalog.find(item => item.id === permission)?.global ? '*' : branchId
  return matchingAssignments(access, userId, scope).flatMap(grant => {
    const role = access.roles.find(role => role.id === grant.roleId && role.active)
    return role && rolePermissions(role).includes(permission)
      ? [{ assignmentId: grant.id, roleId: role.id, roleName: role.name, branchIds: [...grant.branchIds] }] : []
  })
}

type LegacyStaff = { id: string; name: string; role: string; branchId: string; active: boolean; phone?: string }
export function migrateAccess(legacyStaff: LegacyStaff[], branchIds: string[], existing?: AccessState): AccessState {
  // Once persisted, even empty/revoked assignments are authoritative. Never reseed.
  if (existing) return structuredClone(existing)
  const permissions = (modules: string[]) => permissionIds.filter(id => modules.includes(id.split('.')[0]))
  const definitions: [string, string, string[]][] = [
    ['admin', 'Admin Cabang', permissions(['orders','intake','scheduling','dispatch','handover','labels','invoices','payments','reconciliation','support','claims','refunds','users','access','reports','audit']).filter(id => !['claims.decide','refunds.approve','refunds.record'].includes(id)).concat(['roles.read','qc.rework','qc.approve_rework'])],
    ['operator', 'Operator', permissions(['orders','intake','inspection','production','qc','packing','handover','labels']).filter(id => !['orders.create','orders.cancel','intake.resolve','qc.approve_rework'].includes(id))],
    ['courier', 'Kurir', permissions(['visits']).filter(id => id !== 'visits.read_all')],
    ['owner', 'Owner', [...permissionIds]],
    ['system', 'Pengelola Sistem', permissions(['monitoring','incidents','readiness','audit'])],
  ]
  const roles = definitions.map(([id, name, ids]) => ({ id:`builtin-${id}`, name, description:`Template awal ${name}`, permissions:permissionClosure(ids), active:true, template:id }))
  const users = legacyStaff.map(({ id,name,active,phone }) => ({ id,name,active,...(phone ? { phone } : {}) }))
  for (const user of [{ id:'nadia',name:'Nadia Rahma',active:true },{ id:'satria',name:'Satria',active:true }]) {
    if (!users.some(existing => existing.id === user.id)) users.push(user)
  }
  const at = new Date().toISOString()
  const assignments = legacyStaff.flatMap(staff => {
    const role = roles.find(role => role.template === staff.role)
    if (!role || !branchIds.includes(staff.branchId)) return []
    return [{ id:`legacy-${staff.id}-${role.id}`,userId:staff.id,roleId:role.id,branchIds:['owner','system'].includes(staff.role) ? ['*'] : [staff.branchId],active:true,createdAt:at,updatedAt:at }]
  })
  for (const [userId, roleId] of [['nadia','builtin-owner'],['satria','builtin-system']]) {
    if (!assignments.some(grant => grant.userId === userId && grant.roleId === roleId)) assignments.push({id:`legacy-${userId}-${roleId}`,userId,roleId,branchIds:['*'],active:true,createdAt:at,updatedAt:at})
  }
  return { version:1, users, roles, assignments }
}
