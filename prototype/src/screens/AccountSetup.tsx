import { useState } from 'react'
import { useStore } from '../store'
import type { Address } from '../data'
import type { Pin } from '../components/MapPicker'
import AddressForm from './AddressForm'
import LocationPicker from './LocationPicker'
import { onboardingArea } from './Onboarding'

export default function AccountSetup({ onDone }: { onDone: () => void }) {
  const profile = useStore(state => state.profile)
  const [pin, setPin] = useState<Pin>()
  const [addressId] = useState(() => crypto.randomUUID())
  const area = onboardingArea()
  const initialFocus: Pin = { lat: area.lat, lng: area.lng, source: 'manual' }
  if (!pin) return <LocationPicker initialFocus={initialFocus} onClose={onDone} onSkip={onDone} onConfirm={setPin} />
  const address: Address = { id: addressId, label: 'Rumah', line: '', note: '', contact: `${profile.name}, ${profile.phone}`, lat: pin.lat, lng: pin.lng }
  return <AddressForm initialAddress={address} creating onBack={() => setPin(undefined)} onSaved={onDone} />
}
