import { useEffect, useRef, useState } from 'react'
import { ArrowDownToLine, Bell, Check, ChevronRight, CircleHelp, Monitor, ReceiptText, Share, Smartphone } from 'lucide-react'
import { standaloneDisplay } from '../support'
import { Button } from '../ui'
import installHero from '../assets/art/install-hero.webp'

type Platform = 'android' | 'ios' | 'desktop'
type InstallPrompt = { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: 'accepted' | 'dismissed' }> }
type InstallWindow = Window & { __installPrompt?: InstallPrompt }
const platforms: { id: Platform; label: string; browser: string; steps: string[] }[] = [
  { id: 'android', label: 'Android', browser: 'Chrome', steps: ['Buka LaundryMoe di Chrome.', 'Ketuk menu titik tiga di kanan atas.', 'Pilih “Instal aplikasi”, lalu konfirmasi.'] },
  { id: 'ios', label: 'iPhone', browser: 'Safari', steps: ['Buka LaundryMoe di Safari.', 'Ketuk tombol Bagikan di bawah.', 'Pilih “Tambahkan ke Layar Utama”, lalu ketuk “Tambah”.'] },
  { id: 'desktop', label: 'Desktop', browser: 'Chrome / Edge', steps: ['Buka LaundryMoe di Chrome atau Edge.', 'Klik ikon pasang di kanan bilah alamat.', 'Klik “Instal” untuk menyimpan ke perangkat.'] },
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
  return (
    <div className="install-content">
      <section className="install-hero" aria-label="Status pemasangan">
        <div className="install-hero-media">
          <img src={installHero} alt="Ilustrasi ikon aplikasi LaundryMoe di layar utama ponsel" width={1280} height={714} decoding="async" />
        </div>
        <div className="install-hero-copy">
          <h2>{installed ? 'Sudah terpasang' : 'Akses lebih cepat'}</h2>
          <p>{installed ? 'Buka LaundryMoe langsung dari layar utamamu.' : 'Buka LaundryMoe dalam sekali ketuk, tanpa lewat browser.'}</p>
          <span className="install-state" data-installed={installed}>
            {installed ? <Check size={13} strokeWidth={2.5} absoluteStrokeWidth /> : <ArrowDownToLine size={13} strokeWidth={2.2} absoluteStrokeWidth />}
            {installed ? 'Terpasang di perangkat ini' : promptReady ? 'Siap dipasang' : 'Gratis, langsung dari browser'}
          </span>
        </div>
      </section>

      <section className="install-benefit-section" aria-label="Keuntungan memasang aplikasi">
        <h3 className="install-section-label">Yang kamu dapat</h3>
        <ul className="install-benefits">
          <li>
            <span className="install-benefit-icon" aria-hidden="true"><Smartphone size={18} strokeWidth={2} absoluteStrokeWidth /></span>
            <div>
              <h4>Sekali ketuk dari layar utama</h4>
              <p>Terbuka penuh layaknya aplikasi.</p>
            </div>
          </li>
          <li>
            <span className="install-benefit-icon" aria-hidden="true"><ReceiptText size={18} strokeWidth={2} absoluteStrokeWidth /></span>
            <div>
              <h4>Pantau pesanan lebih praktis</h4>
              <p>Cek jemput-antar, progres cucian, dan tagihan.</p>
            </div>
          </li>
          <li>
            <span className="install-benefit-icon" aria-hidden="true"><Bell size={18} strokeWidth={2} absoluteStrokeWidth /></span>
            <div>
              <h4>Ringan di penyimpanan</h4>
              <p>Tanpa unduh besar, hemat memori perangkat.</p>
            </div>
          </li>
        </ul>
      </section>

      {!installed && (
        <section ref={guide} tabIndex={-1} className="install-manual" aria-label="Panduan pemasangan">
          <h3 className="install-section-label">Cara pasang</h3>
          <div className="install-manual-card">
            <div className="install-platforms" role="group" aria-label="Perangkat pemasangan">
              {platforms.map(value => (
                <button type="button" key={value.id} aria-pressed={platform === value.id} onClick={() => setPlatform(value.id)}>
                  {value.id === 'desktop' ? <Monitor size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /> : <Smartphone size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}
                  {value.label}
                </button>
              ))}
            </div>
            <div className="install-instructions">
              <h4>{selected.label} ({selected.browser})</h4>
              <ol>
                {selected.steps.map((step, index) => (
                  <li key={step}>
                    <span>{index + 1}</span>
                    <p>{step}{platform === 'ios' && index === 1 && <Share size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />}</p>
                  </li>
                ))}
              </ol>
              <p className="install-browser-note">
                <CircleHelp size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                Dari WhatsApp atau Instagram? Buka tautan di {selected.browser} dulu.
              </p>
            </div>
          </div>
        </section>
      )}

      <p className="install-data-note">Data demo tetap tersimpan di browser ini.</p>

      <footer className="install-action">
        {note && <p role="status" aria-live="polite">{note}</p>}
        {installed ? (
          <div className="install-complete"><Check size={18} strokeWidth={2.5} absoluteStrokeWidth /><span>Sudah siap digunakan</span></div>
        ) : (
          <>
            <Button disabled={busy} className="w-full" onClick={() => void install()}>
              <ArrowDownToLine size={18} strokeWidth={2.2} absoluteStrokeWidth />
              {busy ? 'Membuka pemasangan…' : 'Pasang sekarang'}
            </Button>
            <button type="button" className="install-guide-link" onClick={showGuide}>
              Cara pasang
              <ChevronRight size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
            </button>
          </>
        )}
      </footer>
    </div>
  )
}
