import { useState } from 'react'
import { ArrowUpRight, KeyRound, Plus, Search, ShieldCheck } from 'lucide-react'
import { can } from '@laundrymoe/domain/prototype'
import type { RoleAssignment } from '@laundrymoe/domain/access/types'
import { Action, ModalPresence } from '@laundrymoe/ui/kit'
import WorkspacePageHeader from '../WorkspacePageHeader'
import TableDetail, { TableCell, TableStatus } from '../TableDetail'
import { compareWorkValues, GroupedWorkList } from '../WorkSurface'
import { MatrixHelpTrigger, MatrixTooltipProvider } from './MatrixTooltip'
import { AssignmentEditor } from './AssignmentEditor'
import { AssignmentDetail, AssignmentRevoke } from './AssignmentDialogs'
import AssignmentControls, { emptyGrantFilters, type GrantFilters, type GrantSort } from './AssignmentControls'
import { assignmentPhase, assignmentReason, assignmentStamp, assignmentStates } from './assignmentView'
import { branchName, grantEditable, NoRead, roleName, useAccessView, type ViewProps } from './shared'
import { userGrantLabels, userInitials } from './userView'
import './assignments.css'

type Tab='all'|'effective'|'ineffective'|'revoked'
type Dialog={kind:'edit';grant?:RoleAssignment;token:string}|{kind:'detail';id:string}|{kind:'revoke';grant:RoleAssignment}
const tabs=[{id:'all',label:'Semua'},{id:'effective',label:'Efektif'},{id:'ineffective',label:'Tidak efektif'},{id:'revoked',label:'Dicabut'}] as const
export function AssignmentsView(props:ViewProps){return <MatrixTooltipProvider><AssignmentsWorkspace {...props}/></MatrixTooltipProvider>}
function AssignmentsWorkspace({branchId,run}:ViewProps){
  const {access,readableBranches,grants}=useAccessView(branchId,'access.read')
  const [tab,setTab]=useState<Tab>('all'),[filters,setFilters]=useState<GrantFilters>({...emptyGrantFilters}),[sort,setSort]=useState<GrantSort>('updated'),[direction,setDirection]=useState<'asc'|'desc'>('desc'),[dialog,setDialog]=useState<Dialog|null>(null)
  const branchIds=readableBranches.map(branch=>branch.id),globalReadable=can('access.read','*')&&can('users.read','*')&&can('roles.read','*')
  const canAssign=readableBranches.some(branch=>can('access.assign',branch.id)),selected=dialog?.kind==='detail'?grants.find(grant=>grant.id===dialog.id):undefined
  const rows=grants.filter(grant=>{
    const user=access.users.find(user=>user.id===grant.userId),query=filters.query.trim().toLocaleLowerCase('id-ID'),phase=assignmentPhase(access,grant,branchIds)
    const text=[user?.name,user?.email,user?.phone,roleName(access,grant.roleId),...userGrantLabels(grant,branchIds,globalReadable).map(branchName)].join(' ').toLocaleLowerCase('id-ID')
    return(tab==='all'||phase===tab)&&(!query||text.includes(query))&&(!filters.user||grant.userId===filters.user)&&(!filters.role||grant.roleId===filters.role)&&(!filters.branch||grant.branchIds.includes('*')||grant.branchIds.includes(filters.branch))
  }).sort((a,b)=>{const value=(grant:RoleAssignment)=>sort==='user'?access.users.find(user=>user.id===grant.userId)?.name:sort==='role'?roleName(access,grant.roleId):Number.isFinite(Date.parse(grant.updatedAt))?grant.updatedAt:undefined;return compareWorkValues(value(a),value(b),direction)})
  const columns=[{label:'Pengguna',width:'230px'},{label:'Role',width:'175px'},{label:'Cabang penugasan',width:'235px'},{label:'Status akses',width:'170px'},{label:'Diperbarui',width:'155px'},{label:'Tindakan',width:'165px'}]
  function edit(grant?:RoleAssignment){setDialog({kind:'edit',grant:grant?structuredClone(grant):undefined,token:crypto.randomUUID()})}
  function renderRow(grant:RoleAssignment){
    const user=access.users.find(user=>user.id===grant.userId),role=access.roles.find(role=>role.id===grant.roleId),phase=assignmentPhase(access,grant,branchIds),status=assignmentStates.find(status=>status.id===phase)!,editable=grant.active&&grantEditable(grant,access)
    return <tr key={grant.id} data-assignment-id={grant.id} data-assignment-phase={phase} data-selected={dialog?.kind==='detail'&&dialog.id===grant.id} onClick={()=>setDialog({kind:'detail',id:grant.id})}>
      <td><button className="grant-user-identity" aria-label={`Detail penugasan ${grant.id}`} onClick={event=>{event.stopPropagation();setDialog({kind:'detail',id:grant.id})}}><span className="grant-user-avatar">{user?userInitials(user):'?'}</span><span><strong>{user?.name??'Pengguna tidak tersedia'}</strong><small>{user?.email||user?.phone||'Kontak belum diisi'}</small></span></button></td>
      <td><span className="grant-cell-stack"><strong className="grant-role-name">{roleName(access,grant.roleId)}</strong><small>{role?`${role.permissions.length} permission`:'Definisi belum tersedia'}</small></span></td>
      <td><span className="grant-scope-list">{userGrantLabels(grant,branchIds,globalReadable).map(id=><span key={id}>{branchName(id)}</span>)}</span></td>
      <td><TableCell detail={phase==='ineffective'&&<TableDetail title="Penyebab akses tidak efektif" label={grant.id} notes={[assignmentReason(access,grant)]}/>}><TableStatus tone={phase==='effective'?'green':phase==='ineffective'?'amber':'neutral'}>{status.label}</TableStatus></TableCell></td>
      <td><time className="grant-date" dateTime={Number.isFinite(Date.parse(grant.updatedAt))?grant.updatedAt:undefined}>{assignmentStamp(grant.updatedAt)}</time></td>
      <td onClick={event=>event.stopPropagation()}><div className="grant-row-actions"><button className="grant-inline-action" onClick={()=>setDialog({kind:'detail',id:grant.id})}>Detail<ArrowUpRight size={13}/></button>{editable&&<button className="grant-row-edit" aria-label={`Ubah penugasan ${grant.id}`} onClick={()=>edit(grant)}>Ubah</button>}</div></td>
    </tr>
  }
  return <>
    <WorkspacePageHeader title="Penugasan akses" subtitle="Hubungkan pengguna, role, dan cabang secara jelas." icon={KeyRound}/>
    <div className="ws-project-viewbar"><div className="grant-view-tabs" role="group" aria-label="Tampilan penugasan akses">{tabs.map(item=><button key={item.id} aria-label={item.label} aria-pressed={tab===item.id} onClick={()=>setTab(item.id)}>{item.label}<span aria-hidden="true">{grants.filter(grant=>item.id==='all'||assignmentPhase(access,grant,branchIds)===item.id).length}</span></button>)}</div>{canAssign&&<Action className="grant-create" onClick={()=>edit()}><Plus size={15}/>Berikan role</Action>}</div>
    {!readableBranches.length?<NoRead/>:<>
      <AssignmentControls filters={filters} onChange={setFilters} users={access.users.filter(user=>grants.some(grant=>grant.userId===user.id))} roles={access.roles.filter(role=>grants.some(grant=>grant.roleId===role.id))} branches={readableBranches.map(branch=>({id:branch.id,name:branchName(branch.id)}))} count={rows.length} sort={sort} onSort={setSort} direction={direction} onDirection={setDirection}/>
      <div className="grant-guide"><ShieldCheck size={14}/><span>Satu penugasan = satu pengguna + satu role + <MatrixHelpTrigger help={{title:'Cakupan cabang',description:'Permission role berlaku hanya pada cabang penugasan tersebut. Role lain pada cabang berbeda tidak saling memperluas cakupan.',details:['Semua cabang pada pemilih workspace adalah filter tampilan. Penugasan global memerlukan pilihan dan kewenangan global yang eksplisit.']}}>cakupan cabang</MatrixHelpTrigger>.</span><MatrixHelpTrigger help={{title:'Status penugasan',description:'Efektif berarti penugasan ini memberikan izin pada cakupan yang terlihat. Tidak efektif berarti grant masih aktif tetapi akun/role nonaktif atau tidak memiliki permission yang berlaku. Dicabut berarti riwayat disimpan tanpa memberikan akses.'}}>Arti status</MatrixHelpTrigger></div>
      {rows.length?<GroupedWorkList label="Daftar penugasan akses" columns={columns} grouped={false} groups={[{id:'assignments',label:'Penugasan',color:'#909bab',items:rows}]} renderRow={renderRow}/>:<div className="grant-empty"><Search size={26}/><h2>Tidak ada penugasan yang cocok</h2><p>Sesuaikan pengguna, role, cabang, atau tampilan status.</p><Action secondary onClick={()=>{setFilters({...emptyGrantFilters});setTab('all')}}>Reset tampilan & filter</Action></div>}
      <footer className="grant-footer"><span>{rows.length} dari {grants.length} penugasan terlihat</span><span>Penugasan yang dicabut tetap menjadi riwayat</span></footer>
    </>}
    <ModalPresence>{dialog?.kind==='edit'?<AssignmentEditor key={dialog.token} grant={dialog.grant} branchId={branchId} run={run} onClose={()=>setDialog(null)} onSaved={id=>{setTab('all');setFilters({...emptyGrantFilters});setDialog({kind:'detail',id})}}/>:dialog?.kind==='detail'&&selected?<AssignmentDetail key={selected.id} grant={selected} branchId={branchId} run={run} onClose={()=>setDialog(null)} onEdit={()=>edit(selected)} onRevoke={()=>setDialog({kind:'revoke',grant:structuredClone(selected)})}/>:dialog?.kind==='revoke'?<AssignmentRevoke key={dialog.grant.id} grant={dialog.grant} branchId={branchId} run={run} onClose={()=>setDialog(null)} onSaved={()=>{setTab('revoked');setFilters({...emptyGrantFilters});setDialog({kind:'detail',id:dialog.grant.id})}}/>:null}</ModalPresence>
  </>
}
