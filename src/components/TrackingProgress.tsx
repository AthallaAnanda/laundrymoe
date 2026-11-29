import { PHASES } from './OrderProgress'
import type { Order } from '../data'
import { TRACKING_PHASES, type TrackingPresentation } from '../orderTracking'

export default function TrackingProgress({ order, presentation }: { order: Order; presentation: TrackingPresentation }) {
  const phase = presentation.phaseIndex
  const complete = presentation.state === 'complete'
  const span = (PHASES[phase + 1]?.from ?? 10) - PHASES[phase].from
  const within = Math.max(0.25, Math.min(1, (order.stage - PHASES[phase].from + .5) / span))
  return <div className="tracking-phase-progress" role="group" aria-label={presentation.exception ? 'Perjalanan pesanan terhenti' : `Tahap saat ini: ${TRACKING_PHASES[phase].title}`}>
    {PHASES.map(({ t }, index) => {
      const state = presentation.exception ? 'paused' : complete || index < phase ? 'done' : index === phase ? 'current' : 'upcoming'
      const width = presentation.exception ? '0%' : complete || index < phase ? '100%' : index === phase ? `${within * 100}%` : '0%'
      return <span key={t} className="tracking-phase" data-state={state} aria-current={!presentation.exception && !complete && index === phase ? 'step' : undefined}>
        <span className="tracking-phase-track" aria-hidden="true"><span className="order-progress-fill" data-state={state} style={{ width, animationDelay: `${index * 80}ms` }} /></span>
        <span className="sr-only">{t}</span>
      </span>
    })}
  </div>
}
