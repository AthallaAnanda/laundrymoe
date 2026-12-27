import { IcWasher, serviceArt } from '@laundrymoe/ui/illustrations'

export default function ServiceArt({ id, className = '', art = 'size-12' }: { id: string; className?: string; art?: string }) {
  const Art = serviceArt[id] ?? IcWasher
  return <span data-service={id} className={`service-art grid place-items-center ${className}`}><Art className={art} /></span>
}
