import { useCallback, useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowDown, ArrowDownToLine, ArrowLeft, ArrowRight, ArrowUp, ArrowUpRight, BookOpen, Check, ChevronDown, Code2, FileText, Menu, Moon, Palette, Sparkles, Sun, X } from 'lucide-react'
import { documentFromURL, documents } from './documents'
import { copyText, downloadText } from './lib'
import type { DocumentId, TokenScope } from './types'
import TokenTable from './components/TokenTable'
import TokenExporter from './components/TokenExporter'
import DocumentViewer from './components/DocumentViewer'
import DocumentNavigation from './components/DocumentNavigation'
import MarkdownActions from './components/MarkdownActions'
import IdentityPlayground from './components/IdentityPlayground'
import ComponentPreview from './components/ComponentPreview'
import folded from '../src/assets/art/folded.webp'
import washer from '../src/assets/art/washer.webp'
import iron from '../src/assets/art/iron.webp'
import sneaker from '../src/assets/art/sneaker.webp'
import logo from '../src/assets/brand/icon-default.svg?no-inline'
import './styles.css'

const documentLinks = [{ id: 'design', title: 'Design system', icon: Code2 }, { id: 'brandguideline', title: 'Brand guideline', icon: Palette }] as const
const palette = [{ value: '#E60023', name: 'Brand' }, { value: '#D92D20', name: 'Customer UI' }, { value: '#FF7900', name: 'Oranye' }, { value: '#FFD21A', name: 'Kuning' }, { value: '#242424', name: 'Ink' }, { value: '#707070', name: 'Secondary' }, { value: '#FFF0E6', name: 'Peach' }, { value: '#F8F7F4', name: 'Tile' }]

