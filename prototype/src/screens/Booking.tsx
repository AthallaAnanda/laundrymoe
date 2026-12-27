import { customerId } from '../auth'
import { readBookingDraft, saveBookingDraft, clearBookingDraft } from '../customerDraft'
import { displayText } from '../displayText'
import { useEffect, useRef, useState } from 'react'
import { Building2, Check, ChevronRight, Home, Info, MapPin, Plus, ShoppingBag, Ticket } from 'lucide-react'
import { BOOKING_STEPS as STEPS, BOOKING_REVIEW_STEP, type PickupSection } from '../bookingFlow'
import { PICKUP_FEE, rupiah, services, type Address, type Order } from '../data'
import { coverage, fmtKm, setState as setCustomerState, useStore } from '../store'
import { dayLabel, dateKey, slotAvailable, usePrototype } from '../prototype'
import { Button, Sheet, TopBar } from '../ui'
import { resolvePromo, vouchers, repeatChoices, nextScheduleDate } from '../orderOptions'
import BookingPickup, { HANDOVERS } from '../components/BookingPickup'
import AddressForm from './AddressForm'
import ArtIcon from '../components/ArtIcon'
import bookingSuccessArt from '../assets/art/booking-success.webp'
import ServiceArt from '../components/ServiceArt'
import QuantityStepper from '../components/QuantityStepper'
import { MAX_PICKUP_DAYS_AHEAD, pickupDateParts } from '../components/BookingDatePicker'
import CheckoutSummary from '../components/CheckoutSummary'
import BookingProgress from '../components/BookingProgress'
import LocationPicker from './LocationPicker'
import type { Pin } from '../components/MapPicker'

export type BookOpts = { qty?: number; promo?: string; day?: number; slot?: string; reorder?: Order; repeatNext?: boolean }
type Draft = {
  addressId: string
  qty: Record<string, number>
  bags: number
  handover: 'direct' | 'deposit' | 'unattended'
  note: string
  sealed: boolean
  returnMethod: 'delivery' | 'branch'
  slotId: string
  promoCode: string
  repeat?: Order['repeat']
  repeatParentId?: string
}

const cleanAddress = (line: string) => displayText(line.replace(/\s*(?:\u00b7|,)\s*(?:alamat|lokasi) demo\s*$/i, ''))

function loadDraft(): Partial<Draft> { return readBookingDraft() as Partial<Draft> }

