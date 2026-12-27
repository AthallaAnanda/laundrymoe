import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'

const pwaApps = [
  { name: 'customer', prefix: 'laundrymoe-customer-shell', bg: '#E60023' },
  { name: 'staff', prefix: 'laundrymoe-staff-shell', bg: '#243247' },
]

if (process.argv.includes('--generate-icons')) {
  for (const app of pwaApps) {
    for (const [size, file] of [[192, 'pwa-192.png'], [512, 'pwa-512.png'], [180, 'apple-touch-icon.png']]) {
      const rendered = spawnSync('magick', [
        '-background', app.bg, '-density', '768', `apps/${app.name}/public/icon.svg`,
        '-resize', `${size}x${size}`, '-alpha', 'remove', '-alpha', 'off',
        '-strip', '-define', 'png:exclude-chunk=date,time', `PNG24:apps/${app.name}/public/${file}`,
      ], { stdio: 'inherit' })
      if (rendered.error || rendered.status !== 0) {
        throw new Error('Icon generation requires ImageMagick with SVG support.')
      }
    }
  }
  console.log('PWA: regenerated 192, 512 and Apple Touch icons for customer and staff apps.')
  process.exit(0)
}

const walk = (directory) => {
  if (!existsSync(directory)) return []
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = `${directory}/${entry.name}`
    return entry.isDirectory() ? walk(file) : [file]
  }).sort()
}

for (const app of pwaApps) {
  const distDir = `dist/${app.name}`
  if (!existsSync(distDir)) continue
  const assets = walk(`${distDir}/assets`).map((file) => '/' + file.slice(`${distDir}/`.length))
  const shell = ['/', '/logo.svg', '/icon.svg', '/pwa-192.png', '/pwa-512.png', '/apple-touch-icon.png', '/manifest.webmanifest', ...assets]
  const revision = createHash('sha256')
  for (const url of shell) {
    revision.update(url)
    revision.update(readFileSync(`${distDir}${url}${url.endsWith('/') ? 'index.html' : ''}`))
  }
  const cacheName = `${app.prefix}-${revision.digest('hex').slice(0, 12)}`
  const source = readFileSync(`apps/${app.name}/public/sw.js`, 'utf8')
  if (!/^const SHELL = .*;$/m.test(source)) throw new Error(`Missing service worker app shell marker in apps/${app.name}/public/sw.js.`)
  const sw = source
    .replace(/^const CACHE = .*;$/m, `const CACHE = ${JSON.stringify(cacheName)};`)
    .replace(/^const SHELL = .*;$/m, `const SHELL = ${JSON.stringify(shell)};`)
  writeFileSync(`${distDir}/sw.js`, sw)
  console.log(`PWA (${app.name}): ${shell.length} app shell assets prepared for offline use (${cacheName}).`)
}
