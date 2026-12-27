import type { AccessState, RoleAssignment } from '@laundrymoe/domain/access/types'
import { effectivePermissions } from '@laundrymoe/domain/access/rbac'
import { withRequiredPermissions } from '@laundrymoe/domain/access/catalog'
import { can } from '@laundrymoe/domain/prototype'

export type AssignmentPhase='effective'|'ineffective'|'revoked'
export const assignmentStates=[{id:'effective',label:'Efektif',color:'#7fa18e'},{id:'ineffective',label:'Tidak efektif',color:'#c09b63'},{id:'revoked',label:'Dicabut',color:'#a3aab7'}] as const
export function assignmentPhase(access:AccessState,grant:RoleAssignment,branchIds:string[]):AssignmentPhase{
  if(!grant.active)return 'revoked'
  const single={...access,assignments:[grant]}
  return branchIds.some(id=>effectivePermissions(single,grant.userId,id).length>0)?'effective':'ineffective'
}
export function assignmentReason(access:AccessState,grant:RoleAssignment){
  if(!grant.active)return 'Riwayat penugasan dipertahankan'
  if(!access.users.some(user=>user.id===grant.userId&&user.active))return 'Akun pengguna nonaktif / tidak tersedia'
  const role=access.roles.find(role=>role.id===grant.roleId)
  if(!role?.active)return 'Role nonaktif / tidak tersedia'
  if(!role.permissions.length)return 'Role belum memiliki permission'
  return 'Mengikuti permission dan cakupan penugasan'
}
export function canGrantRoleIn(access:AccessState,roleId:string,branchId:string){
  const role=access.roles.find(role=>role.id===roleId)
  return !!role?.active&&can('access.assign',branchId)&&can('access.read',branchId)&&can('users.read',branchId)&&can('roles.read',branchId)&&withRequiredPermissions(role.permissions).every(id=>can(id,branchId))
}
export function duplicateAssignment(access:AccessState,draft:RoleAssignment){
  return access.assignments.find(grant=>grant.id!==draft.id&&grant.active&&grant.userId===draft.userId&&grant.roleId===draft.roleId&&JSON.stringify([...grant.branchIds].sort())===JSON.stringify([...draft.branchIds].sort()))
}
export function projectedAssignmentAccess(access:AccessState,draft:RoleAssignment){return{...access,assignments:[...access.assignments.filter(grant=>grant.id!==draft.id),draft]}}
export function assignmentPreviewBranches(original:RoleAssignment|undefined,draft:RoleAssignment,branchIds:string[]){return branchIds.filter(id=>[...(original?.branchIds??[]),...draft.branchIds].some(scope=>scope==='*'||scope===id))}
export const assignmentStamp=(at?:string)=>at&&Number.isFinite(Date.parse(at))?new Date(at).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Jakarta'})+' WIB':'Waktu belum tercatat'
