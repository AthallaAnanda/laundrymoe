import { useId, useRef, useState, type ReactNode } from 'react'
import { Camera, Eye, EyeOff, ImagePlus, Trash2 } from 'lucide-react'

export const accountInput = 'mt-2 min-h-12 w-full rounded-2xl border border-ink/10 bg-white px-4 py-3 text-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15'
export function AccountField({ name, label, error, hint, children }: { name: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return <label className="block text-[13px] font-semibold" data-field={name}><span>{label}</span>{children}{hint && <span className="mt-2 block text-xs font-normal leading-5 text-ink/50">{hint}</span>}{error && <span role="alert" className="mt-2 block text-xs font-medium text-red-800">{error}</span>}</label>
}
export function PasswordField({ name = 'password', label = 'Kata sandi', value, onChange, error, autoComplete = 'current-password', hint, enterKeyHint }: { name?: string; label?: string; value: string; onChange: (value: string) => void; error?: string; autoComplete?: string; hint?: string; enterKeyHint?: 'enter' | 'done' | 'go' | 'next' | 'previous' | 'search' | 'send' }) {
  const [visible, setVisible] = useState(false)
  const id = useId()
  return <AccountField name={name} label={label} error={error} hint={hint}><span className="relative block"><input id={id} name={name} type={visible ? 'text' : 'password'} value={value} onChange={event => onChange(event.target.value)} autoComplete={autoComplete} autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint={enterKeyHint} aria-invalid={!!error} className={`${accountInput} !pr-14`} /><button type="button" aria-label={visible ? `Sembunyikan ${label.toLowerCase()}` : `Tampilkan ${label.toLowerCase()}`} aria-pressed={visible} onClick={() => setVisible(!visible)} className="password-toggle absolute bottom-1 right-1 grid size-11 place-items-center rounded-xl text-brand">{visible ? <EyeOff className="size-5" /> : <Eye className="size-5" />}</button></span></AccountField>
}
export function focusField(form: HTMLElement | null, errors: Record<string, string>) {
  const name = Object.keys(errors)[0]
  const field = name ? form?.querySelector<HTMLElement>(`[name="${name}"]`) : null
  field?.focus()
}
export function Avatar({ name, src, className = 'size-14' }: { name: string; src?: string; className?: string }) {
  return src ? <img src={src} alt={`Foto profil ${name}`} className={`${className} shrink-0 rounded-2xl object-cover`} /> : <span className={`${className} grid shrink-0 place-items-center rounded-2xl bg-brand-soft text-2xl font-bold text-brand`} aria-label={`Inisial ${name}`}>{name.trim()[0]?.toUpperCase() || 'L'}</span>
}
export function PhotoPicker({ name, value, onChange }: { name: string; value?: string; onChange: (value?: string) => void }) {
  const gallery = useRef<HTMLInputElement>(null)
  const camera = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const select = async (file?: File) => {
    if (!file) return
    setError('')
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { setError('Pilih foto JPEG, PNG, atau WebP maksimal 5 MB.'); return }
    setBusy(true)
    const url = URL.createObjectURL(file)
    try {
      const image = new Image(); image.src = url; await image.decode()
      const canvas = document.createElement('canvas')
      const size = Math.min(image.naturalWidth, image.naturalHeight)
      canvas.width = canvas.height = Math.min(256, size)
      const context = canvas.getContext('2d')
      if (!context || !size) throw new Error('Foto tidak dapat dibaca.')
      context.drawImage(image, (image.naturalWidth - size) / 2, (image.naturalHeight - size) / 2, size, size, 0, 0, canvas.width, canvas.height)
      onChange(canvas.toDataURL('image/jpeg', .82))
    } catch { setError('Foto tidak dapat dibaca. Pilih file lain.') } finally { URL.revokeObjectURL(url); setBusy(false); if (gallery.current) gallery.current.value = ''; if (camera.current) camera.current.value = '' }
  }
  return <div className="space-y-4"><div className="flex justify-center"><Avatar name={name} src={value} className="size-32" /></div><input ref={gallery} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Pilih foto dari galeri" onChange={event => void select(event.target.files?.[0])} /><input ref={camera} type="file" accept="image/jpeg,image/png,image/webp" capture="user" className="hidden" aria-label="Ambil foto dari kamera" onChange={event => void select(event.target.files?.[0])} /><div className="grid grid-cols-2 gap-3"><button type="button" disabled={busy} onClick={() => gallery.current?.click()} className="photo-source"><ImagePlus className="size-6" />{value ? 'Ganti foto' : 'Dari galeri'}</button><button type="button" disabled={busy} onClick={() => camera.current?.click()} className="photo-source"><Camera className="size-6" />Dari kamera</button></div>{value && <button type="button" disabled={busy} onClick={() => onChange(undefined)} className="mx-auto flex min-h-11 items-center gap-2 text-sm font-semibold text-brand"><Trash2 className="size-4" />Hapus foto</button>}<p className="text-center text-xs leading-5 text-ink/50">Foto opsional. Disimpan hanya di browser ini, maksimal 5 MB.</p>{busy && <p role="status" className="text-center text-xs">Menyiapkan pratinjau…</p>}{error && <p role="alert" className="text-xs text-red-800">{error}</p>}</div>
}
