import { useLayoutEffect, useState, type FormEvent } from 'react'
import { KeyRound, ShieldCheck } from 'lucide-react'
import type { EffectiveAccessResponse } from '@laundrymoe/api-client'
import BrandLogo from '@laundrymoe/ui/components/BrandLogo'
import { staffApi, staffErrorMessage } from './api'

export default function LiveStaffLogin({
  onAuthenticated,
}: {
  onAuthenticated: (access: EffectiveAccessResponse) => void
}) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [needsTotp, setNeedsTotp] = useState(false)
  const [totpCode, setTotpCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useLayoutEffect(() => {
    document.documentElement.dataset.workspaceMode = 'internal'
    return () => {
      delete document.documentElement.dataset.workspaceMode
    }
  }, [])

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const res = await staffApi.loginStaff(email.trim(), password)
      if (res.requiresTotp) {
        setNeedsTotp(true)
        return
      }
      const access = await staffApi.getStaffMyAccess()
      onAuthenticated(access)
    } catch (err) {
      setError(staffErrorMessage(err, 'Email atau kata sandi salah.'))
    } finally {
      setBusy(false)
    }
  }

  const handleVerifyTotp = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const access = await staffApi.verifyStaffTotp(totpCode.trim())
      onAuthenticated(access)
    } catch (err) {
      setError(staffErrorMessage(err, 'Kode verifikasi tidak valid.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="workspace-theme grid min-h-[calc(100dvh-44px)] place-items-center px-4 py-8"
      style={{
        backgroundColor: '#faedef',
        backgroundImage:
          'radial-gradient(ellipse at 100% 20%, transparent 0 38%, #ffffff4d 38.2% 38.5%, transparent 38.7%), radial-gradient(ellipse at 0 100%, #ffffff2e, transparent 60%)',
      }}
    >
      <section className="w-full max-w-[420px] rounded-lg border border-[#e4d7dc] bg-white p-7 shadow-[0_1px_3px_rgba(30,31,33,0.06)]">
        <div className="mb-6 space-y-2">
          <BrandLogo className="w-[144px]" />
          <h1 className="pt-2 text-[22px] font-semibold leading-7 tracking-[-0.025em] text-[#1e1f21]">
            {needsTotp ? 'Verifikasi dua langkah' : 'Masuk ke workspace tim'}
          </h1>
          <p className="text-[13px] leading-5 text-[#626873]">
            {needsTotp
              ? 'Masukkan kode 6 digit dari aplikasi autentikator untuk melanjutkan.'
              : 'Gunakan email dan kata sandi akun staf untuk mengelola pesanan, operasional cabang, dan rute kurir.'}
          </p>
        </div>

        {!needsTotp ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="block text-[13px] font-semibold text-[#4b5563]">Email staf</span>
              <input
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@laundrymoe.id"
                className="h-11 w-full rounded-md border border-[#a3a8b1] bg-white px-3 text-[14px] text-[#1e1f21] placeholder:text-[#626873] focus:border-[#e60023] focus:outline-none"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="block text-[13px] font-semibold text-[#4b5563]">Kata sandi</span>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi"
                className="h-11 w-full rounded-md border border-[#a3a8b1] bg-white px-3 text-[14px] text-[#1e1f21] placeholder:text-[#626873] focus:border-[#e60023] focus:outline-none"
              />
            </label>
            {error && (
              <p role="alert" className="rounded-md border border-[#efb2bd] bg-[#fff0f2] px-3 py-2.5 text-[13px] font-medium text-[#ac1b32]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#e60023] bg-[#e60023] px-4 text-[14px] font-semibold text-white transition-colors hover:border-[#bf001d] hover:bg-[#bf001d] disabled:opacity-55"
            >
              {busy ? 'Memeriksa…' : 'Masuk'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyTotp} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="block text-[13px] font-semibold text-[#4b5563]">Kode autentikator (6 digit)</span>
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                required
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                className="h-11 w-full rounded-md border border-[#a3a8b1] bg-white px-3 text-center text-lg font-semibold tracking-[0.35em] text-[#1e1f21] placeholder:text-[#626873] focus:border-[#e60023] focus:outline-none"
              />
            </label>
            {error && (
              <p role="alert" className="rounded-md border border-[#efb2bd] bg-[#fff0f2] px-3 py-2.5 text-[13px] font-medium text-[#ac1b32]">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy || totpCode.length !== 6}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-md border border-[#e60023] bg-[#e60023] px-4 text-[14px] font-semibold text-white transition-colors hover:border-[#bf001d] hover:bg-[#bf001d] disabled:opacity-55"
            >
              <KeyRound className="size-4" /> {busy ? 'Memeriksa…' : 'Verifikasi'}
            </button>
          </form>
        )}

        <p className="mt-6 flex items-center gap-2 border-t border-[#dfe1e5] pt-4 text-[12px] text-[#626873]">
          <ShieldCheck className="size-4 shrink-0 text-[#176344]" />
          Akses ruang kerja mengikuti penugasan role dan cabang aktif.
        </p>
      </section>
    </div>
  )
}
