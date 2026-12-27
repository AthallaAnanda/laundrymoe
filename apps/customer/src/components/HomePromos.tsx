import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import type { Voucher } from '@laundrymoe/domain/orderOptions'

export default function HomePromos({ voucher, onBook, onVoucher, onService }: {
  voucher: Voucher; onBook: () => void; onVoucher: () => void; onService: (id: string) => void
}) {
  const rail = useRef<HTMLDivElement>(null)
  const selected = useRef(0)
  const requested = useRef<number>()
  const [current, setCurrent] = useState(0)
  const slides = [
    { image: 'pickup.png', label: 'Jemput cucian', alt: 'Cucian numpuk? Moe yang beresin. Kami jemput, cuci, dan antar.', action: onBook },
    { image: 'savings.png', label: voucher.title, alt: 'Cuciannya beres. Hemat Rp10.000. Pakai kode HEMAT10, minimal transaksi Rp50.000.', action: onVoucher },
    { image: 'shoe-care.png', label: 'Perawatan sepatu', alt: 'Sepatu kotor? Moe yang bersihin. Rawat sol, bagian atas, dan tali.', action: () => onService('shoe') },
  ]
  const go = (index: number) => {
    const element = rail.current
    const panel = element?.children[index] as HTMLElement | undefined
    const first = element?.firstElementChild as HTMLElement | null
    if (!element || !panel || !first) return
    const left = panel.offsetLeft - first.offsetLeft
    requested.current = Math.abs(element.scrollLeft - left) < 2 ? undefined : index
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollTo({ left, behavior: reduced ? 'instant' : 'smooth' })
  }
  const interrupt = () => { requested.current = undefined }
  useEffect(() => {
    const element = rail.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      const panel = element.children[requested.current ?? selected.current] as HTMLElement
      const first = element.firstElementChild as HTMLElement
      element.scrollTo({ left: panel.offsetLeft - first.offsetLeft, behavior: 'instant' })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  const update = () => {
    const element = rail.current
    if (!element) return
    const first = element.children[0] as HTMLElement
    const second = element.children[1] as HTMLElement
    const index = Math.round(element.scrollLeft / (second.offsetLeft - first.offsetLeft))
    selected.current = Math.max(0, Math.min(2, index))
    const target = requested.current == null ? undefined : element.children[requested.current] as HTMLElement
    if (target && Math.abs(element.scrollLeft - (target.offsetLeft - first.offsetLeft)) < 2) interrupt()
    setCurrent(selected.current)
  }
  return <section className="home-promos" aria-label="Pilihan untuk cucianmu" aria-roledescription="carousel">
    <div className="home-promo-rail no-scrollbar" ref={rail} onScroll={update} onPointerDown={interrupt} onWheel={interrupt} onKeyDown={interrupt}>
      {slides.map((slide, index) => <article key={slide.image} className="home-promo-panel home-promo-image-panel" aria-label={`${index + 1} dari 3: ${slide.label}`} aria-roledescription="slide">
        <button className="home-promo-banner" onClick={slide.action} aria-label={index === 0 ? 'Pesan jemput cucian' : index === 1 ? 'Lihat dan pakai voucher' : 'Lihat layanan sepatu'}>
          <img src={`/featured/${slide.image}`} alt={slide.alt} width={1673} height={940} draggable={false} />
        </button>
      </article>)}
    </div>
    <div className="home-carousel-controls">
      <button className="home-carousel-arrow" aria-label="Banner sebelumnya" onClick={() => go(((requested.current ?? selected.current) + 2) % 3)}><ArrowLeft size={16} /></button>
      <div className="home-carousel-dots" aria-label="Pilih banner">{slides.map((slide, index) => <button key={slide.image} aria-label={`Lihat banner ${slide.label}`} aria-current={current === index ? 'true' : undefined} onClick={() => go(index)}><span /></button>)}</div>
      <button className="home-carousel-arrow" aria-label="Banner berikutnya" onClick={() => go(((requested.current ?? selected.current) + 1) % 3)}><ArrowRight size={16} /></button>
    </div>
  </section>
}
