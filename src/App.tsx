import { displayText } from './displayText'
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Search, WifiOff, X } from 'lucide-react'
import { statusOf, type Address, type Order, type StatusInfo } from './data'
import { BottomNav, Sheet, Button, type Tab } from './ui'
import { createOrder, resetPrototype, roles, updateOrder, usePrototype, type Role } from './prototype'
import { Action, Modal, ModalPresence } from './workspace/kit'
import Addresses from './screens/Addresses'
import Inbox from './screens/Inbox'
import Info, { type InfoPage } from './screens/Info'
import type { SupportLink } from './support'
import Profile from './screens/Profile'
import Help from './screens/Help'
import Home from './screens/Home'
import Services from './screens/Services'
import Booking, { type BookOpts } from './screens/Booking'
import Orders from './screens/Orders'
import OrderDetail from './screens/OrderDetail'
import Account from './screens/Account'
import Settings from './screens/Settings'
import Auth from './screens/Auth'
import ServiceDetail from './screens/ServiceDetail'
import Onboarding, { onboardingDone } from './screens/Onboarding'
import AccountSetup from './screens/AccountSetup'
import { logout as endSession, useCustomerSession } from './auth'
import { adoptGuestAddresses, getGuestAddresses } from './store'
import { transferGuestDraft } from './customerDraft'

export type Page = 'guide' | 'settings' | 'addresses' | 'inbox' | 'profile' | 'claims' | InfoPage
type View = { name: 'tab' } | { name: 'book'; serviceId?: string; opts?: BookOpts } | { name: 'order'; id: string; action?: StatusInfo['action'] } | { name: 'page'; page: Page } | { name: 'service'; id: string }
type NavMotion = 'none' | 'push' | 'pop' | 'tab' | 'modal'
const Workspace = lazy(() => import('./workspace/Workspace'))

