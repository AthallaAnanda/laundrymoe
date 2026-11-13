# DocumentViewer, DocumentNavigation and MarkdownActions specification

## Overview
- Targets: `brand guideline/components/DocumentViewer.tsx`, `DocumentNavigation.tsx`, `MarkdownActions.tsx`, `documents.css`.
- Interaction: read/raw click switch, live TOC follows scroll, copy/download, deep-link navigation.
- Reference: DesignMD SSR document sections and Use this design panel. Live computed styles/screenshots unavailable (403); values below are adapted contract using reference class evidence.

## Shared contract
- Existing `../types`: ReferenceDocument { id,filename,title,subtitle,description,raw,sections }; DocumentSection {id,title,markdown}; Notify=(message:string)=>void.
- Existing `../lib`: slugify, parseSections, copyText(text):Promise<boolean>, downloadText(text,filename,mime?).
- Dependencies installed: react-markdown, remark-gfm, lucide-react.
- Theme vars from root: --doc-bg, --doc-card, --doc-ink, --doc-muted, --doc-line, --doc-accent, --doc-soft, --doc-code. Font Inter; code ui-monospace.

## Components (named default exports)
- MarkdownActions props {document:ReferenceDocument;notify:Notify;compact?:boolean}. Controls Salin Markdown, Unduh .md; actual raw document data, no synthetic snippets. Optional compact layout. Use pending/success icon if useful, cleanup timeout.
- DocumentNavigation props {document:ReferenceDocument;activeSection:string;onNavigate:(id:string)=>void}. Render nav aria-label Daftar isi, numbered section links href='#'+id; prevent default to call callback; active aria-current=location. No own scrollspy (parent handles).
- DocumentViewer props {document:ReferenceDocument;mode:'read'|'raw';onModeChange:(mode:'read'|'raw')=>void;notify:Notify;onSectionNavigate?:(id:string)=>void}. Header with eyebrow DOKUMENTASI, doc filename, two aria-pressed buttons Baca / Markdown. Read mode renders `document.sections` in `<section id={section.id} data-doc-section>` through ReactMarkdown + remarkGfm. Raw mode renders exact document.raw in pre with contained overflow and a copy control. Do not mutate markdown to generate download.
- Parent handles routing, activeSection and scroll event. Viewer can use custom ReactMarkdown a handler for same-document #hash via onSectionNavigate; ordinary links safe. Link source paths in code are documentation, not broken navigation.

## DOM / styles
- Namespaced classes `document-viewer`, `document-section`, `doc-toc`, `markdown-actions`, `markdown-body`, etc.
- Reader title 24px /1.3 650 -.04em. Section h2 24px /1.35 650 -.035em. Body14px /1.85, muted paragraphs. h3 17px/1.5 600. Section padding32px 0 and border-top hairline.
- Heading anchor scroll-margin-top:100px. A small section index outside prose is okay.
- Inline code background var(--doc-code), border1px var(--doc-line), radius4, font11px. Pre dark/light token background, radius10, font12px /1.75, padding18px, overflow:auto.
- GFM tables semantic with overflow contained; collapse borders, 12px rows, padding10px12px, wrap long cells.
- TOC eyebrow10px, section links11px, line-height1.5, min-height32px, active accent and subtle soft background. Sticky handled by parent aside; TOC itself no fixed positioning.
- Download action primary accent fill white text, radius8, height40px; copy outlined. Compact may icon-only with correct aria-label.
- Reference SSR code panel max-height340px, tabs small12px, wrapper radius12px; no fake claim of live measurement.

## Responsive and behavior
- At390 all content must fit min-width:0; pre/tables contained; actions stack or wrap; heading/view-mode header wraps.
- Dark theme via vars, not hardcoded white.
- Raw mode can show a capped scrollable code area (max-height760px) rather than giant unwrapped page.
- Successful clipboard toast only after true; failure manual-copy message. Downloads use correct filename exactly design.md or brandguideline.md and text/markdown UTF-8 MIME.
- Do not import global application CSS (iframe isolates it).
- Verify `npx tsc --noEmit` before finishing.
