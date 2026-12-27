import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { Activity, ArrowRight, Bell, Bike, CalendarDays, ClipboardList, Columns3, Database, FileText, FileClock, Layers, LifeBuoy, Package, PanelLeftOpen, Settings2, ShieldCheck, ShoppingBag, Store, Truck, Users, Wallet, X } from 'lucide-react'
import BrandLogo from '@laundrymoe/ui/components/BrandLogo'
import { branches } from '@laundrymoe/domain/store'
import { canForUser, getAccessibleBranches, setStaffContext, usePrototype, type Role } from '@laundrymoe/domain/prototype'
import { getOrderContainers } from '@laundrymoe/domain/operations'
import { Card, Empty, ModalPresence } from '@laundrymoe/ui/kit'
import OrdersPanel from './OrdersPanel'
import OperationsBoard, { orderAttention } from './OperationsBoard'
import OrderWorkspaceDetail from './OrderWorkspaceDetail'
import { SlotsPanel } from './Scheduling'
import RouteWorkspace from './RouteWorkspace'
import { CourierPanel, OperatorPanel } from './Production'
import { ClaimsPanel, ReconciliationPanel } from './Finance'
import SupportRequestsPanel from './SupportRequests'
import { MasterPanel, OwnerPanel, SystemPanel } from './Management'
import AccessManagement from './AccessManagement'
import { eligibleOwners, inScope } from './accessPolicy'
import WorkspaceDashboard from './WorkspaceDashboard'
import WorkspaceSidebar from './WorkspaceSidebar'
import SidebarNavigation from './SidebarNavigation'
import WorkspaceSearch from './WorkspaceSearch'
import IntakeWorkspace from './IntakeWorkspace'
import './workspace.css'
import './asana-fidelity.css'
import './sidebar.css'
import './internal-theme.css'

