import { useEffect, useId, useRef, useState, type ChangeEvent, type HTMLInputAutoCompleteAttribute } from 'react'
import { BriefcaseBusiness, Building2, Check, Home, MapPin, Trash2, UserRound } from 'lucide-react'
import { displayText } from '@laundrymoe/domain/displayText'
import { normalizePhone, useCustomerSession } from '@laundrymoe/domain/auth'
import type { Address } from '@laundrymoe/domain/data'
import MapPreview from '../components/MapPreview'
import type { Pin } from '../components/MapPicker'
import LocationPicker from './LocationPicker'
import { reverseGeocode } from '../features/geo/reverseGeocode'
import { coverage, setState, useStore } from '@laundrymoe/domain/store'
import { Button, Sheet, TopBar } from '@laundrymoe/ui/ui'

const TYPES = [
  { id: 'apartment', label: 'Apartemen', Icon: Building2 },
  { id: 'house', label: 'Rumah', Icon: Home },
  { id: 'office', label: 'Kantor', Icon: BriefcaseBusiness },
] as const

function phoneNumber(input: string) {
  return normalizePhone(/^(0|\+|62)/.test(input.trim()) ? input : `+62${input}`)
}

export default function AddressForm({ id, initialAddress, creating = false, onBack, onSaved, onSaveAddress }: {
  id?: string; initialAddress?: Address; creating?: boolean; onBack: () => void; onSaved?: (id: string) => void; onSaveAddress?: (address: Address) => void
}) {
  const stored = useStore(state => state.addresses.find(address => address.id === id))
  const existing = stored ?? initialAddress
  const profile = useStore(state => state.profile)
  const session = useCustomerSession()
  const legacyContact = existing?.contact.match(/^(.*?)\s*,\s*(\+?[\d\s().-]+)$/)
  const originalKind = existing?.kind ?? TYPES.find(type => type.label === existing?.label)?.id ?? 'house'
  const [addressId] = useState(() => existing?.id ?? crypto.randomUUID())
  const [kind, setKind] = useState<NonNullable<Address['kind']>>(originalKind)
  const [label, setLabel] = useState(existing?.label && existing.label !== TYPES.find(type => type.id === originalKind)?.label ? existing.label : '')
  const [building, setBuilding] = useState(existing?.building ?? '')
  const [line, setLine] = useState(existing?.street ?? existing?.line ?? '')
  const [unit, setUnit] = useState(existing?.unit ?? '')
  const [floor, setFloor] = useState(existing?.floor ?? '')
  const [note, setNote] = useState(existing?.note ?? '')
  const [recipientName, setRecipientName] = useState(existing?.recipientName ?? legacyContact?.[1]?.trim() ?? (existing?.contact || (profile.name === 'Tamu' ? '' : profile.name)))
  const [phone, setPhone] = useState(() => {
    const value = existing?.recipientPhone ?? legacyContact?.[2] ?? profile.phone
    try { return phoneNumber(value).replace(/^\+62/, '') } catch { return value }
  })
  const [pin, setPin] = useState<Pin | undefined>(existing?.lat != null && existing.lng != null ? { lat: existing.lat, lng: existing.lng, source: 'manual', address: creating ? (existing.street ?? existing.line) || undefined : undefined } : undefined)
  const [pinVersion, setPinVersion] = useState(0)
  const [resolvingStreet, setResolvingStreet] = useState(false)
  const [suggestedStreet, setSuggestedStreet] = useState('')
  const [picking, setPicking] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const pending = useRef(false)
  const lastAutoStreet = useRef(creating ? (existing?.street ?? existing?.line ?? '').trim() : '')
  const lineRef = useRef(line)
  lineRef.current = line
  const form = useRef<HTMLFormElement>(null)
  const formId = useId()
  useEffect(() => { document.querySelector('.customer-scroller')?.scrollTo({ top: 0 }) }, [picking])

  useEffect(() => {
    if (!pin) {
      setSuggestedStreet('')
      setResolvingStreet(false)
      return
    }
    const shouldLookup = pinVersion > 0 || !lineRef.current.trim()
    if (!shouldLookup) return

    const applyResolved = (resolved: string) => {
      const clean = resolved.trim()
      if (!clean) return
      const current = lineRef.current.trim()
      if (!current || current === lastAutoStreet.current) {
        lastAutoStreet.current = clean
        setLine(clean)
        setSuggestedStreet('')
        setTouched(curr => ({ ...curr, street: false }))
      } else if (clean !== current) {
        setSuggestedStreet(clean)
      }
    }

    if (pin.address?.trim()) {
      setResolvingStreet(false)
      applyResolved(pin.address)
      return
    }

    const controller = new AbortController()
    setResolvingStreet(true)
    void reverseGeocode(pin.lat, pin.lng, controller.signal)
      .then((addr) => {
        if (!controller.signal.aborted && addr) applyResolved(addr)
      })
      .finally(() => {
        if (!controller.signal.aborted) setResolvingStreet(false)
      })
    return () => controller.abort()
  }, [pin?.lat, pin?.lng, pin?.address, pinVersion])

  const branch = pin ? coverage(pin.lat, pin.lng)?.b : undefined
  let normalizedPhone = ''
  try { normalizedPhone = phoneNumber(phone) } catch { /* Keep incomplete input editable. */ }
  const fieldErrors: Record<string, string> = {
    street: line.trim().length < 8 ? 'Isi nama jalan dan alamat lengkap, minimal 8 karakter.' : '',
    recipientName: recipientName.trim().length < 2 ? 'Isi nama penerima, minimal 2 karakter.' : '',
    phone: !normalizedPhone ? 'Isi nomor Indonesia yang valid, misalnya 81234567890.' : '',
  }
  const valid = Object.values(fieldErrors).every(value => !value)
  const touch = (name: string) => setTouched(current => ({ ...current, [name]: true }))
  const useOwnContact = () => {
    if (!session || saving) return
    setRecipientName(profile.name)
    try { setPhone(normalizePhone(profile.phone).replace(/^\+62/, '')) } catch { setPhone(profile.phone) }
    setTouched(current => ({ ...current, recipientName: false, phone: false }))
  }
  const save = () => {
    if (pending.current) return
    if (!valid) {
      setTouched({ street: true, recipientName: true, phone: true })
      form.current?.querySelector<HTMLInputElement>(`[name="${Object.keys(fieldErrors).find(key => fieldErrors[key])}"]`)?.focus()
      return
    }
    pending.current = true; setSaving(true); setError('')
    try {
      const address: Address = {
        ...existing, id: addressId, kind, label: label.trim() || TYPES.find(type => type.id === kind)!.label,
        building: building.trim() || undefined, street: line.trim(), line: [building.trim(), line.trim()].filter(Boolean).join(', '),
        unit: unit.trim() || undefined, floor: floor.trim() || undefined, note: note.trim(),
        recipientName: recipientName.trim(), recipientPhone: normalizedPhone, contact: `${recipientName.trim()}, ${normalizedPhone}`,
        lat: pin?.lat, lng: pin?.lng, verify: pin ? undefined : 'pending',
      }
      if (onSaveAddress) { onSaveAddress(address); return }
      setState(state => ({ addresses: stored ? state.addresses.map(item => item.id === address.id ? address : item) : [...state.addresses, address] }))
      if (onSaved) onSaved(address.id)
      else onBack()
    } catch (exception) {
      pending.current = false; setSaving(false)
      setError(exception instanceof Error ? exception.message : 'Alamat belum tersimpan. Coba lagi.')
    }
  }
  if (picking) return <LocationPicker value={pin} onClose={() => setPicking(false)} onConfirm={next => { setPin(next); setPinVersion(v => v + 1); setPicking(false) }} />

  return <div className="customer-page address-form-page">
    <TopBar title={existing && !creating ? 'Ubah alamat' : 'Tambah alamat'} onBack={onBack} />
    <div className="page-body">
      <MapPreview lat={pin?.lat} lng={pin?.lng} label="Alamat penjemputan" showEditHint={false} onEdit={() => setPicking(true)} />
      <button type="button" className="address-area-row" onClick={() => setPicking(true)} disabled={saving}>
        <MapPin size={20} fill="currentColor" /><span><strong>Area penjemputan</strong><span>{branch ? displayText(branch.name.replace('LaundryMoe ', '')) : pin ? 'Di luar area layanan' : 'Pilih titik pada peta'}</span></span><span className="address-area-change">Ubah</span>
      </button>
      <div className="address-type-chips" role="group" aria-label="Jenis alamat">{TYPES.map(({ id: value, label: title, Icon }) => <button type="button" key={value} aria-pressed={kind === value} onClick={() => setKind(value)} disabled={saving}><Icon size={19} />{title}</button>)}</div>
      <form ref={form} id={formId} onSubmit={event => { event.preventDefault(); save() }} noValidate className="address-fields">
        <AddressField name="building" label={kind === 'apartment' ? 'Nama apartemen / gedung (opsional)' : 'Nama gedung (opsional)'} value={building} onChange={setBuilding} maxLength={100} complete={!!building.trim()} disabled={saving} />
        <div className="address-field-pair">
          <AddressField name="unit" label={kind === 'house' ? 'Nomor rumah (opsional)' : 'Nomor unit (opsional)'} value={unit} onChange={setUnit} complete={!!unit.trim()} maxLength={30} disabled={saving} />
          <AddressField name="floor" label="Lantai (opsional)" value={floor} onChange={setFloor} complete={!!floor.trim()} maxLength={20} disabled={saving} />
        </div>
        <AddressField name="street" label="Alamat lengkap" value={line} onChange={value => { setLine(value); if (suggestedStreet && value.trim() === suggestedStreet) setSuggestedStreet('') }} complete={!fieldErrors.street} multiline autoComplete="street-address" maxLength={250} error={touched.street ? fieldErrors.street : ''} onBlur={() => touch('street')} required disabled={saving} />
        {resolvingStreet && !line.trim() && <p role="status" className="address-geo-hint">Mengisi alamat dari titik peta…</p>}
        {suggestedStreet && suggestedStreet !== line.trim() && (
          <button
            type="button"
            className="address-geo-suggest"
            onClick={() => {
              lastAutoStreet.current = suggestedStreet
              setLine(suggestedStreet)
              setSuggestedStreet('')
              setTouched(curr => ({ ...curr, street: false }))
            }}
          >
            <MapPin size={14} aria-hidden="true" />
            <span>Gunakan alamat dari peta: <strong>{suggestedStreet}</strong></span>
          </button>
        )}
        {session && <div className="address-recipient-heading"><span>Kontak penerima</span><button type="button" className="address-use-own-contact" onClick={useOwnContact} disabled={saving}><UserRound size={15} aria-hidden="true" />Saya penerimanya</button></div>}
        <AddressField name="recipientName" label="Nama penerima" value={recipientName} onChange={setRecipientName} complete={!fieldErrors.recipientName} autoComplete="name" maxLength={100} error={touched.recipientName ? fieldErrors.recipientName : ''} onBlur={() => touch('recipientName')} required disabled={saving} />
        <AddressField name="phone" label="Nomor telepon" value={phone} onChange={setPhone} complete={!fieldErrors.phone} phone autoComplete="tel-national" maxLength={22} error={touched.phone ? fieldErrors.phone : ''} onBlur={() => { touch('phone'); if (normalizedPhone) setPhone(normalizedPhone.replace(/^\+62/, '')) }} required disabled={saving} />
        <AddressField name="note" label="Patokan untuk kurir (opsional)" value={note} onChange={setNote} complete={!!note.trim()} multiline maxLength={500} disabled={saving} />
        <AddressField name="label" label="Nama alamat (opsional)" value={label} onChange={setLabel} complete={!!label.trim()} maxLength={50} disabled={saving} />
        <p className="address-field-hint">Beri nama agar mudah dipilih saat memesan.<br />Contoh: Rumah orang tua atau Apartemen saya.</p>
        {!pin && <p className="address-pin-hint">Pilih titik jemput di peta untuk mengecek jangkauan layanan sebelum memesan.</p>}
        {pin && !branch && <p role="status" className="address-coverage-note">Titik di luar area layanan. Alamat dapat disimpan, tetapi belum bisa dipakai memesan.</p>}
        {error && <p role="alert" className="address-save-error">{error}</p>}
        <div className="address-save-footer"><button type="submit" className="address-save-button" disabled={!valid || saving}>{saving ? 'Menyimpan…' : 'Simpan alamat'}</button></div>
        {stored && <button type="button" onClick={() => setConfirmDelete(true)} className="address-delete" disabled={saving}><Trash2 size={16} />Hapus alamat</button>}
      </form>
    </div>
    <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Hapus alamat?">
      <p className="text-[16px] text-ink/60">Alamat “{displayText(existing?.label)}” akan dihapus. Pesanan sebelumnya tetap menyimpan alamatnya.</p>
      <div className="mt-5 flex gap-3"><Button variant="ghost" className="flex-1" onClick={() => setConfirmDelete(false)}>Batal</Button><Button className="flex-1" onClick={() => { setState(state => ({ addresses: state.addresses.filter(address => address.id !== addressId) })); onBack() }}>Hapus</Button></div>
    </Sheet>
  </div>
}

