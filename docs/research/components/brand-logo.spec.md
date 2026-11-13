# BrandLogo specification

Target: `src/components/BrandLogo.tsx`; shared by customer navigation, home, authentication, booking success, and account. Static vector identity; no interaction of its own.

The 48×48 mark uses a 42×42 red rounded rectangle at (3,3), radius14; white drum circle (24,26), radius12/stroke2.5; two rounded fabric waves; two control lines. Display at38px by default with9px gap to the live LaundryMoe wordmark without a decorative dot (23px/700, letter spacing−.9px; Moe500). Inverse variant swaps red/white for red headers. `markOnly` hides the wordmark. Public installation SVG and downloaded receipt embed the same mark.

Props: `inverse?: boolean`, `markOnly?: boolean`, `className?: string`. Wrapper names LaundryMoe for assistive technology; inner SVG is decorative. In navigation the parent button supplies the destination label. No animation or external assets. Same geometry at all viewport widths.
