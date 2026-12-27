import { useState } from 'react'
import { ArrowUpRight, Check, Plus, Search, Users, X } from 'lucide-react'
import { can } from '@laundrymoe/domain/prototype'
import type { InternalUser } from '@laundrymoe/domain/access/types'
import { Action, ModalPresence } from '@laundrymoe/ui/kit'
import WorkspacePageHeader from '../WorkspacePageHeader'
import { GroupedWorkList } from '../WorkSurface'
import { MatrixHelpTrigger, MatrixTooltipProvider } from './MatrixTooltip'
import UserControls from './UserControls'
import UserRowActions from './UserRowActions'
import { UserDetailDialog, UserIdentityDialog, UserStatusDialog } from './UserDialogs'
import { AssignmentEditor } from './AssignmentEditor'
import { branchName, NoRead, useAccessView, visibleAccessUsers, type ViewProps } from './shared'
import { emptyUserFilters, userEffectiveState, userGrantLabels, userIdentityAllowed, userInitials, userVisibleGrants, type UserFilters, type UserSort, type UserTab } from './userView'
import './users.css'

type UserDialog={kind:'detail';id:string}|{kind:'edit';user:InternalUser;isNew:boolean;revision:number}|{kind:'status';user:InternalUser}|{kind:'assign';id:string}
const views=[{id:'all',label:'Semua'},{id:'active',label:'Aktif'},{id:'inactive',label:'Nonaktif'}] as const
const help={status:{title:'Status akun',description:'Akun nonaktif tidak menghasilkan izin efektif. Penugasan dan riwayat tetap disimpan.'},assignment:{title:'Role & cabang',description:'Setiap penugasan menghubungkan satu role dengan cabangnya. Dua role pada cabang berbeda tidak saling memperluas cakupan.'},effective:{title:'Akses efektif',description:'Akses berasal dari pengguna aktif, role aktif, dan penugasan aktif pada cabang terkait. Ringkasan hanya mencakup cabang yang dapat Anda baca.'}}

