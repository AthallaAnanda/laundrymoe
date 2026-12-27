import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Bell, Check, ChevronRight, CircleHelp, Monitor, ReceiptText, Share, Smartphone } from 'lucide-react'
import BrandLogo from '@laundrymoe/ui/components/BrandLogo'
import { standaloneDisplay } from '@laundrymoe/domain/support'
import { Button } from '@laundrymoe/ui/ui'
import folded from '@laundrymoe/ui/assets/art/folded.webp'

type Platform = 'android' | 'ios' | 'desktop'
type InstallPrompt = { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: 'accepted' | 'dismissed' }> }
type InstallWindow = Window & { __installPrompt?: InstallPrompt }
const platforms: { id: Platform; label: string; browser: string; steps: string[] }[] = [
  { id: 'android', label: 'Android', browser: 'Chrome', steps: ['Buka LaundryMoe di Chrome.', 'Ketuk menu titik tiga di kanan atas.', 'Pilih “Instal aplikasi” atau “Tambahkan ke layar utama”.', 'Konfirmasi pemasangan, lalu buka ikon LaundryMoe.'] },
  { id: 'ios', label: 'iPhone', browser: 'Safari', steps: ['Buka LaundryMoe di Safari.', 'Ketuk Bagikan pada bilah browser.', 'Pilih “Add to Home Screen” atau “Tambahkan ke Layar Utama”.', 'Aktifkan “Open as Web App” jika tersedia, lalu ketuk “Add” atau “Tambah”.'] },
  { id: 'desktop', label: 'Desktop', browser: 'Chrome / Edge', steps: ['Buka LaundryMoe di Chrome atau Edge.', 'Klik ikon instalasi di bilah alamat jika tersedia, atau cari opsi instalasi di menu browser.', 'Pilih “Instal” pada dialog browser.', 'Buka LaundryMoe dari daftar aplikasi perangkatmu.'] },
]
function devicePlatform(): Platform {
  if (/iPad|iPhone|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) return 'ios'
  return /Android/.test(navigator.userAgent) ? 'android' : 'desktop'
}

