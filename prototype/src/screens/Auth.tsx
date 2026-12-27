import { useState } from 'react'
import WelcomeScreen from '../components/WelcomeScreen'
import { AuthError, loginDemo } from '../auth'
import PhoneOnboarding from './PhoneOnboarding'

export default function Auth({ onComplete, onBack, initialEntry = 'welcome' }: {
  onComplete: (registered: boolean) => void
  onBack: () => void
  initialEntry?: 'welcome' | 'phone'
}) {
  const [entry, setEntry] = useState<'welcome' | 'phone'>(initialEntry)
  const [error, setError] = useState('')
  const handleDemo = () => {
    try {
      setError('')
      loginDemo()
      onComplete(false)
    } catch (exception) {
      setError(exception instanceof AuthError ? exception.message : 'Akun demo belum tersedia.')
    }
  }
  if (entry === 'welcome') {
    return <WelcomeScreen onPhone={() => { setError(''); setEntry('phone') }} onSkip={onBack} error={error} onDemo={handleDemo} />
  }
  return <PhoneOnboarding onComplete={onComplete} onBack={initialEntry === 'welcome' ? () => setEntry('welcome') : onBack} />
}
