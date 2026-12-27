import { useState } from 'react'
import { BadgePercent, MessageSquareWarning, Scale, Truck, Wallet } from 'lucide-react'
import { displayText } from '../displayText'
import { setState, useStore, type Notif } from '../store'
import { TopBar } from '../ui'
import EmptyState from '../components/EmptyState'

const icons: Record<Notif['kind'], typeof Scale> = {
  price: Scale,
  status: Truck,
  promo: BadgePercent,
  payment: Wallet,
  claim: MessageSquareWarning,
}

function formatNotifTime(value: string) {
  const clean = displayText(value).trim()
  return clean.toLowerCase() === 'baru' ? 'Baru saja' : clean
}

export default function Inbox({
  onBack,
  onOpenOrder,
}: {
  onBack: () => void
  onOpenOrder: (id: string) => void
}) {
  const notifs = useStore((s) => s.notifs)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const unread = notifs.filter((n) => !n.read).length
  const visible = filter === 'unread' ? notifs.filter((n) => !n.read) : notifs

  const markRead = (id: string) =>
    setState((s) => ({ notifs: s.notifs.map((n) => (n.id === id ? { ...n, read: true } : n)) }))

  return (
    <div className="customer-page inbox-page">
      <TopBar
        title="Notifikasi"
        onBack={onBack}
        right={
          unread > 0 && (
            <button
              type="button"
              onClick={() => setState((s) => ({ notifs: s.notifs.map((n) => ({ ...n, read: true })) }))}
              className="inbox-mark-all"
            >
              Tandai dibaca
            </button>
          )
        }
      />
      {notifs.length > 0 && (
        <nav className="orders-tabs inbox-tabs" aria-label="Filter notifikasi">
          <button type="button" onClick={() => setFilter('all')} aria-pressed={filter === 'all'}>
            Semua
          </button>
          <button type="button" onClick={() => setFilter('unread')} aria-pressed={filter === 'unread'}>
            <span>Belum dibaca</span>
            {unread > 0 && <span className="inbox-tab-count tabular-nums">{unread}</span>}
          </button>
        </nav>
      )}
      <main className="inbox-body">
        {visible.length === 0 ? (
          <EmptyState
            title={filter === 'unread' ? 'Semua sudah dibaca' : 'Belum ada notifikasi'}
            description={
              filter === 'unread'
                ? 'Tidak ada pembaruan baru saat ini.'
                : 'Pembaruan pesanan, pembayaran, dan bantuan akan muncul di sini.'
            }
          />
        ) : (
          <div className="inbox-list">
            {visible.map((n) => {
              const Icon = icons[n.kind]
              return (
                <button
                  type="button"
                  aria-label={`${n.title}${n.read ? '' : ', belum dibaca'}`}
                  key={n.id}
                  onClick={() => {
                    markRead(n.id)
                    if (n.orderId) onOpenOrder(n.orderId)
                  }}
                  className="inbox-item"
                  data-unread={!n.read}
                  data-kind={n.kind}
                >
                  <span className="inbox-item-icon" aria-hidden="true">
                    <Icon className="size-[18px]" strokeWidth={2} absoluteStrokeWidth />
                  </span>
                  <span className="inbox-item-copy">
                    <span className="inbox-item-head">
                      <strong className="inbox-item-title">{displayText(n.title)}</strong>
                      <span className="inbox-item-meta">
                        <span className="inbox-item-time tabular-nums">{formatNotifTime(n.time)}</span>
                        {!n.read && <span className="inbox-unread-dot" aria-hidden="true" />}
                      </span>
                    </span>
                    <span className="inbox-item-body">{displayText(n.body)}</span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
        {notifs.length > 0 && (
          <p className="inbox-foot-note">Pemberitahuan penting juga dikirim via WhatsApp.</p>
        )}
      </main>
    </div>
  )
}