export function UsersView(props:ViewProps){return <MatrixTooltipProvider><UserWorkspace {...props}/></MatrixTooltipProvider>}
function UserWorkspace({branchId,run}:ViewProps){
  const {access,visibleBranches,readableBranches,grants}=useAccessView(branchId,'users.read')
  const [tab,setTab]=useState<UserTab>('all'),[filters,setFilters]=useState<UserFilters>({...emptyUserFilters}),[sort,setSort]=useState<UserSort>('name'),[direction,setDirection]=useState<'asc'|'desc'>('asc'),[dialog,setDialog]=useState<UserDialog|null>(null),[createdId,setCreatedId]=useState<string>()
  const scope=visibleBranches.length?visibleAccessUsers(access,visibleBranches.map(branch=>branch.id)):[]
  const readable=readableBranches.filter(branch=>!filters.branch||branch.id===filters.branch),readableIds=readable.map(branch=>branch.id)
  const globalReadable=can('access.read','*')&&can('roles.read','*')&&can('users.read','*')
  const rows=scope.filter(user=>{
    const userGrants=userVisibleGrants(user.id,grants,readableIds),effective=userEffectiveState(access,user,readableIds)
    return(tab==='all'||user.active===(tab==='active'))&&[user.name,user.email,user.phone].join(' ').toLocaleLowerCase('id-ID').includes(filters.query.trim().toLocaleLowerCase('id-ID'))&&(!filters.role||userGrants.some(grant=>grant.active&&grant.roleId===filters.role))&&(!filters.branch||filters.withoutAccess||userGrants.some(grant=>grant.active))&&(!filters.withoutAccess||effective==='none'||effective==='inactive')
  }).sort((a,b)=>{const delta=sort==='status'?Number(b.active)-Number(a.active):a.name.localeCompare(b.name,'id-ID',{numeric:true});return(delta||a.name.localeCompare(b.name,'id-ID'))*(direction==='asc'?1:-1)})
  const creatable=visibleBranches.length>0&&userIdentityAllowed(access,undefined,'create',branchId)
  const assignable=(user:InternalUser)=>user.active&&readableBranches.some(branch=>can('access.assign',branch.id))
  const editable=(user:InternalUser)=>userIdentityAllowed(access,user.id,'update',branchId),archivable=(user:InternalUser)=>userIdentityAllowed(access,user.id,'archive',branchId)
  const openEdit=(user:InternalUser,isNew=false)=>setDialog({kind:'edit',user:structuredClone(user),isNew,revision:0})
  const columns=[{label:'Pengguna / kontak',width:'290px'},{label:'Status akun',width:'120px'},{label:'Role & cabang',width:'330px'},{label:'Akses efektif',width:'170px'},{label:'Tindakan',width:'145px'}]
  const created=scope.find(user=>user.id===createdId&&!grants.some(grant=>grant.userId===user.id&&grant.active&&access.roles.some(role=>role.id===grant.roleId&&role.active)))
  function renderRow(user:InternalUser){
    const userGrants=userVisibleGrants(user.id,grants,readableIds).filter(grant=>grant.active),effective=userEffectiveState(access,user,readableIds)
    return <tr key={user.id} data-user-id={user.id} data-selected={dialog&&(dialog.kind==='detail'||dialog.kind==='assign'?dialog.id:dialog.user.id)===user.id} onClick={()=>setDialog({kind:'detail',id:user.id})}>
      <td><button type="button" className="users-identity" aria-label={`Buka pengguna ${user.name}`} onClick={event=>{event.stopPropagation();setDialog({kind:'detail',id:user.id})}}><span className="users-avatar" aria-hidden="true">{userInitials(user)}</span><span><strong>{user.name}</strong><small>{user.email||user.phone||'Kontak belum diisi'}</small>{user.email&&user.phone&&<small>{user.phone}</small>}</span></button></td>
      <td><span className="users-state"><i data-active={user.active}/>{user.active?'Aktif':'Nonaktif'}</span></td>
      <td><div className="users-role-pairs">{userGrants.length?userGrants.slice(0,2).map(grant=>{const role=access.roles.find(role=>role.id===grant.roleId);return <div key={grant.id}><strong>{role?.name??'Role tidak tersedia'}</strong><small>{userGrantLabels(grant,readableIds,globalReadable).map(branchName).join(', ')}{!role?.active?', role nonaktif':''}</small></div>}):<span className="users-muted">{readableIds.length?'Belum ada penugasan aktif':'Rincian akses dibatasi'}</span>}{userGrants.length>2&&<button onClick={event=>{event.stopPropagation();setDialog({kind:'detail',id:user.id})}}>+{userGrants.length-2} penugasan lainnya</button>}</div></td>
      <td><span className={`users-access users-access-${effective}`}>{effective==='unknown'?'Tidak dapat ditampilkan':effective==='active'?'Memiliki akses':effective==='inactive'?'Akun nonaktif':'Belum ada akses'}</span>{effective!=='unknown'&&<small className="users-access-context">Dalam cakupan terlihat</small>}</td>
      <td onClick={event=>event.stopPropagation()}><div className="users-row-actions"><button className="users-detail-link" aria-label={`Detail ${user.name}`} onClick={()=>setDialog({kind:'detail',id:user.id})}>Detail<ArrowUpRight size={13}/></button><UserRowActions user={user} editable={editable(user)} archivable={archivable(user)} assignable={assignable(user)} onDetail={()=>setDialog({kind:'detail',id:user.id})} onEdit={()=>openEdit(user)} onStatus={()=>setDialog({kind:'status',user:structuredClone(user)})} onAssign={()=>setDialog({kind:'assign',id:user.id})}/></div></td>
    </tr>
  }
  return <>
    <WorkspacePageHeader title="Pengguna" subtitle="Kelola identitas staf, status akun, dan pasangan role–cabang." icon={Users}/>
    <div className="ws-project-viewbar"><div className="users-view-tabs" role="group" aria-label="Tampilan pengguna">{views.map(view=><button key={view.id} aria-label={view.label} aria-pressed={tab===view.id} onClick={()=>setTab(view.id)}>{view.label}<span aria-hidden="true">{scope.filter(user=>view.id==='all'||user.active===(view.id==='active')).length}</span></button>)}</div>{creatable&&<Action className="users-create" onClick={()=>openEdit({id:crypto.randomUUID(),name:'',email:'',phone:'',active:true},true)}><Plus size={15}/>Tambah pengguna</Action>}</div>
    {!visibleBranches.length?<NoRead/>:<>
      <UserControls filters={filters} onChange={setFilters} roles={access.roles.filter(role=>grants.some(grant=>grant.roleId===role.id))} branches={readableBranches.map(branch=>({id:branch.id,name:branchName(branch.id)}))} sort={sort} onSort={setSort} direction={direction} onDirection={setDirection} count={rows.length} canReadAccess={readableBranches.length>0}/>
      <div className="users-guide"><span>Kenali perbedaan <MatrixHelpTrigger help={help.status}>status akun</MatrixHelpTrigger>, <MatrixHelpTrigger help={help.assignment}>penugasan</MatrixHelpTrigger>, dan <MatrixHelpTrigger help={help.effective}>akses efektif</MatrixHelpTrigger>.</span>{!readableBranches.length&&<span>Identitas terlihat, rincian akses dibatasi</span>}</div>
      {created&&<div className="users-created-banner" role="status"><Check size={16}/><span><strong>{created.name}</strong> berhasil dibuat. Pilih role dan cabang agar pengguna memperoleh akses.</span>{assignable(created)&&<button onClick={()=>setDialog({kind:'assign',id:created.id})}>Berikan role<ArrowUpRight size={14}/></button>}<button aria-label="Tutup langkah pengguna baru" onClick={()=>setCreatedId(undefined)}><X size={14}/></button></div>}
      {rows.length?<GroupedWorkList label="Daftar pengguna internal" columns={columns} grouped={false} groups={[{id:'users',label:'Pengguna',color:'#a8acb6',items:rows}]} renderRow={renderRow}/>:<div className="users-empty"><Search size={25}/><h2>Tidak ada pengguna yang cocok</h2><p>Coba nama atau kontak lain, atau sesuaikan filter penugasan.</p><Action secondary onClick={()=>{setFilters({...emptyUserFilters});setTab('all')}}>Reset tampilan & filter</Action></div>}
      <footer className="users-footer"><span>{rows.length} dari {scope.length} pengguna</span><span>Role dan cabang mengikuti penugasan yang dapat dibaca</span></footer>
    </>}
    <ModalPresence>{dialog?.kind==='edit'?<UserIdentityDialog key={`${dialog.user.id}:${dialog.revision}`} user={dialog.user} isNew={dialog.isNew} branchId={branchId} run={run} onClose={()=>setDialog(null)} onSaved={user=>{if(dialog.isNew){setCreatedId(user.id);setTab('all');setFilters({...emptyUserFilters})}setDialog({kind:'detail',id:user.id})}} onReload={()=>{const latest=access.users.find(user=>user.id===dialog.user.id);if(latest)setDialog({...dialog,user:structuredClone(latest),revision:dialog.revision+1})}}/>:dialog?.kind==='detail'?<UserDetailDialog key={dialog.id} userId={dialog.id} branchId={branchId} run={run} onClose={()=>setDialog(null)} onEdit={user=>openEdit(user)} onStatus={user=>setDialog({kind:'status',user:structuredClone(user)})} onAssign={()=>setDialog({kind:'assign',id:dialog.id})}/>:dialog?.kind==='status'?<UserStatusDialog key={`status:${dialog.user.id}`} user={dialog.user} branchId={branchId} run={run} onClose={()=>setDialog(null)} onSaved={()=>setDialog({kind:'detail',id:dialog.user.id})}/>:dialog?.kind==='assign'?<AssignmentEditor key={`assign:${dialog.id}`} branchId={branchId} userId={dialog.id} run={run} compact onClose={()=>setDialog({kind:'detail',id:dialog.id})}/>:null}</ModalPresence>
  </>
}
