import { useEffect, useId, useRef, useState } from 'react'
import { ImagePlus, Paperclip, X } from 'lucide-react'
import { Field, inputClass } from '@laundrymoe/ui/kit'

type EvidenceRequest = { token: number; url?: string; image?: HTMLImageElement }
function cancelEvidenceRequest(request: EvidenceRequest) {
  request.token += 1
  if (request.image) request.image.src = ''
  if (request.url) URL.revokeObjectURL(request.url)
  request.image = undefined
  request.url = undefined
}

export default function EvidenceField({ label, value, onChange, onBusyChange, appearance = 'default', uploadLabel = 'Unggah foto pemeriksaan', referencePlaceholder = 'Contoh: nomor foto / referensi pemeriksaan' }: {
  label: string; value: string; onChange: (value: string) => void; onBusyChange: (busy: boolean) => void; appearance?: 'default' | 'attachment'; uploadLabel?:string; referencePlaceholder?:string
}) {
  const request = useRef<EvidenceRequest>({ token: 0 })
  const fileInput = useRef<HTMLInputElement>(null)
  const id = useId()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => () => { cancelEvidenceRequest(request.current); onBusyChange(false) }, [onBusyChange])

  async function pick(file?: File) {
    cancelEvidenceRequest(request.current)
    const token = request.current.token
    setBusy(false)
    onBusyChange(false)
    setError('')
    if (!file) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError('Pilih foto JPG, PNG, atau WebP maksimal 5 MB.')
      return
    }
    setBusy(true)
    onBusyChange(true)
    let url: string | undefined
    try {
      url = URL.createObjectURL(file)
      const image = new Image()
      request.current.url = url
      request.current.image = image
      image.src = url
      await image.decode()
      if (request.current.token !== token) return
      const scale = Math.min(1, 768 / Math.max(image.naturalWidth, image.naturalHeight))
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(image.naturalWidth * scale)
      canvas.height = Math.round(image.naturalHeight * scale)
      const context = canvas.getContext('2d')
      if (!context || !canvas.width || !canvas.height) throw new Error('Foto tidak dapat dibaca. Pilih foto lain atau isi referensi bukti.')
      context.fillStyle = '#fff'
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, 0, 0, canvas.width, canvas.height)
      const dataUrl = canvas.toDataURL('image/jpeg', .75)
      if (dataUrl.length > 700000) throw new Error('Foto terlalu besar setelah diperkecil. Pilih foto lain atau isi referensi bukti.')
      onChange(dataUrl)
    } catch (failure) {
      if (request.current.token === token) setError(failure instanceof Error && failure.message.startsWith('Foto ')
        ? failure.message : 'Foto tidak dapat dibaca. Pilih foto lain atau isi referensi bukti.')
    } finally {
      if (url) URL.revokeObjectURL(url)
      if (request.current.token === token) {
        request.current.url = undefined
        request.current.image = undefined
        setBusy(false)
        onBusyChange(false)
      }
    }
  }
  const changeReference = (next: string) => {
    cancelEvidenceRequest(request.current)
    setBusy(false)
    onBusyChange(false)
    setError('')
    onChange(next)
  }
  const isPhoto = value.startsWith('data:image/')
  const reference = <input id={`${id}-reference`} className={inputClass} aria-label={`${label}: referensi`} placeholder={referencePlaceholder} value={isPhoto ? '' : value} onChange={event=>changeReference(event.target.value)} />
  const upload = <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" aria-label={`${label}: unggah foto`} aria-busy={busy} className={appearance==='attachment'?'intake-evidence-native':'pd-file-input'} onChange={event=>{const file=event.target.files?.[0];event.target.value='';void pick(file)}} />
  if(appearance==='default')return <Field label={label} hint="JPG, PNG, atau WebP maksimal 5 MB; foto diperkecil. Referensi bukti juga dapat diisi." error={error}>
    {reference}{upload}{busy&&<span role="status" className="pd-upload-status">Menyiapkan foto…</span>}{isPhoto&&<img src={value} alt="Bukti yang akan disimpan" className="pd-proof-preview"/>}
  </Field>
  return <section className="intake-evidence" aria-labelledby={`${id}-title`}>
    <h4 id={`${id}-title`}><Paperclip size={14}/>{label}</h4>
    <div className="intake-evidence-upload">{upload}{isPhoto?<div className="intake-evidence-preview"><img src={value} alt="Bukti yang akan disimpan"/><button type="button" aria-label="Hapus foto bukti" onClick={()=>changeReference('')}><X size={14}/></button></div>:<button type="button" onClick={()=>fileInput.current?.click()}><ImagePlus size={22}/><span>{uploadLabel}</span><small>JPG, PNG, WebP · Maks. 5 MB</small></button>}</div>
    {busy&&<p role="status" className="intake-form-hint">Menyiapkan foto…</p>}
    <label className="intake-reference-label" htmlFor={`${id}-reference`}>Atau isi referensi bukti</label>{reference}
    {error&&<p role="alert" className="intake-form-error">{error}</p>}
  </section>
}