type Entry={id:string;label:string;icon:typeof Package;permissions:string[];group:string}
const navigation:Entry[]=[
  {id:'pipeline',label:'Perjalanan pesanan',icon:Columns3,permissions:['orders.read'],group:'PEKERJAAN'},
  {id:'orders',label:'Semua pesanan',icon:ShoppingBag,permissions:['orders.read'],group:'PEKERJAAN'},
  {id:'intake',label:'Penerimaan & inspeksi',icon:ClipboardList,permissions:['intake.read','inspection.read'],group:'PEKERJAAN'},
  {id:'jobs',label:'Produksi & QC',icon:Layers,permissions:['production.read','qc.read','packing.read'],group:'PEKERJAAN'},
  {id:'slots',label:'Jadwal & kapasitas',icon:CalendarDays,permissions:['scheduling.read'],group:'JEMPUT & ANTAR'},
  {id:'batches',label:'Rute & pengantaran',icon:Truck,permissions:['dispatch.read','scheduling.read'],group:'JEMPUT & ANTAR'},
  {id:'reconciliation',label:'Pembayaran & rekonsiliasi',icon:Wallet,permissions:['invoices.read','payments.read','reconciliation.read'],group:'LAYANAN & KEUANGAN'},
  {id:'support',label:'Bantuan & laporan',icon:LifeBuoy,permissions:['support.read'],group:'LAYANAN & KEUANGAN'},
  {id:'claims',label:'Klaim & refund',icon:ShieldCheck,permissions:['claims.read'],group:'LAYANAN & KEUANGAN'},
  {id:'users',label:'Pengguna',icon:Users,permissions:['users.read'],group:'PENGGUNA & AKSES'},
  {id:'roles',label:'Role & permission',icon:ShieldCheck,permissions:['roles.read'],group:'PENGGUNA & AKSES'},
  {id:'assignments',label:'Penugasan akses',icon:Store,permissions:['access.read'],group:'PENGGUNA & AKSES'},
  {id:'effective',label:'Izin efektif',icon:Settings2,permissions:['access.read'],group:'PENGGUNA & AKSES'},
  {id:'branches',label:'Cabang & cakupan',icon:Store,permissions:['branches.read'],group:'PENGATURAN'},
  {id:'catalog',label:'Data induk',icon:Database,permissions:['services.read','pricing.read','fleet.read','templates.read'],group:'PENGATURAN'},
  {id:'policies',label:'Kebijakan',icon:Settings2,permissions:['policies.read'],group:'PENGATURAN'},
  {id:'reports',label:'Laporan',icon:FileText,permissions:['reports.read'],group:'LAPORAN & SISTEM'},
  {id:'audit',label:'Audit aktivitas',icon:FileClock,permissions:['audit.read'],group:'LAPORAN & SISTEM'},
  {id:'monitoring',label:'Monitoring',icon:Activity,permissions:['monitoring.read'],group:'LAPORAN & SISTEM'},
  {id:'incidents',label:'Insiden',icon:LifeBuoy,permissions:['incidents.read'],group:'LAPORAN & SISTEM'},
  {id:'recovery',label:'Pemulihan',icon:ShieldCheck,permissions:['readiness.read'],group:'LAPORAN & SISTEM'},
  {id:'release',label:'Rilis & UAT',icon:ClipboardList,permissions:['readiness.read'],group:'LAPORAN & SISTEM'},
]
export default function Workspace({ role, userId, branchId, onBranch, onCustomer }: {role:Exclude<Role,'customer'>;userId:string;branchId:string;onBranch:(id:string)=>void;onCustomer:()=>void}) {
  const state=usePrototype(s=>s)
  const account=state.access.users.find(u=>u.id===userId)
  const allowedBranches=getAccessibleBranches(userId)
  const [page,setPage]=useState(()=>{const requested=new URLSearchParams(location.search).get('workspacePage');return requested==='staff'?'users':requested==='receive'||requested==='intake'?'intake':'dashboard'})
  const [mode,setMode]=useState<'workspace'|'field'>(()=>{
    const hasField=allowedBranches.some(id=>canForUser(userId,'visits.read',id))
    const hasWorkspace=navigation.some(entry=>allowedBranches.some(id=>entry.permissions.some(permission=>canForUser(userId,permission,id))))
    return hasField&&!hasWorkspace?'field':'workspace'
  })
  const [selected,setSelected]=useState<string|null>(null)
  const [highlight,setHighlight]=useState<string>()
  const [mobileMenu,setMobileMenu]=useState(false)
  const [desktopSidebar,setDesktopSidebar]=useState(()=>window.matchMedia('(min-width:1024px)').matches)
  const [sidebarCollapsed,setSidebarCollapsed]=useState(false)
  const closeSidebar=useCallback(()=>{if(desktopSidebar)setSidebarCollapsed(true);else setMobileMenu(false)},[desktopSidebar])
  useEffect(()=>{
    const media=window.matchMedia('(min-width:1024px)')
    const changed=()=>{setDesktopSidebar(media.matches);setMobileMenu(false)}
    media.addEventListener('change',changed)
    return()=>media.removeEventListener('change',changed)
  },[])
  const [notice,setNotice]=useState('')
  const [noticeError,setNoticeError]=useState(false)
  const [queue,setQueue]=useState<'all'|'mine'|'attention'>('all')
  const [searchOpen,setSearchOpen]=useState(false)
  useLayoutEffect(()=>{setStaffContext({staffId:userId,branchId});return()=>setStaffContext(undefined)},[userId,branchId])
  useEffect(()=>{if(branchId!=='all'&&!allowedBranches.includes(branchId)&&allowedBranches.length)onBranch(allowedBranches[0])},[branchId,allowedBranches.join(','),onBranch])
  const permitted=(permission:string)=>branchId==='all'?allowedBranches.some(id=>canForUser(userId,permission,id)):canForUser(userId,permission,branchId)
  const menus=navigation.filter(entry=>entry.permissions.some(permitted))
  const fieldAllowed=branchId!=='all'&&permitted('visits.read')
  const field=mode==='field'&&fieldAllowed
  const currentPage=field?(page==='account'?'account':'today'):page==='dashboard'||menus.some(m=>m.id===page)?page:'dashboard'
  const scope=state.orders.filter(o=>inScope(branchId,o.branchId)&&canForUser(userId,'orders.read',o.branchId??''))
  const active=scope.filter(o=>o.stage<9&&!o.cancelled&&!o.rejectedPrice)
  const attention=active.filter(o=>orderAttention(o)||!eligibleOwners(state,o).length)
  const navigate=(id:string)=>{setPage(id==='receive'?'intake':id);setSelected(null);setHighlight(undefined);setMobileMenu(false)}
  const openOrder=(id:string)=>{if(scope.some(o=>o.id===id)){setSelected(id);setHighlight(undefined)}}
  const run:Run=(fn,success='Perubahan tersimpan di prototype.')=>{try{fn();setNoticeError(false);setNotice(success);window.dispatchEvent(new CustomEvent('workspace-result',{detail:{error:''}}))}catch(e){const error=e instanceof Error?e.message:'Perubahan gagal.';setNoticeError(true);setNotice(error);window.dispatchEvent(new CustomEvent('workspace-result',{detail:{error}}))}}
  useEffect(()=>{
    const params=new URLSearchParams(location.search),id=params.get('workspaceOrder')
    if(!id)return
    const order=state.orders.find(o=>o.id===id),container=params.get('container')
    if(!order||!inScope(branchId,order.branchId)||!canForUser(userId,'orders.read',order.branchId??'')){setNoticeError(true);setNotice('Pesanan label berada di luar akses cabang Anda. Pilih cabang yang diizinkan dan buka ulang label.');return}
    if(container&&![...getOrderContainers(order,'bag'),...getOrderContainers(order,'package')].some(c=>c.id===container)){setNoticeError(true);setNotice('Identitas kantong/paket tidak ditemukan pada pesanan.');return}
    setSelected(id);setPage('pipeline');setMode('workspace');setHighlight(container??undefined)
    params.delete('workspaceOrder');params.delete('container');history.replaceState(null,'',`${location.pathname}${params.size?`?${params}`:''}${location.hash}`)
  },[userId,branchId,state.orders,state.access])
  useEffect(()=>{if(selected&&!scope.some(o=>o.id===selected))setSelected(null)},[selected,scope.map(o=>o.id).join(',')])
  useLayoutEffect(()=>{document.documentElement.dataset.workspaceMode=field?'field':'internal';return()=>{delete document.documentElement.dataset.workspaceMode}},[field])
  useEffect(()=>{
    const open=()=>setSearchOpen(true)
    const shortcut=(e:KeyboardEvent)=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();setSearchOpen(value=>!value)}}
    window.addEventListener('workspace-search-open',open);document.addEventListener('keydown',shortcut)
    return()=>{window.removeEventListener('workspace-search-open',open);document.removeEventListener('keydown',shortcut)}
  },[])
  return <div data-sidebar-collapsed={sidebarCollapsed} className={`workspace-theme ${field?'workspace-courier':'ws-shell ws-asana ws-fidelity'} ${!field&&currentPage==='dashboard'?'ws-home-surface':''}`}>
    {!field&&<WorkspaceSidebar desktop={desktopSidebar} collapsed={sidebarCollapsed} open={mobileMenu} onClose={closeSidebar} onPin={()=>setSidebarCollapsed(false)} onSearch={()=>{setSearchOpen(true);setMobileMenu(false)}} footer={<><button className="ws-nav-link w-full" aria-label="Sisi pelanggan" onClick={onCustomer}><ArrowRight size={15}/><span className="ws-sidebar-footer-label">Sisi pelanggan</span></button><div className="ws-profile"><span className="ws-avatar">{account?.name.split(' ').map(n=>n[0]).slice(0,2).join('')}</span><div><p className="text-xs font-medium">{account?.name??'Pengguna tidak tersedia'}</p><p className="mt-1 text-[10px] text-white/50">Akses sesuai penugasan</p></div></div></>}>
      <SidebarNavigation menus={menus} currentPage={currentPage} queue={queue} attentionCount={attention.length} onDashboard={next=>{setQueue(next);navigate('dashboard')}} onNavigate={navigate}/>
    </WorkspaceSidebar>}
    <div className="ws-body"><header className="ws-topbar"><div className={`flex min-w-0 items-center gap-3 ${!field?'ws-sidebar-trigger-slot':''}`}>{field?<BrandLogo/>:<button type="button" className="ws-sidebar-open" aria-label="Buka navigasi" title="Buka navigasi" aria-controls="workspace-sidebar" aria-expanded={desktopSidebar?!sidebarCollapsed:mobileMenu} onClick={()=>{if(desktopSidebar)setSidebarCollapsed(false);else setMobileMenu(true)}}><PanelLeftOpen size={18}/></button>}</div>
      <div className="ws-controls"><select aria-label="Cabang aktif" value={allowedBranches.includes(branchId)||branchId==='all'?branchId:''} onChange={e=>{onBranch(e.target.value);setSelected(null);setQueue('all');setNotice('')}}>{!allowedBranches.length&&<option value="">Tanpa akses cabang</option>}{!field&&allowedBranches.length>1&&<option value="all">Semua cabang yang diizinkan</option>}{branches.filter(b=>allowedBranches.includes(b.id)).map(b=><option key={b.id} value={b.id}>{b.name.replace('LaundryMoe ','')}</option>)}</select>{fieldAllowed&&<button className="ws-mode-switch" onClick={()=>{setMode(field?'workspace':'field');navigate(field?'dashboard':'today')}}><Bike size={16}/>{field?'Workspace':'Tugas lapangan'}</button>}{!field&&<><button aria-label="Buka pekerjaan yang perlu perhatian" className="grid size-10 place-items-center rounded-md hover:bg-canvas" onClick={()=>{setQueue('attention');navigate('dashboard')}}><Bell size={17}/></button><span className="ws-avatar">{account?.name.split(' ').map(n=>n[0]).slice(0,2).join('')}</span></>}</div>
    </header><main key={`${userId}:${branchId}`} className="ws-main">
      {notice&&<div className="ws-notice" data-error={noticeError} role={noticeError?'alert':'status'}>{notice}<button aria-label="Tutup pemberitahuan" onClick={()=>setNotice('')}><X size={15}/></button></div>}
      {(!account?.active||!allowedBranches.length)?<Card><Empty title="Belum ada akses kerja aktif" detail="Pengguna atau penugasan tidak aktif. Pengelola akses dapat memberikan role dan cabang melalui akun yang berwenang."/></Card>:<>
      {currentPage==='dashboard'&&<WorkspaceDashboard key={`${userId}:${branchId}:${queue}`} userId={userId} branchId={branchId} modules={menus} onNavigate={navigate} onOrder={openOrder} initialQueue={queue}/>}
       {currentPage==='pipeline'&&<OperationsBoard branchId={branchId} role={role} onSelect={openOrder} selected={selected}/>}
       {currentPage==='orders'&&<OrdersPanel branchId={branchId} selected={selected} onSelect={id=>id&&openOrder(id)} role={role} run={run}/>}
       {currentPage==='slots'&&<SlotsPanel branchId={branchId} run={run} onSelect={openOrder}/>}
       {currentPage==='batches'&&<RouteWorkspace branchId={branchId} run={run} onSelect={openOrder}/>}
       {currentPage==='intake'&&<IntakeWorkspace branchId={branchId} run={run} onNavigate={navigate}/>}
       {currentPage==='jobs'&&<OperatorPanel branchId={branchId} run={run}/>}
      {field&&<CourierPanel page={currentPage} branchId={branchId} courierId={userId} run={run}/>}
       {currentPage==='reconciliation'&&<ReconciliationPanel branchId={branchId} run={run} onSelect={openOrder}/>}
       {currentPage==='support'&&<SupportRequestsPanel branchId={branchId} run={run} onSelect={openOrder}/>}
       {currentPage==='claims'&&<ClaimsPanel branchId={branchId} run={run} onSelect={openOrder}/>}
      {['users','roles','assignments','effective'].includes(currentPage)&&<AccessManagement page={currentPage as 'users'|'roles'|'assignments'|'effective'} branchId={branchId} run={run}/>}
      {['branches','policies','reports','audit'].includes(currentPage)&&<OwnerPanel page={currentPage} branchId={branchId} run={run}/>}
       {currentPage==='catalog'&&<MasterPanel run={run} branchId={branchId}/>}
      {['monitoring','incidents','recovery','release'].includes(currentPage)&&<SystemPanel page={currentPage} run={run}/>}
      </>}
      <footer className="ws-footer"><span>LaundryMoe. Satu tim, cucian beres.</span><span>Prototype lokal, Asia/Jakarta</span></footer>
    </main></div>
    {field&&<nav className="ws-courier-nav" aria-label="Navigasi kurir">{[['today','Tugas'],['account','Akun']].map(([id,label])=><button key={id} aria-current={currentPage===id?'page':undefined} onClick={()=>navigate(id)}>{id==='today'?<Bike size={21}/>:<Users size={21}/>} {label}</button>)}</nav>}
    <ModalPresence waitForExit>{selected&&scope.some(order=>order.id===selected)&&<OrderWorkspaceDetail key={`${selected}:${userId}`} orderId={selected} branchId={branchId} role={role} run={run} onClose={()=>setSelected(null)} onNavigate={navigate} highlight={highlight}/>}</ModalPresence>
    {searchOpen&&<WorkspaceSearch key={`${userId}:${branchId}`} menus={menus} orders={scope} scopeKey={`${userId}:${branchId}`} onClose={()=>setSearchOpen(false)} onModule={id=>{setMode('workspace');navigate(id)}} onOrder={id=>{setMode('workspace');navigate('pipeline');openOrder(id)}}/>}
  </div>
}
export type Run=(fn:()=>void,success?:string)=>void
