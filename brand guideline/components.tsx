import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, Check, ChevronRight, MapPin, ReceiptText } from 'lucide-react'
import { BottomNav, Button, SectionTitle, Sheet, StatusPill, TopBar, type Tab } from '../src/ui'
import BookingProgress from '../src/components/BookingProgress'
import QuantityStepper from '../src/components/QuantityStepper'
import ServiceArt from '../src/components/ServiceArt'
import { services } from '../src/data'
import { serviceShort } from '../src/illustrations'
import { BOOKING_STEPS } from '../src/bookingFlow'
import type { StatusInfo } from '../src/data'
import '../src/index.css'
import '../src/customer.css'
import '../src/home.css'
import './playground.css'

function Sample({ number, title, source, children, wide = false }: { number: string; title: string; source: string; children: ReactNode; wide?: boolean }) {
  return <section className={`component-sample ${wide ? 'sample-wide' : ''}`}>
    <header className="sample-heading"><span>{number}</span><h2>{title}</h2><code>{source}</code></header>
    {children}
  </section>
}

const pill = (label: string, tone: StatusInfo['tone']): StatusInfo => ({ label, tone, hint: '' })

function ComponentPlayground() {
  const root = useRef<HTMLDivElement>(null)
  const [quantity, setQuantity] = useState(3)
  const [step, setStep] = useState(0)
  const [tab, setTab] = useState<Tab>('home')
  const [sheetOpen, setSheetOpen] = useState(false)
  const [message, setMessage] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout>>()

  const notify = (text: string) => {
    clearTimeout(timer.current)
    setMessage(text)
    timer.current = setTimeout(() => setMessage(''), 3500)
  }

  useEffect(() => () => clearTimeout(timer.current), [])
  useEffect(() => {
    const element = root.current
    if (!element || window.parent === window) return
    const report = () => window.parent.postMessage({ type: 'laundrymoe-preview-height', height: Math.ceil(element.getBoundingClientRect().height) + 2 }, window.location.origin)
    const observer = new ResizeObserver(report)
    observer.observe(element)
    report()
    window.addEventListener('load', report)
    return () => { observer.disconnect(); window.removeEventListener('load', report) }
  }, [])

  return <div ref={root} className="customer-app preview-root">
    <div className="preview-intro"><span>SUMBER LANGSUNG DARI APLIKASI</span><p>Inter · token customer · ilustrasi asli · interaksi demo lokal</p></div>
    <div className="preview-grid">
      <Sample number="A" title="Tombol & state" source="ui.tsx / Button">
        <div className="button-stack"><Button onClick={() => notify('Demo tombol utama: Pesan jemput.')}>Pesan jemput <ArrowRight size={18} /></Button><Button variant="soft" onClick={() => notify('Demo tombol sekunder: Lihat pesanan.')}>Lihat pesanan</Button><Button variant="ghost" onClick={() => notify('Demo tombol ghost: Kembali.')}>Kembali</Button><Button disabled>Lengkapi data dulu</Button></div>
        <p className="sample-footnote">Primary · soft · ghost · disabled<br />48 px · pill · Inter 16 / 600. Coba hover dan fokus dengan Tab.</p>
      </Sample>

      <Sample number="B" title="Status pesanan" source="ui.tsx / StatusPill">
        <p className="sample-caption">TONE GENERIK</p><div className="pill-row"><StatusPill s={pill('Penjemputan', 'amber')} /><StatusPill s={pill('Diproses', 'green')} /><StatusPill s={pill('Perlu tindakan', 'brand')} /><StatusPill s={pill('Selesai', 'neutral')} /></div>
        <p className="sample-caption status-caption">OVERRIDE STRIP KARTU PESANAN</p><div className="status-strip-examples"><div className="order-status-strip" data-kind="active" data-tone="green"><StatusPill s={pill('Diproses', 'green')} /><span>Cucian sedang dirawat.</span></div><div className="order-status-strip" data-kind="cancelled"><StatusPill s={pill('Dibatalkan', 'neutral')} /><span>Pesanan dibatalkan.</span></div><div className="order-status-strip" data-kind="complete"><StatusPill s={pill('Selesai', 'neutral')} /><span>Cucian sudah diserahkan.</span></div></div>
        <p className="sample-footnote">Warna strip mengikuti <code>customer.css</code>. Status disertai label dan penjelasan, bukan hanya warna.</p>
      </Sample>

      <Sample number="C" title="Pilihan layanan" source="Home.tsx · ServiceArt.tsx" wide>
        <div className="home-category-grid">{services.map(service => <button key={service.id} className="home-category" onClick={() => notify(`Demo layanan: ${service.name}.`)}>
          {(service.id === 'cks' || service.id === 'str') && <span className="home-category-badge">{service.id === 'cks' ? 'Favorit' : service.duration}</span>}
          <ServiceArt id={service.id} art="home-category-image" /><span>{serviceShort[service.id] ?? service.name}</span>
        </button>)}</div>
        <p className="sample-footnote">Pilihan layanan di beranda memakai ikon dan label singkat. Informasi lengkap tersedia di detail layanan.</p>
      </Sample>

      <Sample number="D" title="Progress & jumlah" source="BookingProgress · QuantityStepper">
        <BookingProgress step={step} />
        <div className="step-actions"><span>Langkah {step + 1} dari {BOOKING_STEPS.length}</span><button type="button" className="text-action" onClick={() => setStep((step + 1) % BOOKING_STEPS.length)}>Langkah berikutnya <ChevronRight size={16} /></button></div>
        <div className="quantity-example"><div><strong>Jumlah kantong</strong><span>1–9 kantong · contoh interaksi</span></div><QuantityStepper value={quantity} onChange={setQuantity} label="jumlah kantong" min={1} max={9} /></div>
        <p className="sample-footnote">Stepper memakai kontrol asli, termasuk batas minimum/maksimum dan input angka yang dapat diedit.</p>
      </Sample>

      <Sample number="E" title="Ikon layanan" source="ServiceArt.tsx">
        <div className="art-examples">{[['cks', 'Cuci Setrika'], ['ckl', 'Cuci Lipat'], ['str', 'Setrika'], ['bed', 'Bed Cover'], ['jeans', 'Jaket'], ['shoe', 'Sepatu']].map(([id, label]) => <div key={id}><ServiceArt id={id} art="size-12" /><span>{label}</span></div>)}</div>
        <p className="sample-footnote">Ilustrasi WebP transparan dari <code>src/assets/art/</code>. Ikon aksi di aplikasi memakai Lucide dengan stroke customer 1.8.</p>
      </Sample>

      <Sample number="F" title="Header, navigasi & bottom sheet" source="TopBar · BottomNav · Sheet" wide>
        <div className="navigation-layout"><div className="demo-phone customer-shell">
          <div className="customer-scroller">
            <TopBar title={tab === 'home' ? 'Mau cuci apa?' : tab === 'orders' ? 'Pesanan' : 'Akun'} />
            <div className="demo-phone-body">
              {tab === 'home' ? <><SectionTitle>Pilih layananmu</SectionTitle><div className="selected-service"><ServiceArt id="ckl" art="size-12" /><div><strong>Cuci Kering Lipat</strong><p>Hemat untuk harian</p></div><Check size={18} /></div><Button onClick={() => setSheetOpen(true)}>Pilih layanan <ArrowRight size={18} /></Button><p className="demo-hint">Coba buka bottom sheet atau pindah menu.</p></> : tab === 'orders' ? <><ReceiptText size={30} className="demo-section-icon" /><h3>Contoh halaman pesanan</h3><p className="demo-hint">Navigasi ini mengubah state demo. Data pesanan dan transaksi aplikasi tidak digunakan.</p><Button variant="soft" onClick={() => setTab('home')}>Kembali ke Beranda</Button></> : <><MapPin size={30} className="demo-section-icon" /><h3>Contoh halaman akun</h3><p className="demo-hint">Menu aktif memakai merah UI. Urutan menu asli: Beranda, Pesanan, Akun.</p><Button variant="ghost" onClick={() => setTab('home')}>Kembali ke Beranda</Button></>}
            </div>
          </div>
          <BottomNav tab={tab} onTab={setTab} />
          <Sheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Pilih layanan" footer={<Button className="w-full" onClick={() => { setSheetOpen(false); notify('Demo: Cuci Kering Lipat dipilih.') }}>Gunakan layanan ini</Button>}><div className="sheet-service"><ServiceArt id="ckl" art="size-12" /><div><strong>Cuci Kering Lipat</strong><p>2 hari · min. 3 kg</p></div></div><p className="sheet-description">Contoh bottom sheet asli. Tutup dengan tombol, area luar, tombol Escape, atau tarik handle ke bawah.</p></Sheet>
        </div><div className="navigation-notes"><span className="sample-caption">KOMPONEN YANG SAMA, STATE DEMO</span><h3>Sederhana di depan.<br />Lengkap saat dibutuhkan.</h3><ul><li><strong>TopBar</strong><span>Header putih; judul 18 px / 600.</span></li><li><strong>BottomNav</strong><span>Tiga menu; label 12 px; tanpa latar pil pada ikon aktif.</span></li><li><strong>Sheet</strong><span>Radius atas 20 px; backdrop 35%; footer terpisah.</span></li><li><strong>Akses keyboard</strong><span>Focus trap, Escape untuk tutup, dan fokus kembali ke pemicu.</span></li></ul><p className="sample-footnote">Logo aplikasi lama sengaja tidak dipakai sebagai contoh identitas baru. Komponen UI di sini mengimpor implementasi asli.</p></div></div>
      </Sample>
    </div>
    <div className={`preview-notice ${message ? 'is-visible' : ''}`} role="status" aria-live="polite" aria-atomic="true">{message}</div>
  </div>
}

createRoot(document.getElementById('root')!).render(<ComponentPlayground />)
