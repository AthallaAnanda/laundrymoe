import type { AccessRole, AccessState, RoleAssignment } from '@laundrymoe/domain/access/types'
import { withRequiredPermissions } from '@laundrymoe/domain/access/catalog'

export const rolePermissionIds=(role:AccessRole)=>withRequiredPermissions(role.permissions)
export function roleUsage(roleId:string,access:AccessState,grants:RoleAssignment[],readable:boolean){
  if(!readable)return undefined
  const active=grants.filter(grant=>grant.roleId===roleId&&grant.active)
  return{assignments:active.length,users:new Set(active.filter(grant=>access.users.some(user=>user.id===grant.userId&&user.active)).map(grant=>grant.userId)).size}
}
