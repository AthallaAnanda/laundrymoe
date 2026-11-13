# HomePromos
Target: `src/components/HomePromos.tsx`. Source: talabat Home screens 02/06 in `docs/design-references/talabat-home/`.

Native screenshot reference: large rounded illustrated promotion, emphatic dark-backed type, yellow accent corner, horizontally peeking neighbors and three pagination dots. Original CSS/gesture timing unavailable.

Implementation: three semantic carousel panels, 16px side inset and 10px gap, each `calc(100% - 32px)` wide, minimum232px height, 22px corners; native x-scroll with mandatory snap. Previous/next circular buttons and three 44px pagination targets. Current index derives from the actual scroll offset, including swipe/keyboard; resize recenters selected panel. No autoplay.

Content: pickup (`courier` illustration), an available existing voucher (`gift` illustration) with code/minimum/cap, and care for shoes/bed cover (`sneaker`/`bed`). Primary red lettering, deep-red backing, sun-yellow highlight, cream/pale-red backgrounds. Art is layered behind/alongside editable HTML text, not a copied screenshot.

First panel books pickup; second calls supplied voucher action; third opens the existing shoe service. Buttons, dots and panel links have explicit accessible names; only slides inside native viewport can be reached by scrolling. 320px: smaller text/art with enough room for CTA; 440px+: larger art. Reduced motion uses instant scroll, otherwise smooth.
