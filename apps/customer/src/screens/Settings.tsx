import { useState } from 'react'
import { Bell, Check, ChevronRight, MapPin } from 'lucide-react'
import { setState, useStore } from '@laundrymoe/domain/store'
import { Button, Sheet, TopBar } from '@laundrymoe/ui/ui'
import type { Page } from '../App'
import '../settings.css'

type Panel = 'notifications' | 'language' | 'area' | 'logout' | null

export default function Settings({ onBack, onOpen, onLogout }: { onBack: () => void; onOpen: (page: Page) => void; onLogout: () => void }) {
  const addresses = useStore(state => state.addresses)
  const promo = useStore(state => state.preferences?.promoNotifications !== false)
  const [panel, setPanel] = useState<Panel>(null)
  const [notice, setNotice] = useState('')
  const rows: { label: string; value?: string; action: () => void; danger?: boolean }[] = [
    { label: 'Informasi akun', action: () => onOpen('profile') },
    { label: 'Alamat tersimpan', value: addresses.length ? `${addresses.length} alamat` : 'Belum ditambahkan', action: () => onOpen('addresses') },
    { label: 'Preferensi notifikasi', value: promo ? 'Aktif' : 'Promo nonaktif', action: () => setPanel('notifications') },
    { label: 'Bahasa aplikasi', value: 'Bahasa Indonesia', action: () => setPanel('language') },
    { label: 'Area layanan', value: 'Surabaya & Sidoarjo', action: () => setPanel('area') },
    { label: 'Ketentuan & privasi', action: () => onOpen('terms') },
    { label: 'Keluar dari akun', action: () => setPanel('logout'), danger: true },
  ]
  const togglePromo = () => {
    setState(() => ({ preferences: { promoNotifications: !promo } }))
    setNotice(`Notifikasi promo ${promo ? 'dinonaktifkan' : 'diaktifkan'}.`)
  }
  const close = () => { setPanel(null); setNotice('') }
  return <div className="customer-page settings-page">
    <TopBar title="Pengaturan" onBack={onBack} />
    <div className="page-body">
      <nav className="settings-list" aria-label="Pengaturan akun">{rows.map(row => <button key={row.label} className="settings-row" data-danger={row.danger || undefined} onClick={row.action}>
        <span className="settings-label">{row.label}</span>
        {row.value && <span className="settings-value">{row.value}</span>}
        <ChevronRight size={18} aria-hidden="true" />
      </button>)}</nav>
      <p className="settings-caption">LaundryMoe · Cucian beres, hari lebih ringan.</p>
    </div>
    <Sheet open={panel === 'notifications'} onClose={close} title="Preferensi notifikasi">
      <p className="settings-description">Atur informasi yang ingin kamu terima di kotak notifikasi LaundryMoe.</p>
      <div className="settings-essential"><span className="icon-well"><Bell size={20} /></span><div><h3>Pembaruan pesanan</h3><p>Status cucian, jemput–antar, tagihan, pembayaran, dan bantuan tetap tersedia di Notifikasi.</p><span className="settings-status"><Check size={14} /> Selalu aktif</span></div></div>
      <div className="settings-preference"><div><h3>Promo & penawaran</h3><p>Informasi promo dan penawaran LaundryMoe yang baru.</p></div><button type="button" role="switch" aria-checked={promo} aria-label="Notifikasi promo dan penawaran" className="settings-switch" onClick={togglePromo}><span /></button></div>
      <p className="settings-description settings-storage-note">Pengaturan tersimpan di browser ini dan berlaku untuk kotak notifikasi aplikasi demo. Ini tidak mengaktifkan notifikasi perangkat atau pesan WhatsApp.</p>
      <p role="status" className="settings-save-status">{notice}</p>
      <Button variant="ghost" className="w-full" onClick={() => { close(); onOpen('inbox') }}>Buka kotak notifikasi</Button>
    </Sheet>
    <Sheet open={panel === 'language'} onClose={close} title="Bahasa aplikasi">
      <p className="settings-description">LaundryMoe saat ini tersedia dalam Bahasa Indonesia.</p>
      <div className="settings-language"><div><strong>Bahasa Indonesia</strong><span>Bahasa aplikasi saat ini</span></div><Check size={20} aria-label="Bahasa aktif" /></div>
    </Sheet>
    <Sheet open={panel === 'area'} onClose={close} title="Area layanan" footer={<Button className="w-full" onClick={() => { close(); onOpen('branches') }}>Lihat cabang & cakupan</Button>}>
      <div className="settings-area"><span className="icon-well"><MapPin size={22} /></span><div><h3>Surabaya & Sidoarjo</h3><p>Layanan jemput–antar mengikuti lokasi alamatmu dan cakupan cabang.</p></div></div>
      <p className="settings-description">Cabang yang melayani dipilih berdasarkan pin alamat saat membuat pesanan. Simpan alamat yang sesuai untuk memeriksa jangkauan layanan.</p>
      <p className="settings-description">Lokasi dan cakupan cabang pada prototype ini menggunakan data demo.</p>
      <button className="text-action" onClick={() => { close(); onOpen('addresses') }}>Kelola alamat jemput <ChevronRight size={16} /></button>
    </Sheet>
    <Sheet open={panel === 'logout'} onClose={close} title="Keluar dari akun?" footer={<div className="settings-logout-actions"><Button onClick={onLogout}>Keluar</Button><Button variant="ghost" onClick={close}>Tetap masuk</Button></div>}>
      <p className="settings-description">Kamu perlu masuk kembali untuk melihat pesanan dan mengelola akun. Alamat serta data akunmu tetap tersimpan di browser ini.</p>
    </Sheet>
  </div>
}
