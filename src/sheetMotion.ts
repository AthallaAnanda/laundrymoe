export const sheetSettleMs = 300
export const sheetVelocityWindowMs = 80
export type SheetSample = { y: number; time: number }

export function sheetReleaseVelocity(samples: SheetSample[], time: number) {
  const last = samples.at(-1)
  const first = samples.find(sample => time - sample.time <= sheetVelocityWindowMs)
  return first && last && time > first.time ? (last.y - first.y) / (time - first.time) * 1000 : 0
}
const overdrag = 12
const resistance = .55

export function sheetDragOffset(y: number, height: number, from = 0) {
  // Undo the resistance at the grab point so re-grabbing during overshoot doesn't jump.
  y += from < 0 ? from * overdrag / (resistance * Math.max(.01, overdrag + from)) : from
  if (y >= 0) return Math.min(y, height)
  return y * overdrag * resistance / (overdrag + resistance * Math.abs(y))
}

export function sheetDismisses(y: number, height: number, velocity: number) {
  return y > Math.min(120, height * .2) || (y > 28 && velocity > 750)
}

export function sheetSpring(from: number, to: number, velocity: number, height: number) {
  const damping = .8
  const duration = sheetSettleMs / 1000
  // Sample the spring once so WAAPI can play transform and scrim off the main thread.
  const decay = 6 / duration
  const frequency = decay / damping * Math.sqrt(1 - damping ** 2)
  const displacement = from - to
  const tangent = (velocity + decay * displacement) / frequency
  return Array.from({ length: 37 }, (_, step) => {
    if (step === 36) return to
    const time = step / 36 * duration
    const y = to + Math.exp(-decay * time) * (displacement * Math.cos(frequency * time) + tangent * Math.sin(frequency * time))
    return Math.max(Math.min(from, 1 - overdrag), Math.min(height, y))
  })
}
