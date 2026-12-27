import { ApiError, createBrowserClient, type EffectiveAccessResponse } from '@laundrymoe/api-client'

export const staffApi = createBrowserClient('staff')

export function hasStaffPermission(
  access: EffectiveAccessResponse | null,
  permission: string,
  branchId?: string,
): boolean {
  if (!access) return false
  if (access.globalPermissions.includes(permission)) return true
  if (branchId && branchId !== 'all') {
    const scope = access.branchScopes.find((b) => b.branchId === branchId)
    return !!scope && scope.permissions.includes(permission)
  }
  return access.branchScopes.some((b) => b.permissions.includes(permission))
}

export function formatRupiah(amount?: number | null): string {
  if (amount == null) return 'Disembunyikan (izin finance)'
  return `Rp${Math.round(amount).toLocaleString('id-ID')}`
}

export function formatWIB(iso?: string | null): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return `${d.toLocaleString('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })} WIB`
}

export function staffErrorMessage(err: unknown, fallback = 'Operasi gagal.'): string {
  if (err instanceof ApiError) return `${err.message} (${err.code})`
  if (err instanceof Error && err.message) return err.message
  return fallback
}
