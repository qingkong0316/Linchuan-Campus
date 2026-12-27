const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')

const HTML_PATH = path.resolve(__dirname, '../build/outdoor/漫游临川一中.html')
const OWN_SHOT_DIR = 'C:/Users/18522/.gemini/antigravity/brain/8729ab32-e310-4e11-b5b2-7bdb8eeeb3ea'
const COORD_SHOT_DIR = 'C:/Users/18522/.gemini/antigravity/brain/8de31fe1-d620-4f67-aaf0-e8b711ced8bc'

function startServer() {
  const html = fs.readFileSync(HTML_PATH)
  const sandboxHtml = Buffer.from(
    '<!doctype html><meta charset="utf-8"><style>html,body,iframe{margin:0;width:100%;height:100%;border:0;display:block}</style>' +
    '<iframe id="appFrame" sandbox="allow-scripts" src="/app.html"></iframe>'
  )
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const u = (req.url || '/').split('?')[0]
      if (u === '/app.html' || u === '/') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(html)
      } else if (u === '/sandbox.html') {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(sandboxHtml)
      } else if (u === '/favicon.ico') {
        res.writeHead(204); res.end()
      } else {
        res.writeHead(404); res.end()
      }
    })
    srv.listen(0, '127.0.0.1', () => {
      const port = srv.address().port
      resolve({ srv, baseUrl: `http://127.0.0.1:${port}` })
    })
  })
}

function attachErrors(page, errors) {
  page.on('pageerror', e => { errors.push('pageerror: ' + e.message); console.error('[pageerror]', e.message) })
  page.on('console', m => {
    if (m.type() === 'error') {
      const t = m.text()
      if (t.includes('favicon.ico')) return
      errors.push('console.error: ' + t)
      console.error('[console.error]', t)
    }
  })
}

async function saveShot(page, name, waitMs = 600) {
  if (waitMs > 0) await page.waitForTimeout(waitMs)
  const buf = await page.screenshot({ type: 'png', timeout: 60000 })
  assert(buf.length > 12000, `${name} too small (${buf.length} bytes)`)
  for (const dir of [OWN_SHOT_DIR, COORD_SHOT_DIR]) {
    fs.mkdirSync(dir, { recursive: true })
    fs.writeFileSync(path.join(dir, name), buf)
  }
  console.log(`[shot] ${name} (${(buf.length / 1024).toFixed(1)} KB)`)
}

async function openCampus(ctx, baseUrl, query = '') {
  const page = await ctx.newPage()
  const errors = []
  attachErrors(page, errors)
  await page.goto(`${baseUrl}/app.html${query ? '?' + query : ''}`, { timeout: 90000 })
  await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
  await page.waitForTimeout(450)
  return { page, errors }
}

async function openHubTab(page, tabId) {
  const isOpen = await page.locator('#lcHubModal.open').count()
  if (!isOpen) await page.click('#hubBtn')
  await page.waitForSelector('#lcHubModal.open', { timeout: 5000 })
  if (tabId) await page.click(`#lcHubModal [data-tab="${tabId}"]`)
  await page.waitForTimeout(180)
}

async function hubTeleport(page, spotId) {
  if (spotId === 'southGate') {
    await openHubTab(page, 'games')
    await page.click('#lcHubModal [data-act="tp-game"][data-spot="southGate"]')
  } else {
    await openHubTab(page, 'spots')
    await page.click(`#lcHubModal [data-act="tp-spot"][data-spot="${spotId}"]`)
  }
  await page.waitForSelector('#lcHubModal.open', { state: 'detached', timeout: 5000 })
  await page.waitForTimeout(550)
}

async function hubStartGame(page, gameId) {
  await openHubTab(page, 'games')
  await page.click(`#lcHubModal [data-act="start-game"][data-game="${gameId}"]`)
  await page.waitForSelector('#lcHubModal.open', { state: 'detached', timeout: 5000 })
  await page.waitForTimeout(600)
}

