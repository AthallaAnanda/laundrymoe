# Kravio-inspired LaundryMoe sidebar — QA

## Delivered scope
- Two primary components: `WorkspaceSidebar` (shell) and `SidebarNavigation` (with internal SidebarGroup).
- Two persistent component specifications in `docs/research/components/kravio-sidebar-*.spec.md`.
- Desktop width collapse250→0, fixed-width interior opacity fade, main-body expansion, reopen header control.
- Tablet/mobile left overlay with retained exit animation, blur2px/black20% backdrop, independent desktop/mobile states.
- Independently expandable navigation groups, expo grid/opacity/margin animation, rotating chevrons, tree connectors, icon scale and label indentation.
- Sidebar search opens existing command search; navigation retains branch-scoped permissions.
- Existing LaundryMoe brand, icons, labels, dark theme and prototype chrome are adaptation choices, rather than a pixel-for-pixel replacement of the reference dashboard.

## Browser evidence
`verification.json` and `laundrymoe-*.png` screenshots alongside original reference screenshots.
- Desktop1440×900: fixed250px interior, wrapper width300ms cubic-bezier(.16,1,.3,1), opacity200ms; measured intermediate widths172.84,116.86,78.5,52.94,35.83px.
- Desktop1024×768: in-layout sidebar, no overlay launcher until collapsed.
-1023×768,768×1024,390×844: hidden initial sidebar, open/close slide, Escape/backdrop dismissal, routing auto-close, 44px controls, background inert and focus trapping/restoration.
- Hover icon matrix scale1.1 and label padding6px verified from computed styles.
- Rapid transition reversal returns to a usable250px sidebar with inert disabled.
- Multiple groups remain independently expanded; closed groups inert and tabindex-1; manually closed active group stays closed until subsequent navigation.
- Ctrl+K search over navigation: Escape closes only search first, subsequent Escape closes navigation.
- Resize while overlay open clears overlay state and restores background interaction on desktop.
- Search navigation expands destination group; operator menus retain permission filtering; driver field mode has no internal sidebar.
- Reduced motion wrapper transition-duration0s; no page errors observed.

## Visual comparison
Reviewed expanded/collapsed desktop and768/390px overlay screenshots against reference. Width, easing, opacity, hover and backdrop behavior match extracted values. Application-specific differences are intentional: existing dark palette, Indonesian menu hierarchy,44px touch targets and toolbar offset. No outstanding issue found within the requested sidebar interaction scope.

## Verification commands
- `npx tsc --noEmit` — passed.
- `npm run build` — passed (existing Vite chunk-size advisory).
- `node scripts/rbac.test.mjs` —26 passed.
- `node scripts/workspace.test.mjs` —6 passed.
- `scripts/verify-kravio-sidebar.mjs` with PLAYWRIGHT_MODULE/PLAYWRIGHT_EXECUTABLE_PATH pointing to the installed Playwright runtime — passed.

## Assets and reproducibility
No binary UI assets downloaded: existing local LaundryMoe logo/font and Lucide icons are reused; connectors use CSS. Two deployed reference source bundles are saved as research evidence, not application dependencies. Extraction script is `scripts/extract-kravio-sidebar.mjs`.
