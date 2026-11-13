import washer from '../assets/art/washer.webp'
import folded from '../assets/art/folded.webp'
import iron from '../assets/art/iron.webp'
import bed from '../assets/art/bed.webp'
import jacket from '../assets/art/jacket.webp'
import sneaker from '../assets/art/sneaker.webp'
import truck from '../assets/art/truck.webp'
import track from '../assets/art/track.webp'
import sparkle from '../assets/art/sparkle.webp'
import gift from '../assets/art/gift.webp'
import grid from '../assets/art/grid.webp'
import clock from '../assets/art/clock.webp'
import pin from '../assets/art/pin.webp'
import hero from '../assets/art/hero.webp'
import courier from '../assets/art/courier.webp'
import empty from '../assets/art/empty.webp'

const artwork = { washer, folded, iron, bed, jacket, sneaker, truck, track, sparkle, gift, grid, clock, pin, hero, courier, empty }
export type ArtName = keyof typeof artwork

/** One consistent set of generated, transparent service illustrations. */
export default function ArtIcon({ name, className = '', alt = '' }: { name: ArtName; className?: string; alt?: string }) {
  return <img src={artwork[name]} alt={alt} aria-hidden={alt ? undefined : true} className={`art-icon ${className}`} draggable={false} decoding="async" />
}
