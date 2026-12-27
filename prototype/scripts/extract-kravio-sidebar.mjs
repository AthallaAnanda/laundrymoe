import { writeFile } from 'node:fs/promises'
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright')
const research = 'docs/research/kravio-dashboard.vercel.app'
const shots = 'docs/design-references/kravio-dashboard.vercel.app'
const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined, headless: true, args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const props = ['display','position','top','left','zIndex','width','height','padding','margin','gap','fontFamily','fontSize','fontWeight','lineHeight','color','backgroundColor','border','borderRadius','boxShadow','overflow','opacity','transform','scale','rotate','transition','gridTemplateRows','visibility','pointerEvents','backdropFilter']
async function capture(name) {
  const data = await page.evaluate(props => {
    const styles = element => Object.fromEntries(props.map(property => [property, getComputedStyle(element)[property]]))
    const walk = (element, depth = 0) => ({ tag: element.tagName, classes: element.className, text: element.children.length ? undefined : element.textContent, attrs: Object.fromEntries([...element.attributes].filter(a => a.name.startsWith('aria-') || ['inert','tabindex'].includes(a.name)).map(a => [a.name,a.value])), styles: styles(element), children: depth < 5 ? [...element.children].map(child => walk(child, depth + 1)) : [] })
    return { viewport: { width: innerWidth, height: innerHeight }, scrollY, easeOutExpo: getComputedStyle(document.documentElement).getPropertyValue('--ease-out-expo'), bodyClass: document.body.className, sidebars: [...document.querySelectorAll('aside')].map(element => ({ tree: walk(element), ancestors: [element.parentElement, element.parentElement.parentElement].map(e => ({ tag: e.tagName, classes: e.className, styles: styles(e) })), html: element.outerHTML })), navigationStates: [...document.querySelectorAll('aside:first-of-type button')].filter(e => ['Clients','Tickets','Agents & Teams','All / My Queue'].includes(e.textContent)).slice(0,4).map(e => ({ button: walk(e), panel: e.nextElementSibling ? { classes: e.nextElementSibling.className, styles: styles(e.nextElementSibling) } : null })), overlayBackdrop: [...document.querySelectorAll('[role="dialog"][aria-label="Navigation"]')].map(e => styles(e.previousElementSibling)), openButton: [...document.querySelectorAll('button')].find(e => e.getAttribute('aria-label') === 'Open sidebar')?.outerHTML }
  }, props)
  await writeFile(`${research}/${name}.json`, JSON.stringify(data, null, 2))
  await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true })
  console.log(name, data.sidebars.map(sidebar => ({ width: sidebar.ancestors[0].styles.width, transition: sidebar.ancestors[0].styles.transition, opacity: sidebar.tree.styles.opacity })), data.easeOutExpo)
}
try {
  await page.goto('https://kravio-dashboard.vercel.app/', { waitUntil: 'networkidle' })
  await capture('expanded-1440')
  await page.mouse.wheel(0, 550)
  await page.waitForTimeout(400)
  await capture('scrolled-1440')
  await page.mouse.wheel(0, -1000)
  await page.getByRole('button', { name: 'Clients', exact: true }).hover()
  await page.waitForTimeout(250)
  await capture('nav-hover-1440')
  await page.getByRole('button', { name: 'All / My Queue', exact: true }).hover()
  await page.waitForTimeout(250)
  await capture('submenu-hover-1440')
  await page.getByRole('button', { name: 'Agents & Teams', exact: true }).click()
  await page.waitForTimeout(400)
  await capture('groups-expanded-1440')
  await page.getByRole('button', { name: 'Tickets', exact: true }).click()
  await page.waitForTimeout(400)
  await capture('group-closed-1440')
  await page.getByRole('button', { name: 'Collapse sidebar', exact: true }).click()
  await page.waitForTimeout(400)
  await capture('collapsed-1440')
  await page.getByRole('button', { name: 'Open sidebar', exact: true }).click()
  await page.waitForTimeout(400)
  await capture('reopened-1440')
  for (const width of [1024, 1023, 768, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.waitForTimeout(400)
    await capture(`initial-${width}`)
    if (width < 1024) {
      await page.getByRole('button', { name: 'Open sidebar', exact: true }).click()
      await page.waitForTimeout(400)
      await capture(`overlay-${width}`)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(400)
    }
  }
  const bundles = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel="stylesheet"]')].map(el => el.src || el.href))
  for (const [index, url] of bundles.entries()) {
    const response = await page.request.get(url)
    await writeFile(`${research}/source-${index}.${url.endsWith('.css') ? 'css' : 'js'}`, await response.body())
  }
  console.log('Sidebar state extraction complete; source bundles:', bundles)
} finally { await browser.close() }
