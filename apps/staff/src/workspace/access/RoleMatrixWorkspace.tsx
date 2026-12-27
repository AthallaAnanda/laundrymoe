import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Check, ChevronDown, Columns3, LockKeyhole, Plus, RotateCcw, Save, Search, ShieldCheck, X } from 'lucide-react'
import { can, saveRolePermissionChanges } from '@laundrymoe/domain/prototype'
import { moduleCatalog, permissionCatalog, permissionGroups, withRequiredPermissions } from '@laundrymoe/domain/access/catalog'
import type { AccessRole, ModuleDefinition, PermissionDefinition } from '@laundrymoe/domain/access/types'
import { Action, ModalPresence } from '@laundrymoe/ui/kit'
import WorkspacePageHeader from '../WorkspacePageHeader'
import WorkspacePopover from '../WorkspacePopover'
import WorkspaceDialog from '@laundrymoe/ui/WorkspaceDialog'
import { NoRead, useAccessView, type ViewProps } from './shared'
import { rolePermissionIds, roleUsage } from './roleView'
import { MatrixHelpTrigger, MatrixTooltipProvider } from './MatrixTooltip'
import { matrixDependents, matrixPermissionHelp, matrixPermissionLabel, samePermissions, type RolePermissionDraft } from './roleMatrix'
import RoleMetadataDialog from './RoleMetadataDialog'
import './role-matrix.css'

export default function RoleMatrixWorkspace(props:ViewProps){return <MatrixTooltipProvider><RoleMatrix {...props}/></MatrixTooltipProvider>}