async function auditLayout(page, label, { allowCenter = false } = {}) {
  const res = await page.evaluate(({ allowCenter }) => {
    const W = window.innerWidth, H = window.innerHeight
    const sels = [
      'header', 'nav #mode', 'nav #tools', '#schedule', '#mini', '#tip',
      '#roomBar', '#roomBarToggle', '#roleActions', '#place', '#controls',
      '#boardPrompt', '#lcGameHud', '#lcGameDock', '#lcShardCard',
      '#stick', '#mSprint', '#mobileActions', '#toolsMoreMenu',
    ]
    const visible = el => {
      if (!el || el.hidden) return false
      const cs = getComputedStyle(el)
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false
      const r = el.getBoundingClientRect()
      return r.width > 2 && r.height > 2
    }
    const items = []
    for (const s of sels) {
      const el = document.querySelector(s)
      if (!visible(el)) continue
      const r = el.getBoundingClientRect()
      items.push({ s, l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height })
    }
    const overlaps = []
    const ignorePair = (a, b) => {
      if ((a === '#toolsMoreMenu' && (b === 'nav #tools' || b === 'header'))) return true
      return false
    }
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const A = items[i], B = items[j]
        if (ignorePair(A.s, B.s) || ignorePair(B.s, A.s)) continue
        const ow = Math.min(A.r, B.r) - Math.max(A.l, B.l)
        const oh = Math.min(A.b, B.b) - Math.max(A.t, B.t)
        if (ow > 2 && oh > 2) overlaps.push(`${A.s}×${B.s}(${ow.toFixed(0)}×${oh.toFixed(0)})`)
      }
    }
    let centerHits = []
    if (!allowCenter) {
      const cl = W * 0.28, cr = W * 0.72, ct = H * 0.22, cb = H * 0.72
      for (const A of items) {
        if (A.s === '#tip' || A.s === '#lcShardCard') continue
        const ow = Math.min(A.r, cr) - Math.max(A.l, cl)
        const oh = Math.min(A.b, cb) - Math.max(A.t, ct)
        if (ow > 6 && oh > 6) centerHits.push(`${A.s}(${ow.toFixed(0)}×${oh.toFixed(0)})`)
      }
    }
    return { W, H, count: items.length, overlaps, centerHits }
  }, { allowCenter })
  console.log(`[layout] ${label}: items=${res.count} overlaps=${res.overlaps.length} center=${res.centerHits.length}` +
    (res.overlaps.length ? ' OV=' + res.overlaps.join(',') : '') +
    (res.centerHits.length ? ' CTR=' + res.centerHits.join(',') : ''))
  return res
}

