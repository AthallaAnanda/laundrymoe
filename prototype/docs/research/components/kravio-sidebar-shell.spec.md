# Sidebar shell specification

## Overview
Targets: WorkspaceSidebar.tsx, sidebar.css, integration in Workspace.tsx.
Screenshots: `docs/design-references/kravio-dashboard.vercel.app/{expanded-1440,collapsed-1440,overlay-768,overlay-390}.png`.
Click-driven, native scroll, no hover expansion or scroll-triggered state.

## Structure
Single mounted wrapper with 250px-wide interior aside. Aside contains brand/collapse button, search shortcut, SidebarNavigation slot, profile footer. Parent main flexes into space released by wrapper width.
Desktop wrapper width250→0; sidebar opacity1→0. Drawer stays mounted to animate exit. Inert whenever hidden.
Below1024px wrapper becomes fixed left panel, width250, translateX(-100%)→0. Sibling persistent backdrop fades; hidden layers reject pointers.
Keep prototype chrome above sidebar and allow workspace dialogs to layer above navigation.

## Measured motion/styles
- Width transition300ms cubic-bezier(.16,1,.3,1).
- Interior opacity200ms cubic-bezier(.4,0,.2,1).
- Overlay transform300ms cubic-bezier(.16,1,.3,1).
- Backdrop background rgba(0,0,0,.2), blur2px, opacity300ms cubic-bezier(.4,0,.2,1).
- Collapse/open icon hover background150ms cubic-bezier(.4,0,.2,1).
- Brand icon hover rotate(-8deg) scale(1.05), transform300ms expo.
- Existing LaundryMoe background #2f2e31, foreground #e3e1e4, Inter, logo, branch/account details are adaptation choices.
- Scrollable nav only; brand and footer remain visible, interior does not reflow during width animation.
- Desktop breakpoint1024px, 250px panel at1440/768/390; tablet touch targets≥44px.

## Interactions
Collapse on desktop gives main full available width; open header button restores sidebar.
Overlay closes on button, Escape, backdrop and navigation; trap focus and restore to opener.
Changing to desktop clears overlay-open state; desktop collapse state remains independent.
Search shortcut opens existing workspace search; Escape belongs to top dialog only.
Reduced motion sets introduced transitions to none.

## Integration
Keep current permission-filtered modules and navigation callbacks, customer switch, account display and field mode.
No persistence required: reference desktop collapse state is in-memory, not localStorage.
Main header reserves space for reopen control in collapsed mode; no overlap with headings.
Asset downloads: none needed for behavior adaptation; use existing brand and PanelLeftClose/PanelLeftOpen/Search Lucide icons.

## Verification
Exercise1440/1024/1023/768/390, resize with overlay open, rapid reversal, nested search dialog, touch targets, routing/RBAC, reduced motion and build.
