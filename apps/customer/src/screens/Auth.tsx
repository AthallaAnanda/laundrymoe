import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowLeft, Check, ShieldCheck } from 'lucide-react'
import WelcomeScreen from '../components/WelcomeScreen'
import { accountInput, AccountField, focusField, PasswordField } from '../components/AccountFields'
import DemoMailbox from '../components/DemoMailbox'
import { AuthError, login, loginDemo, normalizePhone, register, requestPasswordReset, resetPassword, type DemoMessage } from '@laundrymoe/domain/auth'
import { Button, Sheet } from '@laundrymoe/ui/ui'
import { TermsContent } from './Info'
import PhoneOnboarding from './PhoneOnboarding'

type Mode = 'login' | 'register' | 'forgot' | 'sent' | 'reset' | 'reset-done'
export default function Auth({ onComplete, onBack, initialMode = 'login', initialEntry = 'welcome', liveMode = false }: { onComplete: (registered: boolean) => void; onBack: () => void; initialMode?: 'login' | 'register'; initialEntry?: 'welcome' | 'phone' | 'password'; liveMode?: boolean }) {
  const [entry, setEntry] = useState(initialEntry)
  const [mode, setMode] = useState<Mode>(initialMode)
  const [name, setName] = useState(''); const [phone, setPhone] = useState(''); const [email, setEmail] = useState('')
  const [password, setPassword] = useState(''); const [confirmation, setConfirmation] = useState(''); const [agreed, setAgreed] = useState(false)
  const [fields, setFields] = useState<Record<string, string>>({}); const [error, setError] = useState(''); const [busy, setBusy] = useState(false)
  const [terms, setTerms] = useState(false); const [token, setToken] = useState(''); const [retryAt, setRetryAt] = useState(0); const [now, setNow] = useState(Date.now())
  const form = useRef<HTMLFormElement>(null); const pending = useRef(false); const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer) }, [])
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [mode])
  const changeMode = (next: Mode) => { setPassword(''); setConfirmation(''); setFields({}); setError(''); setMode(next); setRetryAt(0) }
  const report = (exception: unknown) => {
    const failure = exception instanceof AuthError ? exception : new AuthError('Perubahan belum tersimpan. Coba lagi.')
    setError(failure.message); setFields(failure.fields); setRetryAt(failure.retryAt ?? 0); focusField(form.current, failure.fields)
  }
  const submit = async (event: FormEvent) => {
    event.preventDefault(); if (pending.current || retryAt > Date.now()) return
    pending.current = true; setBusy(true); setError(''); setFields({})
    try {
      if (mode === 'register') { await register({ name, phone, email, password, confirmation, agreed }); onComplete(true) }
      else if (mode === 'login') { normalizePhone(phone); if (!password) throw new AuthError('Isi kata sandi.', { password: 'Kata sandi wajib diisi.' }); await login(phone, password); onComplete(false) }
      else if (mode === 'forgot' || mode === 'sent') { requestPasswordReset(phone, email); changeMode('sent') }
      else if (mode === 'reset') { await resetPassword(token, password, confirmation); changeMode('reset-done') }
    } catch (exception) { report(exception) } finally { pending.current = false; setBusy(false) }
  }
  const openMessage = (message: DemoMessage) => { setToken(message.id); changeMode('reset') }
  const titles: Record<Mode, string> = { login: 'Masuk ke LaundryMoe', register: 'Buat akun LaundryMoe', forgot: 'Lupa kata sandi?', sent: 'Cek kotak pesan demo', reset: 'Buat kata sandi baru', 'reset-done': 'Kata sandi sudah diperbarui' }
  const description = mode === 'login' ? 'Masuk untuk pesan jemput dan pantau cucianmu.' : mode === 'register' ? 'Satu akun untuk memesan dan melihat perkembangan cucianmu.' : mode === 'forgot' ? 'Gunakan nomor telepon akunmu dan email pemulihan yang sudah diverifikasi.' : mode === 'sent' ? 'Jika nomor dan email cocok dengan akun yang memiliki email terverifikasi, tautan pemulihan tersedia di kotak pesan demo. Tidak ada email nyata yang dikirim.' : mode === 'reset' ? 'Gunakan minimal 8 karakter, dengan huruf dan angka.' : 'Sesi lama sudah diakhiri. Masuk kembali dengan kata sandi baru.'
  if (entry === 'welcome') return <WelcomeScreen onPhone={() => setEntry('phone')} onPassword={() => { changeMode('login'); setEntry('password') }} onSkip={onBack} error={error} onDemo={() => { try { loginDemo(); onComplete(false) } catch (exception) { report(exception) } }} />
  if (entry === 'phone') return <PhoneOnboarding liveMode={liveMode} onComplete={onComplete} onBack={initialEntry === 'welcome' ? () => setEntry('welcome') : onBack} onPassword={() => { changeMode('login'); setEntry('password') }} />
  return <div className="auth-page"><div className="auth-layout"><section className="auth-form-panel"><button type="button" onClick={() => mode === 'login' || mode === 'register' ? initialEntry === 'welcome' ? setEntry('welcome') : onBack() : changeMode('login')} className="mb-5 flex min-h-11 items-center gap-2 text-xs font-semibold text-ink/60"><ArrowLeft className="size-4" />{mode === 'login' || mode === 'register' ? 'Kembali menjelajah' : 'Kembali ke masuk'}</button><span className="auth-demo-label">SIMULASI AKUN LOKAL</span>{mode === 'reset-done' && <span className="mt-6 grid size-16 place-items-center rounded-full bg-brand text-white"><Check className="size-8" /></span>}<h1 ref={heading} tabIndex={-1} className="mt-5 text-3xl font-bold leading-tight tracking-tight outline-none">{titles[mode]}</h1><p className="mb-7 mt-3 text-sm leading-6 text-ink/55">{description}</p>
      {mode === 'reset-done' ? <Button className="w-full" onClick={() => changeMode('login')}>Masuk kembali</Button> : <form ref={form} noValidate onSubmit={event => void submit(event)} className="space-y-4" onChange={() => setError('')}>
        {mode === 'register' && <AccountField name="name" label="Nama lengkap" error={fields.name}><input name="name" autoComplete="name" value={name} onChange={event => setName(event.target.value)} aria-invalid={!!fields.name} className={accountInput} /></AccountField>}
        {['login', 'register', 'forgot'].includes(mode) && <AccountField name="phone" label="Nomor telepon" error={fields.phone} hint="Nomor Indonesia, misalnya 081234567890."><input name="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={event => setPhone(event.target.value)} aria-invalid={!!fields.phone} className={accountInput} /></AccountField>}
        {['register', 'forgot'].includes(mode) && <AccountField name="email" label={mode === 'register' ? 'Email pemulihan (opsional)' : 'Email pemulihan terverifikasi'} error={fields.email}><input name="email" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} aria-invalid={!!fields.email} className={accountInput} /></AccountField>}
        {['login', 'register', 'reset'].includes(mode) && <PasswordField value={password} onChange={setPassword} error={fields.password} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} hint={mode !== 'login' ? 'Minimal 8 karakter, dengan huruf dan angka.' : undefined} />}
        {['register', 'reset'].includes(mode) && <PasswordField name="confirmation" label="Konfirmasi kata sandi" value={confirmation} onChange={setConfirmation} error={fields.confirmation} autoComplete="new-password" />}
        {mode === 'register' && <div><label className="flex items-start gap-3 text-xs leading-6"><input name="agreed" type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} className="mt-1.5 size-4 accent-brand" /><span>Saya menyetujui <button type="button" onClick={() => setTerms(true)} className="font-semibold text-brand underline">ketentuan layanan dan privasi</button> LaundryMoe.</span></label>{fields.agreed && <p role="alert" className="mt-2 text-xs text-red-800">{fields.agreed}</p>}</div>}
        {mode === 'login' && <button type="button" onClick={() => changeMode('forgot')} className="flex min-h-11 w-full items-center justify-end text-xs font-semibold text-brand">Lupa kata sandi?</button>}
        {mode === 'sent' && <DemoMailbox phone={phone} email={email} onOpen={openMessage} />}
        {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-xs leading-5 text-red-800">{error}</p>}{retryAt > now && <p role="status" className="text-xs text-amber-800">Coba lagi dalam {Math.ceil((retryAt - now) / 1000)} detik.</p>}
        <button type="submit" disabled={busy || retryAt > now} className="customer-button mt-2 min-h-12 w-full rounded-2xl bg-brand px-6 py-3 text-sm font-bold text-white hover:bg-brand-dark disabled:opacity-45">{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : mode === 'register' ? 'Buat akun' : mode === 'reset' ? 'Simpan kata sandi baru' : mode === 'sent' ? 'Kirim ulang tautan simulasi' : 'Kirim tautan pemulihan'}</button>
      </form>}
      {mode === 'login' && <button type="button" className="onboarding-text-button mt-4 w-full" onClick={() => setEntry('phone')}>Masuk dengan kode telepon demo</button>}
      {mode === 'login' && <><p className="mt-6 text-center text-sm text-ink/55">Belum punya akun? <button type="button" onClick={() => changeMode('register')} className="min-h-11 font-bold text-brand">Daftar</button></p><Button variant="ghost" className="mt-3 w-full" disabled={busy} onClick={() => { try { loginDemo(); onComplete(false) } catch (exception) { report(exception) } }}>Coba akun demo Rina</Button></>}{mode === 'register' && <p className="mt-6 text-center text-sm text-ink/55">Sudah punya akun? <button type="button" onClick={() => changeMode('login')} className="min-h-11 font-bold text-brand">Masuk</button></p>}{['forgot', 'sent'].includes(mode) && <p className="mt-5 text-xs leading-6 text-ink/55">Email belum diverifikasi? Buka Pusat bantuan dari Akun untuk mencari bantuan cabang.</p>}<p className="mt-6 flex gap-2 border-t border-ink/5 pt-4 text-[11px] leading-5 text-ink/45"><ShieldCheck className="mt-0.5 size-4 shrink-0" />Akun dan pesan ini disimulasikan di browser. Tidak ada SMS atau email nyata yang dikirim.</p></section></div><Sheet open={terms} onClose={() => setTerms(false)} title="Ketentuan & privasi"><TermsContent /></Sheet></div>
}
