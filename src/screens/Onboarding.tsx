import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ChevronRight, MapPin } from 'lucide-react'
import BrandLogo from '../components/BrandLogo'
import PickupAreaArt from '../components/PickupAreaArt'
import WelcomeScreen, { welcomeHeroAsset } from '../components/WelcomeScreen'
import { ONBOARDING_KEY, loginDemo } from '../auth'
import { branches } from '../store'

export const ONBOARDING_AREA_KEY = 'lm-onboarding-area'
export function onboardingDone() { try { return localStorage.getItem(ONBOARDING_KEY) === 'done' } catch { return false } }
export function onboardingArea() { try { return branches.find(branch => branch.id === localStorage.getItem(ONBOARDING_AREA_KEY)) ?? branches[0] } catch { return branches[0] } }

export default function Onboarding({ onDone, onAuthenticate, onDemo, initialScreen = 'splash' }: {
  onDone: () => void; onAuthenticate: (entry: 'phone' | 'password') => void; onDemo: () => void; initialScreen?: 'splash' | 'welcome'
}) {
  const [screen, setScreen] = useState<'splash' | 'area' | 'welcome'>(initialScreen)
  const [area, setArea] = useState(onboardingArea)
  const [error, setError] = useState('')
  const [ownsStartup] = useState(() => initialScreen === 'splash' && !!document.getElementById('startup-splash'))
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    if (!ownsStartup || screen === 'splash') return
    // A new <img decoding="async"> can need another decode even after preloading.
    // Keep the original animated surface until the actual committed hero is ready.
    let cancelled = false
    let frame = 0
    const hero = document.querySelector<HTMLImageElement>('.onboarding-welcome-hero > img')
    const ready = hero ? hero.decode().catch(() => {}) : Promise.resolve()
    ready.then(() => {
      if (cancelled) return
      frame = requestAnimationFrame(() => {
        document.getElementById('startup-splash')?.remove()
        document.documentElement.removeAttribute('data-starting')
      })
    })
    return () => { cancelled = true; cancelAnimationFrame(frame) }
  }, [ownsStartup, screen])
  useEffect(() => {
    if (screen !== 'splash') { heading.current?.focus({ preventScroll: true }); return }
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const duration = reduced ? 250 : 1700
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const photo = new Image()
    photo.src = welcomeHeroAsset
    // Keep the opaque splash until both the minimum duration and photo decoding finish.
    const photoReady = photo.decode().catch(() => { /* Welcome still renders if the photo is unavailable. */ })
    const delay = new Promise<void>(resolve => { timer = setTimeout(resolve, duration) })
    Promise.all([photoReady, delay]).then(() => { if (!cancelled) setScreen('welcome') })
    return () => { cancelled = true; clearTimeout(timer) }
  }, [screen])
  useEffect(() => { document.querySelector('meta[name="theme-color"]')?.setAttribute('content', screen === 'splash' ? '#E60023' : '#FFFFFF') }, [screen])
  const markDone = () => { try { localStorage.setItem(ONBOARDING_KEY, 'done') } catch { /* Optional */ } }
  const finish = () => { markDone(); onDone() }
  const authenticate = (entry: 'phone' | 'password') => { markDone(); onAuthenticate(entry) }
  if (screen === 'splash' && ownsStartup) return <div data-startup-owner className="onboarding-splash" aria-hidden="true" />
  if (screen === 'splash') return <div className="onboarding-splash" aria-label="Memuat LaundryMoe" role="status">
    <div className="onboarding-splash-logo"><BrandLogo inverse /></div>
    <div className="onboarding-loading" aria-hidden="true"><i /><i /><i /></div>
  </div>

  if (screen === 'area') return <div className="onboarding-area-page">
    <PickupAreaArt />
    <section className="onboarding-area-content" aria-labelledby="onboarding-area-heading">
      <div className="onboarding-area-title"><h1 id="onboarding-area-heading" ref={heading} tabIndex={-1}>Di mana kami<br />jemput?</h1><button type="button" className="onboarding-text-button" onClick={finish}>Pilih nanti</button></div>
      <p>Pilih area untuk mulai menjelajah LaundryMoe.</p>
      <div className="onboarding-area-list">{branches.map(branch => <button type="button" key={branch.id} onClick={() => {
        setArea(branch)
        try { localStorage.setItem(ONBOARDING_AREA_KEY, branch.id) } catch { /* Optional */ }
        setScreen('welcome')
      }}><span className="onboarding-area-icon"><MapPin size={19} aria-hidden="true" /></span><span><strong>{branch.name.replace('LaundryMoe ', '')}</strong><small>{branch.address.replace(' · lokasi demo', '')}</small></span><ChevronRight size={18} aria-hidden="true" /></button>)}</div>
      <p className="onboarding-area-note">Area demo · Jangkauan jemput diperiksa dari titik alamatmu.</p>
    </section>
  </div>

  return <WelcomeScreen onPhone={() => authenticate('phone')} onPassword={() => authenticate('password')} onSkip={finish} onArea={() => setScreen('area')} areaName={area.name.replace('LaundryMoe ', '')} error={error} onDemo={() => { try { loginDemo(); markDone(); onDemo() } catch (exception) { setError(exception instanceof Error ? exception.message : 'Akun demo belum tersedia.') } }} />
}
