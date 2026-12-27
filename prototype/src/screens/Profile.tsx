import { useRef, useState, type FormEvent } from 'react'
import { Camera, CheckCircle2, ImagePlus, Trash2, X } from 'lucide-react'
import { setState, useStore } from '../store'
import { AuthError, requestVerification, verifyEmail, validEmail } from '../auth'
import { focusField } from '../components/AccountFields'
import DemoMailbox from '../components/DemoMailbox'
import { TopBar } from '../ui'
import '../settings.css'

function formatPhoneDisplay(e164: string) {
  const digits = e164.replace(/\D/g, '')
  if (!digits.startsWith('62')) return e164
  const local = digits.slice(2)
  if (local.length <= 3) return `+62 ${local}`
  if (local.length <= 7) return `+62 ${local.slice(0, 3)}-${local.slice(3)}`
  return `+62 ${local.slice(0, 3)}-${local.slice(3, 7)}-${local.slice(7)}`
}

export default function Profile({ onBack }: { onBack: () => void; onLogout: () => void }) {
  const profile = useStore(state => state.profile)
  const [name, setName] = useState(profile.name)
  const [email, setEmail] = useState(profile.email)
  const [avatar, setAvatar] = useState(profile.avatar)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [photoBusy, setPhotoBusy] = useState(false)
  const [showMailbox, setShowMailbox] = useState(false)
  const [fields, setFields] = useState<Record<string, string>>({})
  const form = useRef<HTMLFormElement>(null)
  const gallery = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)

  const selectPhoto = async (file?: File) => {
    if (!file) return
    setPhotoError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setPhotoError('Pilih foto JPEG, PNG, atau WebP maksimal 5 MB.')
      return
    }
    setPhotoBusy(true)
    const url = URL.createObjectURL(file)
    try {
      const image = new Image()
      image.src = url
      await image.decode()
      const canvas = document.createElement('canvas')
      const size = Math.min(image.naturalWidth, image.naturalHeight)
      canvas.width = canvas.height = Math.min(256, size)
      const context = canvas.getContext('2d')
      if (!context || !size) throw new Error('Foto tidak dapat dibaca.')
      context.drawImage(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2, size, size, 0, 0, canvas.width, canvas.height)
      setAvatar(canvas.toDataURL('image/jpeg', .82))
      setNotice('')
    } catch {
      setPhotoError('Foto tidak dapat dibaca. Pilih file lain.')
    } finally {
      URL.revokeObjectURL(url)
      setPhotoBusy(false)
      if (gallery.current) gallery.current.value = ''
      if (camera.current) camera.current.value = ''
    }
  }

  const save = (event: FormEvent) => {
    event.preventDefault()
    setNotice('')
    setError('')
    const errors: Record<string, string> = {}
    if (name.trim().length < 2) errors.name = 'Isi nama minimal 2 karakter.'
    if (email.trim() && !validEmail(email.trim())) errors.email = 'Isi email yang valid.'
    setFields(errors)
    if (Object.keys(errors).length) { focusField(form.current, errors); return }
    try {
      setState(state => ({ profile: { ...state.profile, name: name.trim(), email: email.trim(), avatar } }))
      setNotice('Perubahan profil tersimpan.')
    } catch (exception) {
      setError(exception instanceof Error ? exception.message : 'Profil belum tersimpan. Coba lagi.')
    }
  }

  const security = (action: () => void, success: string, openMailbox = false) => {
    setError('')
    setNotice('')
    try {
      action()
      if (openMailbox) setShowMailbox(true)
      setNotice(success)
    } catch (exception) {
      const failure = exception instanceof AuthError ? exception : new AuthError('Perubahan belum tersimpan.')
      setError(failure.retryAt ? `${failure.message} Coba lagi setelah ${new Date(failure.retryAt).toLocaleTimeString('id-ID')}.` : failure.message)
    }
  }

  const dirty = name.trim() !== profile.name || email.trim().toLowerCase() !== (profile.email || '').toLowerCase() || avatar !== profile.avatar
  const initial = (name.trim()[0] || profile.name.trim()[0] || 'L').toUpperCase()

  return (
    <div className="customer-page profile-page">
      <TopBar title="Informasi akun" onBack={onBack} />
      <form ref={form} onSubmit={save} noValidate className="page-body profile-body">
        <div className="profile-content">
          <div className="profile-avatar-row">
            {avatar ? (
              <img src={avatar} alt={`Foto profil ${name}`} className="profile-avatar-circle" />
            ) : (
              <span className="profile-avatar-circle is-initial" aria-label={`Inisial ${name}`}>{initial}</span>
            )}
            <div className="profile-avatar-meta">
              <strong>Foto profil</strong>
              <div className="profile-avatar-actions">
                <button type="button" className="profile-chip-button" disabled={photoBusy} onClick={() => gallery.current?.click()}>
                  <ImagePlus size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                  {avatar ? 'Ganti' : 'Galeri'}
                </button>
                <button type="button" className="profile-chip-button" disabled={photoBusy} onClick={() => camera.current?.click()}>
                  <Camera size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                  Kamera
                </button>
                {avatar && (
                  <button type="button" className="profile-chip-button is-danger" disabled={photoBusy} aria-label="Hapus foto profil" onClick={() => { setAvatar(undefined); setNotice('') }}>
                    <Trash2 size={14} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
            <input ref={gallery} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Pilih foto dari galeri" onChange={event => void selectPhoto(event.target.files?.[0])} />
            <input ref={camera} type="file" accept="image/jpeg,image/png,image/webp" capture="user" className="hidden" aria-label="Ambil foto dari kamera" onChange={event => void selectPhoto(event.target.files?.[0])} />
          </div>
          {photoBusy && <p role="status" className="profile-hint">Menyiapkan foto…</p>}
          {photoError && <p role="alert" className="profile-field-error">{photoError}</p>}

          <div className="profile-fields">
            <div className={`profile-underline-field ${fields.name ? 'has-error' : ''}`}>
              <span className="profile-field-label">Nama lengkap<span aria-hidden="true">*</span></span>
              <div className="profile-underline-control">
                <input
                  name="name"
                  autoComplete="name"
                  autoCapitalize="words"
                  enterKeyHint="next"
                  value={name}
                  onChange={event => { setName(event.target.value); setNotice(''); setFields(prev => ({ ...prev, name: '' })) }}
                  placeholder="Contoh: Rina Pratiwi"
                  aria-label="Nama lengkap"
                  aria-invalid={!!fields.name}
                />
                {name && (
                  <button type="button" className="onboarding-clear-button" aria-label="Hapus nama lengkap" onClick={() => { setName(''); setNotice('') }}>
                    <X size={12} strokeWidth={2.6} absoluteStrokeWidth aria-hidden="true" />
                  </button>
                )}
              </div>
              {fields.name && <span role="alert" className="profile-field-error">{fields.name}</span>}
            </div>

            <div className="profile-underline-field is-readonly">
              <span className="profile-field-label">Nomor telepon</span>
              <div className="profile-underline-control">
                <input
                  name="phone"
                  type="tel"
                  className="tabular-nums"
                  value={formatPhoneDisplay(profile.phone)}
                  aria-label="Nomor telepon"
                  readOnly
                />
              </div>
            </div>

            <div className={`profile-underline-field ${fields.email ? 'has-error' : ''}`}>
              <span className="profile-field-label">Email</span>
              <div className="profile-underline-control">
                <input
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  value={email}
                  onChange={event => { setEmail(event.target.value); setNotice(''); setFields(prev => ({ ...prev, email: '' })) }}
                  placeholder="Contoh: nama@email.com"
                  aria-label="Email"
                  aria-invalid={!!fields.email}
                />
                {email && (
                  <button type="button" className="onboarding-clear-button" aria-label="Hapus email" onClick={() => { setEmail(''); setNotice('') }}>
                    <X size={12} strokeWidth={2.6} absoluteStrokeWidth aria-hidden="true" />
                  </button>
                )}
              </div>
              {fields.email && <span role="alert" className="profile-field-error">{fields.email}</span>}
              {profile.emailVerified ? (
                <span className="profile-email-status is-verified">
                  <CheckCircle2 size={13} strokeWidth={2.2} absoluteStrokeWidth aria-hidden="true" />
                  Terverifikasi
                </span>
              ) : profile.email ? (
                <div className="profile-email-verify">
                  <span>Belum diverifikasi</span>
                  <button
                    type="button"
                    disabled={dirty}
                    onClick={() => security(requestVerification, 'Tautan verifikasi dikirim ke kotak pesan demo.', true)}
                  >
                    Verifikasi
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          {error && <p role="alert" className="profile-banner is-error">{error}</p>}
          {notice && <p role="status" className="profile-banner is-success">{notice}</p>}

          {showMailbox && !profile.emailVerified && (
            <DemoMailbox onOpen={message => security(() => { verifyEmail(message.id); setShowMailbox(false) }, 'Email berhasil diverifikasi.')} />
          )}
        </div>

        <footer className="profile-footer">
          <button type="submit" className="profile-save-button" disabled={name.trim().length < 2}>
            Simpan
          </button>
        </footer>
      </form>
    </div>
  )
}
