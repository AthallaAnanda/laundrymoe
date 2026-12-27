import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { flushSync } from 'react-dom'
import { ArrowLeft, ChevronRight, Clock, Loader2, MessageSquare, PhoneCall, ShieldCheck, X } from 'lucide-react'
import { AuthError, completeDemoPhoneLogin, normalizePhone, requestDemoPhoneCode, validEmail, verifyDemoPhoneCode, type DemoPhoneChallenge } from '../auth'
import { Sheet } from '../ui'
import { TermsContent } from './Info'

type Phase = 'phone' | 'method' | 'code' | 'create' | 'email'

function formatLocalPhoneInput(raw: string) {
  let digits = raw.replace(/\D/g, '')
  if (digits.startsWith('62') && (raw.trim().startsWith('+') || digits.startsWith('628'))) digits = digits.slice(2)
  digits = digits.slice(0, 13)
  if (digits.startsWith('0')) {
    if (digits.length <= 4) return digits
    if (digits.length <= 8) return `${digits.slice(0, 4)}-${digits.slice(4)}`
    return `${digits.slice(0, 4)}-${digits.slice(4, 8)}-${digits.slice(8)}`
  }
  if (digits.length <= 3) return digits
  if (digits.length <= 7) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 7)}-${digits.slice(7)}`
}

function formatPhoneDisplay(e164: string) {
  const digits = e164.replace(/\D/g, '')
  if (!digits.startsWith('62')) return e164
  return `+62 ${formatLocalPhoneInput(digits.slice(2))}`
}

export default function PhoneOnboarding({ onComplete, onBack }: {
  onComplete: (registered: boolean) => void; onBack: () => void
}) {
  const [phase, setPhase] = useState<Phase>('phone')
  const [phone, setPhone] = useState('')
  const [method, setMethod] = useState<DemoPhoneChallenge['method'] | null>(null)
  const [challenge, setChallenge] = useState<DemoPhoneChallenge | null>(null)
  const [proof, setProof] = useState('')
  const [code, setCode] = useState('')
  const [codeFocused, setCodeFocused] = useState(false)
  const [firstName, setFirstName] = useState(''); const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [agreed, setAgreed] = useState(false); const [offers, setOffers] = useState(false)
  const [terms, setTerms] = useState(false)
  const [error, setError] = useState(''); const [fields, setFields] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false); const [retryAt, setRetryAt] = useState(0)
  const [resendAt, setResendAt] = useState(0); const [now, setNow] = useState(Date.now())
  const heading = useRef<HTMLHeadingElement>(null)
  const codeInput = useRef<HTMLInputElement>(null)
  const emailInput = useRef<HTMLInputElement>(null)
  const pending = useRef(false)
  const submittedCode = useRef('')
  const codeHintId = useId()
  const codeErrorId = useId()
  useEffect(() => {
    if (phase !== 'code' && phase !== 'email') heading.current?.focus({ preventScroll: true })
  }, [phase])
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer) }, [])
  let phoneValid = false
  try { normalizePhone(phone.startsWith('0') || phone.startsWith('+') || phone.startsWith('62') ? phone : `+62${phone}`); phoneValid = true } catch { /* Incomplete phone */ }
  const fullPhone = () => normalizePhone(phone.startsWith('0') || phone.startsWith('+') || phone.startsWith('62') ? phone : `+62${phone}`)
  const displayPhone = challenge?.phone ? formatPhoneDisplay(challenge.phone) : phoneValid ? formatPhoneDisplay(fullPhone()) : phone
  const report = useCallback((exception: unknown) => {
    const failure = exception instanceof AuthError ? exception : new AuthError('Belum berhasil. Silakan coba lagi.')
    setError(failure.message); setFields(failure.fields); setRetryAt(failure.retryAt ?? 0)
  }, [])
  const clearError = () => { setError(''); setFields({}) }
  const openMethods = (event: FormEvent) => {
    event.preventDefault()
    if (!phoneValid || busy) return
    clearError()
    setPhase('method')
  }
  const sendCode = (chosen?: DemoPhoneChallenge['method']) => {
    const targetMethod = chosen ?? method
    if (!targetMethod || pending.current || retryAt > Date.now()) return
    pending.current = true; setBusy(true); clearError()
    try {
      const next = requestDemoPhoneCode(fullPhone(), targetMethod)
      // Mount the input while the tap gesture can still open the iOS keyboard.
      flushSync(() => {
        setMethod(targetMethod)
        setChallenge(next)
        setCode('')
        setResendAt(Math.max(Date.now() + 30000, next.resendAt))
        setRetryAt(0)
        setPhase('code')
        setBusy(false)
      })
      codeInput.current?.focus({ preventScroll: true })
    } catch (exception) { report(exception) } finally { pending.current = false; setBusy(false) }
  }
  const verify = useCallback((value: string) => {
    if (!challenge || value.length !== 6 || pending.current) return
    submittedCode.current = `${challenge.id}:${value}`
    pending.current = true; setBusy(true); clearError()
    try {
      const authorization = verifyDemoPhoneCode(challenge.id, value)
      const result = completeDemoPhoneLogin(authorization)
      if (result) onComplete(result.registered)
      else { setProof(authorization); setPhase('create') }
    } catch (exception) { report(exception) } finally { pending.current = false; setBusy(false) }
  }, [challenge, onComplete, report])
  useEffect(() => {
    if (phase === 'code' && code.length === 6 && submittedCode.current !== `${challenge?.id}:${code}`) void verify(code)
  }, [phase, code, challenge, verify])
  const continueToEmail = (event: FormEvent) => {
    event.preventDefault()
    if (firstName.trim().length < 2 || busy) return
    clearError()
    flushSync(() => { setPhase('email') })
    emailInput.current?.focus({ preventScroll: true })
  }
  const create = (event: FormEvent) => {
    event.preventDefault(); if (pending.current) return
    const trimmedEmail = email.trim()
    if (!validEmail(trimmedEmail)) {
      setError('Isi alamat email yang valid.')
      setFields({ email: 'Isi alamat email yang valid.' })
      return
    }
    pending.current = true; setBusy(true); clearError()
    try {
      const result = completeDemoPhoneLogin(proof, {
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        email: trimmedEmail,
        agreed,
        marketingOptIn: offers,
      })
      if (result) onComplete(result.registered)
    } catch (exception) { report(exception) } finally { pending.current = false; setBusy(false) }
  }
  const updateCode = (input: string) => {
    if (busy) return
    const next = input.replace(/\D/g, '').slice(0, 6)
    if (next !== code) submittedCode.current = ''
    setCode(next); clearError()
  }
  const handleBack = () => {
    if (busy) return
    clearError()
    if (phase === 'method') { setPhase('phone'); return }
    if (phase === 'code') { setCode(''); setPhase('method'); return }
    if (phase === 'create') { setProof(''); setCode(''); setPhase('phone'); return }
    if (phase === 'email') { setPhase('create'); return }
    onBack()
  }
  const wait = Math.max(0, Math.ceil((Math.max(resendAt, retryAt) - now) / 1000))
  const formattedWait = `00:${String(wait).padStart(2, '0')}`
  const emailValid = validEmail(email.trim())
  const errorPanel = error && <p role="alert" className="onboarding-error">{error}{retryAt > now && <span> Coba lagi dalam {Math.ceil((retryAt - now) / 1000)} detik.</span>}</p>
  const backLabel = phase === 'method'
    ? 'Kembali ke nomor telepon'
    : phase === 'code'
      ? 'Kembali ke metode verifikasi'
      : phase === 'create'
        ? 'Kembali ke nomor telepon'
        : phase === 'email'
          ? 'Kembali ke pengisian nama'
          : 'Kembali'

  return <div className="phone-onboarding-page" data-phase={phase}>
    <header className="onboarding-page-header">
      <button type="button" className="onboarding-back is-plain" aria-label={backLabel} disabled={busy} onClick={handleBack}>
        <ArrowLeft size={21} strokeWidth={2} absoluteStrokeWidth />
      </button>
      {phase === 'phone' && <span className="onboarding-locale" aria-label="Bahasa Indonesia"><span className="indonesia-flag" aria-hidden="true" />ID</span>}
    </header>

    {phase === 'phone' && <form className="onboarding-screen-form" onSubmit={openMethods} noValidate>
      <div className="onboarding-screen-body">
        <h1 ref={heading} tabIndex={-1}>Pakai nomor teleponmu</h1>
        <p className="onboarding-screen-description">Masuk atau daftar dengan kode demo 6 digit.</p>
        <div className={`onboarding-phone-group ${phone ? 'has-value' : ''}`}>
          <span className="onboarding-field-label">Nomor telepon<span aria-hidden="true">*</span></span>
          <label className="onboarding-phone-field">
            <span className="onboarding-country-prefix"><span className="indonesia-flag" aria-label="Indonesia" /><span>+62</span></span>
            <span className="onboarding-phone-input">
              <input name="phone" type="tel" inputMode="tel" autoComplete="tel-national" enterKeyHint="next" value={phone} onChange={event => { setPhone(formatLocalPhoneInput(event.target.value)); clearError() }} aria-label="Nomor telepon" aria-invalid={!!fields.phone} placeholder="812-3456-7890" disabled={busy} />
            </span>
          </label>
        </div>
        <p className="onboarding-input-hint">Gunakan nomor Indonesia yang aktif.</p>{errorPanel}
      </div>
      <footer className="onboarding-screen-footer">
        <button type="submit" className="onboarding-primary" disabled={!phoneValid || busy}>Lanjutkan</button>
        <p className="onboarding-demo-note"><ShieldCheck size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />Verifikasi demo, tidak mengirim SMS atau panggilan.</p>
      </footer>
    </form>}

    {phase === 'method' && <div className="onboarding-screen-form">
      <div className="onboarding-screen-body">
        <h1 ref={heading} tabIndex={-1}>Pilih metode verifikasi</h1>
        <p className="onboarding-screen-description">Pilih cara menerima kode demo untuk <strong className="otp-phone-emphasis">{phoneValid ? formatPhoneDisplay(fullPhone()) : phone}</strong>.</p>
        <div className="otp-method-list" role="group" aria-label="Pilih metode verifikasi">
          {([
            { id: 'sms', label: 'OTP via SMS', tone: 'sms', Icon: MessageSquare },
            { id: 'call', label: 'OTP via Panggilan telepon', tone: 'call', Icon: PhoneCall },
          ] as const).map(({ id, label, tone, Icon }) => (
            <button key={id} type="button" className="otp-method-card" disabled={busy || retryAt > now} onClick={() => sendCode(id)}>
              <span className={`otp-method-icon is-${tone}`} aria-hidden="true">
                <Icon size={20} strokeWidth={2} absoluteStrokeWidth />
              </span>
              <span className="otp-method-label">{label}</span>
              <ChevronRight className="otp-method-chevron" size={18} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
            </button>
          ))}
        </div>
        {errorPanel}
      </div>
      <footer className="onboarding-screen-footer">
        <p className="onboarding-demo-note"><ShieldCheck size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />Verifikasi demo, tidak mengirim SMS atau panggilan sungguhan.</p>
      </footer>
    </div>}

    {phase === 'code' && <form className="onboarding-screen-form" onSubmit={event => { event.preventDefault(); if (code.length === 6 && !busy) void verify(code) }} noValidate>
      <div className="onboarding-screen-body">
        <h1 ref={heading} tabIndex={-1}>Masukkan OTP yang dikirim via {method === 'call' ? 'telepon' : 'SMS'}</h1>
        <p className="onboarding-screen-description">Kode demo sudah dikirim ke <strong className="otp-phone-emphasis">{displayPhone}</strong></p>

        <div className="otp-code-section">
          <span className="onboarding-field-label">OTP<span aria-hidden="true">*</span></span>
          <div className={`otp-code-row ${codeFocused ? 'is-focused' : ''} ${fields.code ? 'has-error' : ''}`} aria-busy={busy} onClick={() => codeInput.current?.focus()}>
            <div className="otp-code-input-wrap">
              <input
                ref={codeInput}
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                maxLength={6}
                value={code}
                onFocus={() => setCodeFocused(true)}
                onBlur={() => setCodeFocused(false)}
                onChange={event => updateCode(event.target.value)}
                onPaste={event => { event.preventDefault(); updateCode(event.clipboardData.getData('text')) }}
                aria-label="Kode verifikasi 6 digit"
                aria-invalid={!!fields.code}
                aria-describedby={`${codeHintId}${error ? ` ${codeErrorId}` : ''}`}
                readOnly={busy}
              />
              <div className="otp-code-slots" aria-hidden="true">
                {Array.from({ length: 6 }, (_, index) => {
                  const char = code[index] ?? ''
                  const isActive = codeFocused && index === Math.min(code.length, 5) && !char
                  return <span key={index} className={`otp-code-slot ${char ? 'is-filled' : ''} ${isActive ? 'is-active' : ''}`}>
                    {char || <span className="otp-code-dot" />}
                  </span>
                })}
              </div>
            </div>
            <div className="otp-code-meta">
              {busy ? (
                <Loader2 className="animate-spin otp-code-spinner" size={18} aria-hidden="true" />
              ) : wait > 0 ? (
                <span className="otp-code-timer" aria-live="off">
                  <Clock size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                  {formattedWait}
                </span>
              ) : (
                <button type="button" className="otp-resend-button" onClick={event => { event.stopPropagation(); sendCode() }}>
                  Kirim ulang
                </button>
              )}
            </div>
          </div>
          {error && <p id={codeErrorId} role="alert" className="phone-code-error">{error}</p>}
        </div>

        <button type="button" className="otp-alt-method" disabled={busy} onClick={() => { clearError(); setCode(''); setPhase('method') }}>
          Coba metode lain
        </button>

        <div className="phone-code-demo">
          <span>Kode demo: <strong>{challenge?.code}</strong></span>
          <button type="button" disabled={busy} onClick={() => { updateCode(challenge?.code ?? ''); codeInput.current?.focus() }}>
            Gunakan kode
          </button>
        </div>
        <p id={codeHintId} className="phone-code-hint" role="status">
          {busy ? 'Memeriksa kode…' : 'Kode diperiksa otomatis setelah 6 digit terisi.'}
        </p>
      </div>
    </form>}

    {phase === 'create' && <form className="onboarding-screen-form" onSubmit={continueToEmail} noValidate>
      <div className="onboarding-screen-body">
        <h1 ref={heading} tabIndex={-1}>Siapa namamu?</h1>
        <p className="onboarding-screen-description">Kami pakai nama ini untuk pesananmu.</p>

        <div className="onboarding-create-fields">
          <div className={`onboarding-underline-field ${fields.name ? 'has-error' : ''}`}>
            <span className="onboarding-field-label">Nama depan<span aria-hidden="true">*</span></span>
            <div className="onboarding-underline-control">
              <input
                name="name"
                autoComplete="given-name"
                autoCapitalize="words"
                enterKeyHint="next"
                value={firstName}
                onChange={event => { setFirstName(event.target.value); clearError() }}
                placeholder="Contoh: Rina"
                aria-label="Nama depan"
                aria-invalid={!!fields.name}
                disabled={busy}
              />
              {firstName && !busy && (
                <button type="button" className="onboarding-clear-button" aria-label="Hapus nama depan" onClick={() => { setFirstName(''); clearError() }}>
                  <X size={12} strokeWidth={2.6} absoluteStrokeWidth aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="onboarding-underline-field">
            <span className="onboarding-field-label">Nama belakang <span className="onboarding-optional-tag">(opsional)</span></span>
            <div className="onboarding-underline-control">
              <input
                name="lastName"
                autoComplete="family-name"
                autoCapitalize="words"
                enterKeyHint="done"
                value={lastName}
                onChange={event => { setLastName(event.target.value); clearError() }}
                placeholder="Contoh: Pratiwi"
                aria-label="Nama belakang (opsional)"
                disabled={busy}
              />
              {lastName && !busy && (
                <button type="button" className="onboarding-clear-button" aria-label="Hapus nama belakang" onClick={() => setLastName('')}>
                  <X size={12} strokeWidth={2.6} absoluteStrokeWidth aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {errorPanel}
        {fields.code && <button type="button" className="onboarding-text-button" onClick={() => { setPhase('phone'); clearError() }}>Minta kode baru</button>}
      </div>
      <footer className="onboarding-screen-footer">
        <button type="submit" className="onboarding-primary" disabled={firstName.trim().length < 2 || busy}>
          Lanjutkan
        </button>
      </footer>
    </form>}

    {phase === 'email' && <form className="onboarding-screen-form" onSubmit={event => void create(event)} noValidate>
      <div className="onboarding-screen-body">
        <h1 ref={heading} tabIndex={-1}>Dan, emailmu?</h1>
        <p className="onboarding-screen-description">Untuk bukti pembayaran dan info pesananmu.</p>

        <div className="onboarding-create-fields">
          <div className={`onboarding-underline-field ${fields.email ? 'has-error' : ''}`}>
            <span className="onboarding-field-label">Email<span aria-hidden="true">*</span></span>
            <div className="onboarding-underline-control">
              <input
                ref={emailInput}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                value={email}
                onChange={event => { setEmail(event.target.value); clearError() }}
                placeholder="Contoh: nama@email.com"
                aria-label="Email"
                aria-invalid={!!fields.email}
                disabled={busy}
              />
              {email && !busy && (
                <button type="button" className="onboarding-clear-button" aria-label="Hapus email" onClick={() => { setEmail(''); clearError(); emailInput.current?.focus() }}>
                  <X size={12} strokeWidth={2.6} absoluteStrokeWidth aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>

        {errorPanel}
        {fields.code && <button type="button" className="onboarding-text-button" onClick={() => { setPhase('phone'); clearError() }}>Minta kode baru</button>}
      </div>
      <footer className="onboarding-screen-footer">
        <div className="onboarding-consent-group">
          <label className="onboarding-consent">
            <input type="checkbox" name="agreed" checked={agreed} onChange={event => { setAgreed(event.target.checked); clearError() }} disabled={busy} />
            <span>Saya menyatakan informasi ini benar dan menyetujui <button type="button" onClick={() => setTerms(true)}>ketentuan layanan dan privasi</button> LaundryMoe.</span>
          </label>
          <label className="onboarding-consent">
            <input type="checkbox" checked={offers} onChange={event => setOffers(event.target.checked)} disabled={busy} />
            <span>Saya ingin menerima penawaran dan promo laundry.</span>
          </label>
        </div>
        <button type="submit" className="onboarding-primary" disabled={!emailValid || !agreed || busy}>
          {busy ? <Loader2 className="animate-spin" size={18} /> : 'Buat akun'}
        </button>
        <p className="onboarding-demo-note"><ShieldCheck size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />Akun demo disimpan di browser ini.</p>
      </footer>
    </form>}

    <Sheet open={terms} onClose={() => setTerms(false)} title="Ketentuan & privasi"><TermsContent /></Sheet>
  </div>
}
