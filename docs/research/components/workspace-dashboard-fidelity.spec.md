# WorkspaceDashboard — Asana Home adaptation

Target: `src/workspace/WorkspaceDashboard.tsx`; appearance in `asana-fidelity.css`.
Reference: https://mobbin.com/screens/d751277c-aac3-49ba-9c41-4d95d12a63df; downloaded `docs/design-references/asana-fidelity/home.webp`.
Interaction model: click tabs / task rows / module cards / work guides. No automatic scroll switching.

## Structure and content
Contextual hero with date/greeting and compact active/mine counts. Two parallel white panels: tasks with tabs and rows; permission-derived modules with colored square icons. Work-guide cards below, then branch-stage summary and authorized finance summary. Content comes from actual scoped prototype orders/modules; no fake project/task creation.

## Styling contract
Reference is raster, not live source CSS. Chosen brand adaptation: rose #f4e0e6 hero, white panels with #ead5dd border/radius6px, Inter, charcoal chrome. Hero padding26px top/18px bottom; panel gap16px; panel headings14px/500; task rows34px minheight/font12px desktop,44px touch; two-column module grid with34px icons; guides3 columns with120px line-icon art. Local computed values are persisted in fidelity-computed-dom.json.

## States and behaviors
Tabs All/Mine/Attention update scoped task queue; sidebar primary actions initialize matching tab. Task click opens authorized detail. Module/guide buttons navigate only allowed module IDs. Empty queues show completed/empty message. Role/grant changes recalculate available modules and counts; finance nominal remains permission-gated.

## Assets and copy
Official LaundryMoe logo/Inter supplied by shell. Lucide line icons, initials avatars; reference product photos/brand not copied into UI. Indonesian titles “Pekerjaan tim”, “Modul kerja”, “Langkah kerja LaundryMoe”. Reference verbatim text visible in saved image.

## Responsive
1440px two task/module panels and3guides;768px two panels with wrapped controls;390px stacked panels and horizontal guide cards. Native main scrolling. Reduced-motion inherited. QA screenshot home-refined-{1440,768,390}.png.