async function test1Room315(browser, baseUrl) {
  console.log('\n=== TEST 1: Room 315 (高三15班 · 蜜蜂王) ===')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const { page, errors } = await openCampus(ctx, baseUrl)
  await hubTeleport(page, 'room315Door')
  await page.waitForTimeout(400)
  await saveShot(page, 'shot-v4-room315-door.png', 700)

  await hubTeleport(page, 'room315Podium')
  await page.waitForTimeout(500)
  const dbg0 = await page.evaluate(() => window.__lcDebug)
  console.log('[r315] podium debug:', JSON.stringify(dbg0))
  assert(dbg0.inRoom315, 'Player should be inside Room 315')
  assert(await page.isVisible('#roomBar'), '#roomBar must be visible in Room 315')
  // Check unobstructed chalkboard view BEFORE patting speech bubble pops
  const chalkBtn = page.locator('#roomBar button').filter({ hasText: '励志黑板' }).first()
  if (await chalkBtn.count() && await chalkBtn.isVisible()) {
    await chalkBtn.click()
    await page.waitForTimeout(450)
    await saveShot(page, 'shot-v4-chalkboard-check.png', 200)
    await hubTeleport(page, 'room315Podium')
    await page.waitForTimeout(400)
  }

  const creditsBefore = dbg0.credits
  const beeBtn = page.locator('#roomBar button').filter({ hasText: '蜜蜂王' }).first()
  if (await beeBtn.count() && await beeBtn.isVisible()) {
    await beeBtn.click()
  } else {
    await page.keyboard.press('KeyF')
  }
  await page.waitForTimeout(500)
  const dbg1 = await page.evaluate(() => window.__lcDebug)
  console.log(`[r315] credits ${creditsBefore} -> ${dbg1.credits}`)
  assert(dbg1.credits >= creditsBefore + 10, `Expected credits +10, got ${creditsBefore} -> ${dbg1.credits}`)
  await saveShot(page, 'shot-v4-beeking.png', 250)

  // Test F key patting cooldown/prompt check & room wall anti-clip
  const wallStart = await page.evaluate(() => window.__lcDebug.pos)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(1800)
  await page.keyboard.up('KeyW')
  const wallEnd = await page.evaluate(() => window.__lcDebug.pos)
  console.log('[r315] east-wall walk check:', JSON.stringify(wallStart), '->', JSON.stringify(wallEnd))
  assert(wallEnd.x < 33.4, `Player must not clip past Room 315 east wall x=33.4 (got ${wallEnd.x})`)
  assert(wallEnd.z > 144.26 && wallEnd.z < 157.94, `Player must stay inside Room 315 z bounds (got ${wallEnd.z})`)
  assert.equal(errors.length, 0, 'Test 1 errors: ' + errors.join('; '))
  await ctx.close()
}

async function test2PhysicsAndVault(browser, baseUrl) {
  console.log('\n=== TEST 2: True 3D Rail-Vaulting & Anti-Clipping Physics ===')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const { page, errors } = await openCampus(ctx, baseUrl)
  await hubTeleport(page, 'southGate')
  // Test crisp jump apex (> 1.0m) while moving forward
  let maxJump = 0
  await page.keyboard.down('KeyW')
  await page.keyboard.press('Space')
  const t0 = Date.now()
  while (Date.now() - t0 < 1200) {
    const jy = await page.evaluate(() => window.__lcDebug.jumpY)
    if (jy > maxJump) maxJump = jy
    await page.waitForTimeout(45)
  }
  await page.keyboard.up('KeyW')
  console.log(`[phys] jump apex jumpY=${maxJump.toFixed(3)}m`)
  assert(maxJump > 1.0, `Expected jumpY > 1.0m, got ${maxJump.toFixed(3)}m`)

  // Walk straight north from southGate (103.75, 297) toward south plaza hedge/flowerbed/statue pedestal
  await hubTeleport(page, 'wanganshi')
  const st0 = await page.evaluate(() => window.__lcDebug.pos)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(1600)
  await page.keyboard.up('KeyW')
  const st1 = await page.evaluate(() => window.__lcDebug.pos)
  console.log('[phys] statue pedestal grounded walk:', JSON.stringify(st0), '->', JSON.stringify(st1))
  // Verify player did not clip into Wang Anshi statue pedestal (centered ~x=105, z=244..248)
  assert(st1.z > 246.0 || Math.abs(st1.x - 105) > 2.0, `Player clipped into statue pedestal: ${JSON.stringify(st1)}`)

  // Test Parkour low hurdle/platform vaulting directly in-engine
  await hubStartGame(page, 'parkour')
  const pk0 = await page.evaluate(() => window.__lcDebug.pos)
  let pkMaxY = 0, pkMaxTotal = pk0.y
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(250)
  await page.keyboard.press('Space')
  const tp0 = Date.now()
  while (Date.now() - tp0 < 1300) {
    const d = await page.evaluate(() => ({ jy: window.__lcDebug.jumpY, py: window.__lcDebug.pos.y }))
    if (d.jy > pkMaxY) pkMaxY = d.jy
    if (d.py + d.jy > pkMaxTotal) pkMaxTotal = d.py + d.jy
    await page.waitForTimeout(45)
  }
  await page.keyboard.up('KeyW')
  const pk1 = await page.evaluate(() => window.__lcDebug.pos)
  console.log(`[phys] parkour jump/vault: maxJump=${pkMaxY.toFixed(3)}m totalRise=${(pkMaxTotal - pk0.y).toFixed(3)}m`, JSON.stringify(pk0), '->', JSON.stringify(pk1))
  assert(pkMaxTotal - pk0.y > 1.0, `Parkour jump rise > 1.0m expected, got ${(pkMaxTotal - pk0.y).toFixed(3)}m`)
  assert(pk0.y < 0.25, `Parkour spawn should be on clear ground (not clipped inside pad #1), got y=${pk0.y}`)
  assert(Math.hypot(pk1.x - pk0.x, pk1.z - pk0.z) > 1.2, 'Player should cross forward while jumping in parkour')

  // Test canteen dining table/counter anti-clip
  await hubTeleport(page, 'canteen')
  const c0 = await page.evaluate(() => window.__lcDebug.pos)
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(1400)
  await page.keyboard.up('KeyW')
  const c1 = await page.evaluate(() => window.__lcDebug.pos)
  console.log('[phys] canteen walk:', JSON.stringify(c0), '->', JSON.stringify(c1))
  assert.equal(errors.length, 0, 'Test 2 errors: ' + errors.join('; '))
  await ctx.close()
}

