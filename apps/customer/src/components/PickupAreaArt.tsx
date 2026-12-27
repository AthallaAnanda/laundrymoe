import illustration from '@laundrymoe/ui/assets/onboarding/pickup-area.webp'

export default function PickupAreaArt() {
  return <div className="onboarding-area-art" aria-hidden="true">
    <img src={illustration} alt="" width={1280} height={720} draggable={false} decoding="async" />
  </div>
}
