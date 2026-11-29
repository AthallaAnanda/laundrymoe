import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

const motion = matchMedia('(prefers-reduced-motion: no-preference)')
let scroll

function syncScroll() {
  if (!motion.matches) {
    scroll?.destroy()
    scroll = undefined
    return
  }

  scroll ??= new Lenis({
    autoRaf: true,
    duration: 1,
    wheelMultiplier: 0.8,
    syncTouch: false,
    stopInertiaOnNavigate: true,
  })
}

motion.addEventListener('change', syncScroll)
syncScroll()