export default function InstallGuide() {
  const [installed, setInstalled] = useState(standaloneDisplay)
  const [promptReady, setPromptReady] = useState(() => !!(window as InstallWindow).__installPrompt)
  const [platform, setPlatform] = useState<Platform>(devicePlatform)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const guide = useRef<HTMLElement>(null)
  const selected = platforms.find(value => value.id === platform)!
  useEffect(() => {
    const sync = () => setInstalled(standaloneDisplay())
    const ready = () => setPromptReady(true)
    const done = () => { setInstalled(true); setPromptReady(false); setNote('Pemasangan selesai. Buka LaundryMoe dari ikon di perangkatmu.') }
    const media = window.matchMedia('(display-mode: standalone)')
    media.addEventListener('change', sync)
    window.addEventListener('beforeinstallprompt', ready)
    window.addEventListener('appinstalled', done)
    return () => { media.removeEventListener('change', sync); window.removeEventListener('beforeinstallprompt', ready); window.removeEventListener('appinstalled', done) }
  }, [])
  const showGuide = () => {
    guide.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    guide.current?.focus({ preventScroll: true })
  }
  const install = async () => {
    const host = window as InstallWindow
    const prompt = host.__installPrompt
    if (!prompt) { showGuide(); return }
    setBusy(true)
    try {
      await prompt.prompt()
      const choice = await prompt.userChoice
      setNote(choice?.outcome === 'dismissed' ? 'Pemasangan dibatalkan. Kamu tetap bisa memakai LaundryMoe di browser atau mengikuti panduan di bawah.' : 'Permintaan pemasangan diterima browser. Tunggu hingga pemasangan selesai.')
    } catch {
      setNote('Dialog pemasangan belum tersedia. Ikuti panduan untuk browsermu di bawah.')
      showGuide()
    } finally {
      delete host.__installPrompt
      setPromptReady(false)
      setBusy(false)
    }
  }
  return <div className="install-content">
    <section className="install-hero" aria-label="Status pemasangan">
      <div className="install-art" aria-hidden="true"><span className="install-orbit" /><img className="install-folded" src={folded} alt="" /><div className="install-app-icon"><BrandLogo markOnly /></div><span className="install-art-label"><Check size={13} /> Cucian beres.</span></div>
      <div className="install-hero-copy"><span className="info-eyebrow">LAUNDRYMOE DI LAYAR UTAMA</span><h2>{installed ? 'LaundryMoe\nsudah terpasang' : 'Lebih mudah\ndari layar utama'}</h2><p>{installed ? 'Buka ikon LaundryMoe untuk melihat pesanan dan meminta bantuan.' : 'Pasang LaundryMoe agar lebih mudah membuka pesanan, progres cucian, dan bantuan.'}</p><span className="install-state" data-installed={installed}>{installed ? <Check size={14} /> : <ArrowDownToLine size={14} />}{installed ? 'Terpasang di perangkat ini' : promptReady ? 'Siap dipasang dari browser' : 'Gratis · tanpa toko aplikasi'}</span></div>
    </section>
    <section className="install-benefit-section"><h3>Lebih dekat dengan cucianmu</h3><ul className="install-benefits" aria-label="Keuntungan memasang aplikasi">
      <li><span><ReceiptText size={21} /></span><div><h4>Pesanan dalam satu tempat</h4><p>Cek jemput–antar, progres cucian, dan tagihan.</p></div></li>
      <li><span><Bell size={21} /></span><div><h4>Pembaruan mudah ditemukan</h4><p>Cek status dan tanggapan bantuan di kotak notifikasi aplikasi.</p></div></li>
      <li><span><Smartphone size={21} /></span><div><h4>Buka langsung dari layar utama</h4><p>Tampilan aplikasi tanpa perlu mencari tab browser.</p></div></li>
    </ul></section>
    {!installed && <section ref={guide} tabIndex={-1} className="install-manual" aria-label="Panduan pemasangan"><div className="install-guide-heading"><span className="info-eyebrow">PANDUAN SINGKAT</span><h3>Pasang sesuai perangkatmu</h3><p>Gunakan browser yang sesuai untuk hasil terbaik.</p></div><div className="install-platforms" role="group" aria-label="Perangkat pemasangan">{platforms.map(value => <button type="button" key={value.id} aria-pressed={platform === value.id} onClick={() => setPlatform(value.id)}>{value.id === 'desktop' ? <Monitor size={16} /> : <Smartphone size={16} />}{value.label}</button>)}</div><div className="install-instructions"><h4>{selected.label} · {selected.browser}</h4><ol>{selected.steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}{platform === 'ios' && index === 1 && <Share size={16} aria-hidden="true" />}</p></li>)}</ol><p className="install-browser-note"><CircleHelp size={16} />Jika dibuka dari WhatsApp atau Instagram, buka tautan ini di {selected.browser} terlebih dahulu. Opsi instalasi bergantung pada browser dan perangkat.</p></div></section>}
    <p className="install-data-note">Data prototype tetap tersimpan di browser ini. Instalasi tidak mencadangkan data atau mengaktifkan notifikasi perangkat.</p>
    <footer className="install-action"><p role="status" aria-live="polite">{note}</p>{installed ? <div className="install-complete"><Check size={20} /><span>Sudah siap digunakan</span></div> : <><Button disabled={busy} className="w-full" onClick={() => void install()}><ArrowDownToLine size={19} />{busy ? 'Membuka pemasangan…' : 'Pasang aplikasi'}</Button><button type="button" className="install-guide-link" onClick={showGuide}>Lihat panduan pemasangan<ChevronRight size={16} /></button></>}</footer>
  </div>
}
