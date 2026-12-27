import { displayText } from '@laundrymoe/domain/displayText'
import { useState } from "react"
import { ChevronRight, CircleAlert, MessageSquareWarning } from "lucide-react"
import { rupiah, services, toneClass, type Claim, type Order } from "@laundrymoe/domain/data"
import EmptyState from '../components/EmptyState'
import { pushNotif } from "@laundrymoe/domain/store"
import { claimAttention, filterClaims, type ClaimFilter } from "@laundrymoe/domain/support"
import { Button, TopBar } from "@laundrymoe/ui/ui"

const PILL: Record<Claim["status"], "brand" | "amber" | "green" | "neutral"> = {
  submitted: "amber",
  need_info: "brand",
  reviewing: "amber",
  approved: "green",
  rejected: "neutral",
  refunded: "green",
}
const LABEL: Record<Claim["status"], string> = {
  submitted: "Diajukan",
  need_info: "Perlu info",
  reviewing: "Ditinjau",
  approved: "Disetujui",
  rejected: "Ditolak",
  refunded: "Refund selesai",
}
const STEPS = ["Diajukan", "Ditinjau", "Keputusan", "Selesai"]
const STEP_INDEX: Record<Claim["status"], number> = { submitted: 0, need_info: 1, reviewing: 1, approved: 2, rejected: 3, refunded: 3 }
const FILTERS: { id: ClaimFilter; label: string }[] = [
  { id: "all", label: "Semua" },
  { id: "active", label: "Aktif" },
  { id: "done", label: "Selesai" },
]
const MAX_EVIDENCE_MB = 5

