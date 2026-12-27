import { useState } from 'react'
import { Copy, ShieldCheck } from 'lucide-react'
import { can, saveAccessRole } from '@laundrymoe/domain/prototype'
import type { AccessRole } from '@laundrymoe/domain/access/types'
import { Action, Field, inputClass } from '@laundrymoe/ui/kit'
import WorkspaceDialog from '@laundrymoe/ui/WorkspaceDialog'
import { useCommand, type ViewProps } from './shared'

export default function RoleMetadataDialog({role,isNew,latest,onClose,onSaved,onDuplicate,usage,run,open=true}:{role:AccessRole;isNew:boolean;latest?:AccessRole;onClose:()=>void;onSaved:(id:string)=>void;onDuplicate?:(role:AccessRole)=>void;usage?:number;run:ViewProps['run'];open?:boolean}){
  const [name,setName]=useState(role.name),[description,setDescription]=useState(role.description),[statusConfirm,setStatusConfirm]=useState(false)
  const command=useCommand(run),allowed=can(isNew?'roles.create':'roles.update','*'),stale=!isNew&&JSON.stringify(latest)!==JSON.stringify(role)
  const valid=!!name.trim()&&name.trim().length<=100&&description.trim().length<=500&&!stale&&(isNew||name.trim()!==role.name||description.trim()!==role.description)
  const unheld=role.permissions.some(permission=>!can(permission,'*'))
  function save(){command.execute(()=>{if(stale)throw new Error('Role telah berubah. Tutup dan buka kembali detail terbaru.');saveAccessRole({...role,name:name.trim(),description:description.trim()});onSaved(role.id)})}
  return <WorkspaceDialog open={open} title={isNew?'Buat role':`Detail role · ${role.name}`} onClose={onClose} footer={<><Action secondary onClick={onClose}>{allowed?'Batal':'Tutup'}</Action>{allowed&&<Action disabled={!valid||unheld||command.busy} onClick={save}>{isNew?'Buat role':'Simpan detail'}</Action>}</>}>
    <div className="matrix-role-form"><div className="matrix-role-intro"><ShieldCheck size={23}/><div><h3>{isNew?'Role baru untuk tim Anda':role.name}</h3><p>{isNew?'Beri nama role, lalu pilih izinnya langsung pada matriks.':'Nama dan deskripsi role. Pengaturan izin tersedia langsung pada matriks.'}</p></div></div>
      {stale&&<p className="matrix-form-error" role="alert">Role telah berubah. Tutup dan buka kembali untuk memakai definisi terbaru.</p>}
      {command.error&&<p className="matrix-form-error" role="alert">{command.error}</p>}
      {unheld&&allowed&&<p className="matrix-form-error" role="alert">Role ini berisi izin di luar kewenangan global Anda. Detail tidak dapat disimpan.</p>}
      <Field label="Nama role"><input autoFocus className={inputClass} required maxLength={100} placeholder="Contoh: Koordinator cabang" value={name} disabled={!allowed||stale} onChange={event=>setName(event.target.value)}/></Field>
      <Field label="Deskripsi (opsional)"><textarea className={inputClass} rows={3} maxLength={500} placeholder="Jelaskan tugas dan tanggung jawab role ini" value={description} disabled={!allowed||stale} onChange={event=>setDescription(event.target.value)}/></Field>
      {isNew&&role.permissions.length>0&&<p className="matrix-form-note">Salinan dengan {role.permissions.length} izin. Anda dapat menyesuaikannya pada matriks setelah role dibuat.</p>}
      {!isNew&&<><dl className="matrix-role-properties"><dt>Jenis</dt><dd>{role.template?'Template':'Kustom'}</dd><dt>Status</dt><dd>{role.active?'Aktif':'Nonaktif'}</dd><dt>Pengguna aktif terlihat</dt><dd>{usage===undefined?'Tidak ada akses penugasan':usage}</dd></dl>
        <div className="matrix-role-secondary">{onDuplicate&&can('roles.create','*')&&<Action secondary onClick={()=>onDuplicate(role)}><Copy size={14}/>Duplikasi role</Action>}{can('roles.archive','*')&&<Action secondary disabled={stale||unheld} onClick={()=>setStatusConfirm(!statusConfirm)}>{role.active?'Nonaktifkan role':'Aktifkan role'}</Action>}</div>
        {statusConfirm&&<section className="matrix-status-confirm"><h4>{role.active?'Nonaktifkan':'Aktifkan'} {role.name}?</h4><p>{role.active?'Role nonaktif tidak memberikan akses efektif.':'Akses akan mengikuti kembali penugasan yang aktif.'} Penugasan dan riwayat tetap disimpan. Perubahan nama/deskripsi yang belum disimpan tidak ikut diterapkan.</p><div><Action secondary onClick={()=>setStatusConfirm(false)}>Kembali</Action><Action disabled={stale||unheld||command.busy} onClick={()=>command.execute(()=>{if(!latest||stale)throw new Error('Role telah berubah.');saveAccessRole({...latest,active:!latest.active});onSaved(role.id)})}>Konfirmasi status role</Action></div></section>}
      </>}
    </div>
  </WorkspaceDialog>
}
