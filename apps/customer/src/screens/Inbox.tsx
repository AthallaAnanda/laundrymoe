import { displayText } from '@laundrymoe/domain/displayText'
import { BadgePercent, CheckCheck, MessageSquareWarning, Scale, Truck, Wallet } from "lucide-react"
import { setState, useStore, type Notif } from "@laundrymoe/domain/store"
import { TopBar } from "@laundrymoe/ui/ui"
import EmptyState from '../components/EmptyState'

const icons: Record<Notif["kind"], typeof Scale> = {
  price: Scale,
  status: Truck,
  promo: BadgePercent,
  payment: Wallet,
  claim: MessageSquareWarning,
}

export default function Inbox({
  onBack,
  onOpenOrder,
}: {
  onBack: () => void
  onOpenOrder: (id: string) => void
}) {
  const notifs = useStore((s) => s.notifs)
  const unread = notifs.filter((n) => !n.read).length

  const markRead = (id: string) =>
    setState((s) => ({ notifs: s.notifs.map((n) => (n.id === id ? { ...n, read: true } : n)) }))

  return (
    <div className="customer-page">
      <TopBar
        title="Notifikasi"
        sub={unread ? `${unread} belum dibaca` : "Semua sudah dibaca"}
        onBack={onBack}
        right={
          unread > 0 && (
            <button
              onClick={() => setState((s) => ({ notifs: s.notifs.map((n) => ({ ...n, read: true })) }))}
              className="flex min-h-11 items-center gap-1.5 px-2 text-[13px] font-medium text-brand"
            >
              <CheckCheck className="size-4" /> Tandai dibaca
            </button>
          )
        }
      />
      <div className="page-body page-narrow animate-fade-up space-y-3">
        {notifs.length === 0 && <EmptyState title="Belum ada notifikasi" description="Pembaruan pesanan, pembayaran, dan bantuan akan muncul di sini." />}
        {notifs.map((n) => {
          const Icon = icons[n.kind]
          return (
            <button
              aria-label={`${n.title}${n.read ? "" : ", belum dibaca"}`}
              key={n.id}
              onClick={() => {
                markRead(n.id)
                if (n.orderId) onOpenOrder(n.orderId)
              }}
              className={`flex w-full items-start gap-3 rounded-[24px] p-5 text-left ring-1 transition-colors duration-200 ${
                n.read ? "bg-white/60 ring-ink/5" : "bg-white ring-brand/20"
              }`}
            >
              <span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${n.read ? "bg-canvas text-ink/50" : "bg-brand-soft text-brand"}`}>
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className={`text-[14px] ${n.read ? "font-semibold text-ink/70" : "font-extrabold"}`}>{displayText(n.title)}</span>
                  {!n.read && <span className="rounded-md bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">Baru</span>}
                </span>
                <span className="mt-1 line-clamp-2 text-[15px] leading-relaxed text-ink/60">{displayText(n.body)}</span>
              </span>
              <span className="shrink-0 text-[11px] text-ink/40">{displayText(n.time)}</span>
            </button>
          )
        })}
        <p className="pt-3 text-center text-[11px] text-ink/40">
          Pemberitahuan penting juga dikirim via WhatsApp.
        </p>
      </div>
    </div>
  )
}
