import { useEffect, useRef, useState } from 'react'
import { LogOut, RefreshCw, Search } from 'lucide-react'
import type { EffectiveAccessResponse } from '@laundrymoe/api-client'
import { resetPrototype, roles, setLivePrototypeMode, usePrototype, type Role } from '@laundrymoe/domain/prototype'
import { Action, Modal, ModalPresence } from '@laundrymoe/ui/kit'
import Workspace from './workspace/Workspace'
import LiveStaffLogin from './features/live/LiveStaffLogin'
import { staffApi } from './features/live/api'
import { resolveStaffRoleFromAccess, subscribeLiveStaffEvents, syncLiveStaffWorkspace } from './features/live/sync'

type StaffRole = Exclude<Role, 'customer'>

const DEMO_ALLOWED = import.meta.env.VITE_DEMO !== '0'
const LIVE_DEFAULT = import.meta.env.VITE_API_MODE === 'live' || !DEMO_ALLOWED || new URLSearchParams(window.location.search).get('mode') === 'live'
const CUSTOMER_URL = import.meta.env.VITE_CUSTOMER_URL || 'https://app.laundrymoe.id'

function initialStaffRole(): StaffRole {
  const value = window.location.hash.replace('#', '').split('/')[0]
  if (value !== 'customer' && roles.some((r) => r.id === value)) return value as StaffRole
  return 'admin'
}