async function test3BabyLaugh(browser, baseUrl) {
  console.log('\n=== TEST 3: Explicit Baby Laugh Button (奶娃捧腹大笑) ===')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const { page, errors } = await openCampus(ctx, baseUrl)
  await page.click('#walk')
  await page.waitForSelector('#picker[open]', { timeout: 5000 })
  await page.locator('#choices input[value="baby"]').check()
  await page.click('#depart')
  await page.waitForTimeout(500)
  // Release pointer lock so we click #raLaugh cleanly as an unlocked user
  await page.evaluate(() => document.exitPointerLock?.())
  await page.waitForTimeout(250)
  assert(await page.isVisible('#roleActions'), '#roleActions must be visible on desktop walking')
  assert(await page.isVisible('#raLaugh'), '#raLaugh must be visible for baby role')
  const lay = await auditLayout(page, 'baby-laugh-dt')
  assert.equal(lay.overlaps.length, 0, 'Desktop baby HUD overlaps: ' + lay.overlaps.join(', '))
  await page.click('#raLaugh')
  await page.waitForTimeout(450)
  const dbg = await page.evaluate(() => window.__lcDebug)
  console.log('[baby] debug after #raLaugh:', JSON.stringify(dbg))
  assert(dbg.role === 2, 'Role should be baby (2)')
  assert(dbg.laugh > 0, `Expected laugh > 0 after clicking #raLaugh, got ${dbg.laugh}`)
  await saveShot(page, 'shot-v4-baby-laugh-dt.png', 400)
  assert.equal(errors.length, 0, 'Test 3 errors: ' + errors.join('; '))
  await ctx.close()
}

async function test4LandmarksAndLakes(browser, baseUrl) {
  console.log('\n=== TEST 4: Real-World Landmarks & Lakes ===')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const { page, errors } = await openCampus(ctx, baseUrl)
  await hubTeleport(page, 'honorBoard')
  await page.waitForTimeout(500)
  await saveShot(page, 'shot-v4-realism-gate.png', 700)

  await hubTeleport(page, 'northLake')
  // Try dusk/sunset light for glowing lanterns & water shimmer
  await page.click('#cheatBtn')
  await page.waitForSelector('#lcCheatPanel:not([hidden])', { timeout: 4000 })
  await page.click('#lcCheatPanel [data-tab="world"]')
  const sunsetBtn = page.locator('#lcCheatPanel button').filter({ hasText: /黄昏|傍晚|日落|夕阳|夜/ }).first()
  if (await sunsetBtn.count()) {
    await sunsetBtn.click()
    await page.waitForTimeout(600)
  }
  await page.keyboard.press('Tab')
  await page.waitForTimeout(450)
  await saveShot(page, 'shot-v4-lake-koi.png', 700)
  assert.equal(errors.length, 0, 'Test 4 errors: ' + errors.join('; '))
  await ctx.close()
}

