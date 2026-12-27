# ArtIcon specification

Target: `src/components/ArtIcon.tsx`; existing `src/illustrations.tsx` exports remain compatible wrappers. Static generated transparent artwork. Assets and exact generation prompts are documented in `ASSET_PROMPTS.md`.

Typed static imports for washer/folded/iron/bed/jacket/sneaker/truck/track/sparkle/gift/grid/clock/pin/hero/courier/empty; no placeholder or missing-asset fallback. Service images are384×384 WebP; supporting illustrations768×768; all preserve alpha. Vite hashes imports and the PWA build precaches them. Combined delivery size507,040 bytes (about0.5MB).

Props: `name: ArtName`, `className?: string`, `alt?: string`. Default empty alt/aria-hidden, non-draggable and async decode. `.art-icon` uses object-fit:contain. Consumers set responsive dimensions; service tiles commonly64px with48px art, controls40–44px, scenes128–320px. No baked-in text, tile or border. ServiceArt keeps `id/className/art` props and uses the same typed artwork through the service-ID mapping.
