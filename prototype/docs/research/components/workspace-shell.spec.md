# Workspace shell and coordination specification

Targets Workspace.tsx, workspace.css, OperationsBoard.tsx, OrderWorkspaceDetail.tsx. Main agent owner.
Screenshot docs/design-references/gr8r-taskmanagement.vercel.app/home-1440.png and detail-1440.png.
Interaction model click-driven nav/search/view toggles and details; native scrolling. No scroll-driven tab behavior.
Reference computed shell grid252px1188px at1440; topbar46px,padding0 12px0 24px; boardgap12px/padding14px24px24px; white surfaces/warmgraycanvas; detail620pxfixedright. Brand adaptation Inter,red#e60023,officialSVG,44px touch controls.
Desktop sidebar252px, tablet <=900 drawer; role demo toolbar remains. Shared existing kit gets stable CSS hooks; owner/system panels reuse it. Driver separate mobile max520px surface/customer visual conventions.
Coordination board per order groups waiting/pickup/intake/care/ready/delivery/done; show payer independent badge, discrepancy/failure/custody blocker, next owner/action. Search code/name/identity; board/list switch; completed toggle; all-cabins role scope. Detail drawer reads shared order/audit/jobs/containers/handoffs, ticket actions, dispatch release and failed return receipt, branch handover requiring exact package count/proof/recipient.
Reference original text preserved in extraction JSON; LaundryMoe copy intentionally localized per approved business adaptation. SVG logo reused, not reference favicon/brand. QR lookup validates branch/role and reports missing/foreign order.
Responsive1440boardhorizontal768offcanvas390listfallback and driver bottom safe area. Cardhoverabove,drawer340ms; reducedmotionremove movement. Modal focus/Escape/scroll locking preserved via existing Sheet primitive.