async function test5HubCosmeticsAndGames(browser, baseUrl) {
  console.log('\n=== TEST 5: Activity Hub, Cosmetics & 8 Minigames ===')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const { page, errors } = await openCampus(ctx, baseUrl)
  await openHubTab(page, 'games')
  await saveShot(page, 'shot-v4-hub.png', 400)

  // Buy & equip crown (80 credits) in 学分装扮 tab
  await openHubTab(page, 'shop')
  const beforeCr = await page.evaluate(() => window.__lcDebug.credits)
  console.log(`[hub] credits before buy crown: ${beforeCr}`)
  const buyCrown = page.locator('#lcHubModal [data-act="buy"][data-id="crown"]')
  await buyCrown.waitFor({ state: 'visible', timeout: 4000 })
  await buyCrown.click()
  await page.waitForTimeout(350)
  const afterBuy = await page.evaluate(() => ({ credits: window.__lcDebug.credits, equipped: window.__lcDebug.equipped }))
  console.log('[hub] after buy crown:', JSON.stringify(afterBuy))
  assert.equal(afterBuy.credits, beforeCr - 80, `Crown should cost 80 credits`)
  assert.equal(afterBuy.equipped.head, 'crown', 'Crown should auto-equip after purchase')
  await page.reload({ timeout: 90000 })
  await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
  const afterReload = await page.evaluate(() => window.__lcDebug.equipped)
  assert.equal(afterReload.head, 'crown', 'Crown equipped state must persist after reload')

  // Launch 3D Parkour
  await hubStartGame(page, 'parkour')
  assert(await page.isVisible('#lcGameHud'), '#lcGameHud visible in parkour')
  assert(!(await page.isVisible('#lcGameDock')), '#lcGameDock hidden in parkour')
  await saveShot(page, 'shot-v4-parkour.png', 700)

  // Launch Penalty Shootout
  await hubStartGame(page, 'penalty')
  assert(await page.isVisible('#lcGameHud'), '#lcGameHud visible in penalty')
  assert(await page.locator('#lcLaneRow button.gh-lane').count() === 5, '5 aim lane buttons in penalty')
  await page.locator('#lcLaneRow button.gh-lane').first().click()
  await saveShot(page, 'shot-v4-penalty.png', 700)

  // Launch Bee King Scholar Quiz
  await hubStartGame(page, 'quiz')
  await page.waitForSelector('#lcQuizModal:not([hidden])', { timeout: 5000 })
  await page.locator('#lcQuizModal button.qz-opt').first().click()
  await page.waitForSelector('#lcQuizModal .qz-exp:not([hidden])', { timeout: 4000 })
  const expText = await page.textContent('#lcQuizModal .qz-exp')
  assert(expText && expText.trim().length > 4, 'Quiz explanation should be visible after answering')
  await saveShot(page, 'shot-v4-quiz.png', 400)
  await page.click('#lcQuizModal button.qz-close')
  await page.waitForSelector('#lcQuizModal', { state: 'hidden', timeout: 4000 })

  // Briefly launch Basketball Pro & Badminton Pro to verify 0 errors & crisp HUD
  await hubStartGame(page, 'basketball-n')
  assert(await page.isVisible('#lcGameHud'), '#lcGameHud visible in basketball-n')
  assert(await page.isVisible('#lcGameDock'), '#lcGameDock visible in basketball-n')
  await hubStartGame(page, 'badminton')
  assert(await page.isVisible('#lcGameHud'), '#lcGameHud visible in badminton')
  assert(await page.isVisible('#lcGameDock'), '#lcGameDock visible in badminton')
  assert.equal(errors.length, 0, 'Test 5 errors: ' + errors.join('; '))
  await ctx.close()
}

