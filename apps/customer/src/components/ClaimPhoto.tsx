import { useRef, useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import type { Claim } from '@laundrymoe/domain/data'
import { Button, Sheet } from '@laundrymoe/ui/ui'

type Photo = NonNullable<Claim['evidence']>[number]
export default function ClaimPhoto({ value, onChange }: { value?: Photo; onChange: (value?: Photo) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [preview, setPreview] = useState<Photo>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pick = async (file?: File) => {
    setError('')
    if (!file) return
    if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 5*1024*1024) { setError('Pilih foto JPG, PNG, atau WebP maksimal 5 MB.'); return }
    setBusy(true)
    const url = URL.createObjectURL(file)
    try {
      const image = new Image(); image.src=url; await image.decode()
      const scale = Math.min(1,768/Math.max(image.naturalWidth,image.naturalHeight))
      const canvas = document.createElement('canvas'); canvas.width=Math.round(image.naturalWidth*scale); canvas.height=Math.round(image.naturalHeight*scale)
      const context = canvas.getContext('2d')
      if (!context || !canvas.width || !canvas.height) throw new Error('Foto tidak dapat dibaca.')
      context.fillStyle='#fff'; context.fillRect(0,0,canvas.width,canvas.height); context.drawImage(image,0,0,canvas.width,canvas.height)
      const dataUrl=canvas.toDataURL('image/jpeg',.75)
      if (dataUrl.length>700000) throw new Error('Foto terlalu besar setelah diperkecil. Pilih foto lain.')
      setPreview({name:file.name,dataUrl})
    } catch (e) { setError(e instanceof Error ? e.message : 'Foto belum dapat dibaca.') }
    finally { URL.revokeObjectURL(url); setBusy(false); if(input.current) input.current.value='' }
  }
  return <>
    <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" aria-label="Unggah foto bukti" className="sr-only" onChange={event => void pick(event.target.files?.[0])} />
    <div className="report-photo">{value ? <><img src={value.dataUrl} alt={`Bukti: ${value.name}`} /><span>{value.name}</span><button aria-label="Hapus foto bukti" className="icon-button" onClick={() => onChange(undefined)}><Trash2 size={18} /></button></> : <><span className="report-photo-icon"><ImagePlus size={32} /></span><button className="report-outline" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Menyiapkan foto…' : 'Pilih foto'}</button></>}</div>
    <p className="report-caption">Tambahkan foto jika ada. JPG, PNG, atau WebP, maksimal 5 MB. Foto demo disimpan di browser ini.</p>
    {error && <p className="report-error" role="alert">{error}</p>}
    <Sheet open={!!preview} onClose={() => setPreview(undefined)} title="Pratinjau foto" footer={<div className="report-preview-actions"><Button onClick={() => { onChange(preview); setPreview(undefined) }}>Gunakan foto</Button><Button variant="ghost" onClick={() => setPreview(undefined)}>Batal</Button></div>}>{preview && <img className="report-preview" src={preview.dataUrl} alt="Pratinjau foto bukti" />}</Sheet>
  </>
}