function ReferenceSite() {
  const [documentId, setDocumentId] = useState<DocumentId>(documentFromURL)
  const [scope, setScope] = useState<TokenScope>('customer')
  const [mode, setMode] = useState<'read' | 'raw'>('read')
  const [activeSection, setActiveSection] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => document.documentElement.dataset.docTheme === 'dark' ? 'dark' : 'light')
  const [message, setMessage] = useState('')
  const [progress, setProgress] = useState(0)
  const [showTop, setShowTop] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>()
  const documentData = documents[documentId]
  const otherDocument = documentId === 'design' ? documents.brandguideline : documents.design
  const notify = useCallback((text: string) => {
    clearTimeout(timer.current)
    setMessage(text)
    timer.current = setTimeout(() => setMessage(''), 3600)
  }, [])
  const scrollBehavior = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' as const : 'smooth' as const

  const navigateSection = useCallback((id: string, updateHistory = true) => {
    setMode('read')
    setMenuOpen(false)
    const mobileContents = document.querySelector<HTMLDetailsElement>('.reader-mobile-toc')
    if (mobileContents) mobileContents.open = false
    if (updateHistory) {
      const url = new URL(window.location.href)
      url.hash = id
      history.pushState(null, '', url)
    }
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: scrollBehavior(), block: 'start' })
      setActiveSection(id)
    }))
  }, [])

  const changeDocument = useCallback((id: DocumentId) => {
    const url = new URL(window.location.href)
    url.searchParams.set('doc', id)
    url.hash = ''
    if (url.href !== window.location.href) history.pushState(null, '', url)
    setDocumentId(id)
    setMode('read')
    setActiveSection('')
    setMenuOpen(false)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [])

  useEffect(() => {
    document.documentElement.dataset.docTheme = theme
    try { localStorage.setItem('laundrymoe-doc-theme', theme) } catch { /* Reading still works with storage disabled. */ }
  }, [theme])

  useEffect(() => {
    document.title = `LaundryMoe — ${documentData.title}`
    const hash = window.location.hash.slice(1)
    if (hash) navigateSection(decodeURIComponent(hash), false)
  }, [documentId, documentData.title, navigateSection])

  useEffect(() => {
    const restoreRoute = () => {
      setDocumentId(documentFromURL())
      setMode('read')
      const hash = window.location.hash.slice(1)
      if (hash) navigateSection(decodeURIComponent(hash), false)
      else { setActiveSection(''); window.scrollTo({ top: 0, behavior: 'instant' }) }
    }
    window.addEventListener('popstate', restoreRoute)
    window.addEventListener('hashchange', restoreRoute)
    return () => { window.removeEventListener('popstate', restoreRoute); window.removeEventListener('hashchange', restoreRoute) }
  }, [navigateSection])

  useEffect(() => {
    let scheduled = false
    const update = () => {
      scheduled = false
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0)
      setShowTop(window.scrollY > 900)
      if (mode === 'raw') return
      const passed = documentData.sections.filter(section => (document.getElementById(section.id)?.getBoundingClientRect().top ?? Infinity) <= 150)
      setActiveSection(passed.at(-1)?.id ?? '')
    }
    const onScroll = () => { if (!scheduled) { scheduled = true; requestAnimationFrame(update) } }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    const observer = new ResizeObserver(onScroll)
    observer.observe(document.body)
    update()
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); observer.disconnect() }
  }, [documentData, mode])

  useEffect(() => {
    if (!menuOpen) return
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    document.addEventListener('keydown', close)
    return () => document.removeEventListener('keydown', close)
  }, [menuOpen])
  useEffect(() => () => clearTimeout(timer.current), [])

  const openComponents = () => {
    const panel = document.getElementById('live-components') as HTMLDetailsElement | null
    if (panel) { panel.open = true; panel.scrollIntoView({ behavior: scrollBehavior(), block: 'start' }) }
  }

  return <>
    <a className="skip-link" href="#main">Langsung ke isi</a>
    <header className="site-header"><div className="header-inner"><a className="site-brand" href="?doc=design" onClick={event => { event.preventDefault(); changeDocument('design') }}><span className="site-brand-mark" aria-hidden="true"><img src={logo} width="28" height="28" alt="" /></span><strong>laundrymoe<span>®</span></strong><span className="library-label">/ design library</span></a><nav className="header-document-nav" aria-label="Dokumen utama">{documentLinks.map(({ id, title, icon: Icon }) => <a key={id} href={`?doc=${id}`} aria-current={documentId === id ? 'page' : undefined} onClick={event => { event.preventDefault(); changeDocument(id) }}><Icon size={14} />{title}</a>)}</nav><div className="header-actions"><button type="button" className="theme-button" aria-label={theme === 'light' ? 'Aktifkan tema gelap' : 'Aktifkan tema terang'} onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>{theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}</button><button type="button" className="header-download" onClick={() => downloadText(documentData.raw, documentData.filename)}><ArrowDownToLine size={14} /><span>Unduh .md</span></button><button type="button" className="menu-button" aria-label={menuOpen ? 'Tutup navigasi' : 'Buka navigasi'} aria-expanded={menuOpen} aria-controls="mobile-nav" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button></div></div><div className="scroll-progress" style={{ transform: `scaleX(${progress})` }} />{menuOpen && <nav id="mobile-nav" className="mobile-nav" aria-label="Navigasi mobile">{documentLinks.map(({ id, title, icon: Icon }) => <a key={id} href={`?doc=${id}`} aria-current={id === documentId ? 'page' : undefined} onClick={event => { event.preventDefault(); changeDocument(id) }}><Icon size={17} />{title}<ArrowUpRight size={15} /></a>)}<button type="button" onClick={() => { setMenuOpen(false); document.getElementById('reader')?.scrollIntoView({ behavior: scrollBehavior() }) }}><BookOpen size={17} />Baca dokumentasi<ArrowDown size={15} /></button></nav>}</header>

    <main id="main" className="site-main">
      <div className="page-utility"><a href="?doc=design" onClick={event => { event.preventDefault(); changeDocument('design') }}><ArrowLeft size={13} /> Design library</a><span><i className="live-dot" /> Diperbarui Oktober 2026 <span className="version-badge">v2.0</span></span></div>
      <div className="palette-stripe" aria-label="Palet merek LaundryMoe">{palette.map(color => <button key={color.name} type="button" style={{ backgroundColor: color.value }} title={`${color.name}: ${color.value}`} aria-label={`Salin ${color.name} ${color.value}`} onClick={async () => notify(await copyText(color.value) ? `${color.value} berhasil disalin.` : 'Salin kode warna secara manual.')} />)}</div>

      <section className="page-introduction" aria-labelledby="page-title"><div className="introduction-copy"><div className="intro-tags"><span>LAUNDRY & EVERYDAY CARE</span><span>friendly</span><span>practical</span><span>human</span></div><div className="title-lockup"><h1 id="page-title">LaundryMoe<span>.</span></h1><span className="document-kind">{documentId === 'design' ? 'DESIGN SYSTEM' : 'BRAND GUIDELINE'}</span></div><p className="intro-subtitle">{documentId === 'design' ? 'Sistem desain, komponen, dan design.md' : 'Identitas visual, suara, dan brandguideline.md'}</p><p className="intro-description">{documentId === 'design' ? 'Satu referensi untuk merancang yang terasa dekat. Jelajahi token, coba komponen asli, dan bawa aturan desain LaundryMoe ke proses kerjamu.' : 'Urusan cucian, sini kita urus. Kenali cara LaundryMoe tampil, berbicara, dan membantu — dari logo sampai kata-kata kecil di layar.'}</p><div className="intro-meta"><span><FileText size={13} /> {documentData.filename}</span><span><span className="meta-dot" /> {documentData.sections.length} bagian</span><span>Bahasa Indonesia</span></div></div><div className="intro-action-card"><span className="eyebrow">BUILT FOR PEOPLE. READY FOR AI.</span><p>Identitas yang konsisten.<br /><strong>Konteks yang bisa dipakai.</strong></p><button type="button" onClick={() => downloadText(documentData.raw, documentData.filename)}>Unduh {documentData.filename}<ArrowDownToLine size={15} /></button><span>Markdown asli · tanpa akun</span></div></section>

      <div className="document-switcher" role="navigation" aria-label="Pilih dokumen">{documentLinks.map(({ id, title, icon: Icon }) => <a key={id} href={`?doc=${id}`} aria-current={documentId === id ? 'page' : undefined} onClick={event => { event.preventDefault(); changeDocument(id) }}><Icon size={16} /><span>{title}<small>{documents[id].filename}</small></span><span className="document-switcher-indicator">{documentId === id ? <Check size={14} /> : <ArrowUpRight size={14} />}</span></a>)}</div>

      {documentId === 'design' ? <>
        <section className="application-preview" aria-label="Penerapan desain LaundryMoe"><div className="section-caption"><span className="eyebrow">THE BRAND, IN REAL LIFE</span><span>Banner asli dari aplikasi LaundryMoe</span></div><div className="browser-frame"><div className="browser-bar"><div className="browser-dots" aria-hidden="true"><i /><i /><i /></div><span>laundrymoe / everyday care</span><span className="preview-live-label"><i className="live-dot" /> ORIGINAL ASSET</span></div><div className="campaign-image-wrap"><img src="/featured/pickup.png" alt="Banner kampanye LaundryMoe: Cucian numpuk? Moe yang beresin. Kami jemput, cuci, dan antar." width="1673" height="940" /></div><div className="service-preview-strip"><span className="service-strip-title">Dibuat untuk<br /><strong>keseharianmu.</strong></span>{[[washer, 'Cuci Setrika'], [folded, 'Cuci Lipat'], [iron, 'Setrika'], [sneaker, 'Sepatu']].map(([image, label]) => <button key={label} type="button" onClick={openComponents}><img src={image} alt="" width="42" height="42" /><span>{label}</span></button>)}<button className="try-components-link" type="button" onClick={openComponents}>Coba komponen <ArrowUpRight size={15} /></button></div></div><div className="preview-source-caption"><span><Check size={12} /> Aset dan komponen yang benar-benar dipakai aplikasi.</span><button type="button" onClick={openComponents}>Buka live preview <ArrowDown size={12} /></button></div></section>
        <div className="design-content-layout"><div><TokenTable scope={scope} onScopeChange={setScope} notify={notify} /><TokenExporter scope={scope} notify={notify} /></div><aside className="design-summary"><span className="eyebrow">AT A GLANCE</span><h2>Ramah di depan.<br />Rapi di dalam.</h2><div><span>FONT CUSTOMER</span><strong>Inter <small>Variable</small></strong></div><div><span>PRIMARY ACTION</span><strong>48 <small>px / pill button</small></strong></div><div><span>CARD RADIUS</span><strong>14–20 <small>px</small></strong></div><div><span>DESIGN LANGUAGE</span><p>Ruang lega, garis tipis, warna yang punya tujuan.</p></div><span className="summary-source"><Code2 size={13} /> Berdasarkan source aplikasi</span></aside></div>
      </> : <IdentityPlayground notify={notify} />}

      <ComponentPreview key={`preview-${documentId}`} />

      <div className="reader-divider"><span className="eyebrow"><BookOpen size={13} /> THE DOCUMENTATION</span><span>Read it. Copy it. Make it yours.</span></div>
      <details className="reader-mobile-toc"><summary>Daftar isi <ChevronDown size={14} /></summary><DocumentNavigation document={documentData} activeSection={activeSection} onNavigate={navigateSection} /></details>
      <div className="reader-layout" id="reader"><div className="reader-content"><DocumentViewer document={documentData} mode={mode} onModeChange={setMode} notify={notify} onSectionNavigate={navigateSection} /><div className="other-document-card"><span><span className="eyebrow">LANJUT JELAJAHI</span><strong>{otherDocument.title}</strong><small>{otherDocument.subtitle}</small></span><a href={`?doc=${otherDocument.id}`} aria-label={`Buka ${otherDocument.title}`} onClick={event => { event.preventDefault(); changeDocument(otherDocument.id) }}><ArrowRight size={20} /></a></div></div><aside className="reader-aside"><div className="reader-aside-sticky"><DocumentNavigation document={documentData} activeSection={activeSection} onNavigate={navigateSection} /><div className="use-document-card"><span className="use-document-icon"><FileText size={20} /></span><h2>Bawa ke workflow-mu.</h2><p>Salin atau unduh dokumen ini sebagai acuan untuk tim, desainer, dan AI coding agent.</p><code>{documentData.filename}</code><MarkdownActions document={documentData} notify={notify} /><span>Isi yang sama dengan versi di website.</span></div><button className="print-document" type="button" onClick={() => window.print()}>Cetak / simpan PDF <ArrowUpRight size={12} /></button></div></aside></div>

      <section className="closing-note"><div className="closing-symbol" aria-hidden="true"><Sparkles size={22} /></div><div><span className="eyebrow">DEKAT BAHASANYA. BERES URUSANNYA.</span><h2>Detail kecil. Rasa yang sama.</h2><p>Satu acuan untuk setiap pengalaman LaundryMoe.</p></div><button type="button" onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior() })}>Kembali ke atas <ArrowUp size={15} /></button></section>
    </main>
    <footer className="site-footer"><div><span><strong>LaundryMoe</strong> / Design library</span><span>Design system & brand guideline · v2.0</span><a href="?doc=brandguideline" onClick={event => { event.preventDefault(); changeDocument('brandguideline') }}>Dibuat dengan perhatian pada detail <ArrowUpRight size={12} /></a></div></footer>
    {showTop && <button type="button" className="back-to-top" aria-label="Kembali ke atas" onClick={() => window.scrollTo({ top: 0, behavior: scrollBehavior() })}><ArrowUp size={17} /></button>}
    <div className={`site-toast ${message ? 'is-visible' : ''}`} role="status" aria-live="polite" aria-atomic="true">{message && <><Check size={15} /><span>{message}</span><button type="button" onClick={() => { clearTimeout(timer.current); setMessage('') }} aria-label="Tutup pesan"><X size={14} /></button></>}</div>
  </>
}

createRoot(document.getElementById('root')!).render(<ReferenceSite />)
