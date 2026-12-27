import { useEffect, useState } from 'react'
import { Bell, ChevronRight, CircleHelp, FileText, MapPin, ReceiptText, Settings, Smartphone, Store } from 'lucide-react'
import { useCustomerSession } from '@laundrymoe/domain/auth'
import { Avatar } from '../components/AccountFields'
import ArtIcon from '@laundrymoe/ui/components/ArtIcon'
import { displayText } from '@laundrymoe/domain/displayText'
import { branches, useStore } from '@laundrymoe/domain/store'
import { usePrototype } from '@laundrymoe/domain/prototype'
import { claimAttention, standaloneDisplay } from '@laundrymoe/domain/support'
import type { Page } from '../App'
import { Button } from '@laundrymoe/ui/ui'

type MenuItem = { Icon: typeof Bell; title: string; value?: string; action: () => void }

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
      { Icon: Bell, title: 'Notifikasi', value: gate(unread ? `${unread} baru` : 'Semua dibaca'), action: () => onOpen('inbox') },
    ] },
    { heading: 'Alamat & cabang', items: [
      { Icon: MapPin, title: 'Alamat tersimpan', value: gate(addressCount ? `${addressCount} alamat` : 'Belum ada'), action: () => onOpen('addresses') },
      { Icon: Store, title: 'Cabang kami', value: `${branches.length} cabang`, action: () => onOpen('branches') },
    ] },
    { heading: 'Bantuan & aplikasi', items: [
      { Icon: CircleHelp, title: 'Pusat bantuan', value: attention+generalAttention ? `${attention+generalAttention} perlu balasan` : claims.length+generalCount ? `${claims.length+generalCount} permintaan` : 'Cari jawaban', action: () => onOpen('faq') },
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
      <header className="account-profile"><span className="guest-avatar" aria-hidden="true"><svg viewBox="0 0 32 32" width="28" height="28"><circle cx="16" cy="10" r="5" fill="currentColor" /><path d="M7 27v-3a9 9 0 0 1 18 0v3Z" fill="currentColor" /></svg></span><div className="min-w-0 flex-1"><h1>Halo, tamu</h1><p><span className="guest-country" aria-hidden="true" />Surabaya & Sidoarjo</p></div><button onClick={() => onAuthenticate('login')} aria-label="Masuk ke akun" className="icon-button"><Settings className="size-5" /></button></header>
      <div className="page-body"><section className="guest-card" aria-label="Ajakan masuk"><div><h2>Mulai dari akunmu</h2><p>Masuk untuk pesan jemput dan lihat perkembangan cucianmu.</p><Button className="guest-login" onClick={() => onAuthenticate('login')}>Masuk</Button></div><svg className="guest-art" viewBox="0 0 110 115" fill="none" aria-hidden="true"><path d="m13 17 9 13M3 39l17 7M8 64l14-3" stroke="var(--color-brand)" strokeWidth="6" /><g transform="rotate(17 65 58)"><rect x="34" y="12" width="63" height="94" rx="16" fill="#481a20" /><rect x="29" y="7" width="61" height="94" rx="14" fill="#481a20" /><rect x="35" y="13" width="49" height="80" rx="9" fill="var(--color-brand)" /><path d="M49 23h22" stroke="#481a20" strokeWidth="5" /><image href="/icon.svg" x="42" y="38" width="36" height="36" /></g></svg></section></div>
      <nav className="guest-menu" aria-label="Menu tamu">{guestItems.map(({ Icon, title, action }) => <button key={title} onClick={action} className="guest-row"><Icon className="size-5 shrink-0" /><span className="flex-1">{title}</span></button>)}</nav>
    </div>
  }
  return <div className="customer-page account-page">
    <header className="account-profile"><Avatar name={profile.name} src={profile.avatar} className="account-avatar size-11" /><div className="min-w-0 flex-1"><h1>{displayText(profile.name)}</h1><p>Akun LaundryMoe</p></div><button onClick={() => onOpen('settings')} aria-label="Pengaturan akun" className="icon-button"><Settings className="size-5" /></button></header>
    <div className="page-body"><button onClick={() => onOpen('guide')} className="account-banner"><div><h2>Kenali LaundryMoe</h2><p>Jemput, cuci, antar. Sesimpel itu.</p><span>Mulai di sini<ChevronRight className="size-4" /></span></div><ArtIcon name="folded" className="size-20" /></button></div>
    <nav className="account-menu" aria-label="Menu akun">{sections.map(section => <section key={section.heading} aria-label={section.heading}><h2>{section.heading}</h2>{section.items.map(({ Icon, title, value, action }) => <button key={title} onClick={action} className="grouped-row"><Icon className="size-5 shrink-0" /><span className="flex-1">{title}</span>{value && <span className="account-value">{value}</span>}<ChevronRight className="size-4 shrink-0" /></button>)}</section>)}</nav>
    {session && <button onClick={onLogout} className="account-logout">Keluar dari akun</button>}
  </div>
}
