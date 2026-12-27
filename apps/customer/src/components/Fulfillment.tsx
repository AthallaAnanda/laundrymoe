import { displayText } from '@laundrymoe/domain/displayText'
import { Store, Truck } from 'lucide-react'
import { deliveryLost, type Order } from '@laundrymoe/domain/data'
import { branches } from '@laundrymoe/domain/store'
import { Button, Sheet } from '@laundrymoe/ui/ui'

export type FSheet = null | 'pickup' | 'return'

export default function Fulfillment({ order, onUpdate, sheet, setSheet }: { order: Order; onUpdate: (o: Order) => void; sheet: FSheet; setSheet: (s: FSheet) => void }) {
  const lost = deliveryLost(order)
  const branch = branches.find((b) => b.id === order.branchId) ?? branches[0]
  const ready = order.stage >= 6 && order.stage < 9 && !order.cancelled && !order.rejectedPrice && order.pricing === 'finalized'

  return <>
    <Sheet open={sheet === 'pickup'} onClose={() => setSheet(null)} title="Ambil di cabang">
      <div className="ticket-card !bg-canvas text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-brand"><Store className="size-7" /></span>
        <p className="mt-4 text-base font-bold">{displayText(branch.name)}</p>
        <p className="mt-2 text-xs text-ink/55">Tunjukkan nomor pesanan ini kepada petugas.</p>
        <p className="mt-6 rounded-2xl bg-white px-3 py-6 text-xl font-bold tracking-wide">{order.code}</p>
        <p className="mt-5 border-t border-ink/15 pt-4 text-xs leading-relaxed text-ink/55">Petugas memeriksa pembayaran dan identitas penerima, kemudian mencatat bukti serah terima.</p>
      </div>
      <Button variant="ghost" className="mt-5 w-full" onClick={() => setSheet(null)}>Mengerti</Button>
    </Sheet>
      <Sheet open={sheet === 'return'} onClose={() => setSheet(null)} title="Cara menerima cucian">
      <div className="space-y-3">
        {(['delivery', 'branch'] as const).map((method) => (
          <Button key={method} variant={order.returnMethod === method ? 'primary' : 'ghost'} className="w-full" disabled={!ready || order.stage >= 7 || method === 'delivery' && lost} onClick={() => {
            onUpdate({ ...order, returnMethod: method })
            setSheet(null)
          }}>
            {method === 'delivery' ? <Truck className="size-4" /> : <Store className="size-4" />}
            {method === 'delivery' ? 'Diantar kembali' : 'Ambil di cabang'}
          </Button>
        ))}
      </div>
      {lost && <p className="mt-4 text-xs leading-relaxed text-ink/50">Layanan antar tidak lagi tersedia untuk pesanan ini. Setelah lunas, cucian perlu diambil di cabang.</p>}
    </Sheet>
  </>
}
