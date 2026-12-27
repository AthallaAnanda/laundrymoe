import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { spawnSync } from 'node:child_process'

// Optional, deterministic regeneration; the checked-in PNG files keep the
// regular production build independent of an SVG renderer installation.
if (process.argv.includes('--generate-icons')) {
  for (const [size, name] of [[192, 'pwa-192.png'], [512, 'pwa-512.png'], [180, 'apple-touch-icon.png']]) {
    const rendered = spawnSync('magick', [
      '-background', '#E60023', '-density', '768', 'public/icon.svg',
      '-resize', `${size}x${size}`, '-alpha', 'remove', '-alpha', 'off',
      '-strip', '-define', 'png:exclude-chunk=date,time', `PNG24:public/${name}`,
    ], { stdio: 'inherit' })
    if (rendered.error || rendered.status !== 0) throw new Error('Icon generation requires ImageMagick with SVG support.')
  }
  console.log('PWA: regenerated 192, 512 and Apple Touch icons from the brand SVG.')
  process.exit(0)
}

const walk = (directory) => readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
  const file = `${directory}/${entry.name}`
  return entry.isDirectory() ? walk(file) : [file]
}).sort()
const assets = ['dist/assets', 'dist/wilun'].flatMap(walk).map((file) => '/' + file.slice('dist/'.length))
const shell = ['/', '/app/', '/logo.svg', '/icon.svg', '/pwa-192.png', '/pwa-512.png', '/apple-touch-icon.png', '/manifest.webmanifest', ...assets]
const revision = createHash('sha256')
for (const url of shell) {
  revision.update(url)
  revision.update(readFileSync(`dist${url}${url.endsWith('/') ? 'index.html' : ''}`))
}
const cacheName = `laundrymoe-shell-v3-redesign-${revision.digest('hex').slice(0, 12)}`
const source = readFileSync('public/sw.js', 'utf8')
if (!/^const SHELL = .*;$/m.test(source)) throw new Error('Missing service worker app shell marker.')
const sw = source
  .replace(/^const CACHE = .*;$/m, `const CACHE = ${JSON.stringify(cacheName)};`)
  .replace(/^const SHELL = .*;$/m, `const SHELL = ${JSON.stringify(shell)};`)
writeFileSync('dist/sw.js', sw)
console.log(`PWA: ${shell.length} app shell assets prepared for offline use (${cacheName}).`)