export default function Claims({
  orders,
  onBack,
  onOpenOrder,
  onUpdate,
  onBrowseOrders,
  onOpenHelp,
  unified = false,
}: {
  orders: Order[]
  onBack: () => void
  onOpenOrder: (id: string) => void
  onUpdate: (o: Order) => void
  onBrowseOrders: () => void
  onOpenHelp: () => void
  unified?: boolean
}) {
  const claims = orders.filter((o) => o.claim)
  const attention = claimAttention(orders)
  const [filter, setFilter] = useState<ClaimFilter>("all")
  const [openId, setOpenId] = useState<string | null>(claims[0]?.id ?? null)
  const [info, setInfo] = useState("")
  const [photo, setPhoto] = useState("")
  const [formError, setFormError] = useState("")
  const visible = filterClaims(orders, filter)

  const setClaim = (o: Order, patch: Partial<Claim>, notif?: string) => {
    onUpdate({ ...o, claim: { ...o.claim!, ...patch } })
    if (notif) pushNotif({ kind: "claim", title: notif, body: `${o.claim!.type}, ${o.code}`, orderId: o.id })
  }
  const toggle = (id: string) => {
    if (openId !== id) {
      setInfo("")
      setPhoto("")
      setFormError("")
    }
    setOpenId(openId === id ? null : id)
  }
  const pickPhoto = (file: File | undefined) => {
    setFormError("")
    if (!file) { setPhoto(""); return }
    if (!file.type.startsWith("image/")) { setFormError("Pilih file foto (JPG, PNG, atau WebP)."); return }
    if (file.size > MAX_EVIDENCE_MB * 1024 * 1024) { setFormError(`Ukuran foto maksimal ${MAX_EVIDENCE_MB} MB.`); return }
    setPhoto(file.name)
  }

  return (
    <div className="customer-page support-page">
      <TopBar title={unified ? 'Permintaan bantuan saya' : 'Klaim & refund'} sub={claims.length ? `${claims.length} kasus${attention ? ` · ${attention} perlu info` : ""}` : "Belum ada kasus"} onBack={onBack} />
      <div className="page-body page-narrow animate-fade-up">
        <section className="support-summary" aria-label="Ringkas kebijakan klaim">
          <span className="icon-well"><MessageSquareWarning size={20} /></span>
          <div>
            <h2>Klaim maksimal 48 jam setelah serah terima</h2>
            <p>Keputusan mengikuti investigasi petugas. Refund yang disetujui kembali ke metode pembayaran awal setelah ada bukti pelaksanaan.</p>
            <button type="button" onClick={unified?onBrowseOrders:onOpenHelp} className="text-action">{unified?'Laporkan masalah pesanan':'Cara mengajukan klaim'} <ChevronRight size={16} /></button>
          </div>
        </section>
        {claims.length > 0 && (
          <div className="filter-chips support-filters" role="group" aria-label="Saring klaim">
            {FILTERS.map(item => <button key={item.id} type="button" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)}>{item.label}</button>)}
          </div>
        )}
        {claims.length === 0 && (
          <EmptyState title="Belum ada permintaan bantuan" description="Pilih Laporkan masalah pesanan di Help Center untuk mengajukan klaim cucian setelah serah terima.">
            <div className="support-empty-actions"><Button onClick={onBrowseOrders}>Lihat pesanan</Button><Button variant="ghost" onClick={onOpenHelp}>Cara mengajukan klaim</Button></div>
          </EmptyState>
        )}
        {claims.length > 0 && visible.length === 0 && (
          <div className="support-empty-filter"><p>Tidak ada klaim pada saringan ini.</p><button type="button" onClick={() => setFilter("all")} className="text-action">Tampilkan semua klaim</button></div>
        )}
        {visible.map((o) => {
          const c = o.claim!
          const open = openId === o.id
          return (
            <section key={o.id} className="claim-card">
              <button aria-expanded={open} aria-controls={`claim-${o.id}`} onClick={() => toggle(o.id)} className="claim-head">
                <span className="icon-well"><MessageSquareWarning size={20} /></span>
                <span className="claim-identity">
                  <span className="claim-type">{displayText(c.type)}</span>
                  <span className="claim-code">{o.code} · {displayText(o.eta)}</span>
                </span>
                <span className={`status-pill ${toneClass[PILL[c.status]]}`}>{displayText(LABEL[c.status])}</span>
              </button>

              <div role="group" aria-label={`Tahap klaim ${o.code}: ${LABEL[c.status]}`} className="claim-progress">
                {STEPS.map((step, i) => (
                  <div key={step} data-reached={i <= STEP_INDEX[c.status]}>
                    <div className="claim-progress-track" />
                    <span className="claim-progress-label">{step}</span>
                  </div>
                ))}
              </div>

              {open && (
                <div id={`claim-${o.id}`} className="animate-fade claim-detail">
                  {c.escalation && <span className="claim-escalation">Eskalasi · diajukan setelah 48 jam</span>}
                  <p className="claim-note">“{displayText(c.note)}”</p>
                  {!!c.affectedServices?.length && <p className="claim-hint">Layanan terkait: {c.affectedServices.map(id=>services.find(s=>s.id===id)?.name??id).join(', ')}</p>}
                  {c.evidence?.map((photo,i)=><img key={i} className="report-evidence" src={photo.dataUrl} alt={`Foto bukti ${photo.name}`}/>)}
                  {!!c.extra?.length && (
                    <ul className="claim-evidence" aria-label="Bukti tambahan">
                      {c.extra.map((x, i) => <li key={i}>{displayText(x)}</li>)}
                    </ul>
                  )}

                  {c.status === "need_info" && (
                    <div className="claim-response">
                      <p className="claim-response-title"><CircleAlert size={16} /> {displayText(c.decision || "Petugas meminta informasi tambahan")}</p>
                      <label className="claim-field"><span>Keterangan tambahan</span>
                        <textarea
                          aria-label="Keterangan tambahan klaim"
                          value={info}
                          onChange={(e) => { setInfo(e.target.value); setFormError("") }}
                          rows={3}
                          placeholder="Tambahkan keterangan, mis. warna dan jumlah barang"
                        />
                      </label>
                      <label className="claim-field"><span>Foto tambahan <small>(JPG/PNG/WebP, maks. 5 MB)</small></span>
                        <input type="file" accept="image/*" onChange={(e) => pickPhoto(e.target.files?.[0])} />
                      </label>
                      {photo && <p className="claim-photo">Foto terpilih: {displayText(photo)} <button type="button" onClick={() => setPhoto("")}>Hapus</button></p>}
                      {formError && <p role="alert" className="claim-error">{formError}</p>}
                      {!formError && <p className="claim-hint">Tulis keterangan atau lampirkan foto untuk mengaktifkan tombol kirim.</p>}
                      <Button
                        className="mt-3 w-full"
                        disabled={!info.trim() && !photo}
                        onClick={() => {
                          if (info.trim() && info.trim().length < 3) { setFormError("Tulis keterangan minimal 3 karakter atau lampirkan foto."); return }
                          try {setClaim(o, { status: "reviewing", extra: [...(c.extra ?? []), ...(info.trim() ? [info.trim()] : []), ...(photo ? [`Foto: ${photo}`] : [])] }, "Info klaim terkirim");setInfo("");setPhoto("");setFormError('')}
                          catch(e){setFormError(e instanceof Error?e.message:'Informasi belum terkirim.')}
                        }}
                      >
                        Kirim info
                      </Button>
                    </div>
                  )}

                  {(c.status === "approved" || c.status === "refunded" || c.status === "rejected") && (
                    <div className="claim-decision" data-tone={c.status === "rejected" ? "neutral" : "positive"}>
                      <p className="claim-decision-text">{displayText(c.decision || "Menunggu catatan keputusan petugas.")}</p>
                      {c.refund != null && (
                        <div className="claim-refund">
                          <span>Refund ke metode awal</span>
                          <b>{rupiah(c.refund)}</b>
                        </div>
                      )}
                      {c.refundProof && <p className="claim-proof">Bukti refund simulasi: {displayText(c.refundProof)}</p>}
                      {c.status === "approved" && <p className="claim-pending">Menunggu bukti pelaksanaan refund dari petugas.</p>}
                    </div>
                  )}

                  <div className="claim-actions">
                    <button type="button" onClick={() => onOpenOrder(o.id)} className="text-action">Lihat pesanan <ChevronRight size={16} /></button>
                  </div>
                </div>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
