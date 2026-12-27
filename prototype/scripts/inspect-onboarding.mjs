import { readFile, writeFile, mkdir } from 'node:fs/promises'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')

const folder = 'docs/design-references/talabat-onboarding'
await mkdir(folder, { recursive: true })
if (!process.argv[2]) throw new Error('Usage: node scripts/inspect-onboarding.mjs <downloaded-Mobbin-flow.html>')
const html = await readFile(process.argv[2], 'utf8')
const tags = [...html.matchAll(/<img\b[^>]*>/g)].map(match => match[0]).filter(tag => /Screen \d+ of 18/.test(tag))
const screens = tags.map(tag => {
  const number = Number(tag.match(/Screen (\d+) of 18/)[1])
  const srcset = tag.match(/srcSet="([^"]+)"/i)?.[1]?.replaceAll('&amp;', '&')
  const src = srcset?.split(',').find(item => item.trim().endsWith('1920w'))?.trim().replace(/ 1920w$/, '')
  return { number, src }
}).filter(screen => screen.src)
const unique = [...new Map(screens.map(screen => [screen.number, screen])).values()].sort((a, b) => a.number - b.number)
if (unique.length !== 18) throw new Error(`Expected 18 screens, got ${unique.length}`)
for (let start = 0; start < unique.length; start += 4) await Promise.all(unique.slice(start, start + 4).map(async screen => {
  const response = await fetch(screen.src)
  if (!response.ok) throw new Error(`Screen ${screen.number}: ${response.status}`)
  screen.file = `screen-${String(screen.number).padStart(2, '0')}.webp`
  await writeFile(`${folder}/${screen.file}`, Buffer.from(await response.arrayBuffer()))
}))
await writeFile(`${folder}/manifest.json`, JSON.stringify(unique, null, 2))
await writeFile(`${folder}/contact-sheet.html`, `<html><style>body{margin:0;background:#ececec;font:18px sans-serif}.grid{display:grid;grid-template-columns:repeat(6,240px);gap:16px;padding:16px}figure{margin:0}img{width:240px;display:block}figcaption{padding:8px;font-weight:bold}</style><div class="grid">${unique.map(screen => `<figure><figcaption>Screen ${screen.number}</figcaption><img src="${screen.file}"></figure>`).join('')}</div></html>`)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined, headless: true })
const page = await browser.newPage({ viewport: { width: 1552, height: 1800 } })
await page.goto(`file://${process.cwd()}/${folder}/contact-sheet.html`)
await page.screenshot({ path: `${folder}/contact-sheet.png`, fullPage: true })
await browser.close()
console.log(`Downloaded and rendered ${unique.length} screens in ${folder}`)
