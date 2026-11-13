import { mkdir, writeFile } from 'node:fs/promises'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const root = 'docs/research/gr8r-taskmanagement.vercel.app'
const shots = 'docs/design-references/gr8r-taskmanagement.vercel.app'
await Promise.all([mkdir(root, { recursive: true }), mkdir(shots, { recursive: true })])
const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const props = ['fontFamily','fontSize','fontWeight','lineHeight','letterSpacing','color','backgroundColor','padding','margin','width','height','display','flexDirection','gridTemplateColumns','gap','borderRadius','border','boxShadow','overflow','overflowX','overflowY','position','transform','transition','animation']
const extract = async label => {
  const data = await page.evaluate(props => {
    const selectors = ['.shell','.side','.topbar','.content','.page','.panel','.tabs','.toolbar','.board','.kcol','.kcard','.drawer','.bottomnav']
    return { viewport: { width: innerWidth, height: innerHeight }, text: document.body.innerText, components: selectors.map(selector => ({ selector, elements: [...document.querySelectorAll(selector)].slice(0, 3).map(el => ({ tag: el.tagName, classes: el.className, styles: Object.fromEntries(props.map(p => [p, getComputedStyle(el)[p]])), html: el.outerHTML })) })), assets: { images: [...document.images].map(el => ({ src: el.src, alt: el.alt })), fonts: [...document.querySelectorAll('link[data-font]')].map(el => el.href), svg: [...document.querySelectorAll('svg')].map(el => el.outerHTML) } }
  }, props)
  await writeFile(`${root}/${label}.json`, JSON.stringify(data, null, 2))
  await page.screenshot({ path: `${shots}/${label}.png`, fullPage: true })
}
try {
  await page.goto('https://gr8r-taskmanagement.vercel.app/', { waitUntil: 'networkidle' })
  await extract('home-1440')
  await page.locator('.content').evaluate(el => el.scrollTop = el.scrollHeight)
  await extract('home-scrolled-1440')
  await page.locator('[data-r=project][data-id=p1][data-tab=board]').first().click()
  await extract('board-1440')
  await page.locator('.kcard').first().hover()
  await page.waitForTimeout(200)
  await extract('card-hover-1440')
  await page.locator('.kcard').first().click()
  await extract('detail-1440')
  await page.keyboard.press('Escape')
  for (const tab of ['list','table']) {
    await page.locator(`.tabs [data-tab=${tab}]`).click()
    await extract(`${tab}-1440`)
  }
  for (const width of [768,390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.locator('.tabs [data-tab=board]').click()
    await extract(`board-${width}`)
    await page.locator('.kcard').first().click()
    await extract(`detail-${width}`)
    await page.keyboard.press('Escape')
  }
  for (const [name, url] of [['deployed.css','https://gr8r-taskmanagement.vercel.app/assets/index-BAaun9PB.css'], ['deployed.js','https://gr8r-taskmanagement.vercel.app/assets/index-BhWzXQlV.js']]) {
    const response = await page.request.get(url)
    if (!response.ok()) throw new Error(`Extraction failed: ${response.status()} ${url}`)
    await writeFile(`${root}/${name}`, await response.body())
  }
  console.log('Reference: computed styles, DOM, source bundles, assets, and 11 screenshots extracted.')
} finally { await browser.close() }
