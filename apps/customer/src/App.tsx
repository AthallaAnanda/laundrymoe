import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { WifiOff, X } from 'lucide-react'
import { statusOf, type Address, type Order, type StatusInfo } from '@laundrymoe/domain/data'
import { createOrder, resetPrototype, setLivePrototypeMode, updateOrder, usePrototype } from '@laundrymoe/domain/prototype'
import { logout as endSession, useCustomerSession } from '@laundrymoe/domain/auth'
import { adoptGuestAddresses, getGuestAddresses } from '@laundrymoe/domain/store'
import { transferGuestDraft } from '@laundrymoe/domain/customerDraft'
import type { SupportLink } from '@laundrymoe/domain/support'
import { BottomNav, Button, Sheet, type Tab } from '@laundrymoe/ui/ui'
import { Action, Modal, ModalPresence } from '@laundrymoe/ui/kit'
import Addresses from './screens/Addresses'
import Inbox from './screens/Inbox'
import Info, { type InfoPage } from './screens/Info'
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
import {
  bootstrapLiveCustomer,
  createLiveCustomerOrder,
  logoutLiveCustomer,
  subscribeLiveCustomerEvents,
  updateLiveCustomerOrder,
} from './features/live/sync'

export type Page = 'guide' | 'settings' | 'addresses' | 'inbox' | 'profile' | 'claims' | InfoPage
type View =
  | { name: 'tab' }
  | { name: 'book'; serviceId?: string; opts?: BookOpts }
  | { name: 'order'; id: string; action?: StatusInfo['action'] }
  | { name: 'page'; page: Page }
  | { name: 'service'; id: string }

const DEMO_ALLOWED = import.meta.env.VITE_DEMO !== '0'
const LIVE_DEFAULT = import.meta.env.VITE_API_MODE === 'live' || !DEMO_ALLOWED || new URLSearchParams(window.location.search).get('mode') === 'live'
const STAFF_URL = import.meta.env.VITE_STAFF_URL || 'https://staff.laundrymoe.id'

