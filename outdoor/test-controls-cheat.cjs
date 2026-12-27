const { chromium } = require('playwright-core')
const { pathToFileURL } = require('url')
const assert = require('node:assert/strict')
const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')

const HTML_PATH = path.resolve(__dirname, '../build/outdoor/漫游临川一中.html')
const HTML_URL = pathToFileURL(HTML_PATH).href
const DO_SHOTS = process.argv.includes('--shots')

const SHOT_DIRS = [
 'C:/Users/18522/.gemini/antigravity/brain/df4f2d3c-3a14-4a1d-b019-2097135325d1',
 'C:/Users/18522/.gemini/antigravity/brain/8de31fe1-d620-4f67-aaf0-e8b711ced8bc',
]

function attachErrors(page, errors) {
 page.on('pageerror', e => { errors.push('pageerror: ' + e.message); console.error('[pageerror]', e.message) })
 page.on('console', m => {
  if (m.type() === 'error') { errors.push('console.error: ' + m.text()); console.error('[console.error]', m.text()) }
 })
}

async function addEyeHook(page) {
 await page.addInitScript(() => {
  const gl = WebGL2RenderingContext.prototype, loc = gl.getUniformLocation, set = gl.uniform3f
  const eyes = new WeakSet()
  gl.getUniformLocation = function (program, name) {
   const u = loc.call(this, program, name)
   if (u && name === 'cameraPosition') eyes.add(u)
   return u
  }
  gl.uniform3f = function (u, x, y, z) {
   if (eyes.has(u)) window.eye = [x, y, z]
   return set.call(this, u, x, y, z)
  }
  const ctx = CanvasRenderingContext2D.prototype, tr = ctx.translate, rot = ctx.rotate
  ctx.translate = function (x, y) {
   if (this.canvas.id === 'radar') window.center = [x / 2, y / 2]
   return tr.call(this, x, y)
  }
  ctx.rotate = function (a) {
   if (this.canvas.id === 'radar') window.angle = a
   return rot.call(this, a)
  }
 })
}

async function saveShot(page, filename) {
 await page.waitForTimeout(800)
 const buf = await page.screenshot({ type: 'png', timeout: 60000 })
 assert(buf.length > 15000, `${filename} too small (${buf.length} bytes)`)
 for (const dir of SHOT_DIRS) {
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, filename), buf)
 }
 console.log(`[shot] ${filename} (${(buf.length / 1024).toFixed(1)} KB)`)
}

