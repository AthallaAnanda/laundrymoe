import { CalendarClock, Pause, Play } from "lucide-react"
import { services, type Order } from "@laundrymoe/domain/data"
import { pushNotif } from "@laundrymoe/domain/store"
import { EmptyBasket } from "@laundrymoe/ui/illustrations"
import { Button, TopBar } from "@laundrymoe/ui/ui"

const FREQ = { weekly: ["Setiap minggu", 7], biweekly: ["Setiap 2 minggu", 14], monthly: ["Setiap bulan", 30] } as const

const nextDates = (days: number) =>
  [1, 2, 3].map((n) => {
    const d = new Date(Date.now() + n * days * 86400000)
    return d.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" })
  })

export default function Subscriptions({
  orders,
  onBack,
  onUpdate,
  onCreate,
  onBook,
}: {
  orders: Order[]
  onBack: () => void
  onUpdate: (o: Order) => void
  onCreate: (o: Order) => void
  onBook: () => void
}) {
  const subs = orders.filter((o) => o.repeat)
  return (
    <div className="customer-page">
      <TopBar title="Langganan" sub={`${subs.length} jadwal berulang`} onBack={onBack} />
      <div className="page-body page-grid animate-fade-up">
        {subs.length === 0 && (
          <div className="rounded-[24px] bg-white px-5 py-10 text-center md:col-span-2">
            <EmptyBasket className="mx-auto h-32 w-auto" />
            <p className="mt-3 text-[15px] font-bold">Belum ada langganan</p>
            <p className="mt-1 text-[13px] text-ink/55">Aktifkan pesanan berulang saat memilih jadwal</p>
            <Button className="mt-5" onClick={onBook}>
              Buat pesanan
            </Button>
          </div>
        )}
        {subs.map((o) => {
          const [label, days] = FREQ[o.repeat!]
          const names = services.filter((x) => o.serviceIds.includes(x.id)).map((x) => x.name)
          const slot = o.pickupSlot.split(",").pop()?.trim()
          return (
            <section key={o.id} className="rounded-[24px] bg-white p-5 md:p-6">
              <div className="flex items-center gap-3">
                <span className={`grid size-11 place-items-center rounded-2xl ${o.repeatPaused ? "bg-canvas text-ink/40" : "bg-brand text-white"}`}>
                  <CalendarClock className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-extrabold">{names[0]}</p>
                  <p className="text-[12px] text-ink/50">
                    {label}, {slot}
                  </p>
                </div>
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${o.repeatPaused ? "bg-neutral-100 text-neutral-600" : "bg-emerald-100 text-emerald-800"}`}>
                  {o.repeatPaused ? "Dijeda" : "Aktif"}
                </span>
              </div>

              {!o.repeatPaused && (
                <div className="mt-4 grid grid-cols-3 gap-2">
                  {nextDates(days).map((d, i) => (
                    <div key={d} className={`rounded-2xl p-3 ${i === 0 ? "bg-brand-soft" : "bg-canvas"}`}>
                      <p className="text-[11px] font-semibold text-ink/45">{i === 0 ? "Berikutnya" : `Ke-${i + 1}`}</p>
                      <p className="text-[13px] font-extrabold">{d}</p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  onClick={() => onUpdate({ ...o, repeatPaused: !o.repeatPaused })}
                  className="flex min-h-11 items-center justify-center gap-1.5 rounded-full bg-canvas text-[13px] font-bold"
                >
                  {o.repeatPaused ? <Play className="size-4" /> : <Pause className="size-4" />}
                  {o.repeatPaused ? "Lanjutkan" : "Jeda"}
                </button>
                <button onClick={() => onUpdate({ ...o, repeat: undefined, repeatPaused: undefined })} className="min-h-11 rounded-2xl text-[13px] font-bold text-brand">
                  Hentikan
                </button>
              </div>
              {!o.repeatPaused && (
                <Button
                  variant="ghost"
                  className="mt-2 h-11 w-full text-[13px]"
                  onClick={() => {
                    const d = nextDates(days)[0]
                    const n: Order = {
                      ...o,
                      id: "r" + Date.now(),
                      code: o.code.slice(0, 10) + String(Math.floor(Math.random() * 900) + 100),
                      createdAt: "Otomatis dari langganan",
                      pickupSlot: `${d}, ${slot}`,
                      stage: 0,
                      pricing: "estimated",
                      payment: "unpaid",
                      final: undefined,
                      invoice: undefined,
                      paidAt: undefined,
                      paymentSource: undefined,
                      demoPaymentMethod: undefined,
                      checkout: undefined,
                      legacyPayment: undefined,
                      rejectedPrice: undefined,
                      disposition: undefined,
                      readyAt: undefined,
                      deliveryPaymentDeadline: undefined,
                      deliveryEligibilityLost: undefined,
                      repeat: undefined,
                      delivery: undefined,
                      paidVia: undefined,
                      promo: undefined,
                      claim: undefined,
                      cancelled: undefined,
                      readyHoursAgo: undefined,
                      deliveredDaysAgo: undefined,
                      eta: d,
                    }
                    onCreate(n)
                    pushNotif({ kind: "status", title: "Pesanan langganan dibuat", body: `Jemput ${d}, ${slot}.`, orderId: n.id })
                  }}
                >
                  Buat pesanan berikutnya sekarang
                </Button>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}
