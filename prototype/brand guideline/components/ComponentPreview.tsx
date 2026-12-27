import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, Code2, Monitor, Smartphone } from 'lucide-react'

export default function ComponentPreview() {
  const frame = useRef<HTMLIFrameElement>(null)
  const [size, setSize] = useState<'full' | 'mobile'>('full')
  useEffect(() => {
    const resize = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow || event.data?.type !== 'laundrymoe-preview-height') return
      if (Number.isFinite(event.data.height) && frame.current) frame.current.style.height = `${Math.min(12000, Math.max(600, event.data.height))}px`
    }
    window.addEventListener('message', resize)
    return () => window.removeEventListener('message', resize)
  }, [])

  return <details className="component-preview disclosure" id="live-components">
    <summary><span className="disclosure-title"><Code2 size={18} /><span><strong>Komponen asli. Bisa kamu coba.</strong><small>Button, status, layanan, stepper, navigasi, dan bottom sheet.</small></span></span><ChevronDown size={17} className="disclosure-chevron" /></summary>
    <div className="component-preview-toolbar"><span><i className="live-dot" /> REACT / LIVE PREVIEW</span><div><div className="preview-size-controls" role="group" aria-label="Ukuran preview"><button type="button" aria-label="Preview lebar penuh" aria-pressed={size === 'full'} onClick={() => setSize('full')}><Monitor size={15} /></button><button type="button" aria-label="Preview mobile" aria-pressed={size === 'mobile'} onClick={() => setSize('mobile')}><Smartphone size={15} /></button></div><a href="./components.html" target="_blank" rel="noopener">Buka terpisah <ArrowUpRight size={13} /></a></div></div>
    <div className={`component-preview-viewport ${size === 'mobile' ? 'is-mobile' : ''}`}><iframe ref={frame} src="./components.html" title="Playground komponen asli LaundryMoe" height="1600" loading="lazy" /></div>
    <div className="preview-bottom-note">State lokal · tarif demo · komponen langsung dari source aplikasi</div>
  </details>
}
