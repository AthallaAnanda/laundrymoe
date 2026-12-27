import { CheckCircle2, PackageCheck, Truck, WashingMachine } from "lucide-react"
import type { Order } from "@laundrymoe/domain/data"

export const PHASES = [
  { t: "Jemput", from: 0, Icon: Truck },
  { t: "Diproses", from: 3, Icon: WashingMachine },
  { t: "Siap", from: 6, Icon: PackageCheck },
  { t: "Diantar", from: 7, Icon: Truck },
  { t: "Selesai", from: 9, Icon: CheckCircle2 },
]

export const phaseOf = (o: Order) =>
  PHASES.reduce((p, x, i) => (o.stage >= x.from ? i : p), 0)

/** Progress bar tersegmen per tahap pesanan. */
export default function OrderProgress({ order, labels = true }: { order: Order; labels?: boolean }) {
  const done = order.stage >= 9
  const paused = !!order.cancelled || !!order.rejectedPrice || !!order.pickupFailure || order.delivery?.status === 'failed'
  const phase = phaseOf(order)
  const span = (PHASES[phase + 1]?.from ?? 10) - PHASES[phase].from
  const within = done ? 1 : Math.min(1, (order.stage - PHASES[phase].from + 0.5) / span)
  return (
    <div className="grid grid-cols-5 gap-2" role="group" aria-label={order.cancelled ? "Pesanan dibatalkan" : done ? "Pesanan selesai" : `Tahap saat ini: ${PHASES[phase].t}`}>
      {PHASES.map((x, i) => (
        <div key={x.t}>
          <div className="h-1 overflow-hidden rounded-full bg-ink/8" aria-hidden="true">
            <div
               className={`order-progress-fill ${paused ? "bg-ink/25" : i < phase || done ? "bg-ink/55" : "bg-brand"}`}
               data-state={paused ? 'paused' : done || i < phase ? 'done' : i === phase ? 'current' : 'upcoming'}
               style={{ width: done ? '100%' : i < phase ? "100%" : i === phase ? `${within * 100}%` : "0%", animationDelay: `${i * 80}ms` }}
            />
          </div>
          {labels && (
             <p className={`tracking-phase-label ${i === phase && !done && !order.cancelled ? "font-semibold text-brand" : "text-ink/60"}`}>{x.t}</p>
          )}
        </div>
      ))}
    </div>
  )
}
