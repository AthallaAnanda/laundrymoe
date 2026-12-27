import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const landing = readFileSync('dist/landing/index.html', 'utf8')
const [, redirect] = landing.match(/<script>([\s\S]*?)<\/script>/)

test('landing loads local Wilun animation scripts, with separate installable customer and staff PWAs', () => {
  const scripts = [...landing.matchAll(/<script([^>]+\bsrc="([^"]+)")[^>]*>/g)]
  const vendor = scripts.filter(([, attributes]) => !attributes.includes('type="module"'))
  assert.equal(vendor.length, 6)
  for (const [, attributes, url] of vendor) {
    assert.match(attributes, /\bdefer\b/)
    assert.match(url, /^\/wilun\/scripts\/vendor\//)
    assert.ok(readFileSync(`dist/landing${url}`).length > 0)
  }
  assert.doesNotMatch(landing, /data-turnstile|review\.js|<form\b/)
  assert.match(landing, /<a[^>]+href="\/app\/"/)
  assert.match(readFileSync('dist/customer/index.html', 'utf8'), /id="root"/)
  assert.match(readFileSync('dist/staff/index.html', 'utf8'), /id="root"/)
  assert.equal(JSON.parse(readFileSync('dist/customer/manifest.webmanifest', 'utf8')).start_url, '/')
  assert.equal(JSON.parse(readFileSync('dist/staff/manifest.webmanifest', 'utf8')).name, 'LaundryMoe Staf')
})

test('smooth scrolling loads on the landing page only', () => {
  const [, entry] = landing.match(/<script[^>]+type="module"[^>]+src="(\/assets\/index-[^"]+\.js)"/)
  assert.ok(readFileSync(`dist/landing${entry}`).length > 0)
  assert.ok(!readFileSync('dist/customer/index.html', 'utf8').includes(entry))
})

test('Tarif lists unit prices without sending customers to the prototype', () => {
  const [, section] = landing.match(/<section id="pricing"[^>]*>([\s\S]*?)<\/section>/)
  assert.equal([...section.matchAll(/class="pricing_plan\b/g)].length, 3)
  for (const price of ['Rp10.000', 'Rp6.000', 'Rp45.000']) assert.ok(section.includes(price))
  assert.equal([...section.matchAll(/Minimum 3 kg\./g)].length, 2)
  assert.match(section, /dan layanan lainnya/)
  assert.doesNotMatch(section, /demo|href="\/app\/"/i)
})

test('FAQ keeps three native disclosures under the existing section anchor', () => {
  const [, section] = landing.match(/<section id="testimonials"[^>]*>([\s\S]*?)<\/section>/)
  assert.equal([...section.matchAll(/<details name="landing-faq"/g)].length, 3)
  assert.equal([...section.matchAll(/<details name="landing-faq" open>/g)].length, 1)
  assert.deepEqual([...section.matchAll(/<summary>(.*?)<\/summary>/g)].map(([, question]) => question), [
    'Apakah saya bisa memesan sekarang?',
    'Kapan total tagihan diketahui?',
    'Di mana area penjemputannya?',
  ])
})

test('FAQ follows scroll progress, but not under reduced motion or after manual selection', () => {
  const [, driver] = [...landing.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)
  const items = [{ open: true }, { open: false }, { open: false }]
  const events = {}
  const reduced = { matches: false, addEventListener() {} }
  const desktop = { matches: true, addEventListener() {} }
  let top = 0
  const section = {
    querySelector: () => ({ offsetHeight: 400 }),
    querySelectorAll: () => items,
    offsetHeight: 700,
    getBoundingClientRect: () => ({ top, bottom: top + 700 }),
    addEventListener: (event, listener) => { events[event] = listener },
  }
  runInNewContext(driver, {
    document: { querySelector: () => section },
    matchMedia: (query) => query.includes('prefers-reduced-motion') ? reduced : desktop,
    CSS: { supports: () => true },
    innerHeight: 800,
    requestAnimationFrame: (update) => update(),
    addEventListener: (event, listener) => { events[event] = listener },
  })
  const at = (position, expected) => {
    top = position
    events.scroll()
    assert.equal(items.findIndex((item) => item.open), expected)
  }
  at(0, 0)
  at(-120, 1)
  at(-225, 2)
  reduced.matches = true
  at(0, 2)
  reduced.matches = false
  at(-120, 1)
  events.click({ target: { closest: () => true } })
  at(-225, 1)
})

test('only older demo entry links are forwarded, preserving the query and hash', () => {
  for (const [suffix, expected] of [
    ['', undefined],
    ['?utm_source=qr#faq', undefined],
    ['#layanan', undefined],
    ['#admin/details', '/app/#admin/details'],
    ['#customer', '/app/#customer'],
    ['?workspaceOrder=LM-12&container=AB#admin', '/app/?workspaceOrder=LM-12&container=AB#admin'],
    ['?paymentOrder=LM-12', '/app/?paymentOrder=LM-12'],
  ]) {
    const { hash, search } = new URL(`https://laundrymoe.test/${suffix}`)
    let result
    const location = { hash, search, replace: (url) => { result = url } }
    let onHashChange
    runInNewContext(redirect, {
      URLSearchParams,
      location,
      addEventListener: (event, listener) => {
        assert.equal(event, 'hashchange')
        onHashChange = listener
      },
    })
    assert.equal(result, expected, suffix)
    if (!suffix) {
      location.hash = '#owner'
      onHashChange()
      assert.equal(result, '/app/#owner')
    }
  }
})