async function openCampus(ctx, query = '', hooks = true) {
 const page = await ctx.newPage()
 const errors = []
 attachErrors(page, errors)
 if (hooks) await addEyeHook(page)
 await page.goto(HTML_URL + (query ? '?' + query : ''), { timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 await page.waitForTimeout(500)
 return { page, errors }
}

async function testDesktopControls(browser) {
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
 await ctx.setOffline(true)
 const { page, errors } = await openCampus(ctx)
 assert.equal(await page.textContent('#qualityBadge'), '中', 'Desktop defaults to medium quality')
 await page.click('#walk'); await page.click('#depart')
 await page.waitForFunction(() => document.pointerLockElement !== null, { timeout: 5000 })
 assert(await page.isVisible('#centerDot'), '#centerDot visible while walking')
 // Clutter walking keys (X/C/J/G) must be no-op
 await page.keyboard.press('KeyX')
 assert(!(await page.locator('#ride').evaluate(b => b.classList.contains('active'))), 'KeyX must not toggle bike')
 await page.keyboard.press('KeyC')
 assert(!(await page.locator('#front').evaluate(b => b.classList.contains('active'))), 'KeyC must not toggle front')
 await page.keyboard.press('KeyJ')
 await page.keyboard.press('KeyG')
 // WASD + Shift + Space + V
 const startPos = await page.evaluate(() => [...window.center])
 await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW')
 await page.waitForTimeout(700)
 await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft')
 const movedPos = await page.evaluate(() => [...window.center])
 assert(Math.hypot(movedPos[0] - startPos[0], movedPos[1] - startPos[1]) > 0.5, 'WASD+Shift moves player')
 const gY = await page.evaluate(() => window.eye[1])
 await page.keyboard.press('Space')
 await page.waitForFunction(y => window.eye[1] > y + 0.1, gY, { timeout: 5000 })
 await page.waitForFunction(() => !document.querySelector('#jump').classList.contains('active'), { timeout: 5000 })
 const viewBefore = await page.textContent('#viewMode')
 await page.keyboard.press('KeyV')
 assert.notEqual(await page.textContent('#viewMode'), viewBefore, 'KeyV toggles 1st/3rd person')
 await page.keyboard.press('KeyV')
 // Tab opens/closes #lcCheatPanel and releases pointer lock
 await page.keyboard.press('Tab')
 await page.waitForSelector('#lcCheatPanel:not([hidden])', { timeout: 4000 })
 assert(await page.evaluate(() => !document.pointerLockElement), 'Tab releases pointer lock')
 assert(await page.isHidden('#centerDot'), '#centerDot hidden when cheat panel open')
 if (DO_SHOTS) {
  await page.click('#lcCheatPanel [data-tab="perf"]')
  await page.click('#lcCheatPanel [data-cheat="fpsHud"]')
  await page.waitForSelector('#lcFpsHud:not([hidden])', { timeout: 4000 })
  await page.waitForTimeout(500)
  await page.click('#lcCheatPanel [data-tab="move"]')
  await saveShot(page, 'shot-r2-cheat.png')
 }
 await page.keyboard.press('Tab')
 await page.waitForSelector('#lcCheatPanel', { state: 'hidden', timeout: 4000 })
 await page.keyboard.press('Alt')
 await page.waitForFunction(() => !document.pointerLockElement)
 // KeyF triggers Alumni Board
 await page.click('#search'); await page.fill('#query', '毕业留言板'); await page.locator('#results button').first().click()
 await page.waitForSelector('#boardPrompt:not([hidden])', { timeout: 8000 })
 assert((await page.textContent('#boardPrompt')).includes('F'), 'boardPrompt shows F key')
 await page.keyboard.press('KeyF')
 await page.waitForSelector('#alumni[open]', { timeout: 5000 })
 await page.click('#alumni .close')
 // KeyF triggers Room 302 chalkboard
 await page.click('#search'); await page.click('#enterablePlaces')
 await page.locator('#results button').filter({ hasText: '九班' }).first().click()
 await page.waitForSelector('#ui.in-302', { timeout: 8000 })
 await page.keyboard.down('KeyW')
 await page.waitForFunction(() => {
  const el = document.getElementById('boardPrompt')
  return el && !el.hidden && el.textContent.includes('黑板寄语')
 }, { timeout: 10000 })
 await page.keyboard.up('KeyW')
 await page.keyboard.press('KeyF')
 await page.waitForSelector('#chalkDialog[open]', { timeout: 5000 })
 await page.click('#chalkCancel')
 assert.equal(errors.length, 0, 'Desktop controls errors: ' + errors.join('; '))
 await ctx.close()
 console.log('[PASS] Desktop controls, minimalist keys, Tab/CheatPanel, KeyF interact')
}

async function testMobileGenshinHud(browser) {
 const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  hasTouch: true,
  isMobile: true,
 })
 await ctx.setOffline(true)
 const { page, errors } = await openCampus(ctx)
 await page.evaluate(() => { try { localStorage.setItem('lc-orient', 'portrait') } catch {} })
 await page.reload({ waitUntil: 'domcontentloaded' })
 await page.waitForSelector('#load', { state: 'detached', timeout: 25000 })
 await page.waitForTimeout(300)
 assert.equal(await page.textContent('#qualityBadge'), '低', 'Mobile coarse touch defaults to low quality')
 await page.tap('#walk'); await page.tap('#depart')
 await page.waitForTimeout(700)
 assert(await page.isVisible('#stick'), 'Mobile joystick #stick visible')
 assert(await page.isVisible('#mSprint'), 'Mobile #mSprint visible')
 assert(await page.isVisible('#mobileActions'), 'Mobile #mobileActions visible')
 assert(await page.isVisible('#mJump'), 'Mobile #mJump visible')
 assert(await page.isVisible('#mView'), 'Mobile #mView visible')
 assert(await page.isHidden('#mInteract'), '#mInteract hidden away from hotspot')
 assert(await page.isHidden('#mFlyUp'), '#mFlyUp hidden when not flying')
 // Sprint toggle
 await page.tap('#mSprint')
 assert.equal(await page.getAttribute('#mSprint', 'aria-pressed'), 'true', '#mSprint toggles active')
 // 1-finger touch swipe rotates camera without accidental stepGoal
 const cdp = await ctx.newCDPSession(page)
 const beforeSwipe = await page.evaluate(() => ({ c: [...window.center], a: window.angle }))
 await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ id: 1, x: 240, y: 360 }] })
 await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ id: 1, x: 140, y: 360 }] })
 await page.waitForTimeout(120)
 await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
 await page.waitForTimeout(350)
 const afterSwipe = await page.evaluate(() => ({ c: [...window.center], a: window.angle }))
 assert(Math.abs(afterSwipe.a - beforeSwipe.a) > 0.05, '1-finger swipe rotates mobile camera')
 assert(Math.hypot(afterSwipe.c[0] - beforeSwipe.c[0], afterSwipe.c[1] - beforeSwipe.c[1]) < 0.25, 'Swipe does not trigger stepGoal')
 // Near Alumni Board hotspot -> #mInteract shown & clickable
 await page.tap('#search'); await page.fill('#query', '毕业留言板'); await page.locator('#results button').first().click()
 await page.waitForSelector('#mInteract:not([hidden])', { timeout: 8000 })
 const mIntText = await page.textContent('#mInteract')
 assert(mIntText.includes('毕业留言板'), '#mInteract shows hotspot label: ' + mIntText)
 // Check zero overlap between top bars (#tools, #schedule, #mini) and bottom HUD (#stick, #mSprint, #mobileActions)
 const noOverlap = await page.evaluate(() => {
  const names = ['#tools', '#schedule', '#stick', '#mSprint', '#mobileActions', '#mini', '#cheatBtn']
  const rects = names
   .map(s => ({ s, r: document.querySelector(s)?.getBoundingClientRect() }))
   .filter(x => x.r && x.r.width > 0 && x.r.height > 0)
  for (let i = 0; i < rects.length; i++) {
   for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j]
    if ((a.s === '#tools' && b.s === '#cheatBtn') || (b.s === '#tools' && a.s === '#cheatBtn')) continue
    const ox = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left)
    const oy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top)
    if (ox > 2 && oy > 2) return { overlap: true, a: a.s, b: b.s, ox: Math.round(ox), oy: Math.round(oy) }
   }
  }
  return { overlap: false }
 })
 assert(!noOverlap.overlap, 'Mobile HUD controls overlap: ' + JSON.stringify(noOverlap))
 if (DO_SHOTS) await saveShot(page, 'shot-r2-mobile.png')
 await page.tap('#mInteract')
 await page.waitForSelector('#alumni[open]', { timeout: 5000 })
 await page.click('#alumni .close')
 // Open Cheat Panel on mobile via #cheatBtn, enable fly -> #mFlyUp/#mFlyDown appear
 await page.tap('#cheatBtn')
 await page.waitForSelector('#lcCheatPanel:not([hidden])', { timeout: 4000 })
 await page.tap('#lcCheatPanel [data-cheat="fly"]')
 await page.tap('#lcCheatClose')
 await page.waitForSelector('#mFlyUp:not([hidden])', { timeout: 4000 })
 assert(await page.isVisible('#mFlyDown'), '#mFlyDown visible when flying on mobile')
 // Landscape check (844x390)
 await page.setViewportSize({ width: 844, height: 390 })
 await page.waitForTimeout(300)
 await page.tap('#cheatBtn')
 await page.waitForSelector('#lcCheatPanel:not([hidden])', { timeout: 4000 })
 const cpBox = await page.locator('#lcCheatPanel').boundingBox()
 assert(cpBox && cpBox.y >= 0 && cpBox.y + cpBox.height <= 392, 'Landscape cheat panel fits viewport')
 await page.tap('#lcCheatClose')
 assert.equal(errors.length, 0, 'Mobile HUD errors: ' + errors.join('; '))
 await ctx.close()
 console.log('[PASS] Mobile Genshin HUD, touch swipe, #mInteract, fly buttons & landscape')
}

