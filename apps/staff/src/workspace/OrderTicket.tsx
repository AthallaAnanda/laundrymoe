import { useEffect, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Printer } from 'lucide-react'
import type { Order } from '@laundrymoe/domain/data'
import BrandLogo from '@laundrymoe/ui/components/BrandLogo'
import { getOrderContainers, type ContainerKind } from '@laundrymoe/domain/operations'
import { can, recordTicketPrint, usePrototype } from '@laundrymoe/domain/prototype'
import { branches } from '@laundrymoe/domain/store'
import { Action, Field, inputClass, Modal, ModalPresence } from '@laundrymoe/ui/kit'
import type { Run } from './Workspace'
import { ticketQRCode } from './ticketQR'
import printCSS from './ticket.css?inline'
import './ticket.css'

type Container = ReturnType<typeof getOrderContainers>[number]
type Label = { container: Container; qr: string }
const kindName = { bag: 'Kantong', package: 'Paket' }
const jakartaTime = (date: Date) => new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
}).format(date) + ' WIB'

function TicketLabel({ order, label, total, printedAt }: { order: Order; label: Label; total: number; printedAt: Date }) {
  const actual = order.invoice?.lines ?? order.final
  const lines = (actual ?? order.estimate).filter(line => line.unit.trim())
  const created = /^\d{4}-\d{2}-\d{2}T/.test(order.createdAt) ? new Date(order.createdAt) : undefined
  return <article className="thermal-label" data-container-id={label.container.id}>
    <header className="thermal-header">
      <BrandLogo className="thermal-logo" />
      <p>{branches.find(branch => branch.id === order.branchId)?.name ?? order.branchId ?? 'Cabang belum ditentukan'}</p>
      <h2 className="thermal-order-code">{order.code}</h2>
      <p className="thermal-customer">{order.customerName || 'Pelanggan belum tercatat'}</p>
    </header>
    <section className="thermal-identity">
      <strong>{kindName[label.container.kind]} {label.container.sequence}/{total}</strong>
      <p className="thermal-container-code">{label.container.code}</p>
    </section>
    <section className="thermal-services">
      <h3>{actual ? 'AKTUAL · kuantitas final' : 'ESTIMASI · belum hasil inspeksi'}</h3>
      <p className="thermal-small">Layanan untuk seluruh pesanan, bukan isi per {label.container.kind === 'bag' ? 'kantong' : 'paket'}.</p>
      <ul>{lines.map((line, index) => <li key={index}><span>{line.label}</span><strong>{new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 }).format(line.qty)} {line.unit}</strong></li>)}</ul>
      {!lines.length && <p>Kuantitas layanan belum tersedia.</p>}
    </section>
    {order.note?.trim() && <section className="thermal-note"><h3>Catatan penanganan</h3><p>{order.note}</p></section>}
    {(order.storageLocation || order.custody) && <section className="thermal-storage">
      {order.storageLocation && <p><strong>Lokasi simpan:</strong> {order.storageLocation}</p>}
      {order.custody && <p><strong>Posisi barang:</strong> {{ customer: 'Pelanggan', courier: 'Kurir', branch: 'Cabang', recipient: 'Penerima' }[order.custody.holder]}</p>}
    </section>}
    <footer className="thermal-footer">
      <img className="thermal-qr" src={label.qr} alt={`QR identitas ${label.container.code}`} width="240" height="240" />
      <p className="thermal-small">Pindai untuk melihat pesanan di workspace.</p>
      {created && Number.isFinite(created.getTime()) && <p className="thermal-small">Dibuat: {jakartaTime(created)}</p>}
      <p className="thermal-small">Cetak: {jakartaTime(printedAt)}</p>
    </footer>
  </article>
}

function withTimeout<T>(promise: Promise<T>, message: string, milliseconds = 15000): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = window.setTimeout(() => reject(new Error(message)), milliseconds)
    promise.then(value => { window.clearTimeout(timer); resolve(value) }, error => { window.clearTimeout(timer); reject(error) })
  })
}

