import { useEffect, useState } from 'react'
import { Bell, ChevronRight, CircleHelp, FileText, LogOut, MapPin, ReceiptText, Settings, Smartphone, Store, UserRound } from 'lucide-react'
import { useCustomerSession } from '../auth'
import { Avatar } from '../components/AccountFields'
import ArtIcon from '../components/ArtIcon'
import { displayText } from '../displayText'
import { branches, useStore } from '../store'
import { usePrototype } from '../prototype'
import { claimAttention, standaloneDisplay } from '../support'
import type { Page } from '../App'
import { Button } from '../ui'

type MenuItem = { Icon: typeof Bell; title: string; value?: string; highlight?: boolean; action: () => void }

export default function Account({ onOrders, onLogout, onOpen, onAuthenticate }: { onOrders: () => void; onLogout: () => void; onOpen: (page: Page) => void; onAuthenticate: (mode: 'login' | 'register') => void }) {
  const session = useCustomerSession()
  const profile = useStore(state => state.profile)
  const addressCount = useStore(state => state.addresses.length)
  const unread = useStore(state => state.notifs.filter(item => !item.read).length)
  const allOrders = usePrototype(state => state.orders)
  const orders = session ? allOrders.filter(order => order.customerId === session.customerId) : []
  const activeOrders = orders.filter(order => !order.cancelled && order.stage < 9).length
  const claims = orders.filter(order => order.claim)
  const attention = claimAttention(orders)
  const generalCount=usePrototype(state=>session?(state.supportRequests??[]).filter(request=>request.customerId===session.customerId).length:0)
  const generalAttention=usePrototype(state=>session?(state.supportRequests??[]).filter(request=>request.customerId===session.customerId&&request.status==='need_info').length:0)
  const [installed, setInstalled] = useState(() => standaloneDisplay())
  const [promptReady, setPromptReady] = useState(() => !!(window as unknown as { __installPrompt?: unknown }).__installPrompt)
  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)')
    const sync = () => setInstalled(standaloneDisplay())
    media.addEventListener('change', sync)
    const prompt = () => setPromptReady(true)
    const done = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', prompt)
    window.addEventListener('appinstalled', done)
    return () => { media.removeEventListener('change', sync); window.removeEventListener('beforeinstallprompt', prompt); window.removeEventListener('appinstalled', done) }
  }, [])
  const gate = (value: string) => (session ? value : 'Masuk')
  const sections: { heading: string; items: MenuItem[] }[] = [
    { heading: 'Pesanan & dukungan', items: [
      { Icon: ReceiptText, title: 'Pesananmu', value: gate(activeOrders ? `${activeOrders} aktif` : 'Riwayat'), action: onOrders },
      { Icon: Bell, title: 'Notifikasi', value: gate(unread ? `${unread} baru` : 'Semua dibaca'), highlight: Boolean(session && unread > 0), action: () => onOpen('inbox') },
    ] },
    { heading: 'Alamat & cabang', items: [
      { Icon: MapPin, title: 'Alamat tersimpan', value: gate(addressCount ? `${addressCount} alamat` : 'Belum ada'), action: () => onOpen('addresses') },
      { Icon: Store, title: 'Cabang kami', value: `${branches.length} cabang`, action: () => onOpen('branches') },
    ] },
    { heading: 'Bantuan & aplikasi', items: [
      { Icon: CircleHelp, title: 'Pusat bantuan', value: attention+generalAttention ? `${attention+generalAttention} perlu balasan` : claims.length+generalCount ? `${claims.length+generalCount} permintaan` : 'Cari jawaban', highlight: attention + generalAttention > 0, action: () => onOpen('faq') },
      { Icon: Smartphone, title: 'Pasang aplikasi', value: installed ? 'Terpasang' : promptReady ? 'Siap dipasang' : 'Panduan', action: () => onOpen('install') },
      { Icon: FileText, title: 'Ketentuan & privasi', value: 'Versi demo', action: () => onOpen('terms') },
    ] },
  ]
  if (!session) {
    const guestItems = [
      { Icon: ReceiptText, title: 'Pesananmu', action: onOrders },
      { Icon: CircleHelp, title: 'Pusat bantuan', action: () => onOpen('faq') },
      { Icon: Store, title: 'Cabang kami', action: () => onOpen('branches') },
      { Icon: FileText, title: 'Ketentuan & privasi', action: () => onOpen('terms') },
    ]
    return <div className="customer-page account-page guest-page">
      <header className="account-profile">
        <span className="guest-avatar" aria-hidden="true"><UserRound className="size-[22px]" strokeWidth={2} absoluteStrokeWidth /></span>
        <div className="min-w-0 flex-1">
          <h1>Halo, tamu</h1>
          <p><span className="guest-country" aria-hidden="true" />Surabaya &amp; Sidoarjo</p>
        </div>
        <button type="button" onClick={() => onAuthenticate('login')} aria-label="Masuk ke akun" className="account-settings-btn">
          <Settings className="size-5" strokeWidth={2} absoluteStrokeWidth />
        </button>
      </header>
      <div className="page-body">
        <section className="guest-card" aria-label="Ajakan masuk">
          <div className="guest-card-top">
            <div>
              <h2>Mulai dari akunmu</h2>
              <p>Masuk untuk pesan jemput dan lihat perkembangan cucianmu.</p>
            </div>
            <ArtIcon name="folded" className="size-16 shrink-0" />
          </div>
          <div className="guest-card-actions">
            <Button className="guest-login" onClick={() => onAuthenticate('login')}>Masuk</Button>
            <button type="button" className="guest-register" onClick={() => onAuthenticate('register')}>Daftar</button>
          </div>
        </section>
      </div>
      <nav className="guest-menu" aria-label="Menu tamu">
        <div className="account-group-card">
          {guestItems.map(({ Icon, title, action }) => (
            <button key={title} type="button" onClick={action} className="grouped-row guest-row">
              <span className="account-row-icon" aria-hidden="true"><Icon className="size-[18px]" strokeWidth={2} absoluteStrokeWidth /></span>
              <span className="account-row-title">{title}</span>
              <ChevronRight className="account-row-chevron size-4 shrink-0" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
            </button>
          ))}
        </div>
      </nav>
    </div>
  }
  return <div className="customer-page account-page">
    <header className="account-profile">
      <Avatar name={profile.name} src={profile.avatar} className="account-avatar size-12" />
      <div className="min-w-0 flex-1">
        <h1>{displayText(profile.name)}</h1>
        <p>{profile.phone ? displayText(profile.phone) : 'Akun LaundryMoe'}</p>
      </div>
      <button type="button" onClick={() => onOpen('settings')} aria-label="Pengaturan akun" className="account-settings-btn">
        <Settings className="size-5" strokeWidth={2} absoluteStrokeWidth />
      </button>
    </header>
    <div className="page-body">
      <button type="button" onClick={() => onOpen('guide')} className="account-banner">
        <div>
          <h2>Kenali LaundryMoe</h2>
          <p>Jemput, cuci, antar. Sesimpel itu.</p>
          <span>Mulai di sini<ChevronRight className="size-4" strokeWidth={2.2} absoluteStrokeWidth aria-hidden="true" /></span>
        </div>
        <ArtIcon name="folded" className="size-16 shrink-0" />
      </button>
    </div>
    <nav className="account-menu" aria-label="Menu akun">
      {sections.map(section => (
        <section key={section.heading} aria-label={section.heading}>
          <h2>{section.heading}</h2>
          <div className="account-group-card">
            {section.items.map(({ Icon, title, value, highlight, action }) => (
              <button key={title} type="button" onClick={action} className="grouped-row">
                <span className="account-row-icon" aria-hidden="true"><Icon className="size-[18px]" strokeWidth={2} absoluteStrokeWidth /></span>
                <span className="account-row-title">{title}</span>
                {value && <span className={`account-value tabular-nums ${highlight ? 'is-highlight' : ''}`}>{value}</span>}
                <ChevronRight className="account-row-chevron size-4 shrink-0" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      ))}
    </nav>
    {session && (
      <div className="account-logout-wrap">
        <button type="button" onClick={onLogout} className="account-logout">
          <LogOut className="size-[17px]" strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          <span>Keluar dari akun</span>
        </button>
      </div>
    )}
  </div>
}
