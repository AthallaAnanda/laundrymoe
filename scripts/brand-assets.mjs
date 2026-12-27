import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// Sync approved artwork; originals stay in the organization's logo directory.
const source = new URL('../../logo/', import.meta.url)
const root = new URL('../', import.meta.url)
const destination = new URL('packages/ui/src/assets/brand/', root)
mkdirSync(destination, { recursive: true })
const horizontal = readFileSync(new URL('Laundrymoe_Logo_Utama.svg', source), 'utf8')
const symbol = readFileSync(new URL('Laundrymoe_Icon_Default.svg', source), 'utf8')
const dark = readFileSync(new URL('Laundrymoe_Icon_Dark.svg', source), 'utf8')
// Only invert the wordmark and its counters; preserve every mascot color.
const inverse = (svg) => svg.replace(/<path\b[^>]*\/>/g, (path) => {
  const x = Number(path.match(/transform="translate\(([-\d.]+)/)?.[1])
  return x >= 350 ? path.replace(/fill="#(242424|FFFFFF)"/g, (_, color) => `fill="#${color === '242424' ? 'FFFFFF' : '242424'}"`) : path
})
writeFileSync(new URL('logo-horizontal.svg', destination), horizontal)
writeFileSync(new URL('logo-horizontal-inverse.svg', destination), inverse(horizontal))
writeFileSync(new URL('symbol-inverse.svg', destination), dark)
for (const variant of ['Default', 'Dark', 'Tinted']) {
  copyFileSync(new URL(`Laundrymoe_Icon_${variant}.svg`, source), new URL(`icon-${variant.toLowerCase()}.svg`, destination))
}
writeFileSync(new URL('packages/ui/src/assets/icon.svg', root), symbol)
writeFileSync(new URL('packages/ui/src/assets/logo.svg', root), horizontal)
for (const app of ['landing', 'customer', 'staff']) {
  writeFileSync(new URL(`apps/${app}/public/logo.svg`, root), horizontal)
  writeFileSync(new URL(`apps/${app}/public/icon.svg`, root), symbol)
}
console.log(`Brand: horizontal logo, symbol and app icon synced from ${fileURLToPath(source)}.`)
