import { Database } from 'lucide-react'
import { can, loadCaseDemoData, usePrototype } from '@laundrymoe/domain/prototype'
import { caseDemoGeneralKey, caseDemoKey, type CaseDemoKind } from '@laundrymoe/domain/demoCases'
import type { Run } from './Workspace'

export default function CaseDemoButton({kind,branchId,run}:{kind:CaseDemoKind;branchId:string;run:Run}){
  const loaded=usePrototype(state=>!!state.caseDemoLoads?.includes(caseDemoKey(kind,branchId))&&(kind!=='support'||!can('support.update','*')||!!state.caseDemoLoads.includes(caseDemoGeneralKey)||!!state.supportRequests?.some(request=>request.id==='demo-report-general')))
  if(loaded||branchId==='all'||!can(kind==='support'?'support.update':'claims.investigate',branchId))return null
  return <button type="button" className="ws-filter-button case-demo-button" aria-label="Muat data demo" title="Tambahkan contoh khusus tanpa menimpa data yang sudah ada." onClick={()=>run(()=>loadCaseDemoData(kind,branchId),'Data demo ditambahkan. Coba berbagai tab status dan buka detail untuk testing.')}><Database size={14}/>Muat data demo</button>
}