function CustomerApp({ liveMode }: { liveMode: boolean }) {
  const [tab, setTab] = useState<Tab>('home')
  const [serviceQuery, setServiceQuery] = useState('')
  const [view, setView] = useState<View>({ name: 'tab' })
  const [settingsChild, setSettingsChild] = useState(false)
  const [helpEntry, setHelpEntry] = useState<'home' | 'orders' | 'requests' | 'general'>('home')
  const [helpOrderId, setHelpOrderId] = useState<string>()
  const [orderFromHelp, setOrderFromHelp] = useState(false)
  const session = useCustomerSession()
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'password' | null>(null)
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
    if (!liveMode) {
      setLivePrototypeMode(false)
      return
    }
    let cancelled = false
    void bootstrapLiveCustomer().then((res) => {
      if (cancelled) return
      if (res.error) setError(res.error)
      else if (res.authenticated) setWelcome(false)
    })
    return () => { cancelled = true }
  }, [liveMode])

  useEffect(() => {
    if (!liveMode || !session) return
    return subscribeLiveCustomerEvents()
  }, [liveMode, session])

  useEffect(() => {
    const hash = window.location.hash.replace('#', '')
    if (hash === 'book') setView({ name: 'book' })
    else if (hash === 'orders') { setTab('orders'); setView({ name: 'tab' }) }
  }, [])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const returnedId = params.get('paymentOrder')
    if (!returnedId) return
    if (!session) { setAuthMode('login'); return }
    // The redirect is navigation only; payment is always fetched from the merchant API.
    if (allOrders.some((item) => item.id === returnedId && item.customerId === session.customerId)) setView({ name: 'order', id: returnedId })
    else setError('Pesanan pembayaran tidak ditemukan pada akun ini.')
    params.delete('paymentOrder')
    window.history.replaceState(null, '', `${window.location.pathname}${params.size ? `?${params}` : ''}${window.location.hash}`)
  }, [allOrders, session])

  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const color = !welcome && !authMode && !setup && view.name === 'tab' && tab === 'home' ? '#E60023' : '#FFFFFF'
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
  }, [authMode, welcome, setup, view, tab])
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  useEffect(() => { scroller.current?.scrollTo({ top: 0 }) }, [view, tab, authMode, welcome, setup])
  useEffect(() => {
    if (previousCustomer.current && previousCustomer.current !== session?.customerId) {
      setView({ name: 'tab' })
      setTab('home')
      setSetup(false)
      setError('')
      pendingBooking.current = null
      setAdoption(false)
      if (!session) setAuthMode('login')
    }
    previousCustomer.current = session?.customerId
  }, [session])

  const home = () => { setSettingsChild(false); setView({ name: 'tab' }) }
  const pageBack = () => { if (settingsChild) { setSettingsChild(false); setView({ name: 'page', page: 'settings' }) } else home() }
  const book = (serviceId?: string, opts?: BookOpts) => setView({ name: 'book', serviceId, opts })
  const openOrder = (id: string, action?: StatusInfo['action']) => {
    setOrderFromHelp(false)
    if (action === 'help') { setHelpOrderId(id); setHelpEntry('orders'); setView({ name: 'page', page: 'faq' }) }
    else setView({ name: 'order', id, action })
    if (!session) setAuthMode('login')
  }
  const openPage = (page: Page) => {
    if (page === 'guide') { setWelcomeEntry('splash'); setWelcome(true); return }
    if (page === 'faq' || page === 'claims') { setHelpOrderId(undefined); setHelpEntry(page === 'claims' ? 'requests' : 'home') }
    setSettingsChild(view.name === 'page' && view.page === 'settings')
    setView({ name: 'page', page })
    if (!session && !['branches', 'faq', 'terms', 'install'].includes(page)) setAuthMode('login')
  }
  const navigateSupport = (target: SupportLink) => {
    if (target === 'book') { book(); return }
    if (target === 'orders') { setTab('orders'); setView({ name: 'tab' }); if (!session) setAuthMode('login'); return }
    openPage(target)
  }
  const logout = () => {
    if (liveMode) {
      void logoutLiveCustomer().finally(() => { setAuthMode('login'); setTab('home'); home() })
      return
    }
    endSession(); setAuthMode('login'); setTab('home'); home()
  }
  const requireBookingAuth = () => { pendingBooking.current = getGuestAddresses(); setAuthMode('login') }
  const finishAuthentication = () => {
    if (pendingBooking.current) { transferGuestDraft(pendingBooking.current); setView({ name: 'book' }); setAdoption(pendingBooking.current.length > 0) }
  }
  const authenticated = (registered: boolean) => { authFromWelcome.current = false; setAuthMode(null); if (registered) setSetup(true); else finishAuthentication() }
  const handleCreateOrder = async (draftOrder: Order, slotId?: string) => {
    if (liveMode && slotId) {
      return createLiveCustomerOrder(draftOrder, slotId)
    }
    createOrder(draftOrder)
    return draftOrder
  }
  const update = (nextOrder: Order) => {
    if (liveMode) {
      const prev = allOrders.find((item) => item.id === nextOrder.id)
      void updateLiveCustomerOrder(nextOrder, prev).catch((e) => {
        setError(e instanceof Error ? e.message : 'Perubahan gagal disimpan ke server.')
      })
      return
    }
    try { updateOrder(nextOrder); setError('') } catch (e) { setError(e instanceof Error ? e.message : 'Perubahan gagal.'); throw e }
  }
  const order = view.name === 'order' ? orders.find((o) => o.id === view.id) : undefined
  const attention = orders.filter((o) => ['pay'].includes(statusOf(o).action ?? '')).length

  return (
    <div className="customer-app">
      <div className="customer-shell">
        {(!online || error) && (
          <div role="status" className="absolute inset-x-3 top-3 z-[60] flex items-center gap-2 rounded-2xl bg-ink px-4 py-3 text-xs font-semibold text-white shadow-lg">
            {!online && <WifiOff className="size-4 shrink-0 text-sun" />}
            <span className="flex-1">{error || 'Kamu sedang offline. Data terakhir bisa dilihat; konfirmasi pesanan perlu koneksi.'}</span>
            {error && <button aria-label="Tutup pemberitahuan" onClick={() => setError('')}><X className="size-4" /></button>}
          </div>
        )}
        {!authMode && !welcome && !setup && (
          <BottomNav tab={tab} onTab={(next) => { setTab(next); home(); if (next === 'orders' && !session) setAuthMode('login') }} badge={attention} showMobile={view.name === 'tab'} />
        )}
        <div key={session?.customerId ?? 'guest'} ref={scroller} className={`customer-scroller no-scrollbar${!authMode && !welcome && !setup && view.name === 'service' ? ' service-detail-host' : ''}`}>
          {welcome ? (
            <Onboarding initialScreen={welcomeEntry} onDone={() => setWelcome(false)} onAuthenticate={(entry) => { authFromWelcome.current = true; setWelcome(false); setAuthMode(entry === 'password' ? 'password' : 'login') }} onDemo={() => { setWelcome(false); finishAuthentication() }} />
          ) : authMode ? (
            <Auth liveMode={liveMode} initialMode={authMode === 'password' ? 'login' : authMode} initialEntry={authMode === 'password' ? 'password' : authFromWelcome.current ? 'phone' : 'welcome'} onComplete={authenticated} onBack={() => { setAuthMode(null); if (authFromWelcome.current) { authFromWelcome.current = false; setWelcomeEntry('welcome'); setWelcome(true) } else if (view.name !== 'book') { setTab('home'); home() } pendingBooking.current = null }} />
          ) : setup && session ? (
            <AccountSetup onDone={() => { setSetup(false); finishAuthentication() }} />
          ) : (
            <>
              {view.name === 'page' && (
                <>
                  {session && view.page === 'settings' && <Settings onBack={home} onOpen={openPage} onLogout={logout} />}
                  {session && view.page === 'addresses' && <Addresses liveMode={liveMode} onBack={pageBack} />}
                  {session && view.page === 'inbox' && <Inbox onBack={pageBack} onOpenOrder={openOrder} />}
                  {session && view.page === 'profile' && <Profile onBack={pageBack} onLogout={logout} />}
                  {(view.page === 'faq' || view.page === 'claims') && <Help key={`${view.page}:${helpEntry}:${helpOrderId ?? ''}`} initialView={helpEntry} initialOrderId={helpOrderId} onBack={pageBack} onNavigate={navigateSupport} onRequireAuth={(entry) => { setHelpEntry(entry); setAuthMode('login') }} onOpenOrder={(id) => { setOrderFromHelp(true); setHelpOrderId(id); setView({ name: 'order', id }) }} />}
                  {['branches', 'terms', 'install'].includes(view.page) && <Info page={view.page as InfoPage} onBack={pageBack} onNavigate={navigateSupport} />}
                </>
              )}
              {view.name === 'service' && <ServiceDetail key={view.id} id={view.id} onBack={home} onBook={book} />}
              {view.name === 'book' && <Booking liveMode={liveMode} initialService={view.serviceId} opts={view.opts} onClose={home} onCreated={handleCreateOrder} onOpenOrder={openOrder} onRequireAuth={requireBookingAuth} />}
              {order && <OrderDetail key={order.id} order={order} initialAction={view.name === 'order' ? view.action : undefined} onBack={() => (orderFromHelp ? setView({ name: 'page', page: 'faq' }) : home())} onUpdate={update} onHelpCenter={() => { setHelpOrderId(order.id); setHelpEntry('orders'); setView({ name: 'page', page: 'faq' }) }} onReorder={(repeatNext = false) => book(undefined, { reorder: order, repeatNext })} />}
              {view.name === 'tab' && (
                <>
                  {tab === 'home' && <Home orders={orders} onBook={book} onService={(id) => setView({ name: 'service', id })} onOpenOrder={openOrder} onServices={(query = '') => { setServiceQuery(query); setTab('services') }} onNotifications={() => openPage('inbox')} />}
                  {tab === 'services' && <Services initialQuery={serviceQuery} onBack={() => setTab('home')} onOpen={(id) => setView({ name: 'service', id })} />}
                  {session && tab === 'orders' && <Orders orders={orders} onOpen={openOrder} onBook={() => book()} onReorder={(o) => book(undefined, { reorder: o })} />}
                  {tab === 'account' && <Account onOrders={() => { setTab('orders'); if (!session) setAuthMode('login') }} onLogout={logout} onOpen={openPage} onAuthenticate={(mode) => setAuthMode(mode)} />}
                </>
              )}
            </>
          )}
        </div>
        <Sheet open={adoption} onClose={() => { setAdoption(false); pendingBooking.current = null }} title="Simpan alamat ini?">
          <p className="mb-5 text-sm leading-6 text-ink/60">Pesananmu siap dilanjutkan. Simpan alamat jemput ke akun agar mudah dipilih lagi, atau gunakan untuk pesanan ini saja.</p>
          <Button className="w-full" onClick={() => { adoptGuestAddresses(pendingBooking.current ?? []); setAdoption(false); pendingBooking.current = null }}>Simpan alamat &amp; lanjutkan</Button>
          <Button variant="ghost" className="mt-3 w-full" onClick={() => { setAdoption(false); pendingBooking.current = null }}>Gunakan untuk pesanan ini saja</Button>
        </Sheet>
      </div>
    </div>
  )
}

