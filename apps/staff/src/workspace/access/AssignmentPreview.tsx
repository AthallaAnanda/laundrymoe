import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import type { AccessState } from '@laundrymoe/domain/access/types'
import { effectivePermissions } from '@laundrymoe/domain/access/rbac'
import { Field, inputClass } from '@laundrymoe/ui/kit'
import { branchName, EffectivePermissions } from './shared'

export default function AssignmentPreview({before,after,userId,branchIds,title='Pratinjau akses setelah disimpan'}:{before:AccessState;after:AccessState;userId:string;branchIds:string[];title?:string}){
  const [selected,setSelected]=useState('')
  const current=branchIds.includes(selected)?selected:branchIds[0]??''
  if(!userId||!branchIds.length)return null
  return <section className="grant-preview" aria-label={title}><div className="grant-section-heading"><h4>{title}</h4><span>Belum diterapkan</span></div><p>Perhitungan menggabungkan seluruh penugasan aktif pengguna. Akses dari penugasan lain tetap diperhitungkan.</p><div className="grant-preview-counts">{branchIds.map(id=>{const from=effectivePermissions(before,userId,id).length,to=effectivePermissions(after,userId,id).length;return <div key={id} data-preview-branch={id}><span>{branchName(id)}</span><span><strong>{from}</strong><ArrowRight size={14}/><strong data-changed={from!==to}>{to}</strong><small>izin</small></span></div>})}</div><details className="grant-expandable"><summary>Rincian izin setelah perubahan</summary><div className="access-management grant-permission-detail"><Field label="Cabang pratinjau"><select className={inputClass} value={current} onChange={event=>setSelected(event.target.value)}>{branchIds.map(id=><option key={id} value={id}>{branchName(id)}</option>)}</select></Field><EffectivePermissions access={after} userId={userId} branchId={current} compact/></div></details></section>
}