function RoleMatrix({branchId,run}:ViewProps){
  const {access,visibleBranches,readableBranches,grants}=useAccessView(branchId,'roles.read')
  const [drafts,setDrafts]=useState<Record<string,RolePermissionDraft>>({}),[query,setQuery]=useState(''),[group,setGroup]=useState(''),[status,setStatus]=useState('active'),[hidden,setHidden]=useState<string[]>([]),[collapsed,setCollapsed]=useState<string[]>([])
  const [rolePicker,setRolePicker]=useState(false),[roleQuery,setRoleQuery]=useState(''),[editing,setEditing]=useState<{role:AccessRole;isNew:boolean}|null>(null),[review,setReview]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('')
  const pickerAnchor=useRef<HTMLButtonElement>(null),searchRef=useRef<HTMLInputElement>(null),scrollRef=useRef<HTMLDivElement>(null),newRoleRef=useRef<string>()
  const scope=visibleBranches.length?access.roles:[],editable=can('roles.update','*'),createAllowed=can('roles.create','*')&&visibleBranches.length>0
  const shown=scope.filter(role=>(status==='all'||role.active===(status==='active'))&&!hidden.includes(role.id))
  const changes=Object.values(drafts),stale=changes.filter(draft=>JSON.stringify(access.roles.find(role=>role.id===draft.expected.id))!==JSON.stringify(draft.expected))
  const blocked=changes.filter(draft=>draft.permissions.some(permission=>!can(permission,'*')))
  const normalized=query.trim().toLocaleLowerCase('id-ID')
  const modules=moduleCatalog.filter(module=>!group||module.group===group).map(module=>({module,permissions:module.permissions.filter(permission=>!normalized||[module.name,module.description,module.group,permission.label,permission.id,matrixPermissionLabel(permission,module)].join(' ').toLocaleLowerCase('id-ID').includes(normalized))})).filter(item=>item.permissions.length)
  const added=changes.reduce((sum,draft)=>sum+draft.permissions.filter(id=>!rolePermissionIds(draft.expected).includes(id)).length,0),removed=changes.reduce((sum,draft)=>sum+rolePermissionIds(draft.expected).filter(id=>!draft.permissions.includes(id)).length,0)
  useEffect(()=>{const key=(event:KeyboardEvent)=>{if(event.key==='/'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!(event.target instanceof HTMLElement&&event.target.closest('input,textarea,select,[contenteditable="true"]'))&&!document.querySelector('.ws-modal-layer,.ws-popover-layer')){event.preventDefault();searchRef.current?.focus()}};document.addEventListener('keydown',key);return()=>document.removeEventListener('keydown',key)},[])
  useEffect(()=>{if(!changes.length)return;const prevent=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue=''};window.addEventListener('beforeunload',prevent);return()=>window.removeEventListener('beforeunload',prevent)},[changes.length])
  useEffect(()=>{if(!newRoleRef.current)return;const element=scrollRef.current?.querySelector<HTMLElement>(`[data-role-column="${CSS.escape(newRoleRef.current)}"]`);if(element&&scrollRef.current){scrollRef.current.scrollLeft=element.offsetLeft-parseFloat(getComputedStyle(scrollRef.current).getPropertyValue('--matrix-label-width'))-20;newRoleRef.current=undefined}},[scope.length,hidden,status])
  const permissionsFor=(role:AccessRole)=>drafts[role.id]?.permissions??rolePermissionIds(role)
  function toggle(role:AccessRole,permission:PermissionDefinition,checked:boolean){
    const before=permissionsFor(role),dependent=matrixDependents(permission.id,before)
    if(!editable||!role.active||drafts[role.id]&&JSON.stringify(drafts[role.id].expected)!==JSON.stringify(role)||!withRequiredPermissions([permission.id]).every(id=>can(id,'*'))||!checked&&dependent.length)return
    const permissions=withRequiredPermissions(checked?[...before,permission.id]:before.filter(id=>id!==permission.id))
    setDrafts(current=>{const next={...current};if(samePermissions(permissions,role.permissions))delete next[role.id];else next[role.id]={expected:current[role.id]?.expected??structuredClone(role),permissions};return next})
    setError('');setMessage('')
  }
  function save(){
    run(()=>{
      try{saveRolePermissionChanges(changes);setDrafts({});setReview(false);setError('');setMessage('Semua perubahan permission tersimpan.')}catch(cause){setError(cause instanceof Error?cause.message:'Perubahan belum tersimpan.');throw cause}
    },'Perubahan permission role tersimpan.')
  }
  function discard(id?:string){setDrafts(current=>id?Object.fromEntries(Object.entries(current).filter(([key])=>key!==id)):{});setError('');setMessage(id?'Draft role dimuat ulang dari definisi terbaru.':'Perubahan dibatalkan.')}
  const openRole=(role:AccessRole,isNew=false)=>setEditing({role:structuredClone(role),isNew})
  function savedRole(id:string){setEditing(null);setHidden(current=>current.filter(value=>value!==id));setStatus('all');newRoleRef.current=id;setMessage('Role tersimpan. Atur permission langsung pada kolom role.');setError('')}
  function renderCell(role:AccessRole,permission:PermissionDefinition){
    const selected=permissionsFor(role),checked=selected.includes(permission.id),dependents=matrixDependents(permission.id,selected),draft=drafts[role.id],changed=checked!==rolePermissionIds(role).includes(permission.id)
    const staleRole=!!draft&&JSON.stringify(draft.expected)!==JSON.stringify(role),grantable=withRequiredPermissions([permission.id]).every(id=>can(id,'*'))
    const reason=!editable?'Akses baca saja. Mengubah permission memerlukan izin role global.':staleRole?'Definisi role berubah. Muat ulang draft role sebelum mengedit.':!role.active?'Role nonaktif. Aktifkan melalui detail role sebelum mengubah izin.':!grantable?'Anda tidak memiliki kewenangan global untuk memberikan izin ini.':checked&&dependents.length?`Izin ini diperlukan oleh: ${dependents.map(item=>matrixPermissionLabel(item)).join(', ')}. Lepaskan tindakan tersebut dahulu jika ingin menghapus izin ini.`:undefined
    const disabled=!!reason
    return <td key={role.id} data-role-cell={role.id} data-permission-cell={permission.id} data-changed={changed} data-inactive={!role.active}>
      <MatrixHelpTrigger cell focusable={disabled} className="matrix-checkbox-target" help={{title:`${matrixPermissionLabel(permission)} · ${role.name}`,description:reason??(checked?'Izin dipilih untuk role ini.':'Pilih untuk memberi izin pada role ini.'),details:changed?['Perubahan ini belum disimpan.']:[]}}>
        <input type="checkbox" aria-label={`${role.name}: ${permission.id}`} checked={checked} disabled={disabled} onChange={event=>toggle(role,permission,event.target.checked)}/>
        {disabled&&checked&&dependents.length>0&&editable&&role.active&&<LockKeyhole className="matrix-cell-lock" size={10} aria-hidden="true"/>}
      </MatrixHelpTrigger>
    </td>
  }
  return <>
    <WorkspacePageHeader title="Role & permission" subtitle="Bandingkan dan atur akses tiap role dalam satu tampilan." icon={ShieldCheck}/>
    {!visibleBranches.length?<NoRead/>:<>
      <div className="matrix-toolbar"><label className="matrix-search"><Search size={16}/><input ref={searchRef} aria-label="Cari permission" value={query} placeholder="Cari permission atau modul…" onChange={event=>setQuery(event.target.value)} onKeyDown={event=>{if(event.key==='Escape'){setQuery('');event.currentTarget.blur()}}}/>{query?<button aria-label="Hapus pencarian" onClick={()=>setQuery('')}><X size={14}/></button>:<kbd>/</kbd>}</label><select aria-label="Kelompok modul" value={group} onChange={event=>setGroup(event.target.value)}><option value="">Semua modul</option>{permissionGroups.map(group=><option key={group}>{group}</option>)}</select><div className="matrix-toolbar-right"><button className="matrix-secondary" onClick={()=>setCollapsed(collapsed.length?[]:moduleCatalog.map(module=>module.id))}>{collapsed.length?'Buka semua':'Lipat semua'}</button><button ref={pickerAnchor} className="matrix-secondary" aria-label="Pilih role ditampilkan" aria-haspopup="dialog" aria-expanded={rolePicker} onClick={()=>setRolePicker(!rolePicker)}><Columns3 size={15}/>Role <span>{shown.length}</span></button></div></div>
      <div className="matrix-guidance"><span>{editable?'Centang izin untuk mengubah akses.':'Akses baca saja.'} <span className="matrix-dotted-example">Teks bergaris titik</span> memiliki penjelasan.</span><span>{changes.length?`${changes.length} role diubah`:'Definisi role berlaku lintas cabang'}</span></div>
      {error&&<p className="matrix-error" role="alert">{error}</p>}
      {blocked.length>0&&<p className="matrix-error" role="alert">Ada draft role dengan izin di luar kewenangan global Anda. Batalkan draft role tersebut atau sesuaikan izinnya sebelum menyimpan.</p>}
      {stale.length>0&&<div className="matrix-stale" role="alert"><span>Definisi role berubah. Draft lain tetap disimpan.</span>{stale.map(draft=><button key={draft.expected.id} onClick={()=>discard(draft.expected.id)}>Muat ulang {draft.expected.name}</button>)}</div>}
      <div ref={scrollRef} className="permission-matrix-scroll" role="region" aria-label="Matriks role dan permission" tabIndex={0} style={{'--matrix-column-count':shown.length} as CSSProperties}>
        <table className="permission-matrix" aria-label="Matriks role dan permission"><colgroup><col className="matrix-name-col"/>{shown.map(role=><col className="matrix-role-col" key={role.id}/>)}{createAllowed&&<col className="matrix-add-col"/>}</colgroup>
          <thead><tr><th scope="col" className="matrix-corner">Permission <small>{modules.reduce((sum,item)=>sum+item.permissions.length,0)} izin</small></th>{shown.map(role=>{const usage=roleUsage(role.id,access,grants,readableBranches.length>0);return <th scope="col" key={role.id} data-role-column={role.id} data-draft={!!drafts[role.id]}><button className="matrix-role-heading" aria-label={`Detail role ${role.name}`} onClick={()=>openRole(role)}><strong>{role.name}</strong><ChevronDown size={13}/></button><span className="matrix-role-meta">{role.active?`${permissionsFor(role).length} izin`:'Nonaktif'}{drafts[role.id]&&<i aria-label="Belum disimpan"/>}</span><span className="sr-only">{usage?`${usage.users} pengguna aktif terlihat`:'Penggunaan tidak tersedia'}</span></th>})}{createAllowed&&<th className="matrix-add-heading"><button className="matrix-add-button" onClick={()=>openRole({id:crypto.randomUUID(),name:'',description:'',active:true,permissions:[]},true)}><Plus size={15}/>Buat role</button></th>}</tr></thead>
          {modules.map(({module,permissions})=><tbody key={module.id}>
            <tr className="matrix-module-heading"><th scope="row"><div><button className="matrix-collapse" aria-label={`${collapsed.includes(module.id)?'Buka':'Lipat'} modul ${module.name}`} aria-expanded={!collapsed.includes(module.id)} onClick={()=>setCollapsed(current=>current.includes(module.id)?current.filter(id=>id!==module.id):[...current,module.id])}><ChevronDown size={15}/></button><MatrixHelpTrigger help={{title:module.name,description:module.description,details:[`Kelompok: ${module.group}.`]}}>{module.name}</MatrixHelpTrigger></div></th>{shown.map(role=><td key={role.id}/>)}{createAllowed&&<td/>}</tr>
            {(!collapsed.includes(module.id)||!!normalized)&&permissions.map(permission=><tr className="matrix-permission-row" key={permission.id} data-matrix-permission={permission.id}><th scope="row"><MatrixHelpTrigger help={matrixPermissionHelp(permission,module)}>{matrixPermissionLabel(permission,module)}</MatrixHelpTrigger>{permission.global&&<span className="matrix-global-marker" aria-label="Izin global">Global</span>}</th>{shown.map(role=>renderCell(role,permission))}{createAllowed&&<td className="matrix-empty-cell"/>}</tr>)}
          </tbody>)}
        </table>
        {!modules.length&&<div className="matrix-empty"><Search size={25}/><h3>Permission tidak ditemukan</h3><p>Coba kata lain atau tampilkan semua modul.</p><button onClick={()=>{setQuery('');setGroup('')}}>Reset pencarian & modul</button></div>}
        {!shown.length&&<div className="matrix-empty"><Columns3 size={25}/><h3>Belum ada role ditampilkan</h3><button onClick={()=>{setHidden([]);setStatus('all')}}>Tampilkan semua role</button></div>}
      </div>
      <footer className="matrix-savebar"><div aria-live="polite">{changes.length?<><strong>{changes.length} role belum disimpan</strong><small>+{added} izin · −{removed} izin</small></>:<><strong>{message||`${shown.length} role · ${moduleCatalog.length} modul`}</strong><small>Pengguna dan cabang diatur melalui Penugasan akses.</small></>}</div>{changes.length>0&&<div className="matrix-save-actions"><button className="matrix-secondary" onClick={()=>discard()}><RotateCcw size={14}/>Batal</button><button className="matrix-secondary" onClick={()=>setReview(true)}>Lihat perubahan</button><button className="matrix-primary" disabled={!editable||stale.length>0||blocked.length>0} onClick={save}><Save size={15}/>Simpan perubahan</button></div>}</footer>
      <WorkspacePopover open={rolePicker} onClose={()=>setRolePicker(false)} anchor={pickerAnchor} title="Role yang ditampilkan" width={340} dismissOnScroll={false}><div className="ws-popover-header"><h2>Role yang ditampilkan</h2><button className="ws-popover-link" onClick={()=>{setHidden([]);setStatus('all')}}>Semua</button></div><div className="matrix-picker-fields"><select aria-label="Status role ditampilkan" value={status} onChange={event=>setStatus(event.target.value)}><option value="active">Role aktif</option><option value="all">Semua status</option><option value="inactive">Role nonaktif</option></select><input aria-label="Cari role ditampilkan" placeholder="Cari nama role" value={roleQuery} onChange={event=>setRoleQuery(event.target.value)}/></div><div className="matrix-role-options">{scope.filter(role=>role.name.toLocaleLowerCase('id-ID').includes(roleQuery.toLocaleLowerCase('id-ID'))).map(role=><label key={role.id}><input type="checkbox" checked={!hidden.includes(role.id)} onChange={event=>setHidden(current=>event.target.checked?current.filter(id=>id!==role.id):[...current,role.id])}/><span>{role.name}<small>{role.active?'Aktif':'Nonaktif'}{drafts[role.id]?' · Draft perubahan':''}</small></span></label>)}</div><footer className="ws-filter-footer"><span>{shown.length} role ditampilkan</span><button className="ws-popover-primary" onClick={()=>setRolePicker(false)}>Selesai</button></footer></WorkspacePopover>
      <ModalPresence>{editing&&<RoleMetadataDialog key={editing.role.id} {...editing} latest={access.roles.find(role=>role.id===editing.role.id)} run={run} onClose={()=>setEditing(null)} onSaved={savedRole} usage={roleUsage(editing.role.id,access,grants,readableBranches.length>0)?.users} onDuplicate={role=>openRole({...role,id:crypto.randomUUID(),name:`${role.name} (salinan)`,template:undefined,active:true,permissions:[...permissionsFor(role)]},true)}/>}</ModalPresence>
      <ModalPresence>{review&&<MatrixChangeReview drafts={changes} stale={stale.length>0} blocked={blocked.length>0||!editable} error={error} onClose={()=>setReview(false)} onSave={save}/>}</ModalPresence>
    </>}
  </>
}