export default function App() {
  useLayoutEffect(() => {
    if (document.querySelector('[data-startup-owner]')) return
    document.getElementById('startup-splash')?.remove()
    document.documentElement.removeAttribute('data-starting')
  }, [])
  const [mode, setMode] = useState<'live' | 'demo'>(() => (LIVE_DEFAULT ? 'live' : 'demo'))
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
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  return (
    <div className="app-frame">
      {DEMO_ALLOWED && (
        <div className="prototype-toolbar relative z-[70] flex h-14 items-center justify-between gap-2 border-b border-ink/10 bg-[#242426] px-3 text-white sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <span className={`rounded-md px-2 py-1 text-[9px] font-extrabold tracking-wider ${mode === 'live' ? 'bg-emerald-400 text-ink' : 'bg-sun text-ink'}`}>
              {mode === 'live' ? 'LIVE API' : 'DEMO PELANGGAN'}
            </span>
            <span className="hidden text-[11px] text-white/55 sm:inline">app.laundrymoe.id</span>
            {!online && <span className="text-[10px] text-sun">Offline</span>}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'live' ? 'demo' : 'live'))}
              className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-white/20"
            >
              {mode === 'live' ? 'Beralih ke Demo' : 'Sambungkan Live API'}
            </button>
            <a href={STAFF_URL} className="text-[11px] font-semibold text-white/75 hover:text-white">Portal Staf</a>
            {mode === 'demo' && <button onClick={() => setReset(true)} className="text-[10px] font-bold text-white/55 hover:text-white">Reset demo</button>}
          </div>
        </div>
      )}
      {updateReady && (
        <div role="status" className="flex items-center justify-center gap-4 bg-sun px-4 py-3 text-xs font-semibold text-ink">
          <span>Versi baru LaundryMoe tersedia.</span>
          <button className="font-extrabold underline" onClick={() => { updateRequested.current = true; updateReady.waiting?.postMessage({ type: 'SKIP_WAITING' }) }}>Muat versi baru</button>
        </div>
      )}
      <div key={`${mode}:${epoch}`} className="customer-host">
        <CustomerApp liveMode={mode === 'live'} />
      </div>
      <ModalPresence>
        {reset && (
          <Modal title="Mulai ulang demo pelanggan?" onClose={() => setReset(false)}>
            <p className="mb-5 text-sm leading-relaxed text-ink/60">Pesanan, draft, notifikasi, dan perubahan demo di browser ini akan dikembalikan ke data awal.</p>
            <Action onClick={() => { resetPrototype(); setEpoch((n) => n + 1); setReset(false); window.location.reload() }}>Reset data demo</Action>
          </Modal>
        )}
      </ModalPresence>
    </div>
  )
}
