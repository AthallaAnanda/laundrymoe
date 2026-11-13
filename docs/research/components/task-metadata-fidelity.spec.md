# StaffAvatar and OrderCardFooter

Target: `src/workspace/TaskMetadata.tsx` used by operation/production cards.
Reference: Asana board 0a9f2bf5-409a-4af8-9493-531dd6868124. Appearance static metadata, full card click handled by parent; status circle is presentation, not unrestricted completion button.

Avatar24px circle/9px initials, yellow#ffe186 border#efd271; unassigned dashed circle. Footer avatar/date + physical-count/custody aligned right. Dates are actual saved pickup/delivery slot facts, not generated ETA. Counts use bags before packing and packageCount afterwards. Hover title exposes assigned name and custody context.

Title/status/tag/footer hierarchy replaces old six-line metadata stack. Service13px title; customer11px/ordercode10px; badges10px; no unauthorized financial nominal. Desktop first order card measured111px high at1440 with boardtop217px; different content naturally grows. Text wraps and footer stays inside284pxcolumn. List view grouped by stage;390px stacks safely. Raster reference values are explicitly not original computedCSS.