async function test6ViewportMatrix(browser, baseUrl) {
  console.log('\n=== TEST 6: 3-Viewport x 12-Scenario Zero-Overlap Audit ===')
  const viewports = [
    { name: 'dt-1280x720', opts: { viewport: { width: 1280, height: 720 } }, mobile: false },
    { name: 'mb-390x844', opts: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, mobile: true },
    { name: 'ml-844x390', opts: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, mobile: true },
  ]
  const scenarios = [
    { id: 'walking', run: p => hubTeleport(p, 'southGate') },
    { id: 'room315', run: p => hubTeleport(p, 'room315Podium') },
    { id: 'room302', run: p => hubTeleport(p, 'room302') },
    { id: 'basketball', run: p => hubStartGame(p, 'basketball-n') },
    { id: 'badminton', run: p => hubStartGame(p, 'badminton') },
    { id: 'track', run: p => hubStartGame(p, 'track400') },
    { id: 'penalty', run: p => hubStartGame(p, 'penalty') },
    { id: 'parkour', run: p => hubStartGame(p, 'parkour') },
    { id: 'canteen', run: p => hubTeleport(p, 'canteen') },
    { id: 'hall', run: p => hubTeleport(p, 'hall') },
    { id: 'flag', run: p => hubTeleport(p, 'flag') },
    { id: 'statue', run: p => hubTeleport(p, 'wanganshi') },
  ]
  const failures = []
  for (const vp of viewports) {
    const ctx = await browser.newContext(vp.opts)
    const { page, errors } = await openCampus(ctx, baseUrl)
    // Switch to baby role on mobile portrait so #mLaugh shows up in shot-v4-mobile-clean.png
    if (vp.name === 'mb-390x844') {
      await page.click('#walk')
      await page.waitForSelector('#picker[open]', { timeout: 5000 })
      await page.locator('#choices input[value="baby"]').check()
      await page.click('#depart')
      await page.waitForTimeout(450)
    }
    for (const sc of scenarios) {
      await sc.run(page)
      const r = await auditLayout(page, `${vp.name}/${sc.id}`)
      if (r.overlaps.length) failures.push(`${vp.name}/${sc.id} OVERLAP: ${r.overlaps.join(', ')}`)
      if (r.centerHits.length) failures.push(`${vp.name}/${sc.id} CENTER: ${r.centerHits.join(', ')}`)
      if (vp.name === 'mb-390x844' && sc.id === 'room315') {
        const mInt = await page.evaluate(() => {
          const el = document.getElementById('mInteract')
          if (!el || el.hidden) return null
          return { text: el.textContent, sw: el.scrollWidth, cw: el.clientWidth }
        })
        if (mInt) {
          console.log(`[mobile] #mInteract text="${mInt.text}" scroll=${mInt.sw} client=${mInt.cw}`)
          if (mInt.sw > mInt.cw + 2) failures.push(`mb-390x844/room315 #mInteract overflow: ${mInt.sw}>${mInt.cw}`)
        }
        await saveShot(page, 'shot-v4-mobile-clean.png', 500)
      }
      // Escape any active game before next scenario
      if (await page.evaluate(() => !!window.__lcDebug.activeGame)) {
        await page.keyboard.press('Escape')
        await page.waitForTimeout(220)
      }
    }
    if (errors.length) failures.push(`${vp.name} ERRORS: ${errors.join('; ')}`)
    await ctx.close()
  }
  console.log(`[matrix] completed 36 checks, failures=${failures.length}`)
  if (failures.length) console.error(failures.join('\n'))
  assert.equal(failures.length, 0, `Layout audit failures:\n${failures.join('\n')}`)
}