export default function Booking({
  initialService,
  opts,
  onClose,
  onCreated,
  onOpenOrder,
  onRequireAuth,
}: {
  initialService?: string
  opts?: BookOpts
  onClose: () => void
  onCreated: (order: Order) => void
  onOpenOrder: (id: string) => void
  onRequireAuth: () => void
}) {
  const savedAddresses = useStore((state) => state.addresses)
  const [temporaryAddresses, setTemporaryAddresses] = useState<Address[]>(() => { const saved = readBookingDraft()._addresses; return Array.isArray(saved) ? saved as Address[] : [] })
  const addresses = [...savedAddresses, ...temporaryAddresses.filter(address => !savedAddresses.some(saved => saved.id === address.id))]
  const slots = usePrototype((state) => state.slots)
  const profile = useStore((state) => state.profile)
  const orders = usePrototype((state) => state.orders)
  const [draft, setDraft] = useState<Draft>(() => {
    const previous = opts?.reorder
    const repeat = opts?.repeatNext && !previous?.repeatPaused ? previous?.repeat : undefined
    const repeatDay = repeat && previous?.repeatSchedule ? nextScheduleDate(previous.repeatSchedule, repeat, dateKey(-1)) : undefined
    const nextSlot = repeatDay && repeatDay <= dateKey(MAX_PICKUP_DAYS_AHEAD) ? slots.find(item => item.branchId === previous?.branchId && item.day === repeatDay && item.start === previous?.repeatSchedule?.start) : undefined
    return {
      addressId: addresses[0]?.id ?? '',
      qty: {},
      bags: 1,
      handover: 'direct',
      note: '',
      sealed: false,
      returnMethod: 'delivery',
      slotId: '',
      promoCode: '',
      ...loadDraft(),
      ...(previous ? {
        addressId: previous.addressId,
        qty: Object.fromEntries(previous.serviceIds.map(id => {
          const service = services.find(item => item.id === id)
          const qty = (previous.final ?? previous.estimate).find(line => line.label === service?.name)?.qty
          return [id, qty ?? (service?.unit === 'kg' ? 0 : 1)]
        })),
        bags: previous.bags,
        handover: previous.handover ?? 'direct',
        note: previous.note ?? '',
        returnMethod: previous.returnMethod,
        sealed: false,
        slotId: nextSlot?.id ?? '',
        promoCode: '',
        repeat,
        repeatParentId: repeat ? previous.id : undefined,
      } : {}),
      ...(opts?.promo ? { promoCode: opts.promo.toUpperCase() } : {}),
      ...(initialService ? {
        qty: { [initialService]: opts?.qty ?? (services.find((service) => service.id === initialService)?.unit === 'kg' ? 0 : 1) },
      } : {}),
    }
  })
  const [step, updateStep] = useState(() => opts?.reorder ? 0 : Number(readBookingDraft()._step ?? 0))
  const [stepDirection, setStepDirection] = useState<'forward' | 'backward'>()
  const setStep = (next: number, animate = true) => { setStepDirection(animate ? next < step ? 'backward' : 'forward' : undefined); updateStep(next) }
  const [editingCheckout, setEditingCheckout] = useState(() => !opts?.reorder && readBookingDraft()._editingCheckout === true && [1, 2].includes(step))
  const [pickupSection, setPickupSection] = useState<PickupSection>(() => readBookingDraft()._pickupSection as PickupSection || 'schedule')
  const page = useRef<HTMLDivElement>(null)
  const [adding, setAdding] = useState(false)
  const [editingAddress, setEditingAddress] = useState<string>()
  const [photo, setPhoto] = useState(String(readBookingDraft()._photo ?? ''))
  const [agree, setAgree] = useState(false)
  const [error, setError] = useState('')
  const [promoInput, setPromoInput] = useState(draft.promoCode)
  const [promoError, setPromoError] = useState('')
  const [promoSheet, setPromoSheet] = useState(false)
  const [addressSheet, setAddressSheet] = useState(false)
  const [pickingPin, setPickingPin] = useState(false)
  const [done, setDone] = useState<Order | null>(null)
  const [day, setDay] = useState(() => {
    const savedSlot = slots.find((slot) => slot.id === draft.slotId)
    if (savedSlot && savedSlot.day >= dateKey() && savedSlot.day <= dateKey(MAX_PICKUP_DAYS_AHEAD)) return savedSlot.day
    const savedDay = String(readBookingDraft()._day ?? '')
    if (!opts?.reorder && /^\d{4}-\d{2}-\d{2}$/.test(savedDay) && savedDay >= dateKey() && savedDay <= dateKey(MAX_PICKUP_DAYS_AHEAD)) return savedDay
    const currentAddress = addresses.find(item => item.id === draft.addressId)
    const branch = currentAddress?.lat != null && currentAddress.lng != null ? coverage(currentAddress.lat, currentAddress.lng)?.b.id : undefined
    const units = draft.bags + ('bed' in draft.qty ? 1 : 0)
    return slots.find(item => item.branchId === branch && item.day >= dateKey() && item.day <= dateKey(MAX_PICKUP_DAYS_AHEAD) && slotAvailable(item, units))?.day ?? dateKey()
  })

  const set = (patch: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...patch }))
    setError('')
  }

  useEffect(() => {
    document.querySelector('.customer-scroller')?.scrollTo({ top: 0, behavior: 'auto' })
    if (step === 2 && editingCheckout && !adding && !pickingPin) {
      const frame = requestAnimationFrame(() => {
        const target = page.current?.querySelector<HTMLElement>(`[data-pickup-section="${pickupSection}"]`)
        target?.scrollIntoView({ block: 'start', behavior: 'auto' })
        if (pickupSection !== 'return') target?.focus({ preventScroll: true })
      })
      return () => cancelAnimationFrame(frame)
    }
  }, [step, adding, pickingPin, editingCheckout, pickupSection])

  useEffect(() => {
    if (!done) {
      try { saveBookingDraft({ ...draft, _addresses: temporaryAddresses, _editingCheckout: editingCheckout, _pickupSection: pickupSection, _day: day }, step, photo) }
      catch { /* Keep the form usable when browser storage is unavailable. */ }
    }
  }, [draft, done, step, photo, temporaryAddresses, editingCheckout, pickupSection, day])

  const address = addresses.find((item) => item.id === draft.addressId)
  const cov = address?.lat != null && address.lng != null ? coverage(address.lat, address.lng) : null
  const selected = services.filter((service) => service.id in draft.qty)
  const slot = slots.find((item) => item.id === draft.slotId)
  const unknown = selected.some((service) => !draft.qty[service.id])
  const estimate = [
    ...selected.filter((service) => draft.qty[service.id] > 0).map((service) => ({
      label: service.name,
      qty: draft.qty[service.id],
      unit: service.unit,
      price: service.price,
    })),
    { label: draft.returnMethod === 'delivery' ? 'Jemput & antar' : 'Jemput', qty: 1, unit: '', price: PICKUP_FEE },
  ]
  const total = estimate.reduce((sum, line) => sum + line.qty * line.price, 0)
  const firstOrder = !orders.some(order => order.customerId === customerId() && !order.cancelled)
  const promo = draft.promoCode ? resolvePromo(draft.promoCode, total, firstOrder, unknown) : null
  const discount = promo?.amount ?? 0
  const netTotal = total - discount
  const applyPromo = (code: string) => {
    const result = resolvePromo(code, total, firstOrder, unknown)
    if (result.error) { setPromoError(result.error); return }
    set({ promoCode: result.voucher!.code })
    setPromoInput(result.voucher!.code)
    setPromoError('')
    setPromoSheet(false)
  }
  const units = draft.bags + selected.filter((service) => service.id === 'bed').length
  const instructionsValid = draft.handover === 'direct' || (
    draft.note.trim().length >= 5 &&
    (draft.handover !== 'unattended' || draft.sealed && !!photo)
  )
  const slotValid = !!slot && slot.branchId === cov?.b.id &&
    slot.day >= dateKey() && slot.day <= dateKey(MAX_PICKUP_DAYS_AHEAD) && slotAvailable(slot, units)
  const repeatParent = orders.find(order => order.id === draft.repeatParentId)
  const keepRepeatAnchor = !!draft.repeat && repeatParent?.repeat === draft.repeat && !!repeatParent.repeatSchedule && slot?.start === repeatParent.repeatSchedule.start && slot.day === nextScheduleDate(repeatParent.repeatSchedule, draft.repeat, dateKey(-1))
  const repeatSchedule = draft.repeat && slot ? { day: keepRepeatAnchor ? repeatParent!.repeatSchedule!.day : slot.day, start: slot.start, lastDay: slot.day } : undefined
  const canNext = [!!cov, selected.length > 0, !!cov && selected.length > 0 && instructionsValid && slotValid, !!cov && selected.length > 0 && instructionsValid && agree && slotValid && !promo?.error][step]
  const scheduleIssue = !slot ? 'Pilih jadwal untuk alamat penjemputan ini.'
    : slot.branchId !== cov?.b.id ? 'Alamat berubah. Pilih jadwal dari cabang yang melayani.'
    : slot.day < dateKey() || slot.day > dateKey(MAX_PICKUP_DAYS_AHEAD) ? 'Jadwal sudah tidak berlaku. Pilih tanggal baru.'
    : !slotAvailable(slot, units) ? 'Jadwal ini tidak lagi tersedia untuk jumlah kantongmu. Pilih waktu lain.'
    : undefined
  const openCheckoutEdit = (next: 1 | 2, section: PickupSection = 'schedule') => { setPickupSection(section); setEditingCheckout(true); setStep(next, false) }
  const returnToCheckout = () => { setEditingCheckout(false); setStep(BOOKING_REVIEW_STEP, false) }

  const selectAddress = (next: Address) => {
    const nextBranch = next.lat != null && next.lng != null ? coverage(next.lat, next.lng)?.b.id : undefined
    set({ addressId: next.id, slotId: slot?.branchId === nextBranch ? draft.slotId : '' })
  }
  const saveAddress = (next: Address) => {
    if (temporaryAddresses.some(item => item.id === next.id) && !savedAddresses.some(item => item.id === next.id)) setTemporaryAddresses(items => items.map(item => item.id === next.id ? next : item))
    else setCustomerState(state => ({ addresses: state.addresses.some(item => item.id === next.id) ? state.addresses.map(item => item.id === next.id ? next : item) : [...state.addresses, next] }))
    selectAddress(next)
  }
  const addressChooser = <Sheet open={addressSheet} onClose={() => setAddressSheet(false)} title="Alamat penjemputan"><div className="space-y-3">{addresses.map(item => <button key={item.id} type="button" aria-pressed={item.id === draft.addressId} onClick={() => { selectAddress(item); setAddressSheet(false) }} className="checkout-address-choice"><MapPin className="size-5" /><span><strong>{displayText(item.label)}</strong><span>{cleanAddress(item.line)}</span></span><SelectionMark selected={item.id === draft.addressId} /></button>)}{address && <Button variant="ghost" className="w-full" onClick={() => { setAddressSheet(false); setEditingAddress(draft.addressId); setAdding(true) }}>Ubah detail alamat</Button>}<Button variant="ghost" className="w-full" onClick={() => { setAddressSheet(false); setEditingAddress(undefined); setAdding(true) }}><Plus className="size-4" />Alamat baru</Button></div></Sheet>

  const confirm = () => {
    if (!canNext || !cov || !slot || !selected.length || !instructionsValid) return
    if (!customerId()) { saveBookingDraft({ ...draft, _addresses: temporaryAddresses }, step, photo); onRequireAuth(); return }
    const order: Order = {
      id: crypto.randomUUID(),
      code: `LM-${dateKey().replaceAll('-', '').slice(2)}-${crypto.randomUUID().slice(0, 5).toUpperCase()}`,
      createdAt: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }),
      branchId: cov.b.id,
      addressSnapshot: address ? { ...address } : undefined,
      returnAddressSnapshot: address ? { ...address } : undefined,
      customerName: profile.name,
      addressId: draft.addressId,
      serviceIds: selected.map((service) => service.id),
      bags: draft.bags,
      handover: draft.handover,
      handoverPhoto: photo || undefined,
      note: draft.note,
      pickupSlot: `${dayLabel(slot.day)}, ${slot.label}`,
      returnMethod: draft.returnMethod,
      stage: 0,
      pricing: 'estimated',
      payment: 'unpaid',
      estimate,
      promo: promo && !promo.error ? { code: promo.voucher!.code, amount: discount } : undefined,
      repeat: draft.repeat,
      repeatSchedule,
      repeatParentId: draft.repeat ? draft.repeatParentId : undefined,
      eta: 'Dikonfirmasi setelah inspeksi',
    }
    try {
      onCreated(order)
      setDone(order)
      try { clearBookingDraft() } catch { /* The order is already saved. */ }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Konfirmasi gagal. Coba lagi.')
    }
  }

  if (adding) {
    return <AddressForm id={editingAddress} initialAddress={addresses.find(item => item.id === editingAddress)} onBack={() => { setAdding(false); setEditingAddress(undefined) }} onSaveAddress={next => {
      saveAddress(next)
      setAdding(false)
      setEditingAddress(undefined)
    }} />
  }

  if (done) {
    return <BookingSuccess onOpen={() => onOpenOrder(done.id)} />
  }

  if (pickingPin && address) return <LocationPicker value={address.lat != null && address.lng != null ? { lat: address.lat, lng: address.lng, source: 'manual' } : undefined} onClose={() => setPickingPin(false)} onConfirm={(pin: Pin) => { saveAddress({ ...address, lat: pin.lat, lng: pin.lng, verify: undefined }); setPickingPin(false) }} />

  if (step === BOOKING_REVIEW_STEP) return <>
    <CheckoutSummary
      pageRef={page}
      progress={<BookingProgress step={step} />}
      stepDirection={stepDirection}
      address={address}
      selected={selected}
      quantities={draft.qty}
      bags={draft.bags}
      handover={HANDOVERS[draft.handover].title}
      unattended={draft.handover === 'unattended'}
      handoverPhoto={photo}
      sealed={draft.sealed}
      note={draft.note}
      returnMethod={draft.returnMethod}
      dayLabel={slot ? pickupDateParts(slot.day).full : undefined}
      timeLabel={displayText(slot?.label)}
      repeatLabel={repeatChoices.find(choice => choice.value === draft.repeat)?.description}
      scheduleIssue={scheduleIssue}
      scheduleValid={slotValid}
      addressCovered={!!cov}
      instructionsValid={instructionsValid}
      subtotal={total - PICKUP_FEE}
      total={netTotal}
      discount={discount}
      unknown={unknown}
      promoCode={draft.promoCode}
      promoIssue={promo?.error}
      agree={agree}
      canConfirm={!!canNext}
      authenticated={!!customerId()}
      error={error}
      onBack={() => openCheckoutEdit(2)}
      onEditServices={() => openCheckoutEdit(1)}
      onEditInstructions={() => openCheckoutEdit(2, 'handover')}
      onEditSchedule={() => openCheckoutEdit(2, 'schedule')}
      onEditReturn={() => openCheckoutEdit(2, 'return')}
      onEditRepeat={() => openCheckoutEdit(2, 'repeat')}
      onChooseAddress={() => setAddressSheet(true)}
      onEditPin={() => address ? setPickingPin(true) : setAddressSheet(true)}
      onRemovePromo={() => { set({ promoCode: '' }); setPromoInput(''); setPromoError('') }}
      onChoosePromo={() => { setPromoError(''); setPromoSheet(true) }}
      onAgree={setAgree}
      onConfirm={confirm}
    />
    {addressChooser}
    <Sheet open={promoSheet} onClose={() => setPromoSheet(false)} title="Gunakan promo">
      <form className="checkout-promo-field" onSubmit={event => { event.preventDefault(); applyPromo(promoInput) }}><Ticket className="size-5" /><input aria-label="Kode promo" value={promoInput} onChange={event => { setPromoInput(event.target.value.toUpperCase()); setPromoError('') }} placeholder="Masukkan kode promo" autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck={false} enterKeyHint="done" /><button type="submit" disabled={!promoInput.trim()}>Gunakan</button></form>
      {promoError && <p role="alert" className="checkout-validation">{promoError}</p>}
      <h3 className="checkout-promo-list-heading">Promo tersedia</h3>
      <div className="space-y-3">{vouchers.map(voucher => { const result = resolvePromo(voucher.code, total, firstOrder, unknown); return <button key={voucher.code} type="button" disabled={!!result.error} onClick={() => applyPromo(voucher.code)} className="checkout-voucher"><strong>{voucher.code}</strong><span>{voucher.title}</span><span>{result.error || `Hemat ${rupiah(result.amount)}`}</span></button> })}</div>
    </Sheet>
  </>

  return (
    <div ref={page} className="customer-page booking-page pb-40">
      <TopBar
        title={editingCheckout ? step === 1 ? 'Ubah layanan' : 'Ubah penjemputan' : 'Pesan jemput'}
        sub="Atur penjemputan cucianmu."
        onBack={() => editingCheckout ? returnToCheckout() : step ? setStep(step - 1) : onClose()}
        right={!editingCheckout && <span className="booking-step-count">{step + 1} / {STEPS.length}</span>}
      />
      <div className="page-body">
        {!editingCheckout && <BookingProgress step={step} />}
        <div className="booking-layout grid items-start gap-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-10">
        <main key={`${step}:${editingCheckout}:${pickupSection}`} className="min-w-0 booking-step-content" data-direction={stepDirection} aria-label={STEPS[step]}>
        {step === 0 && (
          <>
            <div className="booking-section-head">
              <h2>Jemput di mana?</h2>
              <button type="button" onClick={() => { setEditingAddress(undefined); setAdding(true) }} className="booking-add-inline">
                <Plus size={15} strokeWidth={2.25} absoluteStrokeWidth aria-hidden="true" />Tambah alamat
              </button>
            </div>
            <div className="booking-card">
              <div role="radiogroup" aria-label="Alamat penjemputan" className="booking-address-options">
                {addresses.map((item) => {
                  const active = draft.addressId === item.id
                  const Icon = /kantor|office/i.test(item.label) ? Building2 : /rumah|home/i.test(item.label) ? Home : MapPin
                  return (
                    <label
                      key={item.id}
                      data-selected={active}
                      className="booking-address-option"
                    >
                      <input type="radio" name="booking-address" aria-label={`${displayText(item.label)}, ${cleanAddress(item.line)}`} checked={active} onChange={() => selectAddress(item)} className="sr-only" />
                      <Icon size={20} strokeWidth={2} absoluteStrokeWidth className="booking-address-glyph" aria-hidden="true" />
                      <span><strong>{displayText(item.label)}</strong><span>{cleanAddress(item.line)}</span></span>
                      <i aria-hidden="true" className="booking-radio-mark" />
                    </label>
                  )
                })}
              </div>
            </div>
            {(!address || address.lat == null || address.lng == null) && <p role="status" className="booking-coverage">{!address ? 'Tambahkan alamat jemput untuk melanjutkan.' : 'Lengkapi pin lokasi alamatmu sebelum melanjutkan.'}</p>}
            <section aria-labelledby="booking-branch-title" aria-live="polite" className="booking-matched-branch">
              <h2 id="booking-branch-title">Cabang yang melayani</h2>
              {cov ? (
                <div className="booking-branch-card">
                  <ArtIcon name="pin" className="booking-branch-art" />
                  <div className="booking-branch-copy">
                    <div className="booking-branch-head">
                      <h3>{displayText(cov.b.name)}</h3>
                      <span className="booking-branch-distance">{fmtKm(cov.d)}</span>
                    </div>
                    <p>{cleanAddress(cov.b.address)}</p>
                  </div>
                </div>
              ) : (
                <p className="booking-branch-caption">{!address ? 'Pilih alamat untuk melihat cabang yang melayani.' : address.lat == null || address.lng == null ? 'Lengkapi pin lokasi alamat untuk menemukan cabang yang melayani.' : 'Belum ada cabang yang melayani alamat ini. Pilih alamat lain atau hubungi kami melalui Bantuan.'}</p>
              )}
            </section>
          </>
        )}

        {step === 1 && (
          <>
            <StepHeading title="Mau cuci apa?" detail="Pilih satu atau lebih layanan." />
            <div className="booking-service-list" role="group" aria-label="Pilih layanan laundry">
              {services.map((service) => {
                const active = service.id in draft.qty
                const isKg = service.unit === 'kg'
                const quantity = draft.qty[service.id] ?? 0
                return (
                  <article key={service.id} className="booking-service-option" data-selected={active}>
                    <label className="booking-service-select">
                      <input type="checkbox" checked={active} aria-label={`Pilih ${service.name}`} className="sr-only" onChange={() => {
                        const qty = { ...draft.qty }
                        if (service.id in qty) delete qty[service.id]
                        else qty[service.id] = isKg ? 0 : 1
                        set({ qty })
                      }} />
                      <ServiceArt id={service.id} className="booking-service-art" art="size-10" />
                      <span className="booking-service-copy">
                        <strong>{displayText(service.name)}</strong>
                        <span className="booking-service-meta">
                          <span className="booking-service-price"><b>{rupiah(service.price)}</b> / {service.unit}</span>
                          <span className="booking-service-duration">{service.duration}</span>
                        </span>
                      </span>
                      <span aria-hidden="true" className="booking-checkbox-mark">
                        {active && <Check size={13} strokeWidth={2.75} absoluteStrokeWidth />}
                      </span>
                    </label>
                    <div
                      className="booking-service-collapse"
                      data-open={active}
                      aria-hidden={!active}
                      ref={(element) => { if (element) element.inert = !active }}
                    >
                      <div className="booking-service-collapse-inner">
                        <div className="booking-service-controls">
                          <div className="booking-quantity-row">
                            <span>{isKg ? 'Perkiraan berat' : 'Jumlah'}</span>
                            <QuantityStepper
                              label={`perkiraan ${service.name}`}
                              value={quantity}
                              unit={service.unit}
                              min={isKg ? 0 : 1}
                              onChange={(value) => set({ qty: { ...draft.qty, [service.id]: value } })}
                            />
                          </div>
                          {isKg && (
                            <label className="booking-weigh-option" data-checked={!quantity}>
                              <input type="checkbox" checked={!quantity} onChange={(event) => set({ qty: { ...draft.qty, [service.id]: event.target.checked ? 0 : 1 } })} />
                              <span>Timbang di cabang</span>
                            </label>
                          )}
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
            <div className="booking-bags-row">
              <div><ShoppingBag size={20} strokeWidth={2} absoluteStrokeWidth aria-hidden="true" /><span>Jumlah kantong</span></div>
              <QuantityStepper label="kantong" value={draft.bags} min={1} max={12} onChange={(bags) => set({ bags })} />
            </div>
            <p className="booking-pricing-note"><Info size={14} strokeWidth={1.5} absoluteStrokeWidth aria-hidden="true" /><span>Harga final mengikuti pemeriksaan berat atau jumlah di cabang. Belum perlu bayar sekarang.</span></p>
          </>
        )}

        {step === 2 && (
          <BookingPickup
            addressCovered={!!cov}
            day={day} onDay={next => { setDay(next); set({ slotId: '' }) }}
            slots={slots.filter(item => item.branchId === cov?.b.id && item.day === day)}
            slotId={draft.slotId} onSlot={slotId => set({ slotId })} units={units} scheduleIssue={scheduleIssue}
            handover={draft.handover} onHandover={handover => set({ handover })}
            note={draft.note} onNote={note => set({ note })} photo={photo} onPhoto={setPhoto}
            sealed={draft.sealed} onSealed={sealed => set({ sealed })} bags={draft.bags}
            returnMethod={draft.returnMethod} onReturnMethod={returnMethod => set({ returnMethod })}
            repeat={draft.repeat} onRepeat={repeat => set({ repeat })}
            repeatDay={repeatSchedule?.day ?? slot?.day} repeatLastDay={repeatSchedule?.lastDay} time={slotValid ? slot?.label : undefined}
            editSection={editingCheckout ? pickupSection : undefined}
          />
        )}

        {error && <p role="alert" className="mt-4 rounded-xl bg-brand-soft p-3 text-xs text-brand">{error}</p>}
        </main>
        </div>
      </div>
      {addressChooser}
      <div className="booking-floating-dock">
        <Button className="booking-floating-cta" disabled={!canNext} onClick={() => editingCheckout ? returnToCheckout() : setStep(step + 1)}>
          <span>{editingCheckout ? 'Simpan perubahan' : step === 0 ? 'Pilih layanan' : step === 1 ? 'Pilih jadwal' : 'Cek pesanan'}</span>
          <span className="booking-floating-cta-end">
            {selected.length > 0 && <strong className="tabular-nums">{rupiah(netTotal)}</strong>}
            <ChevronRight size={18} strokeWidth={2.5} absoluteStrokeWidth aria-hidden="true" />
          </span>
        </Button>
      </div>
    </div>
  )
}

function SelectionMark({ selected }: { selected: boolean }) {
  return <span aria-hidden="true" className={`grid size-5 shrink-0 place-items-center rounded-md border ${selected ? 'border-brand bg-brand text-white' : 'border-ink/15 bg-white'}`}>{selected && <Check className="size-3.5" strokeWidth={3} />}</span>
}

function StepHeading({ title, detail }: { title: string; detail: string }) {
  return <div className="booking-step-heading"><h2>{title}</h2><p>{detail}</p></div>
}

function BookingSuccess({ onOpen }: { onOpen: () => void }) {
  const page = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    page.current?.closest('.customer-scroller')?.scrollTo({ top: 0, behavior: 'auto' })
    heading.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div ref={page} className="customer-page booking-success-page">
      <div className="page-body booking-success-body">
        <section className="booking-success-content" aria-labelledby="booking-success-title">
          <h1 ref={heading} id="booking-success-title" tabIndex={-1}>Pesananmu diterima!</h1>
          <img src={bookingSuccessArt} alt="" aria-hidden="true" width={477} height={640} decoding="async" className="booking-success-art" />
          <p>Siapkan cucian dalam kantong tertutup. Kurir akan datang sesuai jadwal.</p>
        </section>
      </div>
      <div className="booking-floating-dock">
        <Button className="w-full booking-success-cta" onClick={onOpen}>Lihat pesanan</Button>
      </div>
    </div>
  )
}
