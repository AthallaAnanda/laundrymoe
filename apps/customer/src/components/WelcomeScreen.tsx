import { useEffect, useRef } from 'react'
import { ArrowLeft, ChevronRight, KeyRound, MapPin, Phone, UserRound } from 'lucide-react'
import illustration from '@laundrymoe/ui/assets/onboarding/welcome-illustration.webp'
export const welcomeHeroAsset = illustration

export default function WelcomeScreen({ onPhone, onPassword, onDemo, onSkip, onArea, areaName, error }: {
  onPhone: () => void
  onPassword: () => void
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
      <header><button type="button" className="onboarding-back" aria-label="Kembali" onClick={onSkip}><ArrowLeft size={22} aria-hidden="true" /></button><div className="onboarding-welcome-tools"><span className="onboarding-locale" aria-label="Bahasa Indonesia"><span className="indonesia-flag" aria-hidden="true" />ID</span><button type="button" className="onboarding-welcome-skip" onClick={onSkip}>Lewati</button></div></header>
      <svg className="onboarding-hero-wave" viewBox="0 0 520 14" preserveAspectRatio="none" aria-hidden="true"><path d="M0 5 40 7 86 10 128 6 174 2 221 5 264 10 306 8 353 2 397 5 441 7 483 6 520 8V14H0Z" fill="white" /></svg>
    </div>
    <section className="onboarding-welcome-content" aria-labelledby="onboarding-welcome-heading">
      <h1 id="onboarding-welcome-heading" ref={heading} tabIndex={-1}>Halo!</h1>
      <p>Masuk atau daftar untuk pesan jemput dan pantau cucianmu.</p>
      <div className="onboarding-signin-actions">
        <button type="button" onClick={onPhone}><Phone size={20} aria-hidden="true" />Pakai nomor telepon</button>
        <button type="button" onClick={onPassword}><KeyRound size={20} aria-hidden="true" />Masuk dengan kata sandi</button>
        <button type="button" onClick={onDemo}><UserRound size={20} aria-hidden="true" />Coba akun demo Rina</button>
      </div>
      {error && <p role="alert" className="onboarding-error">{error}</p>}
      {onArea && <button type="button" className="onboarding-change-area" onClick={onArea} aria-label={`Ubah area layanan${areaName ? `, ${areaName}` : ''}`}><span className="onboarding-area-location"><MapPin size={19} aria-hidden="true" /></span><span className="onboarding-area-copy"><small>Area layanan</small><strong>{areaName || 'Pilih area layanan'}</strong></span><span className="onboarding-area-edit">Ubah<ChevronRight size={16} aria-hidden="true" /></span></button>}
    </section>
  </div>
}