function AddressField({ name, label, value, onChange, complete, multiline, phone, autoComplete, maxLength, required, disabled, error, onBlur }: {
  name: string; label: string; value: string; onChange: (value: string) => void; complete?: boolean; multiline?: boolean; phone?: boolean
  autoComplete?: HTMLInputAutoCompleteAttribute; maxLength?: number; required?: boolean; disabled?: boolean; error?: string; onBlur?: () => void
}) {
  const errorId = useId()
  const textarea = useRef<HTMLTextAreaElement>(null)
  useEffect(() => {
    const element = textarea.current
    if (!element) return
    let width = -1
    const resize = () => {
      if (element.clientWidth === width) return
      width = element.clientWidth
      element.style.height = 'auto'; element.style.height = `${Math.max(24, element.scrollHeight)}px`
    }
    resize()
    const observer = new ResizeObserver(resize)
    observer.observe(element)
    return () => observer.disconnect()
  }, [value])
  const examples: Record<string, string> = { building: 'Contoh: Apartemen Darmo', unit: 'Contoh: 12A', floor: 'Contoh: 3', street: 'Contoh: Jl. Mawar No. 12, Tegalsari', recipientName: 'Nama yang bisa dihubungi', phone: '812 3456 7890', note: 'Contoh: pagar hitam, sebelah warung Bu Sri', label: 'Contoh: Rumah orang tua' }
  const props = { name, value, onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value), onBlur, disabled, maxLength, autoComplete, 'aria-label': label, 'aria-required': required, 'aria-invalid': !!error, 'aria-describedby': error ? errorId : undefined }
  return <div className="address-field-wrap">
    <label className={`address-field ${phone ? 'address-phone-field' : ''}`} data-filled={!!value} data-complete={!!complete} data-invalid={!!error}>
      {phone && <span className="address-phone-prefix"><span className="indonesia-flag" aria-label="Indonesia" /><span>+62</span></span>}
      <span className="address-field-control"><span className="address-field-label">{label}</span>{multiline ? <textarea ref={textarea} rows={1} {...props} placeholder={examples[name] ?? label} /> : <input {...props} type={phone ? 'tel' : 'text'} inputMode={phone ? 'tel' : 'text'} placeholder={examples[name] ?? label} />}</span>
      {complete && !error && <span className="address-field-check" aria-hidden="true"><Check size={12} /></span>}
    </label>
    {error && <p id={errorId} className="address-field-error" role="alert">{error}</p>}
  </div>
}
