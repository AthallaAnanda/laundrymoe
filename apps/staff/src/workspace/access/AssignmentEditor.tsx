import { useRef, useState, type FormEvent } from 'react'
import { KeyRound, MapPin, ShieldCheck } from 'lucide-react'
import { can, getUserWorkImpact, saveRoleAssignment } from '@laundrymoe/domain/prototype'
import type { RoleAssignment } from '@laundrymoe/domain/access/types'
import { withRequiredPermissions } from '@laundrymoe/domain/access/catalog'
import { Action, Field, inputClass } from '@laundrymoe/ui/kit'
import WorkspaceDialog from '@laundrymoe/ui/WorkspaceDialog'
import AssignmentPreview from './AssignmentPreview'
import { assignmentPreviewBranches, canGrantRoleIn, duplicateAssignment, projectedAssignmentAccess } from './assignmentView'
import { branchName, grantEditable, useAccessView, useCommand, visibleAccessUsers, type ViewProps } from './shared'
import './assignments.css'

export function AssignmentEditor({branchId,run,grant,userId='',onClose,onSaved,open=true,compact=false}:ViewProps&{grant?:RoleAssignment;userId?:string;onClose:()=>void;onSaved?:(id:string)=>void;open?:boolean;compact?:boolean}){
  const {access,readableBranches,grants}=useAccessView(branchId,'access.read')
  const [draft,setDraft]=useState<RoleAssignment>(()=>grant?structuredClone(grant):{id:crypto.randomUUID(),userId,roleId:'',branchIds:[],active:true,createdAt:'',updatedAt:''})
  const [roleSnapshot,setRoleSnapshot]=useState(()=>JSON.stringify(access.roles.find(role=>role.id===grant?.roleId)))
  const [reloadToken,setReloadToken]=useState(0),[baseline,setBaseline]=useState(grant?structuredClone(grant):undefined)
  const form=useRef<HTMLFormElement>(null),command=useCommand(run)
  const role=access.roles.find(role=>role.id===draft.roleId),user=access.users.find(user=>user.id===draft.userId),latest=access.assignments.find(item=>item.id===draft.id)
  const stale=!!baseline&&JSON.stringify(latest)!==JSON.stringify(baseline),roleChanged=!!role&&JSON.stringify(role)!==roleSnapshot
  const allowed=readableBranches.some(branch=>can('access.assign',branch.id))&&(!baseline||baseline.active&&grantEditable(baseline,access))
  const heldIn=(id:string)=>canGrantRoleIn(access,draft.roleId,id),canGlobal=heldIn('*')
  const validScope=draft.branchIds.length>0&&new Set(draft.branchIds).size===draft.branchIds.length&&draft.branchIds.every(heldIn)&&(!draft.branchIds.includes('*')||draft.branchIds.length===1)
  const duplicate=validScope&&user?duplicateAssignment(access,draft):undefined
  const changed=!baseline||baseline.roleId!==draft.roleId||JSON.stringify([...baseline.branchIds].sort())!==JSON.stringify([...draft.branchIds].sort())
  const activeUsers=visibleAccessUsers(access,readableBranches.map(branch=>branch.id)).filter(user=>user.active||user.id===draft.userId)
  const selectedUserVisible=!!user&&activeUsers.some(item=>item.id===user.id)
  const invalid=!allowed||!validScope||!user?.active||!selectedUserVisible||!role?.active||stale||roleChanged||!!duplicate||!changed
  const branches=assignmentPreviewBranches(baseline,draft,readableBranches.map(branch=>branch.id)),after=projectedAssignmentAccess(access,draft)
  const hiddenScopes=draft.branchIds.filter(id=>id!=='*'&&!readableBranches.some(branch=>branch.id===id))
  const work=user?getUserWorkImpact(user.id).filter(item=>readableBranches.some(branch=>branch.id===item.branchId)&&can('orders.read',item.branchId)):[]
  const fixedUser=compact||!!baseline
  function reload(){
    if(latest&&grants.some(grant=>grant.id===latest.id)){setBaseline(structuredClone(latest));setDraft(structuredClone(latest));setRoleSnapshot(JSON.stringify(access.roles.find(role=>role.id===latest.roleId)));setReloadToken(value=>value+1)}
  }
  function submit(event:FormEvent){event.preventDefault();command.execute(()=>{
    if(invalid)throw new Error('Periksa pengguna, role, cakupan, dan versi penugasan sebelum menyimpan.')
    saveRoleAssignment({...draft,createdAt:baseline?.createdAt??new Date().toISOString(),updatedAt:baseline?.updatedAt??new Date().toISOString()})
    if(onSaved)onSaved(draft.id);else onClose()
  })}
  return <WorkspaceDialog open={open} title={baseline?'Ubah penugasan role':'Berikan role ke pengguna'} onClose={onClose} footer={<><span className="grant-form-footer-note">{user?.name??'Pilih pengguna'}{role&&<small>{role.name} · {draft.branchIds.includes('*')?'Global':`${draft.branchIds.length} cabang`}</small>}</span><Action secondary onClick={onClose}>{compact?'Kembali':'Batal'}</Action><Action disabled={invalid||command.busy} disabledReason="Pilih pengguna aktif, role aktif dan cakupan yang dapat Anda berikan." onClick={()=>form.current?.requestSubmit()}>{baseline?'Simpan penugasan':'Berikan role'}</Action></>}>
    <div className="grant-editor" key={reloadToken}>
      <div className="grant-dialog-intro"><span><KeyRound size={22}/></span><div><h3>{baseline?'Sesuaikan role dan cabangnya':'Tentukan akses kerja pengguna'}</h3><p>Satu penugasan menghubungkan satu pengguna, satu role, dan cakupan cabang yang jelas.</p></div></div>
      {command.error&&<p className="grant-error" role="alert">{command.error}</p>}
      {!allowed&&<p className="grant-note">Pengelolaan memerlukan izin dan seluruh kemampuan role pada seluruh cakupan penugasan asli. Cakupan yang tidak terlihat tetap dipertahankan.</p>}
      {(stale||roleChanged)&&<div className="grant-error" role="alert"><p>{stale?'Penugasan telah berubah.':'Definisi role telah berubah.'} Muat ulang data terbaru sebelum menyimpan.</p>{stale&&latest&&grants.some(grant=>grant.id===latest.id)?<button onClick={reload}>Muat ulang penugasan</button>:!stale&&roleChanged?<button onClick={()=>setRoleSnapshot(JSON.stringify(role))}>Muat ulang definisi role</button>:null}</div>}
      <form ref={form} onSubmit={submit} className="grant-editor-form">
        <div className="grant-editor-identity-fields">
          {fixedUser?<div className="grant-fixed-user"><span>Pengguna</span><strong>{selectedUserVisible?user?.name:'Pengguna tidak tersedia dalam cakupan'}</strong>{selectedUserVisible&&<small>{user?.email||user?.phone||'Kontak belum diisi'}</small>}</div>:<Field label="Pengguna"><select className={inputClass} value={draft.userId} required disabled={!allowed||stale} onChange={event=>setDraft({...draft,userId:event.target.value})}><option value="">Pilih pengguna</option>{activeUsers.map(user=><option key={user.id} value={user.id} disabled={!user.active}>{user.name}{user.email?` · ${user.email}`:''}{!user.active?' · Nonaktif':''}</option>)}</select></Field>}
          <Field label="Role"><select className={inputClass} value={draft.roleId} required disabled={!allowed||stale} onChange={event=>{setDraft({...draft,roleId:event.target.value});setRoleSnapshot(JSON.stringify(access.roles.find(role=>role.id===event.target.value)))}}><option value="">Pilih role</option>{access.roles.filter(role=>role.active||role.id===draft.roleId).map(role=>{const available=role.active&&(readableBranches.some(branch=>canGrantRoleIn(access,role.id,branch.id))||canGrantRoleIn(access,role.id,'*'));return <option key={role.id} value={role.id} disabled={!role.active||!available&&role.id!==draft.roleId}>{role.name}{!role.active?' · Nonaktif':!available?' · Di luar kewenangan':''}</option>})}</select></Field>
        </div>
        {role&&<div className="grant-selected-role"><ShieldCheck size={16}/><span><strong>{role.name}</strong><small>{role.description||'Tanpa deskripsi'} · {withRequiredPermissions(role.permissions).length} permission</small></span></div>}
        <fieldset className="grant-branch-picker am-branch-picker"><legend><MapPin size={15}/>Cabang penugasan</legend><p>Role ini berlaku hanya pada cabang yang Anda pilih.</p>
          {(canGlobal||draft.branchIds.includes('*'))&&<label className="grant-branch-option grant-global-option" data-checked={draft.branchIds.includes('*')}><input type="checkbox" checked={draft.branchIds.includes('*')} disabled={!allowed||!canGlobal||stale} onChange={event=>setDraft({...draft,branchIds:event.target.checked?['*']:[]})}/><span><strong>Semua cabang (global)</strong><small>Penugasan global eksplisit, termasuk cabang baru di kemudian hari.</small></span></label>}
          <div className="grant-branch-grid">{readableBranches.map(branch=>{const enabled=heldIn(branch.id);return <label key={branch.id} className="grant-branch-option" data-checked={draft.branchIds.includes(branch.id)}><input type="checkbox" checked={draft.branchIds.includes(branch.id)} disabled={!allowed||!enabled||draft.branchIds.includes('*')||stale} onChange={event=>setDraft({...draft,branchIds:event.target.checked?[...draft.branchIds,branch.id]:draft.branchIds.filter(id=>id!==branch.id)})}/><span><strong>{branchName(branch.id)}</strong>{!enabled&&<small>{!role?'Pilih role terlebih dahulu':'Kemampuan role / kewenangan cabang belum lengkap'}</small>}</span></label>})}</div>
          {hiddenScopes.length>0&&<p className="grant-hidden-scope">Ada cakupan tersimpan di luar tampilan yang tidak dapat dikelola. Pilihan tersebut tidak dihapus.</p>}
        </fieldset>
        <button hidden type="submit"/>
      </form>
      {duplicate&&<p className="grant-error" role="alert">Pengguna sudah memiliki penugasan aktif untuk role dan cakupan yang sama. Ubah penugasan yang ada agar tidak menggandakan akses.</p>}
      {draft.branchIds.length>0&&!validScope&&<p className="grant-error" role="alert">Cakupan terpilih belum dapat diberikan. Pilihan tetap disimpan; pilih role atau cabang yang sesuai kewenangan Anda.</p>}
      {user&&role&&<AssignmentPreview before={access} after={after} userId={user.id} branchIds={branches}/>}
      {work.length>0&&<details className="grant-expandable"><summary>Pekerjaan pengguna · {new Set(work.map(item=>item.orderId)).size} pesanan terlihat</summary><ul className="grant-work-list">{work.map(item=><li key={`${item.orderId}:${item.reason}`}><strong>{item.code}</strong><span>{branchName(item.branchId)}</span><small>{item.reason}</small></li>)}</ul></details>}
    </div>
  </WorkspaceDialog>
}
