import type { AccessState, InternalUser, RoleAssignment } from '@laundrymoe/domain/access/types'
import { effectivePermissions } from '@laundrymoe/domain/access/rbac'
import { can } from '@laundrymoe/domain/prototype'

export type UserTab='all'|'active'|'inactive'
export type UserFilters={query:string;role:string;branch:string;withoutAccess:boolean}
export const emptyUserFilters:UserFilters={query:'',role:'',branch:'',withoutAccess:false}
export type UserSort='name'|'status'
/** Match the identity command's authority over every active target scope, including hidden grants. */
export function userIdentityAllowed(access:AccessState,userId:string|undefined,verb:'create'|'update'|'archive',contextBranch:string){
  const permission=`users.${verb}`,grants=userId?access.assignments.filter(grant=>grant.userId===userId&&grant.active):[]
  const scopes=grants.length?[...new Set(grants.flatMap(grant=>grant.branchIds))]:[can(permission,'*')?'*':contextBranch]
  return scopes.length>0&&scopes.every(scope=>can(permission,scope))
}
export function userVisibleGrants(userId:string,grants:RoleAssignment[],branchIds:string[]){return grants.filter(grant=>grant.userId===userId&&branchIds.some(id=>grant.branchIds.includes('*')||grant.branchIds.includes(id)))}
export function userEffectiveState(access:AccessState,user:InternalUser,branchIds:string[]){
  if(!branchIds.length)return 'unknown'
  if(!user.active)return 'inactive'
  return branchIds.some(id=>effectivePermissions(access,user.id,id).length>0)?'active':'none'
}
export const userInitials=(user:InternalUser)=>user.name.trim().split(/\s+/).map(part=>part[0]).slice(0,2).join('').toUpperCase()||'?'
export function userGrantLabels(grant:RoleAssignment,branchIds:string[],globalReadable:boolean){
  return grant.branchIds.includes('*')&&globalReadable?['*']:branchIds.filter(id=>grant.branchIds.includes('*')||grant.branchIds.includes(id))
}