async function readyToPrint(document: Document) {
  await withTimeout(Promise.all([
    document.fonts.ready,
    ...Array.from(document.images).map(image => image.decode()),
  ]), 'Logo, QR, atau font gagal dimuat. Coba cetak kembali.')
  if (Array.from(document.images).some(image => !image.naturalWidth)) throw new Error('Gambar label gagal dimuat.')
}

/** A separate document contains only React-escaped labels and local, self-contained CSS. */
function createPrintFrame(order: Order, labels: Label[], total: number, printedAt: Date) {
  const frame = document.createElement('iframe')
  frame.title = 'Dokumen cetak label LaundryMoe'
  frame.setAttribute('aria-hidden', 'true')
  frame.tabIndex = -1
  // Keep a laid-out document for measuring; display:none can produce blank prints.
  Object.assign(frame.style, { position: 'fixed', left: '-10000px', top: '0', width: '80mm', height: '1px', border: '0', pointerEvents: 'none' })
  document.body.append(frame)
  try {
    const doc = frame.contentDocument
    if (!doc || !frame.contentWindow) throw new Error('Dokumen cetak tidak dapat dibuka.')
    doc.documentElement.lang = 'id'
    const charset = doc.createElement('meta')
    charset.setAttribute('charset', 'utf-8')
    const title = doc.createElement('title')
    title.textContent = `Label ${order.code}`
    const style = doc.createElement('style')
    style.textContent = printCSS
    doc.head.append(charset, title, style)
    doc.body.className = 'thermal-print-document'
    // The serializer escapes every order field, including notes and identifiers.
    doc.body.innerHTML = renderToStaticMarkup(<>{labels.map(label => <TicketLabel key={label.container.id} order={order} label={label} total={total} printedAt={printedAt} />)}</>)
    // BrandLogo imports resolve to Vite-local URLs, which also work in about:blank.
    for (const image of Array.from(doc.images)) image.src = new URL(image.getAttribute('src')!, window.location.href).href
    return frame
  } catch (error) {
    frame.remove()
    throw error
  }
}

function sizePrintPages(doc: Document) {
  const probe = doc.createElement('div')
  probe.style.height = '1mm'
  doc.body.append(probe)
  const pixelsPerMM = probe.getBoundingClientRect().height
  probe.remove()
  const labels = Array.from(doc.querySelectorAll<HTMLElement>('.thermal-label'))
  const style = doc.createElement('style')
  // CSS does not support `size: 80mm auto`. Measure the natural label length instead.
  // Named pages preserve each label's own height with exactly 4mm margins.
  style.textContent = labels.map((label, index) => {
    const height = Math.ceil(label.getBoundingClientRect().height / pixelsPerMM) + 9
    label.style.page = `ticket${index}`
    return `@page ticket${index} { size: 80mm ${height}mm; margin: 4mm; }`
  }).join('\n')
  doc.head.append(style)
}

