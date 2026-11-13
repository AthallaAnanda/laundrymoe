import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, ChevronDown, CircleAlert, Loader2, MessageSquare, ShieldCheck, Smartphone } from 'lucide-react'
import { AuthError, completeDemoPhoneLogin, normalizePhone, requestDemoPhoneCode, verifyDemoPhoneCode, type DemoPhoneChallenge } from '../auth'
import { Sheet } from '../ui'
import { TermsContent } from './Info'

export default function PhoneOnboarding({ onComplete, onBack, onPassword }: {
  onComplete: (registered: boolean) => void; onBack: () => void; onPassword: () => void
}) {
  const [phase, setPhase] = useState<'phone' | 'create'>('phone')
  const [sheet, setSheet] = useState<'method' | 'code' | null>(null)
  const lastSheet = useRef<'method' | 'code'>('method')
  if (sheet) lastSheet.current = sheet
  const sheetContent = sheet ?? lastSheet.current
  const [phone, setPhone] = useState('')
  const [method, setMethod] = useState<DemoPhoneChallenge['method'] | null>(null)
  const [challenge, setChallenge] = useState<DemoPhoneChallenge | null>(null)
  const [proof, setProof] = useState('')
  const [code, setCode] = useState('')
  const [firstName, setFirstName] = useState(''); const [lastName, setLastName] = useState('')
  const [agreed, setAgreed] = useState(false); const [offers, setOffers] = useState(false)
  const [terms, setTerms] = useState(false)
  const [error, setError] = useState(''); const [fields, setFields] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false); const [retryAt, setRetryAt] = useState(0)
  const [resendAt, setResendAt] = useState(0); const [now, setNow] = useState(Date.now())
  const heading = useRef<HTMLHeadingElement>(null); const codeInput = useRef<HTMLInputElement>(null)
  const pending = useRef(false)
  const submittedCode = useRef('')
  const codeHintId = useId()
  const codeErrorId = useId()
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [phase])
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer) }, [])
  useEffect(() => { if (sheet === 'code') { const timer = window.setTimeout(() => codeInput.current?.focus(), 320); return () => clearTimeout(timer) } }, [sheet])
  let phoneValid = false
  try { normalizePhone(phone.startsWith('0') || phone.startsWith('+') || phone.startsWith('62') ? phone : `+62${phone}`); phoneValid = true } catch { /* Incomplete phone */ }
  const fullPhone = () => normalizePhone(phone.startsWith('0') || phone.startsWith('+') || phone.startsWith('62') ? phone : `+62${phone}`)
  const report = useCallback((exception: unknown) => {
    const failure = exception instanceof AuthError ? exception : new AuthError('Belum berhasil. Silakan coba lagi.')
    setError(failure.message); setFields(failure.fields); setRetryAt(failure.retryAt ?? 0)
  }, [])
  const clearError = () => { setError(''); setFields({}) }
  const openMethods = (event: FormEvent) => { event.preventDefault(); if (!phoneValid || busy) return; clearError(); setMethod(null); setSheet('method') }
  const sendCode = async () => {
    if (!method || pending.current || retryAt > Date.now()) return
    pending.current = true; setBusy(true); clearError()
    try {
      // Yield one frame so pending state is visible before the local simulation completes.
      await new Promise(resolve => window.setTimeout(resolve, 180))
      const next = requestDemoPhoneCode(fullPhone(), method)
      setChallenge(next); setCode(''); setResendAt(Math.max(Date.now() + 30000, next.resendAt)); setRetryAt(0); setSheet('code')
    } catch (exception) { report(exception) } finally { pending.current = false; setBusy(false) }
  }
  const verify = useCallback(async (value: string) => {
    if (!challenge || value.length !== 6 || pending.current) return
    submittedCode.current = `${challenge.id}:${value}`
    pending.current = true; setBusy(true); clearError()
    try {
      await new Promise(resolve => window.setTimeout(resolve, 180))
      const authorization = verifyDemoPhoneCode(challenge.id, value)
      const result = completeDemoPhoneLogin(authorization)
      if (result) onComplete(result.registered)
      else { setProof(authorization); setSheet(null); setPhase('create') }
    } catch (exception) { report(exception) } finally { pending.current = false; setBusy(false) }
  }, [challenge, onComplete, report])
  useEffect(() => {
    if (sheet === 'code' && code.length === 6 && submittedCode.current !== `${challenge?.id}:${code}`) void verify(code)
  }, [sheet, code, challenge, verify])
  const create = async (event: FormEvent) => {
    event.preventDefault(); if (pending.current) return
    pending.current = true; setBusy(true); clearError()
    try {
      await new Promise(resolve => window.setTimeout(resolve, 180))
      const result = completeDemoPhoneLogin(proof, { name: `${firstName.trim()} ${lastName.trim()}`.trim(), agreed, marketingOptIn: offers })
      if (result) onComplete(result.registered)
    } catch (exception) { report(exception) } finally { pending.current = false; setBusy(false) }
  }
  const closeSheet = () => { if (!pending.current) { setSheet(null); clearError() } }
  const updateCode = (input: string) => {
    if (busy) return
    const next = input.replace(/\D/g, '').slice(0, 6)
    if (next !== code) submittedCode.current = ''
    setCode(next); clearError()
  }
  const wait = Math.max(0, Math.ceil((Math.max(resendAt, retryAt) - now) / 1000))
  const errorPanel = error && <p role="alert" className="onboarding-error">{error}{retryAt > now && <span> Coba lagi dalam {Math.ceil((retryAt - now) / 1000)} detik.</span>}</p>
  return <div className="phone-onboarding-page" data-phase={phase}>
    <header className="onboarding-page-header"><button type="button" className="onboarding-back" aria-label={phase === 'create' ? 'Kembali ke nomor telepon' : 'Kembali'} disabled={busy} onClick={() => {
      if (phase === 'create') { setPhase('phone'); setProof(''); setCode(''); clearError() } else onBack()
    }}><ArrowLeft size={20} /></button>{phase === 'create' && <span>Buat akun</span>}</header>
    {phase === 'phone' ? <form className="onboarding-screen-form" onSubmit={openMethods} noValidate>
      <div className="onboarding-screen-body"><h1 ref={heading} tabIndex={-1}>Pakai nomor teleponmu</h1><p className="onboarding-screen-description">Masuk atau daftar dengan kode demo 6 digit.</p>
        <label className={`onboarding-phone-field ${phone ? 'has-value' : ''}`}><span className="onboarding-country-prefix"><span className="indonesia-flag" aria-label="Indonesia" /><ChevronDown size={12} /><span>+62</span></span><span className="onboarding-phone-input"><span>Nomor telepon</span><input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={event => { setPhone(event.target.value); clearError() }} aria-label="Nomor telepon" aria-invalid={!!fields.phone} placeholder="812 3456 7890" disabled={busy} /></span></label>
        <p className="onboarding-input-hint">Gunakan nomor Indonesia yang aktif.</p>{sheet === null && errorPanel}
      </div>
      <footer className="onboarding-screen-footer"><button type="submit" className="onboarding-primary" disabled={!phoneValid || busy}>Lanjutkan</button><button type="button" className="onboarding-text-button" onClick={onPassword}>Masuk dengan kata sandi</button><p className="onboarding-demo-note"><ShieldCheck size={14} />Verifikasi demo · Tidak mengirim SMS atau panggilan.</p></footer>
    </form> : <form className="onboarding-screen-form" onSubmit={event => void create(event)} noValidate>
      <div className="onboarding-screen-body"><h1 ref={heading} tabIndex={-1}>Buat akun LaundryMoe</h1>
        <label className={`onboarding-name-field ${firstName ? 'has-value' : ''}`}><span>Nama depan</span><input name="name" autoComplete="given-name" value={firstName} onChange={event => { setFirstName(event.target.value); clearError() }} placeholder="Nama depan" aria-invalid={!!fields.name} disabled={busy} /></label>
        <label className={`onboarding-name-field ${lastName ? 'has-value' : ''}`}><span>Nama belakang (opsional)</span><input name="lastName" autoComplete="family-name" value={lastName} onChange={event => { setLastName(event.target.value); clearError() }} placeholder="Nama belakang (opsional)" disabled={busy} /></label>
        <p className="onboarding-input-hint">Kami pakai nama ini untuk pesananmu.</p>{errorPanel}
        {fields.code && <button type="button" className="onboarding-text-button" onClick={() => { setPhase('phone'); clearError() }}>Minta kode baru</button>}
      </div>
      <footer className="onboarding-screen-footer"><label className="onboarding-consent"><input type="checkbox" name="agreed" checked={agreed} onChange={event => { setAgreed(event.target.checked); clearError() }} disabled={busy} /><span>Saya menyatakan informasi ini benar dan menyetujui <button type="button" onClick={() => setTerms(true)}>ketentuan layanan dan privasi</button> LaundryMoe.</span></label>
        <label className="onboarding-consent"><input type="checkbox" checked={offers} onChange={event => setOffers(event.target.checked)} disabled={busy} /><span>Saya ingin menerima penawaran dan promo laundry.</span></label>
        <button type="submit" className="onboarding-primary" disabled={firstName.trim().length < 2 || !agreed || busy}>{busy ? <Loader2 className="animate-spin" size={18} /> : 'Buat akun'}</button><p className="onboarding-demo-note">Akun demo disimpan di browser ini.</p>
      </footer>
    </form>}
    <Sheet open={sheet !== null} onClose={closeSheet} variant="verification" title={sheetContent === 'code' ? 'Masukkan kode demo' : 'Pilih cara mendapatkan kode'}>
      <div className={`phone-sheet-content ${sheetContent === 'code' ? 'phone-sheet-code' : 'phone-sheet-method'}`}>
        <p className="phone-sheet-description">{sheetContent === 'code' ? 'Kode demo untuk' : 'Kami buat kode demo 6 digit untuk:'} <strong>{challenge && sheetContent === 'code' ? challenge.phone : phoneValid ? fullPhone() : phone}</strong></p>
        {sheetContent === 'method' ? <><div className="phone-method-list" role="radiogroup" aria-label="Metode kode simulasi">{([{ id: 'sms', label: 'SMS', Icon: MessageSquare }, { id: 'call', label: 'Panggilan telepon', Icon: Smartphone }] as const).map(({ id, label, Icon }) => <label key={id} data-selected={method === id}><Icon size={20} /><span>{label}</span><input type="radio" name="code-method" value={id} checked={method === id} onChange={() => { setMethod(id); clearError() }} disabled={busy} /></label>)}</div>{errorPanel}<button type="button" className="onboarding-primary" disabled={!method || busy || retryAt > now} onClick={() => void sendCode()}>{busy ? <><Loader2 className="animate-spin" size={18} /><span className="sr-only">Membuat kode</span></> : 'Dapatkan kode'}</button></> : <form onSubmit={event => { event.preventDefault(); if (code.length === 6 && !busy) void verify(code) }}>
          <label className={`phone-code-field ${fields.code ? 'has-error' : ''}`} aria-busy={busy}><span className="sr-only">Kode verifikasi 6 digit</span><input ref={codeInput} name="code" type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={event => updateCode(event.target.value)} onPaste={event => { event.preventDefault(); updateCode(event.clipboardData.getData('text')) }} placeholder="------" aria-invalid={!!fields.code} aria-describedby={`${codeHintId}${error ? ` ${codeErrorId}` : ''}`} readOnly={busy} /><span className="phone-code-status" aria-hidden="true">{busy ? <Loader2 className="animate-spin" size={22} /> : fields.code ? <CircleAlert size={20} /> : null}</span></label>
          {error && <p id={codeErrorId} role="alert" className="phone-code-error">{error}</p>}
          <p className="phone-resend">Perlu kode baru? <button type="button" disabled={wait > 0 || busy} onClick={() => void sendCode()}>{wait > 0 ? `Buat ulang (0:${String(wait).padStart(2, '0')})` : 'Buat kode baru'}</button></p>
          <div className="phone-code-demo"><span>Kode demo: <strong>{challenge?.code}</strong></span><button type="button" disabled={busy} onClick={() => { updateCode(challenge?.code ?? ''); codeInput.current?.focus() }}>Gunakan kode</button></div>
          <p id={codeHintId} className="phone-code-hint" role="status">{busy ? 'Memeriksa kode…' : 'Kode diperiksa otomatis setelah 6 digit terisi.'}</p>
        </form>}
      </div>
    </Sheet>
    <Sheet open={terms} onClose={() => setTerms(false)} title="Ketentuan & privasi"><TermsContent /></Sheet>
  </div>
}
