import { useState } from 'react'
import { Bell, Check, ChevronRight, Compass, FileText, Globe, LogOut, MapPin, User, type LucideIcon } from 'lucide-react'
import { setState, useStore } from '../store'
import { Button, Sheet, TopBar } from '../ui'
import type { Page } from '../App'
import '../settings.css'

type Panel = 'notifications' | 'language' | 'area' | 'logout' | null
type SettingItem = {
  label: string
  value?: string
  Icon: LucideIcon
  action: () => void
}

export default function Settings({ onBack, onOpen, onLogout }: { onBack: () => void; onOpen: (page: Page) => void; onLogout: () => void }) {
  const addresses = useStore(state => state.addresses)
  const promo = useStore(state => state.preferences?.promoNotifications !== false)
  const [panel, setPanel] = useState<Panel>(null)
  const [notice, setNotice] = useState('')

  const groups: { title: string; items: SettingItem[] }[] = [
    {
      title: 'Akun',
      items: [
        { label: 'Informasi akun', Icon: User, action: () => onOpen('profile') },
        { label: 'Alamat tersimpan', value: addresses.length ? `${addresses.length} alamat` : 'Belum diatur', Icon: MapPin, action: () => onOpen('addresses') },
      ],
    },
    {
      title: 'Preferensi',
      items: [
        { label: 'Preferensi notifikasi', value: promo ? 'Aktif' : 'Promo nonaktif', Icon: Bell, action: () => setPanel('notifications') },
        { label: 'Bahasa aplikasi', value: 'Bahasa Indonesia', Icon: Globe, action: () => setPanel('language') },
        { label: 'Area layanan', value: 'Surabaya & Sidoarjo', Icon: Compass, action: () => setPanel('area') },
      ],
    },
    {
      title: 'Lainnya',
      items: [
        { label: 'Ketentuan & privasi', Icon: FileText, action: () => onOpen('terms') },
      ],
    },
  ]

  const togglePromo = () => {
    setState(() => ({ preferences: { promoNotifications: !promo } }))
    setNotice(`Notifikasi promo ${promo ? 'dinonaktifkan' : 'diaktifkan'}.`)
  }
  const close = () => { setPanel(null); setNotice('') }

  return <div className="customer-page settings-page">
    <TopBar title="Pengaturan" onBack={onBack} />
    <div className="page-body settings-body">
      <nav className="settings-groups" aria-label="Pengaturan akun">
        {groups.map(group => (
          <section key={group.title} className="settings-section" aria-label={group.title}>
            <h2 className="settings-section-title">{group.title}</h2>
            <div className="settings-card">
              {group.items.map(({ label, value, Icon, action }) => (
                <button key={label} type="button" className="settings-row" onClick={action}>
                  <span className="settings-icon" aria-hidden="true"><Icon size={17} strokeWidth={2} absoluteStrokeWidth /></span>
                  <span className="settings-label">{label}</span>
                  {value && <span className="settings-value">{value}</span>}
                  <ChevronRight className="settings-chevron" size={17} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                </button>
              ))}
            </div>
          </section>
        ))}

        <div className="settings-card">
          <button type="button" className="settings-row" data-danger="true" onClick={() => setPanel('logout')}>
            <span className="settings-icon is-danger" aria-hidden="true"><LogOut size={17} strokeWidth={2} absoluteStrokeWidth /></span>
            <span className="settings-label">Keluar dari akun</span>
            <ChevronRight className="settings-chevron" size={17} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
          </button>
        </div>
      </nav>
      <p className="settings-caption">LaundryMoe<br />Cucian beres, hari lebih ringan.</p>
    </div>
    <Sheet
      open={panel === 'notifications'}
      onClose={close}
      title="Preferensi notifikasi"
      footer={<button type="button" className="settings-sheet-secondary" onClick={() => { close(); onOpen('inbox') }}>Buka kotak notifikasi</button>}
    >
      <div className="settings-sheet-card">
        <div className="settings-sheet-row">
          <div className="settings-sheet-copy">
            <strong>Pembaruan pesanan</strong>
            <span>Status cucian, jemput-antar, dan tagihan.</span>
          </div>
          <span className="settings-pill-active">Selalu aktif</span>
        </div>
        <div className="settings-sheet-row">
          <div className="settings-sheet-copy">
            <strong>Promo & penawaran</strong>
            <span>Info promo dan penawaran LaundryMoe.</span>
          </div>
          <button type="button" role="switch" aria-checked={promo} aria-label="Notifikasi promo dan penawaran" className="settings-switch" onClick={togglePromo}><span /></button>
        </div>
      </div>
      {notice && <p role="status" className="settings-save-status">{notice}</p>}
      <p className="settings-sheet-note">Tersimpan di browser ini untuk kotak notifikasi aplikasi demo.</p>
    </Sheet>
    <Sheet open={panel === 'language'} onClose={close} title="Bahasa aplikasi">
      <div className="settings-sheet-card">
        <div className="settings-language-row" aria-label="Bahasa Indonesia aktif">
          <span className="settings-flag-wrap" aria-hidden="true"><span className="indonesia-flag" /></span>
          <div className="settings-sheet-copy">
            <strong>Bahasa Indonesia</strong>
            <span>Bahasa aplikasi saat ini</span>
          </div>
          <span className="settings-radio-checked" aria-hidden="true"><Check size={13} strokeWidth={2.8} absoluteStrokeWidth /></span>
        </div>
      </div>
      <p className="settings-sheet-note">LaundryMoe saat ini tersedia dalam Bahasa Indonesia.</p>
    </Sheet>
    <Sheet
      open={panel === 'area'}
      onClose={close}
      title="Area layanan"
      footer={
        <div className="settings-sheet-stack">
          <Button className="w-full" onClick={() => { close(); onOpen('branches') }}>Lihat cabang & cakupan</Button>
          <button type="button" className="settings-sheet-secondary" onClick={() => { close(); onOpen('addresses') }}>Kelola alamat jemput</button>
        </div>
      }
    >
      <div className="settings-sheet-card">
        <div className="settings-area-row">
          <span className="settings-area-pin" aria-hidden="true"><MapPin size={18} strokeWidth={2.2} absoluteStrokeWidth /></span>
          <div className="settings-sheet-copy">
            <strong>Surabaya & Sidoarjo</strong>
            <span>Cabang jemput-antar dipilih otomatis sesuai pin alamatmu saat memesan.</span>
          </div>
        </div>
      </div>
      <p className="settings-sheet-note">Lokasi dan cakupan cabang pada prototype ini menggunakan data demo.</p>
    </Sheet>
    <Sheet open={panel === 'logout'} onClose={close} title="Keluar dari akun?" footer={<div className="settings-logout-actions"><Button onClick={onLogout}>Keluar</Button><button type="button" className="settings-sheet-secondary" onClick={close}>Tetap masuk</button></div>}>
      <p className="settings-description">Kamu perlu masuk kembali untuk melihat pesanan dan mengelola akun. Alamat serta data akunmu tetap tersimpan di browser ini.</p>
    </Sheet>
  </div>
}
