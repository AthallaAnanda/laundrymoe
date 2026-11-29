import { useEffect, useRef } from 'react'
import { ArrowLeft, ChevronRight, MapPin } from 'lucide-react'
import illustration from '../assets/onboarding/welcome-illustration.webp'
export const welcomeHeroAsset = illustration

export default function WelcomeScreen({ onPhone, onDemo, onSkip, onArea, areaName, error }: {
  onPhone: () => void
  onDemo: () => void
  onSkip: () => void
  onArea?: () => void
  areaName?: string
  error?: string
}) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  return <div className="onboarding-welcome-page">
    <div className="onboarding-welcome-hero">
      <img src={illustration} alt="Logo LaundryMoe dikelilingi pakaian terlipat, kaus, deterjen, setrika, keranjang cucian, dan sepatu." width={1024} height={1024} draggable={false} decoding="async" />
      <header>
        <button type="button" className="onboarding-back" aria-label="Kembali" onClick={onSkip}><ArrowLeft size={20} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></button>
        <div className="onboarding-welcome-tools">
          <span className="onboarding-locale" aria-label="Bahasa Indonesia"><span className="indonesia-flag" aria-hidden="true" />ID</span>
          <button type="button" className="onboarding-welcome-skip" onClick={onSkip}>Lewati</button>
        </div>
      </header>
      <svg className="onboarding-hero-wave" viewBox="0 0 520 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 5 40 7 86 10 128 6 174 2 221 5 264 10 306 8 353 2 397 5 441 7 483 6 520 8V14H0Z" fill="white" /></svg>
    </div>
    <main className="onboarding-welcome-content" aria-labelledby="onboarding-welcome-heading">
      <h1 id="onboarding-welcome-heading" ref={heading} tabIndex={-1}>Selamat datang di LaundryMoe!</h1>
      <p>Masuk atau daftar untuk pesan jemput dan pantau cucianmu kapan saja.</p>
      <div className="onboarding-signin-actions">
        <button type="button" className="is-primary" onClick={onPhone}>Pakai nomor telepon</button>
        <button type="button" className="is-demo" onClick={onDemo}>Coba akun demo Rina</button>
      </div>
      {error && <p role="alert" className="onboarding-error">{error}</p>}
      <p className="onboarding-welcome-legal">Dengan masuk atau mendaftar, kamu menyetujui <span>Ketentuan layanan</span> dan <span>Kebijakan privasi</span>.</p>
      {onArea && <button type="button" className="onboarding-change-area" onClick={onArea} aria-label={`Ubah area layanan${areaName ? `, ${areaName}` : ''}`}><span className="onboarding-area-location"><MapPin size={17} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></span><span className="onboarding-area-copy"><small>Area layanan</small><strong>{areaName || 'Pilih area layanan'}</strong></span><span className="onboarding-area-edit">Ubah<ChevronRight size={15} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /></span></button>}
    </main>
  </div>
}