function MatrixChangeReview({drafts,stale,blocked,error,onClose,onSave,open=true}:{drafts:RolePermissionDraft[];stale:boolean;blocked:boolean;error:string;onClose:()=>void;onSave:()=>void;open?:boolean}){
  return <WorkspaceDialog open={open} title="Perubahan permission" onClose={onClose} footer={<><Action secondary onClick={onClose}>Kembali ke matriks</Action><Action disabled={stale||blocked||!drafts.length} onClick={onSave}>Simpan perubahan</Action></>}><div className="matrix-review"><p>Perubahan berlaku pada semua penugasan aktif role, sesuai cakupan cabangnya.</p>{error&&<p className="matrix-form-error" role="alert">{error}</p>}{stale&&<p className="matrix-form-error">Ada definisi role yang berubah. Muat ulang draft role tersebut pada matriks.</p>}{blocked&&<p className="matrix-form-error">Perubahan memerlukan kewenangan global atas seluruh izin role.</p>}{drafts.map(draft=><section key={draft.expected.id}><h3>{draft.expected.name}</h3>{(['added','removed'] as const).map(kind=>{const before=rolePermissionIds(draft.expected),ids=kind==='added'?draft.permissions.filter(id=>!before.includes(id)):before.filter(id=>!draft.permissions.includes(id));return <Fragment key={kind}><h4>{kind==='added'?'Ditambahkan':'Dihapus'} <span>{ids.length}</span></h4>{ids.length?<ul>{ids.map(id=><li key={id}>{matrixPermissionLabel(permissionCatalog.find(permission=>permission.id===id)!)}<small>{moduleCatalog.find(module=>module.permissions.some(permission=>permission.id===id))?.name}</small></li>)}</ul>:<p>Tidak ada {kind==='added'?'penambahan':'penghapusan'} izin.</p>}</Fragment>})}</section>)}</div></WorkspaceDialog>
}
