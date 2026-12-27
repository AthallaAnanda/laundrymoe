import { displayText } from '@laundrymoe/domain/displayText'
import { lineTotal, orderDiscount, rupiah, type Order } from "@laundrymoe/domain/data"
import { branches } from "@laundrymoe/domain/store"
import { Button, Sheet } from "@laundrymoe/ui/ui"
import logo from '@laundrymoe/ui/assets/brand/logo-horizontal.svg?raw'
import BrandLogo from '@laundrymoe/ui/components/BrandLogo'

export default function ReceiptSheet({ order, open, onClose, showBrandMark = true }: { order: Order; open: boolean; onClose: () => void; showBrandMark?: boolean }) {
  const branch = branches.find((b) => b.id === order.branchId) ?? branches[0]
  const lines = order.final ?? order.estimate
  const total = lineTotal(lines)
  const paid = order.payment === 'paid' ? order.paidVia : undefined
  const paidAtLabel = paid && Number.isFinite(Date.parse(paid.at)) ? new Date(paid.at).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium', timeStyle: 'short' }) + ' WIB' : paid?.at ?? ''
  const discount = orderDiscount(order)
  const amount = total - discount
  const receiptId = paid?.receiptNo ?? order.invoice?.number ?? "INV-" + order.code.slice(3)

  const escape = (text: string) => displayText(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
  const download = () => {
    const rows = lines.map((l) => `<tr><td>${escape(l.label)}${l.unit ? `<small>${escape(String(l.qty))} ${escape(l.unit)}</small>` : ""}</td><td class="money">${rupiah(Math.round(l.qty * l.price))}</td></tr>`).join("")
    const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(paid?.receiptNo ?? order.code)}</title>
<style>*{box-sizing:border-box}body{font-family:-apple-system,BlinkMacSystemFont,system-ui,sans-serif;margin:0;padding:32px 20px;background:#F2F2F7;color:#1C1C1E;font-size:15px}article{max-width:480px;margin:auto;background:white;border-radius:20px;overflow:hidden}header{padding:24px;display:flex;align-items:center;gap:12px;border-bottom:1px solid #E5E5EA;margin-bottom:20px}header svg{width:48px;height:48px;flex-shrink:0}h1{font-size:22px;margin:0;letter-spacing:-.5px}header p{font-size:13px;color:#636366;margin:5px 0 0}.body{padding:0 24px 24px}.meta{border-bottom:1px solid #E5E5EA;padding:0 0 20px;display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px}.meta b{overflow-wrap:anywhere}.meta p{margin:5px 0 0;font-size:13px;color:#636366}.status{font-size:13px;font-weight:600;color:${paid ? '#166534' : '#92400e'}}table{width:100%;border-collapse:collapse;margin-top:18px}td{padding:10px 0;vertical-align:top}small{display:block;color:#636366;font-size:13px;margin-top:4px}.money{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;padding-left:16px}.total td{border-top:1px solid #E5E5EA;padding-top:20px;font-weight:600}.total .money{font-size:24px}.note{margin-top:20px;font-size:13px;line-height:1.7;color:#636366}footer{padding:20px 24px;background:#F7F7FA;font-size:13px;line-height:1.7;color:#636366}@media print{body{padding:0;background:white}article{border:1px solid #ddd}footer{background:white}}</style></head>
<body><article><header>${showBrandMark ? `<div style="width:184px;max-width:55%;flex-shrink:0">${logo.replace(/^<\?xml[^>]*>\s*/, '').replace('<svg ', '<svg style="width:100%;height:auto" ')}</div>` : ''}<div>${showBrandMark ? '' : '<h1>LaundryMoe</h1>'}<p>${escape(branch.name)}</p></div></header><div class="body"><div class="meta"><div><b>${paid ? "Bukti pembayaran" : "Tagihan"} ${escape(receiptId)}</b><p>Pesanan ${escape(order.code)}</p></div><span class="status">${paid ? "Lunas" : "Belum lunas"}</span></div>
<table>${rows}${order.promo ? `<tr><td>Promo ${escape(order.promo.code)}</td><td class="money">-${rupiah(discount)}</td></tr>` : ""}<tr class="total"><td>Total</td><td class="money">${rupiah(amount)}</td></tr></table>
<div class="note">${paid ? `Dibayar melalui ${escape(paid.method)}<br>${escape(paidAtLabel)}` : "Belum lunas"}<br>Sisa tagihan ${rupiah(order.payment === "paid" ? 0 : amount)}</div></div><footer>${order.paymentSource === 'demo' ? 'Simulasi pembayaran. Tidak ada transaksi nyata.' : `Simpan ${paid ? "bukti pembayaran" : "tagihan"} ini untuk pesananmu.`}<br>LaundryMoe, cucian beres, hari lebih ringan.</footer></article></body></html>`
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }))
    const a = document.createElement("a")
    a.href = url
    a.download = `${paid?.receiptNo ?? order.code}.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Sheet open={open} onClose={onClose} title={paid ? "Bukti pembayaran" : "Tagihan"}>
      <div className="ticket-card ring-1 ring-ink/8">
        {order.paymentSource === 'demo' && <p className="mb-4 rounded-xl bg-brand-soft px-3 py-2 text-[11px] font-medium text-brand">Simulasi DOKU · tanpa transaksi nyata</p>}
        <div className="mb-5">
          {showBrandMark ? <BrandLogo /> : <p className="text-lg font-bold">LaundryMoe</p>}
          <p className="mt-0.5 text-xs text-ink/50">{displayText(branch.name)}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-solid border-ink/15 pt-5">
          <div className="min-w-0">
            <p className="break-all text-[14px] font-bold">{receiptId}</p>
            <p className="mt-1 text-xs text-ink/50">{order.code}</p>
          </div>
          <span className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold ${paid ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
            {paid ? "Lunas" : "Belum lunas"}
          </span>
        </div>
        <div className="mt-6 space-y-4 text-[13px]">
          {lines.map((l) => (
            <div key={l.label} className="flex justify-between gap-4">
              <div className="text-ink/70">
                <p>{displayText(l.label)}</p>
                {l.unit && <p className="mt-1 text-xs text-ink/40">{l.qty.toLocaleString('id-ID')} {l.unit}</p>}
              </div>
              <span className="shrink-0 tabular-nums">{rupiah(Math.round(l.qty * l.price))}</span>
            </div>
          ))}
          {order.promo && (
            <div className="flex justify-between gap-3 font-semibold text-brand">
              <span>Promo {order.promo.code}</span>
              <span className="tabular-nums">-{rupiah(discount)}</span>
            </div>
          )}
        </div>
        <div className="ticket-divider flex items-center justify-between gap-3 [--ticket-cutout:white]">
          <span className="text-sm font-semibold">Total</span>
          <span className="text-2xl font-bold tabular-nums">{rupiah(amount)}</span>
        </div>
        {paid && (
          <div className="mt-5 flex flex-wrap justify-between gap-2 text-xs text-ink/55">
            <span>{displayText(paid.method)}</span>
            <span>{displayText(paidAtLabel)}</span>
          </div>
        )}
        <div className="mt-3 flex justify-between text-xs text-ink/55">
          <span>Sisa tagihan</span>
          <span className="tabular-nums">{rupiah(order.payment === "paid" ? 0 : amount)}</span>
        </div>
      </div>
      <Button className="mt-5 w-full" onClick={download}>
         Unduh {paid ? "bukti pembayaran" : "tagihan"}
      </Button>
    </Sheet>
  )
}