async function testCheatPanelFeatures(browser) {
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
 await ctx.setOffline(true)
 const { page, errors } = await openCampus(ctx)
 await page.click('#walk'); await page.click('#depart')
 await page.waitForFunction(() => document.pointerLockElement !== null, { timeout: 5000 })
 // Open via Tab, enable FPS HUD first
 await page.keyboard.press('Tab')
 await page.waitForSelector('#lcCheatPanel:not([hidden])')
 await page.click('#lcCheatPanel [data-tab="perf"]')
 await page.click('#lcCheatPanel [data-cheat="fpsHud"]')
 await page.waitForSelector('#lcFpsHud:not([hidden])', { timeout: 4000 })
 await page.waitForFunction(() => {
  const txt = document.getElementById('lcFpsHud')?.textContent || ''
  return /\d+\s*FPS/.test(txt) && txt.includes('ms') && txt.includes('calls') && txt.includes('tris')
 }, { timeout: 5000 })
 // Move tab: fly, noclip, speedMul, jumpMul, lowGravity
 await page.click('#lcCheatPanel [data-tab="move"]')
 await page.click('#lcCheatPanel [data-cheat="fly"]')
 await page.click('#lcCheatPanel [data-cheat="noclip"]')
 await page.locator('#lcCheatSpeed').fill('3'); await page.locator('#lcCheatSpeed').dispatchEvent('input')
 await page.locator('#lcCheatJump').fill('2.5'); await page.locator('#lcCheatJump').dispatchEvent('input')
 await page.click('#lcCheatPanel [data-cheat="lowGravity"]')
 // Close panel and test Boy all-role flight: Space ascends, Ctrl descends
 await page.keyboard.press('Tab')
 await page.waitForSelector('#lcCheatPanel', { state: 'hidden' })
 const y0 = await page.evaluate(() => window.eye[1])
 await page.keyboard.down('Space'); await page.waitForTimeout(700); await page.keyboard.up('Space')
 const yUp = await page.evaluate(() => window.eye[1])
 assert(yUp > y0 + 1.5, `Boy fly Space ascends (${y0.toFixed(2)} -> ${yUp.toFixed(2)})`)
 await page.keyboard.down('ControlLeft'); await page.waitForTimeout(500); await page.keyboard.up('ControlLeft')
 const yDown = await page.evaluate(() => window.eye[1])
 assert(yDown < yUp - 0.5, `Boy fly Ctrl descends (${yUp.toFixed(2)} -> ${yDown.toFixed(2)})`)
 // Teleport tab: Track + Rooftop (auto-enables fly) + blink + custom XYZ + waypoints
 await page.keyboard.press('Alt')
 await page.waitForFunction(() => !document.pointerLockElement)
 await page.click('#cheatBtn')
 await page.waitForSelector('#lcCheatPanel:not([hidden])')
 await page.click('#lcCheatPanel [data-tab="move"]')
 await page.click('#lcCheatPanel [data-cheat="fly"]') // turn fly off to verify rooftop turns it on
 await page.click('#lcCheatPanel [data-tab="tp"]')
 await page.click('#lcCheatPanel [data-tp="田径场起点"]')
 await page.waitForTimeout(400)
 const atTrack = await page.evaluate(() => [...window.center])
 assert(Math.abs(atTrack[0] - 280 - (-100)) < 5 && Math.abs(atTrack[1] - 170 - 199) < 5, 'Teleported to Track')
 if (DO_SHOTS) {
  await page.click('#lcCheatPanel [data-tab="move"]')
  await page.click('#lcCheatPanel [data-cheat="fly"]')
  await page.click('#lcCheatClose')
  await page.keyboard.down('Space'); await page.waitForTimeout(1400); await page.keyboard.up('Space')
  await page.waitForTimeout(400)
  await saveShot(page, 'shot-r2-flight.png')
  await page.keyboard.press('Tab')
  await page.waitForSelector('#lcCheatPanel:not([hidden])')
  await page.click('#lcCheatPanel [data-tab="move"]')
  await page.click('#lcCheatPanel [data-cheat="fly"]')
  await page.click('#lcCheatPanel [data-tab="tp"]')
 }
 await page.click('#lcCheatPanel [data-tp="信息大楼天台"]')
 await page.waitForTimeout(400)
 assert.equal(await page.getAttribute('#lcCheatPanel [data-cheat="fly"]', 'aria-pressed'), 'true', 'Rooftop activates fly')
 assert((await page.evaluate(() => window.eye[1])) > 18, 'Rooftop elevation > 18m')
 // Blink crosshair
 await page.click('#lcBlinkBtn')
 await page.waitForTimeout(300)
 // Custom XYZ teleport + save/teleport/delete waypoint
 await page.fill('#lcTpX', '104'); await page.fill('#lcTpY', '2'); await page.fill('#lcTpZ', '297')
 await page.click('#lcCheatPanel [data-action="tpCustom"]')
 await page.waitForTimeout(350)
 await page.click('#lcWaypointList [data-wp-save="0"]')
 assert(!(await page.locator('#lcWaypointList [data-wp-go="0"]').isDisabled()), 'Waypoint #1 saved')
 await page.click('#lcCheatPanel [data-tp="田径场起点"]'); await page.waitForTimeout(250)
 await page.click('#lcWaypointList [data-wp-go="0"]'); await page.waitForTimeout(350)
 const backPos = await page.evaluate(() => [...window.center])
 assert(Math.abs(backPos[0] - 280 - 104) < 5, 'Waypoint #1 teleport works')
 await page.click('#lcWaypointList [data-wp-del="0"]')
 assert(await page.locator('#lcWaypointList [data-wp-go="0"]').isDisabled(), 'Waypoint #1 deleted')
 // World unlocks
 await page.click('#lcCheatPanel [data-tab="world"]')
 await page.click('#lcCheatPanel [data-action="unlockPassport"]')
 assert.equal(await page.textContent('#passportBadge'), '16/16', 'unlockAllPassport stamps 16/16')
 await page.click('#lcCheatPanel [data-action="unlockShards"]')
 assert.equal(await page.evaluate(() => localStorage.getItem('linchuan-shards-complete')), '1', 'unlockAllShards sets complete')
 await page.click('#lcCheatPanel [data-action="addMoney"]')
 assert.equal(errors.length, 0, 'Cheat features errors: ' + errors.join('; '))
 await ctx.close()
 console.log('[PASS] Cheat panel: fly/noclip/sliders/teleports/rooftop/blink/waypoints/unlocks/FPS HUD')
}