export default function OrderTicket({ order, run, compact = false }: { order: Order; run: Run; compact?: boolean }) {
  const current = usePrototype(state => state.orders.find(item => item.id === order.id))
  const audit=usePrototype(state=>state.audit)
  const liveOrder = current ?? order
  const latest = useRef(current)
  latest.current = current
  const [open, setOpen] = useState(false)
  const [kind, setKind] = useState<ContainerKind>('bag')
  const [selection, setSelection] = useState('all')
  const [preview, setPreview] = useState<{ key: string; labels: Label[] }>()
  const [previewTime, setPreviewTime] = useState(() => new Date())
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const mounted = useRef(true)
  const cleanupFrame = useRef<(() => void) | undefined>()
  const containers = getOrderContainers(liveOrder, kind)
  const selected = selection === 'all' ? containers : containers.filter(container => container.id === selection)
  const reprint=audit.some(event=>event.target===liveOrder.code&&event.action.startsWith('Permintaan cetak')&&selected.some(container=>event.action.includes(JSON.stringify(container.id))))
  const eligible = !!current && can('labels.print',current.branchId) && (!reprint||can('labels.reprint',current.branchId)) && !current.cancelled && (kind === 'bag' || current.stage >= 6)
  const previewKey = JSON.stringify(selected.map(container => [container.id, container.code, container.sequence]))

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; cleanupFrame.current?.() }
  }, [])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setPreview(undefined)
    const identities: Container[] = JSON.parse(previewKey).map(([id, code, sequence]: [string, string, number]) => ({ id, code, sequence, kind }))
    withTimeout(Promise.all(identities.map(async container => ({ container, qr: await ticketQRCode(order.id, container.id) }))), 'QR gagal dibuat.')
      .then(labels => { if (!cancelled) setPreview({ key: previewKey, labels }) })
      .catch(() => { if (!cancelled) setError('QR gagal dibuat. Buka kembali pratinjau untuk mencoba lagi.') })
    return () => { cancelled = true }
  }, [open, previewKey, order.id, kind])

  function showPreview() {
    setKind(liveOrder.stage >= 6 && !liveOrder.cancelled ? 'package' : 'bag')
    setSelection('all')
    setPreviewTime(new Date())
    setError('')
    setStatus('')
    setOpen(true)
  }

  async function print() {
    if (inFlight.current) return
    inFlight.current = true
    setBusy(true)
    setError('')
    setStatus('')
    let frame: HTMLIFrameElement | undefined
    let handedToBrowser = false
    try {
      const snapshot = latest.current
      if (!snapshot || snapshot.cancelled || kind === 'package' && snapshot.stage < 6) throw new Error('Pesanan tidak lagi memenuhi syarat cetak label.')
      const available = getOrderContainers(snapshot, kind)
      const chosen = selection === 'all' ? available : available.filter(container => container.id === selection)
      if (!chosen.length || new Set(chosen.map(container => container.id)).size !== chosen.length) throw new Error('Identitas label tidak tersedia atau tidak unik. Pilih ulang label.')
      if (!preview || preview.key !== previewKey || preview.labels.length !== chosen.length || chosen.some(container => !preview.labels.some(label => label.container.id === container.id && label.container.code === container.code && label.container.sequence === container.sequence && label.container.kind === kind))) throw new Error('Pilihan label berubah. Periksa pratinjau lalu coba kembali.')
      const printedAt = new Date()
      frame = createPrintFrame(snapshot, preview.labels, available.length, printedAt)
      const doc = frame.contentDocument!
      const printWindow = frame.contentWindow!
      await readyToPrint(doc)
      if (!mounted.current || !frame.isConnected) return
      sizePrintPages(doc)
      if (typeof printWindow.print !== 'function') throw new Error('Cetak browser tidak tersedia pada perangkat ini.')
      const fingerprint = JSON.stringify(snapshot)
      let timer: number | undefined
      let cleaned = false
      const cleanup = () => {
        if (cleaned) return
        cleaned = true
        window.clearTimeout(timer)
        printWindow.removeEventListener('afterprint', afterPrint)
        frame?.remove()
        cleanupFrame.current = undefined
        inFlight.current = false
        if (mounted.current) setBusy(false)
      }
      const afterPrint = () => { window.setTimeout(cleanup, 0) }
      cleanupFrame.current = cleanup
      printWindow.addEventListener('afterprint', afterPrint)
      // Some mobile browsers omit afterprint, including when the dialog is cancelled.
      timer = window.setTimeout(cleanup, 300000)
      let requested = false
      run(() => {
        try {
          if (JSON.stringify(latest.current) !== fingerprint) throw new Error('Pesanan berubah saat label disiapkan. Periksa pratinjau dan cetak kembali.')
          printWindow.focus()
          // Command revalidates current eligibility, role, and IDs immediately before print.
          recordTicketPrint(snapshot.id, kind, chosen.map(container => container.id))
          printWindow.print()
          requested = true
          handedToBrowser = true
          if (mounted.current) {
            setPreviewTime(printedAt)
            setStatus('Permintaan cetak dikirim ke browser dan diaudit, termasuk cetak ulang. Hasil cetak fisik tidak dapat dikonfirmasi oleh aplikasi.')
          }
        } catch (failure) {
          if (mounted.current) setError(failure instanceof Error ? failure.message : 'Permintaan cetak gagal.')
          throw failure
        }
      }, 'Permintaan cetak label dikirim ke browser; hasil cetak fisik belum dikonfirmasi.')
      if (!requested) cleanup()
    } catch (failure) {
      if (mounted.current) setError(failure instanceof Error ? failure.message : 'Label gagal disiapkan untuk cetak.')
    } finally {
      if (!handedToBrowser) {
        cleanupFrame.current?.()
        frame?.remove()
        inFlight.current = false
        if (mounted.current) setBusy(false)
      }
    }
  }

  if(!can('labels.read',liveOrder.branchId))return null
  return <>
    <Action secondary className="ticket-trigger" onClick={showPreview}><Printer size={16} />{compact ? 'Label' : 'Pratinjau & cetak label'}</Action>
    <ModalPresence>{open && <Modal title="Label thermal 80 mm" onClose={() => setOpen(false)}>
      <div className="ticket-dialog">
        <p className="ticket-hint">Kertas 80 mm · skala 100% · matikan header/footer browser. Panjang label mengikuti isi; pilih ukuran kertas thermal pada printer.</p>
        <div className="ticket-controls">
          <Field label="Jenis label"><select className={inputClass} value={kind} disabled={busy} onChange={event => { setKind(event.target.value as ContainerKind); setSelection('all'); setError(''); setStatus('') }}>
            <option value="bag">Kantong · penerimaan</option>
            <option value="package" disabled={liveOrder.stage < 6 || !!liveOrder.cancelled}>Paket · setelah dikemas</option>
          </select></Field>
          <Field label="Label yang dicetak"><select className={inputClass} value={selection} disabled={busy} onChange={event => { setSelection(event.target.value); setError(''); setStatus('') }}>
            <option value="all">Semua {kind === 'bag' ? 'kantong' : 'paket'} ({containers.length})</option>
            {containers.map(container => <option key={container.id} value={container.id}>{container.sequence}/{containers.length} · {container.code}</option>)}
          </select></Field>
        </div>
        {!eligible && <p className="ticket-message" role="alert">{liveOrder.cancelled ? 'Pesanan dibatalkan; label tidak dapat dicetak.' : !current ? 'Pesanan tidak lagi ditemukan.' : reprint&&!can('labels.reprint',liveOrder.branchId)?'Label pernah diminta cetak. Cetak ulang memerlukan izin tersendiri.':!can('labels.print',liveOrder.branchId)?'Pratinjau hanya-baca. Izin cetak tidak tersedia.':'Label paket tersedia setelah seluruh layanan dikemas.'}</p>}
        {!selected.length && <p className="ticket-message" role="alert">Label tidak tersedia. Pilih ulang identitas atau periksa jumlah kantong/paket.</p>}
        {error && <p className="ticket-message" role="alert">{error}</p>}
        <div className="ticket-preview" aria-label="Pratinjau label" aria-busy={!preview && !error}>
          {preview?.key === previewKey ? preview.labels.map(label => <TicketLabel key={label.container.id} order={liveOrder} label={label} total={containers.length} printedAt={previewTime} />) : !error && <p>Menyiapkan QR dan pratinjau…</p>}
        </div>
        <div className="ticket-actions"><Action disabled={busy || !eligible || !selected.length || !preview || preview.key !== previewKey} disabledReason="Pastikan pesanan memenuhi syarat dan QR label siap." onClick={() => { void print() }}><Printer size={16} />{busy ? 'Menyiapkan / dialog cetak…' : `Cetak ${selected.length} label`}</Action><Action secondary onClick={() => setOpen(false)}>Tutup</Action></div>
        <p className="ticket-hint">Cetak ulang memakai identitas yang sama. Audit mencatat permintaan browser, termasuk jika dialog dibatalkan.</p>
        {status && <p className="ticket-status" role="status">{status}</p>}
      </div>
    </Modal>}</ModalPresence>
  </>
}