export default function App() {
  const [mode, setMode] = useState<'live' | 'demo'>(() => (LIVE_DEFAULT ? 'live' : 'demo'))
  const [role, setRole] = useState<StaffRole>(initialStaffRole)
  const access = usePrototype((s) => s.access)
  const [liveAccess, setLiveAccess] = useState<EffectiveAccessResponse | null>(null)
  const [liveBooting, setLiveBooting] = useState(() => LIVE_DEFAULT)
  const [liveSyncing, setLiveSyncing] = useState(false)
  const [internalUserId, setInternalUserId] = useState(() => {
    const fallback = ({ admin: 'dina', operator: 'bima', courier: 'andi', owner: 'nadia', system: 'satria' })[initialStaffRole()]
    try {
      return sessionStorage.getItem('lm-internal-preview-user') ?? fallback
    } catch {
      return fallback
    }
  })
  const [branchId, setBranchId] = useState('sby1')
  const [reset, setReset] = useState(false)
  const [online, setOnline] = useState(navigator.onLine)
  const [epoch, setEpoch] = useState(0)
  const [updateReady, setUpdateReady] = useState<ServiceWorkerRegistration | null>(null)
  const updateRequested = useRef(false)

  useEffect(() => {
    const available = (event: Event) => setUpdateReady((event as CustomEvent<ServiceWorkerRegistration>).detail)
    const changed = () => { if (updateRequested.current) window.location.reload() }
    window.addEventListener('lm-update-ready', available)
    navigator.serviceWorker?.addEventListener('controllerchange', changed)
    return () => { window.removeEventListener('lm-update-ready', available); navigator.serviceWorker?.removeEventListener('controllerchange', changed) }
  }, [])

  useEffect(() => {
    const hash = () => setRole(initialStaffRole())
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('hashchange', hash)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => { window.removeEventListener('hashchange', hash); window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])

  useEffect(() => {
    if (mode !== 'live') {
      setLivePrototypeMode(false)
      setLiveBooting(false)
      return
    }
    let cancelled = false
    setLiveBooting(true)
    void syncLiveStaffWorkspace()
      .then(({ access: authed, defaultBranchId }) => {
        if (cancelled) return
        setLiveAccess(authed)
        setRole(resolveStaffRoleFromAccess(authed))
        setBranchId(defaultBranchId)
      })
      .catch(() => {
        if (!cancelled) setLiveAccess(null)
      })
      .finally(() => {
        if (!cancelled) setLiveBooting(false)
      })
    return () => { cancelled = true }
  }, [mode])

  useEffect(() => {
    if (mode !== 'live' || !liveAccess) return
    return subscribeLiveStaffEvents()
  }, [mode, liveAccess])

  const choose = (value: StaffRole) => { setRole(value); window.location.hash = value }
  const chooseAccount = (value: string) => {
    setInternalUserId(value)
    try { sessionStorage.setItem('lm-internal-preview-user', value) } catch { /* Demo identity stays in memory. */ }
    setBranchId('sby1')
    choose('admin')
  }

  const handleLiveAuthenticated = async (authed: EffectiveAccessResponse) => {
    setLiveSyncing(true)
    try {
      const { access: synced, defaultBranchId } = await syncLiveStaffWorkspace(authed)
      setLiveAccess(synced)
      setRole(resolveStaffRoleFromAccess(synced))
      setBranchId(defaultBranchId)
    } finally {
      setLiveSyncing(false)
    }
  }

  const handleLiveLogout = async () => {
    try { await staffApi.logoutStaff() } catch { /* ignore */ }
    setLiveAccess(null)
  }

  const handleManualSync = async () => {
    if (liveSyncing) return
    setLiveSyncing(true)
    try {
      const { access: synced } = await syncLiveStaffWorkspace()
      setLiveAccess(synced)
    } finally {
      setLiveSyncing(false)
    }
  }

  useEffect(() => {
    const manageStaff = () => {
      const url = new URL(window.location.href)
      url.searchParams.set('workspacePage', 'staff')
      window.history.replaceState(null, '', url)
      choose('owner')
    }
    window.addEventListener('workspace-manage-staff', manageStaff)
    return () => window.removeEventListener('workspace-manage-staff', manageStaff)
  }, [])

  const activeUserId = mode === 'live' ? liveAccess?.user.id ?? '' : internalUserId

  return (
    <div>
      <div className="prototype-toolbar prototype-toolbar-internal relative z-[70] flex h-11 items-center justify-between gap-2 border-b border-[#454447] bg-[#2f2e31] px-4 text-white sm:px-[18px]">
        <div className="flex min-w-0 items-center gap-2">
          <span className="rounded-md bg-[#48474a] px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-[#e6e4e6]">
            {mode === 'live' ? 'STAF' : 'PROTOTYPE'}
          </span>
          <span className="hidden text-[11px] text-white/55 sm:inline">
            {mode === 'live' ? 'LaundryMoe Staf' : 'LaundryMoe, seluruh data demo'}
          </span>
          {!online && <span className="text-[10px] text-sun">Offline</span>}
        </div>
        {(mode === 'demo' || liveAccess) && (
          <button
            type="button"
            className="ws-global-search"
            aria-label="Cari pekerjaan atau modul"
            onClick={() => window.dispatchEvent(new CustomEvent('workspace-search-open'))}
          >
            <Search size={14} /><span>Cari di LaundryMoe</span><kbd>⌘ K</kbd>
          </button>
        )}
        <div className="flex items-center gap-3">
          {mode === 'live' && liveAccess && (
            <>
              <span className="hidden text-[11px] text-white/60 md:inline">{liveAccess.user.name}</span>
              <button
                type="button"
                onClick={() => void handleManualSync()}
                disabled={liveSyncing}
                title="Muat ulang data terbaru"
                className="inline-flex items-center gap-1 text-[11px] font-medium text-white/65 hover:text-white disabled:opacity-40"
              >
                <RefreshCw size={12} className={liveSyncing ? 'animate-spin' : ''} />
                <span className="hidden sm:inline">Segarkan</span>
              </button>
              <button
                type="button"
                onClick={() => void handleLiveLogout()}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-white/65 hover:text-white"
              >
                <LogOut size={12} />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </>
          )}
          {mode === 'demo' && (
            <>
              <label className="flex items-center gap-2 text-[11px]">
                <span className="hidden text-white/50 sm:inline">Pratinjau akun</span>
                <select
                  aria-label="Pilih akun staf"
                  value={internalUserId}
                  onChange={(e) => chooseAccount(e.target.value)}
                  className="h-[30px] max-w-44 rounded-md border border-[#555457] bg-[#2f2e31] px-2 text-[11px] font-normal text-white"
                >
                  {access.users.map((user) => (
                    <option key={user.id} value={user.id}>{user.name}{!user.active ? ' · Nonaktif' : ''}</option>
                  ))}
                </select>
              </label>
              <button type="button" onClick={() => setReset(true)} className="text-[11px] font-medium text-white/55 hover:text-white">Reset demo</button>
            </>
          )}
          {DEMO_ALLOWED && (
            <button
              type="button"
              onClick={() => setMode((m) => (m === 'live' ? 'demo' : 'live'))}
              className="text-[11px] font-medium text-white/55 hover:text-white"
            >
              {mode === 'live' ? 'Demo' : 'Live API'}
            </button>
          )}
        </div>
      </div>
      {updateReady && (
        <div role="status" className="flex items-center justify-center gap-4 bg-sun px-4 py-3 text-xs font-semibold text-ink">
          <span>Versi baru LaundryMoe Staf tersedia.</span>
          <button className="font-extrabold underline" onClick={() => { updateRequested.current = true; updateReady.waiting?.postMessage({ type: 'SKIP_WAITING' }) }}>Muat versi baru</button>
        </div>
      )}
      <div key={`${mode}:${epoch}`}>
        {mode === 'live' && liveBooting ? (
          <div className="grid min-h-[calc(100dvh-44px)] place-items-center bg-[#faedef] text-sm font-medium text-[#66515b]">
            Memuat workspace LaundryMoe…
          </div>
        ) : mode === 'live' && !liveAccess ? (
          <LiveStaffLogin onAuthenticated={(authed) => void handleLiveAuthenticated(authed)} />
        ) : (
          <Workspace
            key={`${mode}:${activeUserId}`}
            role={role}
            userId={activeUserId}
            branchId={branchId}
            onBranch={setBranchId}
            onCustomer={() => { window.location.assign(CUSTOMER_URL) }}
          />
        )}
      </div>
      <ModalPresence>
        {reset && (
          <Modal title="Mulai ulang demo staf?" onClose={() => setReset(false)}>
            <p className="mb-5 text-sm leading-relaxed text-ink/60">Pesanan, penugasan, dan perubahan demo di browser ini akan dikembalikan ke data awal.</p>
            <Action onClick={() => { resetPrototype(); setEpoch((n) => n + 1); setReset(false); window.location.reload() }}>Reset data demo</Action>
          </Modal>
        )}
      </ModalPresence>
    </div>
  )
}