function CustomerApp() {
  const [tab, setTab] = useState<Tab>('home')
  const [serviceQuery, setServiceQuery] = useState('')
  const [view, setView] = useState<View>({ name: 'tab' })
  const [navMotion, setNavMotion] = useState<NavMotion>('none')
  const [settingsChild, setSettingsChild] = useState(false)
  const [helpEntry,setHelpEntry]=useState<'home'|'orders'|'requests'|'general'>('home')
  const [helpOrderId,setHelpOrderId]=useState<string>()
  const [orderFromHelp,setOrderFromHelp]=useState(false)
  const session = useCustomerSession()
  const [authMode, setAuthMode] = useState<'login' | 'register' | null>(null)
  const [welcome, setWelcome] = useState(() => !onboardingDone() && !session && !new URLSearchParams(window.location.search).has('paymentOrder'))
  const [welcomeEntry, setWelcomeEntry] = useState<'splash' | 'welcome'>('splash')
  const authFromWelcome = useRef(false)
  const [setup, setSetup] = useState(false)
  const pendingBooking = useRef<Address[] | null>(null)
  const [adoption, setAdoption] = useState(false)
  const previousCustomer = useRef(session?.customerId)
  const [online, setOnline] = useState(navigator.onLine)
  const [error, setError] = useState('')
  const allOrders = usePrototype((s) => s.orders)
  const orders = session ? allOrders.filter((o) => o.customerId === session.customerId) : []
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const returnedId = params.get('paymentOrder')
    if (!returnedId) return
    if (!session) { setAuthMode('login'); return }
    // The redirect is navigation only; payment is always fetched from the merchant API.
    if (allOrders.some(item => item.id === returnedId && item.customerId === session.customerId)) setView({ name: 'order', id: returnedId })
    else setError('Pesanan pembayaran tidak ditemukan pada akun ini.')
    params.delete('paymentOrder')
    window.history.replaceState(null, '', `${window.location.pathname}${params.size ? `?${params}` : ''}${window.location.hash}`)
  }, [allOrders, session])
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const color = !welcome && !authMode && !setup && view.name === 'tab' && tab === 'home' ? '#d92d20' : '#FFFFFF'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
  }, [authMode, welcome, setup, view, tab])
  useEffect(() => {
    const on = () => setOnline(true); const off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }) }, [view, tab, authMode, welcome, setup])
  useEffect(() => {
    if (previousCustomer.current && previousCustomer.current !== session?.customerId) { setView({ name: 'tab' }); setTab('home'); setSetup(false); setError(''); pendingBooking.current = null; setAdoption(false); if (!session) setAuthMode('login') }
    previousCustomer.current = session?.customerId
  }, [session])
  const home = (motion: NavMotion = 'pop') => { setNavMotion(motion); setSettingsChild(false); setView({ name: 'tab' }) }
  const pageBack = () => { setNavMotion('pop'); if (settingsChild) { setSettingsChild(false); setView({ name: 'page', page: 'settings' }) } else home('pop') }
  const book = (serviceId?: string, opts?: BookOpts) => { setNavMotion('modal'); setView({ name: 'book', serviceId, opts }) }
  const openOrder = (id: string, action?: StatusInfo['action']) => { setNavMotion('push'); setOrderFromHelp(false); if (action === 'help') { setHelpOrderId(id); setHelpEntry('orders'); setView({ name: 'page', page: 'faq' }) } else setView({ name: 'order', id, action }); if (!session) setAuthMode('login') }
  const openPage = (page: Page) => { if (page === 'guide') { setNavMotion('modal'); setWelcomeEntry('splash'); setWelcome(true); return } setNavMotion('push'); if(page==='faq'||page==='claims'){setHelpOrderId(undefined);setHelpEntry(page==='claims'?'requests':'home')} setSettingsChild(view.name === 'page' && view.page === 'settings'); setView({ name: 'page', page }); if (!session && !['branches', 'faq', 'terms', 'install'].includes(page)) setAuthMode('login') }
  const navigateSupport = (target: SupportLink) => {
    if (target === 'book') { book(); return }
    if (target === 'orders') { setNavMotion('tab'); setTab('orders'); setView({ name: 'tab' }); if (!session) setAuthMode('login'); return }
    openPage(target)
  }
  const logout = () => { endSession(); setNavMotion('pop'); setAuthMode('login'); setTab('home'); home('pop') }
  const requireBookingAuth = () => { pendingBooking.current = getGuestAddresses(); setNavMotion('push'); setAuthMode('login') }
  const finishAuthentication = () => {
    if (pendingBooking.current) { transferGuestDraft(pendingBooking.current); setNavMotion('modal'); setView({ name: 'book' }); setAdoption(pendingBooking.current.length > 0); return }
    setTab('home')
    setView({ name: 'tab' })
  }
  const authenticated = (registered: boolean) => {
    authFromWelcome.current = false
    setNavMotion(registered ? 'push' : 'tab')
    setAuthMode(null)
    if (registered) {
      setSetup(true)
    } else {
      setSetup(false)
      finishAuthentication()
    }
  }
  const update = (order: Order) => { try { updateOrder(order); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'Perubahan gagal.'); throw e } }
  const order = view.name === 'order' ? orders.find((o) => o.id === view.id) : undefined
  const attention = orders.filter((o) => ['pay'].includes(statusOf(o).action ?? '')).length
  const screenKey = welcome ? 'welcome' : authMode ? 'auth' : setup && session ? 'setup' : view.name === 'tab' ? `tab:${tab}` : view.name === 'page' ? `page:${view.page}` : view.name === 'service' ? `service:${view.id}` : view.name === 'order' ? `order:${view.id}` : 'book'
  return <div className="customer-app"><div className="customer-shell">
    {(!online || error) && <div role="status" className="customer-status-banner absolute inset-x-3 top-3 z-[60] flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-xs font-semibold text-white shadow-lg">{!online && <WifiOff className="size-4 shrink-0 text-sun" />}<span className="flex-1">{error || 'Kamu sedang offline. Data demo terakhir bisa dilihat; konfirmasi pesanan perlu koneksi.'}</span>{error && <button aria-label="Tutup pemberitahuan" onClick={() => setError('')}><X className="size-4" /></button>}</div>}
    {!authMode && !welcome && !setup && <BottomNav tab={tab} onTab={(next) => { const needsAuth = next === 'orders' && !session; setTab(next); home(needsAuth ? 'push' : 'tab'); if (needsAuth) setAuthMode('login') }} badge={attention} showMobile={view.name === 'tab'} />}
    <div key={session?.customerId ?? 'guest'} ref={scroller} className={`customer-scroller no-scrollbar${!authMode && !welcome && !setup && view.name === 'service' ? ' service-detail-host' : ''}`}>
      <div key={screenKey} className="customer-screen-stage" data-motion={navMotion}>
      {welcome ? <Onboarding initialScreen={welcomeEntry} onDone={() => { setNavMotion('tab'); setWelcome(false) }} onAuthenticate={() => { authFromWelcome.current = true; setNavMotion('push'); setWelcome(false); setAuthMode('login') }} onDemo={() => { setNavMotion('tab'); setWelcome(false); finishAuthentication() }} /> : authMode ? <Auth initialEntry={authFromWelcome.current ? 'phone' : 'welcome'} onComplete={authenticated} onBack={() => { setNavMotion('pop'); setAuthMode(null); if (authFromWelcome.current) { authFromWelcome.current = false; setWelcomeEntry('welcome'); setWelcome(true) } else if (view.name !== 'book') { setTab('home'); home('pop') } pendingBooking.current = null }} /> : setup && session ? <AccountSetup onDone={() => { setNavMotion('tab'); setSetup(false); finishAuthentication() }} /> : <>
        {view.name === 'page' && <>
          {session && view.page === 'settings' && <Settings onBack={() => home('pop')} onOpen={openPage} onLogout={logout} />}
          {session && view.page === 'addresses' && <Addresses onBack={pageBack} />}
          {session && view.page === 'inbox' && <Inbox onBack={pageBack} onOpenOrder={openOrder} />}
          {session && view.page === 'profile' && <Profile onBack={pageBack} onLogout={logout} />}
          {(view.page==='faq'||view.page==='claims') && <Help key={`${view.page}:${helpEntry}:${helpOrderId??''}`} initialView={helpEntry} initialOrderId={helpOrderId} onBack={pageBack} onNavigate={navigateSupport} onRequireAuth={entry=>{setNavMotion('push');setHelpEntry(entry);setAuthMode('login')}} onOpenOrder={id=>{setNavMotion('push');setOrderFromHelp(true);setHelpOrderId(id);setView({name:'order',id})}} />}
          {['branches', 'terms', 'install'].includes(view.page) && <Info page={view.page as InfoPage} onBack={pageBack} onNavigate={navigateSupport} />}
        </>}
        {view.name === 'service' && <ServiceDetail key={view.id} id={view.id} onBack={() => home('pop')} onBook={book} />}
        {view.name === 'book' && <Booking initialService={view.serviceId} opts={view.opts} onClose={() => home('pop')} onCreated={createOrder} onOpenOrder={openOrder} onRequireAuth={requireBookingAuth} />}
         {order && <OrderDetail key={order.id} order={order} initialAction={view.name === 'order' ? view.action : undefined} onBack={()=>{setNavMotion('pop');orderFromHelp?setView({name:'page',page:'faq'}):home('pop')}} onUpdate={update} onHelpCenter={()=>{setNavMotion('push');setHelpOrderId(order.id);setHelpEntry('orders');setView({name:'page',page:'faq'})}} onReorder={(repeatNext = false) => book(undefined, { reorder: order, repeatNext })} />}
        {view.name === 'tab' && <>
          {tab === 'home' && <Home orders={orders} onBook={book} onService={(id) => { setNavMotion('push'); setView({ name: 'service', id }) }} onOpenOrder={openOrder} onServices={(query = '') => { setNavMotion('push'); setServiceQuery(query); setTab('services') }} onNotifications={() => openPage('inbox')} />}
          {tab === 'services' && <Services initialQuery={serviceQuery} onBack={() => { setNavMotion('pop'); setTab('home') }} onOpen={(id) => { setNavMotion('push'); setView({ name: 'service', id }) }} />}
          {session && tab === 'orders' && <Orders orders={orders} onOpen={openOrder} onBook={() => book()} onReorder={order => book(undefined, { reorder: order })} />}
          {tab === 'account' && <Account onOrders={() => { setNavMotion('tab'); setTab('orders'); if (!session) setAuthMode('login') }} onLogout={logout} onOpen={openPage} onAuthenticate={mode => { setNavMotion('push'); setAuthMode(mode) }} />}
        </>}
      </>}
      </div>
    </div>
    <Sheet open={adoption} onClose={() => { setAdoption(false); pendingBooking.current = null }} title="Simpan alamat ini?"><p className="mb-5 text-sm leading-6 text-ink/60">Pesananmu siap dilanjutkan. Simpan alamat jemput ke akun agar mudah dipilih lagi, atau gunakan untuk pesanan ini saja.</p><Button className="w-full" onClick={() => { adoptGuestAddresses(pendingBooking.current ?? []); setAdoption(false); pendingBooking.current = null }}>Simpan alamat & lanjutkan</Button><Button variant="ghost" className="mt-3 w-full" onClick={() => { setAdoption(false); pendingBooking.current = null }}>Gunakan untuk pesanan ini saja</Button></Sheet>
  </div></div>
}