async function testStrictSandboxIframe(browser) {
 const htmlBuf = fs.readFileSync(HTML_PATH)
 const server = http.createServer((req, res) => {
  if (req.url === '/app.html') {
   res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
   res.end(htmlBuf)
  } else {
   res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
   res.end('<!doctype html><html><body style="margin:0"><iframe id="f" sandbox="allow-scripts" src="/app.html" style="width:1280px;height:720px;border:0"></iframe></body></html>')
  }
 })
 await new Promise(r => server.listen(0, '127.0.0.1', r))
 const { port } = server.address()
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
 const page = await ctx.newPage()
 const errors = []
 attachErrors(page, errors)
 try {
  await page.goto(`http://127.0.0.1:${port}/`, { timeout: 90000 })
  const frame = page.frameLocator('#f')
  await frame.locator('#load').waitFor({ state: 'detached', timeout: 60000 })
  await page.waitForTimeout(400)
  await frame.locator('#walk').click()
  await frame.locator('#depart').click()
  await page.waitForTimeout(400)
  await frame.locator('#cheatBtn').click()
  await frame.locator('#lcCheatPanel').waitFor({ state: 'visible', timeout: 5000 })
  await frame.locator('#lcCheatPanel [data-cheat="fly"]').click()
  await frame.locator('#lcCheatPanel [data-tab="tp"]').click()
  await frame.locator('#lcWaypointList [data-wp-save="0"]').click()
  assert(!(await frame.locator('#lcWaypointList [data-wp-go="0"]').isDisabled()), 'Sandbox memStore saves waypoint')
  await frame.locator('#lcCheatPanel [data-tab="world"]').click()
  await frame.locator('#lcCheatPanel [data-action="unlockPassport"]').click()
  assert.equal(await frame.locator('#passportBadge').textContent(), '16/16', 'Sandbox passport unlock works')
  await frame.locator('#lcCheatPanel [data-tab="perf"]').click()
  await frame.locator('#lcCheatPanel [data-cheat="fpsHud"]').click()
  await frame.locator('#lcFpsHud').waitFor({ state: 'visible', timeout: 4000 })
  await frame.locator('#lcCheatClose').click()
  await frame.locator('#lcCheatPanel').waitFor({ state: 'hidden', timeout: 4000 })
  assert.equal(errors.length, 0, 'Strict sandbox iframe had errors: ' + errors.join('; '))
  console.log('[PASS] Strict <iframe sandbox="allow-scripts"> zero-error cheat & UI verification')
 } finally {
  await ctx.close()
  server.close()
 }
}

;(async () => {
 const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
 })
 try {
  await testDesktopControls(browser)
  await testMobileGenshinHud(browser)
  await testCheatPanelFeatures(browser)
  await testStrictSandboxIframe(browser)
  console.log('ALL CONTROLS & CHEAT PANEL TESTS PASSED!')
 } finally {
  await browser.close()
 }
})().catch(err => { console.error(err); process.exit(1) })
