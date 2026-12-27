import { useRef, useState, type FormEvent } from 'react'
import { MailCheck, MailWarning, Smartphone } from 'lucide-react'
import { setState, useStore } from '@laundrymoe/domain/store'
import { AuthError, changePassword, customerId, getAccount, requestVerification, verifyEmail, validEmail } from '@laundrymoe/domain/auth'
import { AccountField, accountInput, focusField, PasswordField, PhotoPicker } from '../components/AccountFields'
import DemoMailbox from '../components/DemoMailbox'
import { Button, TopBar } from '@laundrymoe/ui/ui'

export default function Profile({ onBack, onLogout }: { onBack: () => void; onLogout: () => void }) {
  const profile = useStore(state => state.profile)
  const account = getAccount(customerId() ?? '')
  const hasPassword = !!account?.passwordHash || account?.id === 'demo-rina'
  const [name, setName] = useState(profile.name); const [email, setEmail] = useState(profile.email); const [avatar, setAvatar] = useState(profile.avatar)
  const [notice, setNotice] = useState(''); const [error, setError] = useState(''); const [fields, setFields] = useState<Record<string, string>>({})
  const [oldPassword, setOldPassword] = useState(''); const [password, setPassword] = useState(''); const [confirmation, setConfirmation] = useState('')
  const [passwordNotice, setPasswordNotice] = useState(''); const [passwordError, setPasswordError] = useState(''); const [passwordFields, setPasswordFields] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false); const pending = useRef(false)
  const form = useRef<HTMLFormElement>(null); const passwordForm = useRef<HTMLFormElement>(null)
  const save = (event: FormEvent) => {
    event.preventDefault(); setNotice(''); setError('')
    const errors: Record<string, string> = {}
    if (name.trim().length < 2) errors.name = 'Isi nama minimal 2 karakter.'
    if (email.trim() && !validEmail(email.trim())) errors.email = 'Isi email yang valid.'
    setFields(errors)
    if (Object.keys(errors).length) { focusField(form.current, errors); return }
    try { setState(state => ({ profile: { ...state.profile, name: name.trim(), email: email.trim(), avatar } })); setNotice('Profil sudah disimpan di browser ini.') } catch (exception) { setError(exception instanceof Error ? exception.message : 'Profil belum tersimpan. Coba lagi.') }
  }
  const security = (action: () => void, success: string) => {
    setError(''); setNotice('')
    try { action(); setNotice(success) } catch (exception) { const failure = exception instanceof AuthError ? exception : new AuthError('Perubahan belum tersimpan.'); setError(failure.retryAt ? `${failure.message} Coba lagi setelah ${new Date(failure.retryAt).toLocaleTimeString('id-ID')}.` : failure.message) }
  }
  const change = async (event: FormEvent) => {
    event.preventDefault(); if (pending.current) return
    pending.current = true; setBusy(true); setPasswordError(''); setPasswordFields({}); setPasswordNotice('')
    try { await changePassword(oldPassword, password, confirmation); setOldPassword(''); setPassword(''); setConfirmation(''); setPasswordNotice('Kata sandi diperbarui. Sesi pada tab lain telah diakhiri.') }
    catch (exception) { const failure = exception instanceof AuthError ? exception : new AuthError('Kata sandi belum diperbarui.'); setPasswordError(failure.message); setPasswordFields(failure.fields); focusField(passwordForm.current, failure.fields) }
    finally { pending.current = false; setBusy(false) }
  }
  return <div className="customer-page"><TopBar title="Profil & keamanan" onBack={onBack} sub={profile.name} /><div className="page-body page-narrow space-y-5">
    <form ref={form} onSubmit={save} noValidate className="space-y-5 rounded-3xl bg-white p-5 md:p-7"><div><h2 className="text-xl font-bold">Informasi pribadi</h2><p className="mt-2 text-sm leading-6 text-ink/55">Pastikan informasi kontakmu selalu sesuai.</p></div><PhotoPicker name={name} value={avatar} onChange={setAvatar} /><AccountField name="name" label="Nama lengkap" error={fields.name}><input name="name" autoComplete="name" className={accountInput} value={name} onChange={event => { setName(event.target.value); setNotice('') }} aria-invalid={!!fields.name} /></AccountField><AccountField name="phone" label="Nomor telepon" hint="Nomor digunakan untuk masuk. Verifikasi nomor belum tersedia dalam simulasi."><input type="tel" className={`${accountInput} text-ink/50`} value={profile.phone} readOnly /></AccountField><AccountField name="email" label="Email pemulihan (opsional)" error={fields.email}><input name="email" type="email" autoComplete="email" className={accountInput} value={email} onChange={event => { setEmail(event.target.value); setNotice('') }} aria-invalid={!!fields.email} /></AccountField><p className={`flex gap-2 rounded-2xl p-4 text-xs leading-6 ${profile.emailVerified ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-800'}`}>{profile.emailVerified ? <MailCheck className="mt-1 size-4 shrink-0" /> : <MailWarning className="mt-1 size-4 shrink-0" />}{profile.emailVerified ? 'Email pemulihan sudah diverifikasi dalam simulasi lokal.' : profile.email ? 'Email belum diverifikasi. Simpan profil, lalu buka tautan melalui kotak pesan demo.' : 'Tambahkan email agar pemulihan kata sandi dapat dicoba.'}</p>{error && <p role="alert" className="text-xs leading-6 text-red-800">{error}</p>}{notice && <p role="status" className="text-xs leading-6 text-emerald-800">{notice}</p>}<button type="submit" className="customer-button min-h-12 w-full rounded-2xl bg-brand px-5 py-3 text-sm font-bold text-white">Simpan profil</button>{profile.email && !profile.emailVerified && <><Button variant="ghost" className="w-full" disabled={email.trim().toLowerCase() !== profile.email || name.trim() !== profile.name} onClick={() => security(requestVerification, 'Tautan verifikasi tersedia di kotak pesan demo.')}>Kirim tautan verifikasi simulasi</Button>{(email.trim().toLowerCase() !== profile.email || name.trim() !== profile.name) && <p className="text-xs text-amber-800">Simpan perubahan profil sebelum meminta tautan.</p>}</>}<DemoMailbox onOpen={message => security(() => verifyEmail(message.id), 'Email berhasil diverifikasi dalam simulasi.')} /></form>
    {hasPassword ? <form ref={passwordForm} noValidate onSubmit={event => void change(event)} className="space-y-4 rounded-3xl bg-white p-5 md:p-7"><h2 className="text-xl font-bold">Ubah kata sandi</h2><PasswordField name="oldPassword" label="Kata sandi lama" value={oldPassword} onChange={setOldPassword} error={passwordFields.oldPassword} /><PasswordField value={password} onChange={setPassword} error={passwordFields.password} label="Kata sandi baru" autoComplete="new-password" hint="Minimal 8 karakter, dengan huruf dan angka." /><PasswordField name="confirmation" value={confirmation} onChange={setConfirmation} error={passwordFields.confirmation} label="Konfirmasi kata sandi baru" autoComplete="new-password" />{passwordError && <p role="alert" className="text-xs leading-6 text-red-800">{passwordError}</p>}{passwordNotice && <p role="status" className="text-xs leading-6 text-emerald-800">{passwordNotice}</p>}<button type="submit" disabled={busy} className="customer-button min-h-12 w-full rounded-2xl bg-brand px-5 py-3 text-sm font-bold text-white disabled:opacity-45">{busy ? 'Menyimpan…' : 'Perbarui kata sandi'}</button></form> : <section className="rounded-3xl bg-white p-5 md:p-7"><h2 className="text-xl font-bold">Masuk dengan kode telepon</h2><p className="mt-2 text-sm leading-6 text-ink/55">Akun ini dibuat dengan kode telepon demo. Gunakan nomor yang sama dan pilih kode simulasi untuk masuk kembali, tanpa kata sandi.</p></section>}
    <section className="rounded-3xl bg-white p-5 md:p-7"><span className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand"><Smartphone className="size-5" /></span><h2 className="mt-4 text-lg font-bold">Browser ini</h2><p className="mt-2 text-sm leading-6 text-ink/55">Sesi berlaku di tab ini. Profil dan data akun disimpan lokal; pesan pemulihan tidak dikirim ke email nyata.</p><Button variant="ghost" className="mt-5 w-full" onClick={onLogout}>Keluar dari akun</Button></section>
  </div></div>
}
