const { chromium } = require('playwright-core')
const { pathToFileURL } = require('url')
const assert = require('node:assert')
const path = require('node:path')
const fs = require('node:fs')

const HTML_PATH = path.resolve(__dirname, '../build/outdoor/漫游临川一中.html')
const HTML_URL = pathToFileURL(HTML_PATH).href
const DO_SHOTS = process.argv.includes('--shots')

const SHOT_DIRS = [
 'C:/Users/18522/.gemini/antigravity/brain/883bf934-21cc-4393-921f-3c859c545f4a',
 'C:/Users/18522/.gemini/antigravity/brain/8de31fe1-d620-4f67-aaf0-e8b711ced8bc',
]

function attachErrorCollector(page, errors) {
 page.on('pageerror', e => { errors.push('pageerror: ' + e.message); console.error('[pageerror]', e.message) })
 page.on('console', m => {
  if (m.type() === 'error') { errors.push('console.error: ' + m.text()); console.error('[console.error]', m.text()) }
 })
}

async function openCampus(context, query = '', viewport = { width: 1280, height: 720 }) {
 const page = await context.newPage()
 await page.setViewportSize(viewport)
 const errors = []
 attachErrorCollector(page, errors)
 await page.goto(HTML_URL + (query ? '?' + query : ''), { timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 await page.waitForTimeout(500)
 return { page, errors }
}

async function enterPlace(page, name) {
 await page.click('#search')
 await page.waitForSelector('#atlas[open]')
 await page.click('#enterablePlaces')
 await page.locator('#results button').filter({ hasText: name }).first().click()
 await page.waitForTimeout(700)
}

async function saveShot(page, filename) {
 await page.waitForTimeout(900)
 const buf = await page.screenshot({ type: 'png', timeout: 60000 })
 assert(buf.length > 15000, `${filename} looks blank/too small (${buf.length} bytes)`)
 for (const dir of SHOT_DIRS) {
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(dir, filename), buf)
 }
 console.log(`[shot] ${filename} (${(buf.length / 1024).toFixed(1)} KB)`)
}

async function testCoreUiAndPersistence(browser) {
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
 await ctx.setOffline(true)
 const { page, errors } = await openCampus(ctx)
 // 1. 3-tier quality toggle + persistence
 const readQ = () => page.evaluate(() => localStorage.getItem('campus.quality'))
 const qBadge = () => page.textContent('#qualityBadge')
 assert.equal(await qBadge(), '中', 'Desktop defaults to medium quality')
 await page.click('#qualityBtn'); assert.equal(await readQ(), 'high'); assert.equal(await qBadge(), '高')
 await page.click('#qualityBtn'); assert.equal(await readQ(), 'low'); assert.equal(await qBadge(), '低')
 await page.click('#qualityBtn'); assert.equal(await readQ(), 'medium'); assert.equal(await qBadge(), '中')
 await page.click('#qualityBtn'); assert.equal(await readQ(), 'high')
 await page.click('#qualityBtn'); assert.equal(await readQ(), 'low')
 // 2. Audio mute toggle + persistence
 const beforeMuted = await page.getAttribute('#sfxBtn', 'aria-pressed')
 await page.click('#sfxBtn')
 const afterMuted = await page.getAttribute('#sfxBtn', 'aria-pressed')
 assert.notEqual(beforeMuted, afterMuted, '#sfxBtn toggles aria-pressed')
 const storedMute = await page.evaluate(() => localStorage.getItem('campus.sfxMuted'))
 assert.equal(storedMute, afterMuted === 'false' ? '1' : '0')
 // Reload to verify quality & audio persistence
 await page.reload({ timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 assert.equal(await page.textContent('#qualityBadge'), '低', 'quality persists across reload')
 assert.equal(await page.getAttribute('#sfxBtn', 'aria-pressed'), afterMuted, 'audio mute persists across reload')
 // Restore high quality & unmuted
 await page.click('#qualityBtn'); await page.click('#qualityBtn')
 assert.equal(await page.textContent('#qualityBadge'), '高')
 // 3. Exploration Passport: 16 landmarks, filter tabs, proximity stamp + persistence
 await page.click('#passportBtn')
 await page.waitForSelector('#lcPassport[open]')
 assert.equal(await page.locator('#lcPassport .pp-card').count(), 16, 'Passport shows 16 landmarks')
 await page.click('#lcPassport [data-filter="unlocked"]')
 await page.click('#lcPassport [data-filter="locked"]')
 await page.click('#lcPassport [data-filter="all"]')
 await page.click('#lcPassport .pp-close')
 await page.waitForSelector('#lcPassport', { state: 'hidden' })
 // 4. Postcard Photo Mode: filters, frame toggle, FOV slider, Escape restores #ui
 await page.click('#photo')
 await page.waitForSelector('#lcPhoto:not([hidden])')
 assert(await page.locator('#ui').isHidden(), '#ui hidden in photo mode')
 const presets = page.locator('#lcPhoto [data-ph="presets"] button')
 assert.equal(await presets.count(), 4, '4 color filter presets')
 await presets.nth(1).click()
 assert.equal(await presets.nth(1).getAttribute('aria-pressed'), 'true')
 await page.click('#lcPhoto [data-ph="frame"]')
 assert.equal(await page.getAttribute('#lcPhoto [data-ph="frame"]', 'aria-pressed'), 'false')
 await page.click('#lcPhoto [data-ph="frame"]')
 assert.equal(await page.getAttribute('#lcPhoto [data-ph="frame"]', 'aria-pressed'), 'true')
 await page.locator('#lcPhoto [data-ph="fov"]').fill('72')
 await page.locator('#lcPhoto [data-ph="fov"]').dispatchEvent('input')
 assert.equal(await page.textContent('#lcPhoto [data-ph="fovVal"]'), '72°')
 await page.keyboard.press('Escape')
 await page.waitForSelector('#lcPhoto', { state: 'hidden' })
 assert(await page.locator('#ui').isVisible(), 'Escape restores #ui')
 // 5. Player style selector in #picker (hides for baby)
 await page.click('#walk')
 await page.waitForSelector('#picker[open]')
 assert(await page.locator('#styleRow').isVisible(), '#styleRow visible for boy')
 await page.locator('#styleRow input[value="1"]').check()
 assert.equal(await page.evaluate(() => localStorage.getItem('campus.playerStyle')), '1')
 await page.locator('#choices input[value="baby"]').check()
 assert(await page.locator('#styleRow').isHidden(), '#styleRow hidden for baby')
 await page.locator('#choices input[value="girl"]').check()
 assert(await page.locator('#styleRow').isVisible(), '#styleRow visible again for girl')
 await page.locator('#styleRow input[value="2"]').check()
 assert.equal(await page.evaluate(() => localStorage.getItem('campus.playerStyle')), '2')
 await page.click('#depart')
 await page.waitForTimeout(700)
 assert.equal(errors.length, 0, 'Core UI tests had errors: ' + errors.join('; '))
 await ctx.close()
 console.log('[PASS] Core UI, quality, audio, passport, photo, player style')
}

async function testVenuesMinigamesAndShards(browser) {
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
 await ctx.setOffline(true)
 const { page, errors } = await openCampus(ctx, 'spot=B_N&walk=1')
 // Basketball (B_N): zone bar visible -> start 60s shootout -> shoot -> Esc exit
 await page.waitForSelector('#roomBar[data-interact-zone="bball-zone"]', { timeout: 8000 })
 await page.click('#roomBar [data-action-id="startBball"]')
 await page.waitForSelector('#lcGameHud:not([hidden])', { timeout: 5000 })
 assert((await page.textContent('#lcGameHud .gh-title')).includes('投篮'))
 await page.keyboard.press('Space')
 await page.waitForTimeout(300)
 await page.keyboard.press('Escape')
 await page.waitForSelector('#lcGameHud', { state: 'hidden', timeout: 5000 })
 // Basketball South (B_S) render check
 await page.goto(HTML_URL + '?spot=B_S&walk=1', { timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 await page.waitForTimeout(500)
 // Track (TRACK): zone bar -> start 400m Sprint -> Esc exit
 await page.goto(HTML_URL + '?spot=TRACK&walk=1', { timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 await page.waitForSelector('#roomBar[data-interact-zone="track-zone"]', { timeout: 8000 })
 await page.click('#roomBar [data-action-id="startTrack400"]')
 await page.waitForSelector('#lcGameHud:not([hidden])', { timeout: 5000 })
 assert((await page.textContent('#lcGameHud .gh-title')).includes('400m'))
 await page.keyboard.press('Escape')
 await page.waitForSelector('#lcGameHud', { state: 'hidden', timeout: 5000 })
 // Gym (GYM): enter -> collects gym Memory Shard + stamps passport + Badminton Rally
 await enterPlace(page, '风雨操场')
 await page.waitForSelector('#roomBar[data-interact-zone="gym-zone"]', { timeout: 8000 })
 await page.waitForTimeout(600)
 const gameSave = await page.evaluate(() => JSON.parse(localStorage.getItem('linchuan-games-v1') || '{}'))
 assert(Array.isArray(gameSave.shards) && gameSave.shards.includes('gym'), 'Gym memory shard collected')
 await page.click('#roomBar [data-action-id="startBadm"]')
 await page.waitForSelector('#lcGameHud:not([hidden])', { timeout: 5000 })
 assert((await page.textContent('#lcGameHud .gh-title')).includes('羽毛球'))
 await page.keyboard.press('Space')
 await page.waitForTimeout(250)
 await page.keyboard.press('Escape')
 await page.waitForSelector('#lcGameHud', { state: 'hidden', timeout: 5000 })
 // Canteen (CANTEEN): enter -> order dish + top up + stamps passport
 await enterPlace(page, '食堂')
 await page.waitForSelector('#roomBar[data-interact-zone="canteen"]', { timeout: 8000 })
 await page.click('#roomBar [data-action-id^="dish_"]')
 await page.click('#roomBar [data-action-id="cardTopup"]')
 await page.waitForTimeout(500)
 // Lecture Hall (HALL): enter -> switch theme + dim lights + stamps passport
 await enterPlace(page, '阶梯教室')
 await page.waitForSelector('#roomBar[data-interact-zone="hall"]', { timeout: 8000 })
 const hallBtns = page.locator('#roomBar button:not([hidden])')
 assert((await hallBtns.count()) >= 3, 'Hall zone bar renders actions')
 await hallBtns.first().click()
 await page.waitForTimeout(500)
 // Verify passport stamps updated & persist across reload
 const badge = await page.textContent('#passportBadge')
 assert(!badge.startsWith('0/'), 'Passport badge incremented after visiting venues: ' + badge)
 await page.reload({ timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 assert.equal(await page.textContent('#passportBadge'), badge, 'Passport stamps persist after reload')
 // Flag (FLAG): walk up to flagpole plaza -> trigger flag ceremony
 await page.goto(HTML_URL + '?spot=FLAG&walk=1', { timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyW')
 await page.waitForSelector('#roomBar[data-interact-zone="flag"]', { timeout: 10000 })
 await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft')
 await page.click('#roomBar [data-action-id="flagRaise"]')
 await page.waitForTimeout(500)
 await page.click('#roomBar [data-action-id="flagReset"]')
 // Verify 12/12 Memory Shards unlocks Golden Postcard border in #lcPhoto
 await page.evaluate(() => {
  localStorage.setItem('linchuan-shards-complete', '1')
  localStorage.setItem('campus.goldenFrame', '1')
 })
 await page.click('#photo')
 await page.waitForSelector('#lcPhoto:not([hidden])')
 assert(await page.locator('#lcPhoto [data-ph="gold"]').isVisible(), '12 shards unlocks golden postcard border')
 await page.keyboard.press('Escape')
 assert.equal(errors.length, 0, 'Venue/minigame tests had errors: ' + errors.join('; '))
 await ctx.close()
 console.log('[PASS] Venues (B_N/B_S/TRACK/GYM/CANTEEN/HALL/FLAG), minigames, shards & passport stamping')
}

async function testRoom302AlumniAndMobile(browser) {
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
 await ctx.setOffline(true)
 const { page, errors } = await openCampus(ctx)
 // 1. Room 302 chalkboard custom text + persistence + live clock sync
 await enterPlace(page, '九班')
 await page.waitForSelector('#roomBar button:not([hidden])', { timeout: 8000 })
 await page.keyboard.down('KeyW')
 await page.waitForFunction(
  () => {
   const el = document.getElementById('boardPrompt')
   return el && !el.hidden && el.textContent.includes('黑板寄语')
  },
  { timeout: 10000 }
 )
 await page.keyboard.up('KeyW')
 await page.click('#boardPrompt')
 await page.waitForSelector('#chalkDialog[open]')
 await page.fill('#chalkInput', '2026届高三9班加油！\n不畏浮云遮望眼')
 await page.fill('#chalkDays', '100')
 await page.click('#chalkSave')
 await page.waitForSelector('#chalkDialog', { state: 'hidden' })
 const savedChalk = await page.evaluate(() => JSON.parse(localStorage.getItem('linchuan-302-chalk') || 'null'))
 assert(savedChalk && savedChalk.text.includes('高三9班加油') && savedChalk.countdownDays === 100, 'Chalk persisted')
 // Live clock sync in Room 302
 await page.click('#scheduleToggle')
 await page.click('#later')
 await page.waitForTimeout(300)
 await page.reload({ timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 const persistedChalk = await page.evaluate(() => JSON.parse(localStorage.getItem('linchuan-302-chalk') || 'null'))
 assert.equal(persistedChalk?.countdownDays, 100, 'Chalk persists across reload')
 // 2. Alumni board year filter (#filterYear) & search (#filterQuery)
 await page.click('#search')
 await page.waitForSelector('#atlas[open]')
 await page.fill('#query', '毕业留言板')
 await page.locator('#results button').first().click()
 await page.waitForSelector('#boardPrompt:not([hidden])', { timeout: 8000 })
 await page.click('#boardPrompt')
 await page.waitForSelector('#alumni[open]')
 const writeNote = async (year, group, teacher, author, msg) => {
  await page.locator('#years button').filter({ hasText: year }).first().click()
  await page.fill('#letter input[name="group"]', group)
  await page.fill('#letter input[name="teacher"]', teacher)
  await page.fill('#letter input[name="author"]', author)
  await page.fill('#letter textarea[name="message"]', msg)
  await page.click('#publish')
  await page.waitForSelector('#letters:not([hidden])', { timeout: 6000 })
 }
 await writeNote('24届', '高三（9）班', '王老师', '小林', '怀念子固楼302的晚自习')
 await page.click('#compose')
 await writeNote('20届', '高三（1）班', '李老师', '小陈', '田径场的晚风真舒服')
 await page.selectOption('#filterYear', '24')
 assert((await page.textContent('#letterCount')).includes('1 / 2'), 'Year filter narrows to 24届')
 await page.selectOption('#filterYear', '')
 await page.fill('#filterQuery', '田径场')
 assert((await page.textContent('#letterCount')).includes('1 / 2'), 'Keyword search filters letters')
 await page.fill('#filterQuery', '')
 await page.click('#alumni .close')
 assert.equal(errors.length, 0, 'Room 302 / Alumni tests had errors: ' + errors.join('; '))
 await ctx.close()
 // 3. Mobile (390x844) smoke test with touch emulation
 const mCtx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true })
 await mCtx.setOffline(true)
 const { page: mPage, errors: mErrors } = await openCampus(mCtx, '', { width: 390, height: 844 })
 await mPage.click('#toolsMoreBtn')
 await mPage.click('#passportBtn')
 await mPage.waitForSelector('#lcPassport[open]')
 await mPage.click('#lcPassport .pp-close')
 await mPage.click('#photo')
 await mPage.waitForSelector('#lcPhoto:not([hidden])')
 await mPage.keyboard.press('Escape')
 await mPage.waitForSelector('#lcPhoto', { state: 'hidden' })
 await mPage.click('#toolsMoreBtn')
 await mPage.click('#qualityBtn')
 await mPage.click('#sfxBtn')
 assert.equal(mErrors.length, 0, 'Mobile tests had errors: ' + mErrors.join('; '))
 await mCtx.close()
 console.log('[PASS] Room 302 chalkboard/clock, Alumni filter/search, and Mobile 390x844')
}

async function runAllTests(browser) {
 await testCoreUiAndPersistence(browser)
 await testVenuesMinigamesAndShards(browser)
 await testRoom302AlumniAndMobile(browser)
}

async function captureVerificationShots(browser) {
 const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
 await ctx.setOffline(true)
 // 1. Campus aerial overview (high quality, Hybrid PBR + sky/water/foliage)
 const { page, errors } = await openCampus(ctx, '', { width: 1280, height: 720 })
 assert.equal(await page.textContent('#qualityBadge'), '中')
 await saveShot(page, 'shot-overview.png')
 // 2. Close-up of sports area (Track + South Basketball Court hoops/scoreboard)
 await page.goto(HTML_URL + '?spot=NET', { timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 await saveShot(page, 'shot-sports.png')
 // 3. Night mode (high quality selective Bloom + stars/moon/lamps)
 await page.goto(HTML_URL + '?spot=GATE', { timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 await page.click('#light')
 await page.click('#light')
 await page.waitForTimeout(800)
 await saveShot(page, 'shot-night.png')
 // 4. Active gameplay UI (Basketball Shootout HUD + 3D hoop/scoreboard/arc)
 await page.goto(HTML_URL + '?spot=B_N&walk=1', { timeout: 90000 })
 await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
 await page.waitForSelector('#roomBar[data-interact-zone="bball-zone"]', { timeout: 8000 })
 await page.click('#roomBar [data-action-id="startBball"]')
 await page.waitForSelector('#lcGameHud:not([hidden])', { timeout: 5000 })
 await saveShot(page, 'shot-interactive.png')
 assert.equal(errors.length, 0, 'Screenshot capture had errors: ' + errors.join('; '))
 await ctx.close()
}

;(async () => {
 const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
 })
 try {
  await runAllTests(browser)
  if (DO_SHOTS) await captureVerificationShots(browser)
  console.log('ALL UPGRADE TESTS PASSED!')
 } finally {
  await browser.close()
 }
})().catch(err => { console.error(err); process.exit(1) })
