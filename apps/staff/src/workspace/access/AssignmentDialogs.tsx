import { useState } from 'react'
import { KeyRound, Pencil } from 'lucide-react'
import { can, getUserWorkImpact, revokeRoleAssignment } from '@laundrymoe/domain/prototype'
import type { RoleAssignment } from '@laundrymoe/domain/access/types'
import { Action } from '@laundrymoe/ui/kit'
import WorkspaceDialog from '@laundrymoe/ui/WorkspaceDialog'
import AssignmentPreview from './AssignmentPreview'
import { assignmentPhase, assignmentReason, assignmentStamp, assignmentStates } from './assignmentView'
import { branchName, EffectivePermissions, grantEditable, roleName, useAccessView, useCommand, type ViewProps } from './shared'
import { userGrantLabels, userInitials } from './userView'

export function AssignmentDetail({grant,branchId,onClose,onEdit,onRevoke,open=true}:ViewProps&{grant:RoleAssignment;onClose:()=>void;onEdit:()=>void;onRevoke:()=>void;open?:boolean}){
  const {access,readableBranches,grants}=useAccessView(branchId,'access.read'),[selectedBranch,setSelectedBranch]=useState('')
  const visible=grants.some(item=>item.id===grant.id),user=access.users.find(user=>user.id===grant.userId),role=access.roles.find(role=>role.id===grant.roleId)
  const branchIds=readableBranches.map(branch=>branch.id),globalReadable=can('access.read','*')&&can('users.read','*')&&can('roles.read','*')
  const phase=assignmentPhase(access,grant,branchIds),status=assignmentStates.find(status=>status.id===phase)!,editable=visible&&grant.active&&grantEditable(grant,access)
  const scopes=userGrantLabels(grant,branchIds,globalReadable),effectiveBranches=readableBranches.filter(branch=>grant.branchIds.includes('*')||grant.branchIds.includes(branch.id)),effectiveId=effectiveBranches.some(branch=>branch.id===selectedBranch)?selectedBranch:effectiveBranches[0]?.id??''
  return <WorkspaceDialog open={open} title="Detail penugasan akses" onClose={onClose} footer={<><Action secondary onClick={onClose}>Tutup detail</Action>{editable&&<Action onClick={onEdit}><Pencil size={14}/>Ubah penugasan</Action>}</>}><div className="grant-detail">{!visible?<p className="grant-note">Penugasan tidak tersedia pada cakupan ini.</p>:<>
    <div className="grant-dialog-intro"><span>{user?userInitials(user):<KeyRound size={21}/>}</span><div><h3>{user?.name??'Pengguna tidak tersedia'}</h3><p>{user?.email||user?.phone||'Kontak belum diisi'}</p></div><span className="grant-state"><i style={{background:status.color}}/>{status.label}</span></div>
    <dl className="grant-properties"><dt>Role</dt><dd>{roleName(access,grant.roleId)}</dd><dt>Cabang</dt><dd>{scopes.map(branchName).join(' · ')}</dd><dt>Status penugasan</dt><dd>{grant.active?'Aktif':'Dicabut'}</dd><dt>Akses</dt><dd>{assignmentReason(access,grant)}</dd><dt>Dibuat</dt><dd>{assignmentStamp(grant.createdAt)}</dd><dt>Diperbarui</dt><dd>{assignmentStamp(grant.updatedAt)}</dd></dl>
    {role?.description&&<p className="grant-note">{role.description}</p>}
    {!editable&&grant.active&&<p className="grant-note">Pengelolaan memerlukan seluruh kemampuan role dan kewenangan pada semua cakupan asli, termasuk yang tidak terlihat pada tampilan ini.</p>}
    {grant.active&&effectiveId&&<details className="grant-expandable"><summary>Izin efektif pengguna pada cakupan ini</summary><div className="access-management grant-permission-detail"><label className="grant-preview-selector">Cabang izin efektif<select value={effectiveId} onChange={event=>setSelectedBranch(event.target.value)}>{effectiveBranches.map(branch=><option key={branch.id} value={branch.id}>{branchName(branch.id)}</option>)}</select></label><EffectivePermissions access={access} userId={grant.userId} branchId={effectiveId} compact/></div></details>}
    <details className="grant-expandable"><summary>Identitas penugasan</summary><div><code className="grant-id">{grant.id}</code><p className="grant-hint">ID ini membedakan penugasan yang terpisah meskipun pengguna dan role-nya sama.</p></div></details>
    {editable&&<section className="grant-revoke-section"><div><h4>Cabut penugasan ini</h4><p>Penugasan lain, identitas pengguna, dan riwayat tetap dipertahankan.</p></div><button className="grant-secondary grant-destructive" onClick={onRevoke}>Cabut akses</button></section>}
  </>}</div></WorkspaceDialog>
}

export function AssignmentRevoke({grant,branchId,run,onClose,onSaved,open=true}:ViewProps&{grant:RoleAssignment;onClose:()=>void;onSaved:()=>void;open?:boolean}){
  const {access,readableBranches,grants}=useAccessView(branchId,'access.read'),command=useCommand(run)
  const latest=access.assignments.find(item=>item.id===grant.id),stale=JSON.stringify(latest)!==JSON.stringify(grant),visible=grants.some(item=>item.id===grant.id)
  const user=access.users.find(user=>user.id===grant.userId),allowed=visible&&grant.active&&grantEditable(grant,access)
  const branches=readableBranches.filter(branch=>grant.branchIds.includes('*')||grant.branchIds.includes(branch.id)).map(branch=>branch.id)
  const after={...access,assignments:access.assignments.map(item=>item.id===grant.id?{...item,active:false}:item)}
  const work=getUserWorkImpact(grant.userId).filter(item=>branches.includes(item.branchId)&&can('orders.read',item.branchId))
  return <WorkspaceDialog open={open} title="Cabut penugasan akses?" onClose={onClose} footer={<><Action secondary onClick={onClose}>Batal</Action><Action disabled={!allowed||stale||command.busy} onClick={()=>command.execute(()=>{if(!allowed||stale)throw new Error('Penugasan atau kewenangan berubah. Buka kembali data terbaru.');revokeRoleAssignment(grant.id);onSaved()})}>Cabut penugasan</Action></>}><div className="grant-revoke-form"><div className="grant-dialog-intro"><span><KeyRound size={21}/></span><div><h3>{user?.name??'Pengguna tidak tersedia'}</h3><p>{roleName(access,grant.roleId)}</p></div></div><p className="grant-hint">Hanya penugasan ini yang dicabut. Akses yang masih diberikan oleh penugasan lain tetap berlaku.</p>{command.error&&<p className="grant-error" role="alert">{command.error}</p>}{(!allowed||stale)&&<p className="grant-error" role="alert">Penugasan atau kewenangan telah berubah. Tutup dan buka kembali data terbaru.</p>}
    <AssignmentPreview title="Pratinjau akses setelah dicabut" before={access} after={after} userId={grant.userId} branchIds={branches}/>
    {work.length>0&&<section className="grant-work-context"><h4>{new Set(work.map(item=>item.orderId)).size} pesanan masih terkait</h4><ul className="grant-work-list">{work.map(item=><li key={`${item.orderId}:${item.reason}`}><strong>{item.code}</strong><small>{item.reason}</small></li>)}</ul><p>Penugasan pekerjaan dan custody barang tidak diubah oleh pencabutan akses.</p></section>}
  </div></WorkspaceDialog>
}
