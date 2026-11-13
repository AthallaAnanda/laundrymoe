# LaundryMoe phone-first onboarding

Reference: [talabat onboarding, 18 screens](https://mobbin.com/flows/7948c0ed-12ca-46bb-90c8-b8567d3b944c).
All 18 original high-resolution screens are saved in `docs/design-references/talabat-onboarding/`; see `manifest.json` and `contact-sheet.png`.

## Screen-by-screen analysis and transformation

| Screen | Observed reference | LaundryMoe implementation |
| --- | --- | --- |
| 01 | Solid orange splash, centered angled wordmark, three loading dots | Red splash, local LaundryMoe wordmark, three dots, brief transition to area selection |
| 02 | Cream illustrated top panel, delivery country list, flag icons, thin dividers | Cream laundry illustration, four existing service areas, location icons, actual branch addresses |
| 03 | Full-width photographic hero, country selector and skip overlay, curved lower edge, overlapping welcome title, four outlined pill sign-in buttons | Existing laundry courier illustration on red/peach hero, area selector and skip, curved white edge, overlapping heading; phone, password and Rina demo actions backed by local auth |
| 04 | Back circle, left-aligned phone heading/helper, country prefix field, bottom disabled CTA | Same hierarchy, fixed Indonesian +62 prefix, phone validation, bottom CTA |
| 05 | Focused phone field with floating label, disabled CTA above native keypad | CSS focus/floating label, native `tel` keyboard, disabled CTA for incomplete input |
| 06 | Filled phone field, enabled orange CTA | Valid phone enables brand-red CTA |
| 07 | Disabled phone field and loading spinner in CTA | Pending state while opening method selection; no duplicate submissions |
| 08 | Dimmed phone page, rounded bottom sheet, SMS/call radios, disabled Get code | Existing Sheet with two simulation methods and disabled CTA until selection |
| 09 | Selected SMS radio, enabled orange Get code | Selected radio and red CTA |
| 10 | Method sheet shows pink error panel and retry enabled | AuthError panel with retry countdown when request limit reached |
| 11 | Code entry bottom sheet, orange six-digit field, resend countdown, native numeric keypad | Accessible single OTP input visually spaced into six digits, demo code helper, 30-second resend countdown, numeric keyboard |
| 12 | Filled six-digit code, verification spinner, resend link | Complete code verifies automatically, inline pending spinner; wrong/expired code feedback and resend |
| 13 | Create account page, two name fields, two consent checkboxes at bottom, disabled CTA | First and last name (last optional for Indonesian names), required terms and optional offers, bottom disabled CTA |
| 14 | Filled floating-label name fields, mandatory checkbox still empty | Same floating labels; consent gates submission |
| 15 | Required consent checked, offers unchecked, enabled Create account | Same state, optional offer preference persisted, local account created |
| 16 | Full-height map, close/search controls, centered pin and tooltip, disabled confirm before zoom | Existing interactive map picker, branch initial center, search/GPS, CTA disabled until a point is ready |
| 17 | Zoomed map, location label, enabled orange pin confirmation | Confirm pickup pin, then existing address details form so an actual usable address is saved |
| 18 | Home with colored address/search header, categories, offers, bottom nav | Existing LaundryMoe home; account and saved pickup address available |

## Structure and interactions

- `Onboarding`: splash → area → welcome; click-driven after a 650 ms splash. Skip ends the intro and opens home. Area can be changed from welcome.
- `PhoneOnboarding`: phone → method sheet → code sheet → name/consent → registered callback. Existing phone goes straight to completion after correct code.
- `Auth`: phone flow is the default; existing password/recovery flows are an explicit secondary entry.
- `AccountSetup`: map → address details → home, with optional skip. Reuses `LocationPicker`, `MapPicker`, `AddressForm` rather than duplicate mapping logic.
- Errors retain input; sheet close returns to phone. Terms sheet restores create-account view. OTP paste accepts six digits; no artificial keyboard is rendered.
- OTP is explicitly browser-only simulation; no real SMS, call, or social sign-in is claimed. Existing auth policy continues to store `phoneVerified: false`.

## Adapted design tokens

The source consists of raster app screenshots, so its internal computed CSS is unavailable. These are implementation tokens inferred from the visible hierarchy, not measured native CSS:

- Brand `#d92d20`, brand-dark `#b42318`, white `#fff`, warm illustration background `#fff0e6`, ink `#242424`, secondary `#707070`, separators `#ececec`.
- Existing local Inter variable font; screen title 22px/1.3 at 700, body 14px/1.5, input/CTA 16px, welcome title 34px/1.1 at 800.
- Single phone-like column, existing shell max-width 520px. 16px outer inset; circular 40px back button; 52px pill CTA; 56px field; 12px field radius.
- Welcome hero ~48% of available screen height, curved white lower edge, title overlapping hero edge; no unrelated desktop split layout.
- Method/code sheets use existing focus trap, backdrop, drag-dismiss and ~280ms enter/exit transitions. Reduced-motion preferences retained.
- Bottom actions remain reachable using flex layouts; long content scrolls on small/landscape viewports. System keyboard remains browser-managed.

## Assets

- Production artwork: existing `src/assets/onboarding/pickup.webp`, `src/assets/art/hero.webp`, local logo and local Inter font.
- All 18 reference screenshots downloaded from highest-resolution URLs into documentation, not embedded as product UI.
- Native iOS status bars, keyboards, screenshot privacy redactions, Mobbin watermarks and third-party brand assets are not interface components.

## Responsive QA targets

390×844, 320×640, 768×1024, 1440×900 and landscape 844×390. Preserve a centered 520px customer shell on desktop and tablet. Check all actionable states, returning-user sign-in, skip/re-entry, OTP error/resend, consent, location search and saved address.

## Verification sheet polish (user-provided close-ups)

- Dedicated `Sheet` verification variant: 24px top corners, slim handle, 40px outlined close button above a left-aligned 18px heading. Default sheets keep their existing layout.
- Method sheet: 20px side insets, 52px radio rows, divider only between options, message/device line icons, red selected radio, 50px pill CTA, clear disabled/pending states.
- Code sheet: one 48px field with six spaced digits, subtle brand border/focus treatment, inline verification spinner, compact resend and demo helper beneath it.
- Complete codes verify automatically; incomplete input does not submit. Incorrect code retains input and displays inline error. The demo helper remains explicitly labeled.
- Visual viewport resize/scroll lifts verification sheets above the device keyboard. The numeric keyboard remains native to the browser.
