import ArtIcon, { type ArtName } from './components/ArtIcon'

type Props = { className?: string }
const illustration = (name: ArtName) => function Illustration({ className = '' }: Props) {
  return <ArtIcon name={name} className={className} />
}
export const HeroScene = illustration('hero')
export const Courier = illustration('courier')
export const EmptyBasket = illustration('empty')
export function Shirt({ className = '' }: Props & { fill?: string }) { return <ArtIcon name="folded" className={className} /> }
export const IcWasher = illustration('washer')
export const IcFolded = illustration('folded')
export const IcIron = illustration('iron')
export const IcBed = illustration('bed')
export const IcJacket = illustration('jacket')
export const IcSneaker = illustration('sneaker')
export const IcTruck = illustration('truck')
export const IcTrack = illustration('track')
export const IcSparkle = illustration('sparkle')
export const IcGift = illustration('gift')
export const IcGrid = illustration('grid')
export const IcClock = illustration('clock')
export const IcPin = illustration('pin')
export const serviceArt: Record<string, (props: Props) => JSX.Element> = {
  cks: IcWasher, ckl: IcFolded, str: IcIron, bed: IcBed, jeans: IcJacket, shoe: IcSneaker,
}
export const serviceShort: Record<string, string> = {
  cks: 'Cuci Setrika', ckl: 'Cuci Lipat', str: 'Setrika', bed: 'Bed Cover', jeans: 'Jaket', shoe: 'Sepatu',
}
