import { PHASES } from './OrderProgress'
import type { Order } from '@laundrymoe/domain/data'
import { TRACKING_PHASES, type TrackingPresentation } from '@laundrymoe/domain/orderTracking'

export default function TrackingProgress({ order, presentation }: { order: Order; presentation: TrackingPresentation }) {
  const phase = presentation.phaseIndex
  const complete = presentation.state === 'complete'
  const span = (PHASES[phase + 1]?.from ?? 10) - PHASES[phase].from
  const within = Math.max(0, Math.min(1, (order.stage - PHASES[phase].from + .5) / span))
  return <div className="tracking-phase-progress" role="group" aria-label={presentation.exception ? 'Perjalanan pesanan terhenti' : `Tahap saat ini: ${TRACKING_PHASES[phase].title}`}>
    {PHASES.map(({ Icon, t }, index) => <span key={t} className="tracking-phase" data-state={presentation.exception ? 'paused' : complete || index < phase ? 'done' : index === phase ? 'current' : 'upcoming'} aria-current={!presentation.exception && !complete && index === phase ? 'step' : undefined}>
      <span className="tracking-phase-node"><Icon size={20} /></span><span className="tracking-phase-label">{t}</span>
      {index < PHASES.length - 1 && <span className="tracking-phase-track" aria-hidden="true"><span className="order-progress-fill" data-state={presentation.exception ? 'paused' : complete || index < phase ? 'done' : index === phase ? 'current' : 'upcoming'} style={{ width: presentation.exception ? '0%' : complete || index < phase ? '100%' : index === phase ? `${within * 100}%` : '0%', animationDelay: `${index * 80}ms` }} /></span>}
    </span>)}
  </div>
}