function initialRole(): Role {
  const value = window.location.hash.replace('#', '').split('/')[0]
  return roles.some((r) => r.id === value) ? value as Role : 'customer'
}
export default function App() {
  useLayoutEffect(() => {
    if (document.querySelector('[data-startup-owner]')) return
    document.getElementById('startup-splash')?.remove()
    document.documentElement.removeAttribute('data-starting')
  }, [])
  const [role, setRole] = useState<Role>(initialRole)
  const access = usePrototype(s => s.access)
  const [internalUserId, setInternalUserId] = useState(() => {
    const fallback=({admin:'dina',operator:'bima',courier:'andi',owner:'nadia',system:'satria',customer:'dina'})[initialRole()]
    try{return sessionStorage.getItem('lm-internal-preview-user')??fallback}catch{return fallback}
  })
  const [branchId, setBranchId] = useState('sby1')
  const [reset, setReset] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [epoch, setEpoch] = useState(0)
  const [updateReady, setUpdateReady] = useState<ServiceWorkerRegistration | null>(null)
  const updateRequested = useRef(false)
  useEffect(() => {
    const available = (event: Event) => setUpdateReady((event as CustomEvent<ServiceWorkerRegistration>).detail)
    const changed = () => { if (updateRequested.current) window.location.reload() }
    window.addEventListener('lm-update-ready', available)
    navigator.serviceWorker?.addEventListener('controllerchange', changed)
    return () => { window.removeEventListener('lm-update-ready', available); navigator.serviceWorker?.removeEventListener('controllerchange', changed) }
  }, [])
  useEffect(() => {
    const hash = () => { const next = initialRole(); setRole(next) }
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('hashchange', hash)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('hashchange', hash); window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  const choose = (value: Role) => { setRole(value); window.location.hash = value }
  const chooseAccount = (value:string) => { if(value==='customer'){choose('customer');return}setInternalUserId(value);try{sessionStorage.setItem('lm-internal-preview-user',value)}catch{/* Demo identity remains in memory. */}setBranchId('sby1');choose('admin') }
  useEffect(() => {
    const manageStaff = () => { const url = new URL(window.location.href); url.searchParams.set('workspacePage', 'staff'); window.history.replaceState(null, '', url); choose('owner') }
    window.addEventListener('workspace-manage-staff', manageStaff)
    return () => window.removeEventListener('workspace-manage-staff', manageStaff)
  }, [])
  return <div className={role === 'customer' ? 'app-frame' : undefined}>
    <div className={`prototype-toolbar ${role!=='customer'?'prototype-toolbar-internal':''} relative z-[70] flex h-14 items-center justify-between gap-2 border-b border-ink/10 bg-[#242426] px-3 text-white sm:px-6`}>
      <div className="flex min-w-0 items-center gap-2"><span className="rounded-md bg-sun px-2 py-1 text-[9px] font-extrabold tracking-wider text-ink">PROTOTYPE</span><span className="hidden text-[11px] text-white/55 sm:inline">LaundryMoe, seluruh data demo</span>{!online && <span className="text-[10px] text-sun">Offline</span>}</div>
      {role!=='customer'&&<button className="ws-global-search" aria-label="Cari pekerjaan atau modul" onClick={()=>window.dispatchEvent(new CustomEvent('workspace-search-open'))}><Search size={14}/><span>Cari di LaundryMoe</span><kbd>⌘ K</kbd></button>}
      <div className="flex items-center gap-3"><label className="flex items-center gap-2 text-[11px]"><span className="hidden text-white/50 sm:inline">Pratinjau akun</span><select aria-label="Pilih akun prototype" value={role==='customer'?'customer':internalUserId} onChange={e=>chooseAccount(e.target.value)} className="h-9 max-w-44 rounded-lg border border-white/15 bg-[#353537] px-2 text-xs font-semibold text-white"><option value="customer">Pelanggan</option>{access.users.map(user=><option key={user.id} value={user.id}>{user.name}{!user.active?' · Nonaktif':''}</option>)}</select></label><button onClick={() => setReset(true)} className="text-[10px] font-bold text-white/55 hover:text-white">Reset demo</button></div>
    </div>
    {updateReady && <div role="status" className="flex items-center justify-center gap-4 bg-sun px-4 py-3 text-xs font-semibold text-ink"><span>Versi baru LaundryMoe tersedia.</span><button className="font-extrabold underline" onClick={() => { updateRequested.current = true; updateReady.waiting?.postMessage({ type: 'SKIP_WAITING' }) }}>Muat versi baru</button></div>}
    <div key={epoch} className={role === 'customer' ? 'customer-host' : undefined}>{role === 'customer' ? <CustomerApp /> : <Suspense fallback={<div role="status" className="p-6 text-sm text-ink/60">Memuat workspace…</div>}><Workspace key={internalUserId} role={role} userId={internalUserId} branchId={branchId} onBranch={setBranchId} onCustomer={() => choose('customer')} /></Suspense>}</div>
    <ModalPresence>{reset && <Modal title="Mulai ulang prototype?" onClose={() => setReset(false)}><p className="mb-5 text-sm leading-relaxed text-ink/60">Pesanan, draft, notifikasi, dan perubahan demo di browser ini akan dikembalikan ke data awal.</p><Action onClick={() => { resetPrototype(); setEpoch((n) => n + 1); setReset(false); window.location.reload() }}>Reset data demo</Action></Modal>}</ModalPresence>
  </div>
}