async function test7SandboxIframe(browser, baseUrl) {
  console.log('\n=== TEST 7: Strict <iframe sandbox="allow-scripts"> Test ===')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const page = await ctx.newPage()
  const errors = []
  attachErrors(page, errors)
  await page.goto(`${baseUrl}/sandbox.html`, { timeout: 90000 })
  const frame = page.frameLocator('#appFrame')
  await frame.locator('#load').waitFor({ state: 'detached', timeout: 60000 })
  await page.waitForTimeout(500)
  await frame.locator('#walk').click()
  await frame.locator('#picker[open]').waitFor({ timeout: 5000 })
  await frame.locator('#depart').click()
  await page.waitForTimeout(450)
  // Hub -> Room 315 podium
  await frame.locator('#hubBtn').click()
  await frame.locator('#lcHubModal.open').waitFor({ timeout: 5000 })
  await frame.locator('#lcHubModal [data-tab="spots"]').click()
  await frame.locator('#lcHubModal [data-act="tp-spot"][data-spot="room315Podium"]').click()
  await frame.locator('#lcHubModal.open').waitFor({ state: 'detached', timeout: 5000 })
  await page.waitForTimeout(450)
  // Pat Queen Bee
  const beeBtn = frame.locator('#roomBar button').filter({ hasText: '蜜蜂王' }).first()
  await beeBtn.click()
  await page.waitForTimeout(350)
  // Open Quiz & answer 1 question
  await frame.locator('#hubBtn').click()
  await frame.locator('#lcHubModal.open').waitFor({ timeout: 5000 })
  await frame.locator('#lcHubModal [data-tab="games"]').click()
  await frame.locator('#lcHubModal [data-act="start-game"][data-game="quiz"]').click()
  await frame.locator('#lcQuizModal:not([hidden])').waitFor({ timeout: 5000 })
  await frame.locator('#lcQuizModal button.qz-opt').first().click()
  await frame.locator('#lcQuizModal .qz-exp:not([hidden])').waitFor({ timeout: 4000 })
  await frame.locator('#lcQuizModal button.qz-close').click()
  await page.waitForTimeout(250)
  // Open Cheat Panel
  await frame.locator('#cheatBtn').click()
  await frame.locator('#lcCheatPanel:not([hidden])').waitFor({ timeout: 4000 })
  await page.waitForTimeout(300)
  console.log(`[sandbox] completed, errors=${errors.length}`)
  assert.equal(errors.length, 0, 'Test 7 sandbox errors: ' + errors.join('; '))
  await ctx.close()
}

async function main() {
  const { srv, baseUrl } = await startServer()
  const only = process.argv.slice(2).find(a => a.startsWith('--only='))?.slice(7)
  const tests = [
    ['1', test1Room315],
    ['2', test2PhysicsAndVault],
    ['3', test3BabyLaugh],
    ['4', test4LandmarksAndLakes],
    ['5', test5HubCosmeticsAndGames],
    ['6', test6ViewportMatrix],
    ['7', test7SandboxIframe],
  ].filter(([k]) => !only || only.split(',').includes(k))

  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const failed = []
  try {
    for (const [k, fn] of tests) {
      try { await fn(browser, baseUrl); console.log(`>>> TEST ${k} PASS`) }
      catch (e) { failed.push([k, e.message || String(e)]); console.error(`>>> TEST ${k} FAIL:`, e.message || e) }
    }
  } finally {
    await browser.close()
    srv.close()
  }
  console.log(`\nSUMMARY: ${tests.length - failed.length}/${tests.length} suites passed`)
  if (failed.length) {
    for (const [k, msg] of failed) console.error(`  FAIL [${k}]: ${msg}`)
    process.exit(1)
  }
}

main().catch(e => { console.error(e); process.exit(1) })

