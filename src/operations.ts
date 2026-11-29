import type { Order } from './data'

export type ContainerKind = NonNullable<Order['containers']>[number]['kind']
export type ProductionStatus = NonNullable<Order['jobs']>[number]['status']
export const productionLabels: Record<ProductionStatus, string> = {
  queued: 'Antre', working: 'Dikerjakan', qc: 'Pemeriksaan QC', rework: 'Pengerjaan ulang', packed: 'Dikemas',
}

export function productionCorrection(job: NonNullable<Order['jobs']>[number]) {
  if (job.qc) return undefined
  if (job.status === 'working' && job.reworks === 0) return { to: 'queued', permission: 'production.start' } as const
  if (job.status === 'qc') return { to: 'working', permission: 'production.complete' } as const
}

export function validateContainerCount(count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('Jumlah kantong atau paket harus bilangan bulat 1–50.')
}

/** Stable identities survive reloads, corrections to counts, and reprints. */
export function getOrderContainers(order: Order, kind: ContainerKind): NonNullable<Order['containers']> {
  const persisted = order.containers?.filter(container => container.kind === kind)
  if (persisted?.length) return persisted
  const count = kind === 'bag' ? order.bags : order.packageCount ?? (order.stage >= 6 ? order.bags : 0)
  if (!Number.isInteger(count) || count < 1 || count > 50) return []
  return Array.from({ length: count }, (_, index) => {
    const sequence = index + 1
    return { id: `${encodeURIComponent(order.id)}:${kind}:${sequence}`, code: `${order.code}-${kind === 'bag' ? 'B' : 'P'}${String(sequence).padStart(2, '0')}`, kind, sequence }
  })
}

export function custodyLabel(order: Order) {
  const holder = order.custody?.holder ?? (order.stage === 9 ? 'recipient' : order.stage === 2 || order.stage === 8 || order.delivery?.status === 'failed' ? 'courier' : order.stage >= 3 ? 'branch' : 'customer')
  return { customer: 'Pelanggan', courier: 'Kurir', branch: 'Cabang', recipient: 'Penerima' }[holder]
}

/** Operational legacy migration is idempotent and never moves the payment clock. */
export function migrateOperations(input: Order): Order {
  const at = [input.handedOverAt, input.readyAt, input.invoice?.issuedAt, input.createdAt].find(value => value && Number.isFinite(Date.parse(value))) ?? '1970-01-01T00:00:00.000Z'
  const order: Order = { ...input }
  if (order.delivery?.status === 'failed' && order.stage < 9) order.stage = 6
  if (order.stage >= 6) {
    order.packageCount ??= order.bags
    order.storageLocation ??= 'Rak legacy'
  }
  order.jobs = order.jobs?.map(job => job.status === 'packed' && !job.qc ? { ...job, qc: { passed: true, at, by: 'Migrasi legacy' } } : job)
  order.containers ??= [...getOrderContainers(order, 'bag'), ...getOrderContainers(order, 'package')]
  order.custody ??= { holder: order.stage === 9 ? 'recipient' : order.stage === 2 || order.stage === 8 || order.delivery?.status === 'failed' ? 'courier' : order.stage >= 3 ? 'branch' : 'customer', at, by: 'Migrasi legacy' }
  order.handoffs ??= []
  if(order.claim&&['approved','refunded'].includes(order.claim.status)&&order.claim.refund&&!order.claim.refundApproved&&!(input as Order).custody)order.claim={...order.claim,refundApproved:{amount:order.claim.refund,at,by:'Migrasi legacy'}}
  return order
}

/** Resize one kind while preserving the identities of existing containers. */
export function withContainerCount(order: Order, kind: ContainerKind, count: number): Order {
  validateContainerCount(count)
  const existing = getOrderContainers(order, kind)
  const generated = getOrderContainers({ ...order, containers: [], bags: kind === 'bag' ? count : order.bags, packageCount: kind === 'package' ? count : order.packageCount }, kind)
  const containers = generated.map((container, index) => existing[index] ?? container)
  return { ...order, containers: [...(order.containers ?? []).filter(container => container.kind !== kind), ...containers] }
}
