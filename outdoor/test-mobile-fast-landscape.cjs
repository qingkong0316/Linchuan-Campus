const fs = require('node:fs')
const path = require('node:path')
const http = require('node:http')
const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

const DOCS = path.resolve(__dirname, '../docs')
const ART_DIR = 'C:/Users/18522/.gemini/antigravity/brain/8de31fe1-d620-4f67-aaf0-e8b711ced8bc'
const DO_SHOTS = process.argv.includes('--shots')

const MIME = {
 '.html': 'text/html; charset=utf-8',
 '.js': 'application/javascript; charset=utf-8',
 '.css': 'text/css; charset=utf-8',
 '.json': 'application/json; charset=utf-8',
 '.bin': 'application/octet-stream',
 '.webp': 'image/webp',
 '.mp3': 'audio/mpeg',
 '.jpg': 'image/jpeg',
 '.png': 'image/png',
}

function startServer() {
 return new Promise(resolve => {
  const srv = http.createServer((req, res) => {
   const p = decodeURIComponent((req.url || '/').split('?')[0])
   if (p === '/favicon.ico') { res.writeHead(204); res.end(); return }
   const rel = p === '/' ? 'index.html' : p.replace(/^\/+/, '')
   const fp = path.join(DOCS, rel)
   if (!fp.startsWith(DOCS) || !fs.existsSync(fp)) { res.writeHead(404); res.end('not found'); return }
   res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' })
   fs.createReadStream(fp).pipe(res)
  })
  srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}/` }))
 })
}

function boxOverlap(a, b) {
 const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left)
 const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
 return ox > 2 && oy > 2 ? { ox: Math.round(ox), oy: Math.round(oy) } : null
}

async function checkHud(page, label, checkMini = true) {
 return page.evaluate(({ checkMini, label }) => {
  const sels = ['#ui header.panel', '#ui #mode', '#ui #tools', '#schedule', '#stick', '#mSprint', '#mJump', '#mView', '#mRide', '#mSoar', '#mLaugh', '#mInteract']
  if (checkMini) sels.push('#mini')
  const vis = sels.map(s => {
   const el = document.querySelector(s)
   if (!el) return null
   const st = getComputedStyle(el)
   if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.1) return null
   const r = el.getBoundingClientRect()
   if (r.width < 2 || r.height < 2) return null
   return { s, left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height }
  }).filter(Boolean)
  const ov = []
  for (let i = 0; i < vis.length; i++) {
   for (let j = i + 1; j < vis.length; j++) {
    const a = vis[i], b = vis[j]
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left)
    const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)
    if (ox > 2 && oy > 2) ov.push(`${a.s} x ${b.s} (${Math.round(ox)}x${Math.round(oy)})`)
   }
  }
  return { label, sim: document.body.classList.contains('sim-landscape'), visCount: vis.length, ov, miniVis: vis.some(x => x.s === '#mini'), boxes: vis.map(x => `${x.s}[${Math.round(x.left)},${Math.round(x.top)},${Math.round(x.w)}x${Math.round(x.h)}]`) }
 }, { checkMini, label })
}

async function openHubAndCheck(page, label) {
 await page.click('#hubBtn')
 await page.waitForSelector('#lcHubModal.open', { timeout: 5000 })
 await page.waitForTimeout(180)
 const fit = await page.evaluate(() => {
  const sh = document.querySelector('#lcHubModal .lch-shell')
  const r = sh.getBoundingClientRect()
  return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), W: innerWidth, H: innerHeight, ok: r.left >= -2 && r.top >= -2 && r.right <= innerWidth + 2 && r.bottom <= innerHeight + 2 }
 })
 assert(fit.ok, `${label} hub clipped: ${JSON.stringify(fit)}`)
 return fit
}

async function run() {
 const { srv, url } = await startServer()
 const browser = await chromium.launch({
  channel: 'chrome', headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl']
 })
 try {
  // 1. Verify docs/index.html is ultra-slim split build (< 30 KB)
  const htmlSize = fs.statSync(path.join(DOCS, 'index.html')).size
  assert(htmlSize < 30 * 1024, `docs/index.html too large: ${htmlSize}B`)
  console.log(`[PASS] docs/index.html slim shell: ${(htmlSize / 1024).toFixed(1)} KB`)

  // 2. Native landscapes: 667x375, 844x390, 932x430
  for (const [w, h, tag] of [[667, 375, 'se'], [844, 390, '14'], [932, 430, 'promax']]) {
   const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true })
   const page = await ctx.newPage()
   const errors = []
   page.on('pageerror', e => errors.push(e.message))
   await page.route('https://cdn.jsdelivr.net/**', r => r.abort()) // force instant fallback to local ./campus.bin
   const t0 = Date.now()
   await page.goto(url, { waitUntil: 'domcontentloaded' })
   const loadVisible = await page.isVisible('#load')
   const tLoad = Date.now() - t0
   await page.waitForSelector('#load', { state: 'detached', timeout: 25000 })
   const tReady = Date.now() - t0
   assert(loadVisible, `${tag}: #load should appear immediately`)
   await page.click('#walk'); await page.waitForTimeout(200); await page.click('#depart'); await page.waitForTimeout(600)
   const hud = await checkHud(page, `${w}x${h}`, true)
   assert.equal(hud.ov.length, 0, `${tag} HUD overlaps: ${hud.ov.join('; ')} | ${hud.boxes.join(' ')}`)
   console.log(`[PASS] ${w}x${h} walk: loadUI=${tLoad}ms ready=${tReady}ms mini=${hud.miniVis} ov=0`)
   if (DO_SHOTS && tag === '14') await page.screenshot({ path: path.join(ART_DIR, 'shot-v5-land-walk.png') })
   if (tag === '14') {
    const hubFit = await openHubAndCheck(page, tag)
    if (DO_SHOTS) await page.screenshot({ path: path.join(ART_DIR, 'shot-v5-land-hub.png') })
    await page.click('#lcHubModal [data-game="basketball-n"][data-action="play"], #lcHubModal .lch-card button:has-text("直达开玩")')
    await page.waitForTimeout(550)
    const gFit = await page.evaluate(() => {
     const hEl = document.getElementById('lcGameHud'), dEl = document.getElementById('lcGameDock')
     const hr = hEl?.getBoundingClientRect(), dr = dEl?.getBoundingClientRect()
     return { hOk: hr && hr.width > 120 && hr.left >= 0 && hr.right <= innerWidth, dOk: dr && dr.width > 120 && dr.bottom <= innerHeight, hr, dr }
    })
    assert(gFit.hOk && gFit.dOk, `14 bball HUD invalid: ${JSON.stringify(gFit)}`)
    if (DO_SHOTS) await page.screenshot({ path: path.join(ART_DIR, 'shot-v5-land-bball.png') })
    console.log(`[PASS] 844x390 hub=${JSON.stringify(hubFit)} + bball split HUD ok`)
   }
   assert.equal(errors.length, 0, `${tag} errors: ${errors.join('; ')}`)
   await ctx.close()
  }

  // 3. Portrait 390x844 auto-entering forced landscape (sim-landscape)
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('https://cdn.jsdelivr.net/**', r => r.abort())
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.waitForSelector('#load', { state: 'detached', timeout: 25000 })
  await page.waitForTimeout(300)
  const autoSim = await page.evaluate(() => document.body.classList.contains('sim-landscape'))
  assert(autoSim, 'Portrait phone must auto-enable sim-landscape on first open')
  await page.click('#walk'); await page.waitForTimeout(200); await page.click('#depart'); await page.waitForTimeout(600)
  const simHud = await checkHud(page, 'sim-390x844', true)
  assert.equal(simHud.ov.length, 0, `sim-landscape overlaps: ${simHud.ov.join('; ')} | ${simHud.boxes.join(' ')}`)
  if (DO_SHOTS) await page.screenshot({ path: path.join(ART_DIR, 'shot-v5-simland-390.png') })
  const simHub = await openHubAndCheck(page, 'sim-390x844')
  // Launch Quiz inside sim-landscape to verify 90deg modal rotation
  await page.evaluate(() => {
   const btn = [...document.querySelectorAll('#lcHubModal .lch-card')].find(c => c.textContent.includes('学霸问答'))?.querySelector('button.lch-btn-primary, button:last-child')
   btn?.click()
  })
  await page.waitForSelector('#lcQuizModal:not([hidden])', { timeout: 5000 })
  await page.waitForTimeout(250)
  const qFit = await page.evaluate(() => {
   const r = document.querySelector('#lcQuizModal .qz-card').getBoundingClientRect()
   return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), ok: r.left >= -2 && r.top >= -2 && r.right <= innerWidth + 2 && r.bottom <= innerHeight + 2 }
  })
  assert(qFit.ok, `sim-landscape quiz clipped: ${JSON.stringify(qFit)}`)
  if (DO_SHOTS) await page.screenshot({ path: path.join(ART_DIR, 'shot-v5-simland-quiz.png') })
  // Toggle back to portrait via #rotate (via toolsMoreMenu if collapsed)
  await page.click('#lcQuizModal .qz-close')
  await page.evaluate(() => document.getElementById('rotate')?.click())
  await page.waitForTimeout(250)
  const backPortrait = await page.evaluate(() => !document.body.classList.contains('sim-landscape'))
  assert(backPortrait, 'Clicking #rotate should switch back to portrait')
  assert.equal(errors.length, 0, `sim-landscape errors: ${errors.join('; ')}`)
  console.log(`[PASS] sim-landscape 390x844 auto=true ov=0 hub=${JSON.stringify(simHub)} quiz=${JSON.stringify(qFit)} togglePortrait=true`)
  await ctx.close()

  console.log('\nALL MOBILE FAST-LOAD & LANDSCAPE TESTS PASSED!')
 } finally {
  await browser.close()
  srv.close()
 }
}
run().catch(e => { console.error(e); process.exit(1) })
