# WorkspacePageHeader

Target: `src/workspace/WorkspacePageHeader.tsx`; style `asana-fidelity.css`.
Reference board: https://mobbin.com/screens/0a9f2bf5-409a-4af8-9493-531dd6868124.

DOM: project icon → title and decorative hierarchy chevron → terse count subtitle. Actual branch/mode/avatar controls align at the right in the shell; desktop has no separate breadcrumb bar. Daftar/Papan tabs and toolbar follow the header.

Chosen screenshot-derived geometry: desktop header70px minheight,34px square icon/radius7px, title20px/600/26px lineheight,subtitle11px. Shell232px sidebar,44px dark chrome; column284px,gap16px. Source computedCSS unavailable from Mobbin screenshot; reconstructed local DOM/styles recorded in QA. Header is static; tab switching click-driven.

Assets: Lucide icon, LaundryMoe pink/red rather than original Asana blue. Text is current page title and actual count. No fake project dropdown mutation. Desktop reserved right-control space;<=900 uses separate touch-control strip/header64px and44px tabs;<=640 wrap/stack without overflow.
