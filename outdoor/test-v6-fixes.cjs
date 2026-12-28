const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const http = require('node:http')
const path = require('node:path')
const fs = require('node:fs')

const HTML_PATH = path.resolve(__dirname, '../build/outdoor/漫游临川一中.html')
const DOCS_DIR = path.resolve(__dirname, '../docs')
const SHOT_DIR = 'C:/Users/18522/.gemini/antigravity/brain/d8127cb0-2c26-4b2c-a1ef-81b0d4db00b9'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.webp': 'image/webp',
  '.png': 'image/png',
}

function startServer() {
  const bundle = fs.readFileSync(HTML_PATH)
  return new Promise(resolve => {
    const srv = http.createServer((req, res) => {
      const p = decodeURIComponent((req.url || '/').split('?')[0])
      if (p === '/favicon.ico') { res.writeHead(204); res.end(); return }
      if (p === '/' || p === '/app.html') {
        res.writeHead(200, { 'Content-Type': MIME['.html'] })
        res.end(bundle)
        return
      }
      const fp = path.join(DOCS_DIR, p.replace(/^\/+/, ''))
      if (!fp.startsWith(DOCS_DIR) || !fs.existsSync(fp)) { res.writeHead(404); res.end(); return }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' })
      fs.createReadStream(fp).pipe(res)
    })
    srv.listen(0, '127.0.0.1', () => resolve({ srv, url: `http://127.0.0.1:${srv.address().port}` }))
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

async function saveShot(page, name, waitMs = 500) {
  if (waitMs > 0) await page.waitForTimeout(waitMs)
  const buf = await page.screenshot({ type: 'png', timeout: 60000 })
  assert(buf.length > 10000, `${name} too small (${buf.length}B)`)
  fs.mkdirSync(SHOT_DIR, { recursive: true })
  fs.writeFileSync(path.join(SHOT_DIR, name), buf)
  console.log(`[shot] ${name} (${(buf.length / 1024).toFixed(1)} KB)`)
}

async function openCampus(ctx, url) {
  const page = await ctx.newPage()
  const errors = []
  attachErrors(page, errors)
  await page.route('https://cdn.jsdelivr.net/**', r => r.abort())
  await page.goto(url, { timeout: 90000 })
  await page.waitForSelector('#load', { state: 'detached', timeout: 60000 })
  await page.waitForTimeout(450)
  return { page, errors }
}

async function openCheatTp(page) {
  const open = await page.locator('#lcCheatPanel:not([hidden])').count()
  if (!open) {
    await page.evaluate(() => document.exitPointerLock?.())
    await page.click('#cheatBtn')
    await page.waitForSelector('#lcCheatPanel:not([hidden])', { timeout: 4000 })
  }
  await page.click('#lcCheatPanel [data-tab="tp"]')
  await page.waitForTimeout(120)
}

async function tpXYZ(page, x, y, z, close = true) {
  await openCheatTp(page)
  await page.fill('#lcTpX', String(x))
  await page.fill('#lcTpY', String(y))
  await page.fill('#lcTpZ', String(z))
  await page.click('#lcCheatPanel [data-action="tpCustom"]')
  await page.waitForTimeout(250)
  if (close) {
    await page.click('#lcCheatClose')
    await page.waitForSelector('#lcCheatPanel', { state: 'hidden', timeout: 4000 })
    await page.waitForTimeout(250)
  }
}

async function setFly(page, on) {
  const open = await page.locator('#lcCheatPanel:not([hidden])').count()
  if (!open) {
    await page.evaluate(() => document.exitPointerLock?.())
    await page.click('#cheatBtn')
    await page.waitForSelector('#lcCheatPanel:not([hidden])', { timeout: 4000 })
  }
  await page.click('#lcCheatPanel [data-tab="move"]')
  const pressed = await page.getAttribute('#lcCheatPanel [data-cheat="fly"]', 'aria-pressed')
  if ((pressed === 'true') !== on) await page.click('#lcCheatPanel [data-cheat="fly"]')
  await page.click('#lcCheatClose')
  await page.waitForSelector('#lcCheatPanel', { state: 'hidden', timeout: 4000 })
}

async function testBabyLegs(browser, url) {
  console.log('\n=== V6-1: Baby legs attached (walk + jump) ===')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const { page, errors } = await openCampus(ctx, url)
  await page.click('#walk')
  await page.waitForSelector('#picker[open]', { timeout: 5000 })
  await page.locator('#choices input[value="baby"]').check()
  await page.click('#depart')
  await page.waitForTimeout(500)
  await page.evaluate(() => document.exitPointerLock?.())
  await tpXYZ(page, 103.8, 0.2, 270.0)
  const dbg0 = await page.evaluate(() => window.__lcDebug)
  assert.equal(dbg0.role, 2, 'Expected role === 2 (baby)')
  // Walk forward on flat South Plaza and capture mid-stride
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(450)
  await saveShot(page, 'shot-v6-baby-walk.png', 100)
  const dbgWalk = await page.evaluate(() => window.__lcDebug)
  await page.keyboard.up('KeyW')
  const walkDist = Math.hypot(dbgWalk.pos.x - dbg0.pos.x, dbgWalk.pos.z - dbg0.pos.z)
  console.log(`[baby] walk dist=${walkDist.toFixed(2)}m from ${JSON.stringify(dbg0.pos)} -> ${JSON.stringify(dbgWalk.pos)}`)
  assert(walkDist > 0.8, `Baby should walk smoothly, got ${walkDist.toFixed(2)}m`)
  // Jump while walking forward and capture near apex
  await page.keyboard.down('KeyW')
  await page.keyboard.press('Space')
  let maxJump = 0, shotTaken = false
  const t0 = Date.now()
  while (Date.now() - t0 < 1300) {
    const jy = await page.evaluate(() => window.__lcDebug.jumpY)
    if (jy > maxJump) maxJump = jy
    if (!shotTaken && jy > 0.55) {
      await saveShot(page, 'shot-v6-baby-jump.png', 0)
      shotTaken = true
    }
    await page.waitForTimeout(40)
  }
  await page.keyboard.up('KeyW')
  if (!shotTaken) await saveShot(page, 'shot-v6-baby-jump.png', 0)
  console.log(`[baby] jump apex=${maxJump.toFixed(2)}m`)
  assert(maxJump > 0.8, `Baby jump apex expected > 0.8m, got ${maxJump.toFixed(2)}m`)
  assert.equal(errors.length, 0, 'V6-1 errors: ' + errors.join('; '))
  await ctx.close()
}

async function testGroundAndWallCam(browser, url) {
  console.log('\n=== V6-2: Flat-ground walk & camera wall-clipping ===')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const { page, errors } = await openCampus(ctx, url)
  await page.click('#walk')
  await page.click('#depart')
  await page.waitForTimeout(400)
  await page.evaluate(() => document.exitPointerLock?.())
  // South Plaza steady walk
  await tpXYZ(page, 103.8, 0.2, 260.0)
  const sp0 = await page.evaluate(() => window.__lcDebug.pos)
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyW')
  await page.waitForTimeout(2200)
  await page.keyboard.up('KeyW')
  await page.keyboard.up('ShiftLeft')
  const sp1 = await page.evaluate(() => window.__lcDebug.pos)
  const spDist = Math.hypot(sp1.x - sp0.x, sp1.z - sp0.z)
  console.log(`[ground] South Plaza walk=${spDist.toFixed(2)}m`)
  assert(spDist > 2.2, `South Plaza snag detected: ${spDist.toFixed(2)}m`)
  // Yard W2-W3 steady walk (between TEACH_W2 and TEACH_W3, z ~ 176)
  await tpXYZ(page, 20.0, 0.2, 178.0)
  const y0 = await page.evaluate(() => window.__lcDebug.pos)
  await page.keyboard.down('ShiftLeft')
  await page.keyboard.down('KeyD')
  await page.waitForTimeout(2200)
  await page.keyboard.up('KeyD')
  await page.keyboard.up('ShiftLeft')
  const y1 = await page.evaluate(() => window.__lcDebug.pos)
  const yDist = Math.hypot(y1.x - y0.x, y1.z - y0.z)
  console.log(`[ground] Yard W2-W3 walk=${yDist.toFixed(2)}m`)
  assert(yDist > 2.2, `Yard W2-W3 snag detected: ${yDist.toFixed(2)}m`)
  // Stand right against TEACH_W2 north brick wall (zN=144.26, outside z=143.6) and rotate camera
  await tpXYZ(page, 20.0, 0.2, 143.5)
  await page.mouse.move(640, 360)
  await page.mouse.down()
  await page.mouse.move(420, 360, { steps: 8 })
  await page.mouse.up()
  await page.waitForTimeout(300)
  await saveShot(page, 'shot-v6-wall-cam.png', 200)
  await page.mouse.move(640, 360)
  await page.mouse.down()
  await page.mouse.move(860, 340, { steps: 8 })
  await page.mouse.up()
  await page.waitForTimeout(250)
  assert.equal(errors.length, 0, 'V6-2 errors: ' + errors.join('; '))
  await ctx.close()
}

async function checkMobileMultiTouch(browser, url, vp, isSim, shotName) {
  const ctx = await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true })
  const { page, errors } = await openCampus(ctx, url)
  if (!isSim) {
    // Ensure native landscape is not in sim-landscape
    assert(!(await page.evaluate(() => document.body.classList.contains('sim-landscape'))), '844x390 should be native landscape')
  } else {
    assert(await page.evaluate(() => document.body.classList.contains('sim-landscape')), '390x844 should auto-enable sim-landscape')
  }
  await page.tap('#walk')
  await page.waitForTimeout(200)
  await page.tap('#depart')
  await page.waitForTimeout(600)

  const metrics = await page.evaluate(() => {
    const mSprintCount = document.querySelectorAll('#mSprint').length
    const sr = document.getElementById('stick').getBoundingClientRect()
    const jr = document.getElementById('mJump').getBoundingClientRect()
    const sim = document.body.classList.contains('sim-landscape')
    const stickSize = Math.round(Math.min(sr.width, sr.height))
    const jumpSize = Math.round(Math.min(jr.width, jr.height))
    const rightGap = Math.round(sim ? (window.innerHeight - jr.bottom) : (window.innerWidth - jr.right))
    const sels = ['#ui header.panel', '#ui #mode', '#ui #tools', '#schedule', '#mini', '#stick', '#mJump', '#mView', '#mRide', '#mSoar', '#mLaugh', '#mInteract']
    const vis = sels.map(s => {
      const el = document.querySelector(s)
      if (!el || el.hidden) return null
      const st = getComputedStyle(el)
      if (st.display === 'none' || st.visibility === 'hidden' || parseFloat(st.opacity) < 0.1) return null
      const r = el.getBoundingClientRect()
      return r.width > 2 && r.height > 2 ? { s, l: r.left, t: r.top, r: r.right, b: r.bottom } : null
    }).filter(Boolean)
    const ov = []
    for (let i = 0; i < vis.length; i++) {
      for (let j = i + 1; j < vis.length; j++) {
        const a = vis[i], b = vis[j]
        const ox = Math.min(a.r, b.r) - Math.max(a.l, b.l)
        const oy = Math.min(a.b, b.b) - Math.max(a.t, b.t)
        if (ox > 2 && oy > 2) ov.push(`${a.s}x${b.s}(${Math.round(ox)}x${Math.round(oy)})`)
      }
    }
    return { mSprintCount, stickSize, jumpSize, rightGap, ov, sim, sr: { x: sr.left + sr.width / 2, y: sr.top + sr.height / 2 }, jr: { x: jr.left + jr.width / 2, y: jr.top + jr.height / 2 } }
  })
  console.log(`[mobile ${vp.width}x${vp.height}]`, JSON.stringify(metrics))
  assert.equal(metrics.mSprintCount, 0, '#mSprint must be removed')
  assert(metrics.stickSize >= 112, `#stick size ${metrics.stickSize} < 112`)
  assert(metrics.jumpSize >= 68, `#mJump size ${metrics.jumpSize} < 68`)
  assert(metrics.rightGap <= 18, `#mJump right gap ${metrics.rightGap} > 18`)
  assert.equal(metrics.ov.length, 0, `Mobile HUD overlaps: ${metrics.ov.join(', ')}`)

  // Simultaneous multi-touch: pointerId=1 drags #stick forward, pointerId=2 taps #mJump
  const pos0 = await page.evaluate(() => window.__lcDebug.pos)
  const dx = isSim ? 45 : 0
  const dy = isSim ? 0 : -45
  await page.evaluate(({ sr, jr, dx, dy }) => {
    const stick = document.getElementById('stick')
    const jump = document.getElementById('mJump')
    const fire = (el, type, pid, x, y) => el.dispatchEvent(new PointerEvent(type, {
      pointerId: pid, pointerType: 'touch', clientX: x, clientY: y,
      bubbles: true, cancelable: true, isPrimary: pid === 1, button: 0, buttons: type === 'pointerup' ? 0 : 1,
    }))
    fire(stick, 'pointerdown', 1, sr.x, sr.y)
    fire(stick, 'pointermove', 1, sr.x + dx, sr.y + dy)
    setTimeout(() => fire(jump, 'pointerdown', 2, jr.x, jr.y), 120)
    setTimeout(() => fire(jump, 'pointerup', 2, jr.x, jr.y), 220)
    setTimeout(() => fire(stick, 'pointerup', 1, sr.x + dx, sr.y + dy), 950)
  }, { sr: metrics.sr, jr: metrics.jr, dx, dy })

  let maxJump = 0
  const t0 = Date.now()
  while (Date.now() - t0 < 1100) {
    const jy = await page.evaluate(() => window.__lcDebug.jumpY)
    if (jy > maxJump) maxJump = jy
    await page.waitForTimeout(45)
  }
  const pos1 = await page.evaluate(() => window.__lcDebug.pos)
  const dist = Math.hypot(pos1.x - pos0.x, pos1.z - pos0.z)
  console.log(`[mobile ${vp.width}x${vp.height}] multi-touch dist=${dist.toFixed(2)}m maxJump=${maxJump.toFixed(2)}m`)
  assert(dist > 0.4, `Expected simultaneous movement > 0.4m, got ${dist.toFixed(2)}m`)
  assert(maxJump > 0.25, `Expected simultaneous jump > 0.25m, got ${maxJump.toFixed(2)}m`)
  await saveShot(page, shotName, 300)
  assert.equal(errors.length, 0, `Mobile ${vp.width}x${vp.height} errors: ` + errors.join('; '))
  await ctx.close()
}

async function testTeachW2Remodel(browser, url) {
  console.log('\n=== V6-4: TEACH_W2 remodel (facade, 315, 302, WC, C5 sealed, E-corridor) ===')
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } })
  const { page, errors } = await openCampus(ctx, url)
  await page.click('#walk')
  await page.click('#depart')
  await page.waitForTimeout(400)
  await page.evaluate(() => document.exitPointerLock?.())

  // South facade showing 6 equal classrooms (fly in open yard between W2 and W3 facing north)
  await setFly(page, true)
  await tpXYZ(page, 16.6, 10.5, 184.0)
  await page.keyboard.press('KeyV') // 1st person unobstructed wide facade view
  await saveShot(page, 'shot-v6-w2-facade.png', 500)
  await page.keyboard.press('KeyV')
  await setFly(page, false)

  // East-3 15班蜜蜂王 (23.0, 7.2, 154.0) — also check roombar preset yaw via #lcCheatPanel
  await openCheatTp(page)
  const beePreset = page.locator('#lcCheatPanel [data-tp="高三15班·蜜蜂王"]')
  if (await beePreset.count()) {
    await beePreset.click()
    await page.click('#lcCheatClose')
    await page.waitForSelector('#lcCheatPanel', { state: 'hidden', timeout: 4000 })
  } else {
    await tpXYZ(page, 23.0, 7.2, 154.0)
  }
  await page.evaluate(() => document.exitPointerLock?.())
  await page.waitForTimeout(350)
  const r315a = await page.evaluate(() => window.__lcDebug)
  console.log('[w2] room315:', JSON.stringify(r315a))
  assert(r315a.inRoom315, 'Should be inside remodeled Room 315 (idx=4)')
  const beeBtn = page.locator('#roomBar button').filter({ hasText: '蜜蜂王' }).first()
  const perfNow = await page.evaluate(() => Math.round(performance.now()))
  if (await beeBtn.count()) await beeBtn.evaluate(b => b.click())
  else await page.keyboard.press('KeyF')
  await page.waitForTimeout(450)
  const r315b = await page.evaluate(() => window.__lcDebug)
  console.log(`[w2] bee credits ${r315a.credits} -> ${r315b.credits} (performance.now=${perfNow}ms)`)
  await saveShot(page, 'shot-v6-room315.png', 300)
  const beeCreditOk = r315b.credits >= r315a.credits + 10
  if (!beeCreditOk) {
    console.log('[w2] waiting past 8s load cooldown to verify patBeeKing grants +10 credits...')
    const waitMs = Math.max(500, 8600 - perfNow)
    await page.waitForTimeout(waitMs)
    if (await beeBtn.count()) await beeBtn.evaluate(b => b.click())
    else await page.keyboard.press('KeyF')
    await page.waitForTimeout(450)
    const r315c = await page.evaluate(() => window.__lcDebug)
    console.log(`[w2] bee credits retry ${r315b.credits} -> ${r315c.credits}`)
    assert(r315c.credits >= r315a.credits + 10, `Expected +10 credits on retry, got ${r315a.credits} -> ${r315c.credits}`)
  }

  // East-2 九班 302 (31.4, 7.2, 151.2)
  await tpXYZ(page, 31.4, 7.2, 151.2)
  const r302 = await page.evaluate(() => window.__lcDebug)
  console.log('[w2] room302:', JSON.stringify(r302))
  assert(r302.inRoom302, 'Should be inside remodeled Room 302 (idx=5)')
  await saveShot(page, 'shot-v6-room302.png', 500)

  // A-zone WC (-15.0, 7.2, 152.0) — cheat panel tp preset sets yaw=1.57 facing west
  await openCheatTp(page)
  const wcPreset = page.locator('#lcCheatPanel [data-tp="三教3楼卫生间"]')
  if (await wcPreset.count()) {
    await wcPreset.click()
    await page.click('#lcCheatClose')
    await page.waitForSelector('#lcCheatPanel', { state: 'hidden', timeout: 4000 })
  } else {
    await tpXYZ(page, -15.0, 7.2, 152.0)
  }
  await page.waitForTimeout(450)
  await saveShot(page, 'shot-v6-wc.png', 300)

  // Outside C5 office (69.35, 7.2, 159.5) — yaw is ~1.57 (west) from WC preset, so KeyD walks straight north into C5!
  await tpXYZ(page, 69.35, 7.2, 159.5)
  await page.waitForTimeout(250)
  await page.keyboard.down('KeyD')
  await page.waitForTimeout(1400)
  await page.keyboard.up('KeyD')
  const c5End = await page.evaluate(() => window.__lcDebug.pos)
  console.log('[w2] C5 sealed walk end:', JSON.stringify(c5End))
  assert(c5End.z > 157.4, `Player walked through sealed C5 door! z=${c5End.z}`)
  assert(c5End.z < 159.5 || Math.abs(c5End.z - 159.5) < 2.2, `Unexpected C5 displacement: ${JSON.stringify(c5End)}`)
  await saveShot(page, 'shot-v6-c5-sealed.png', 250)

  // E-zone corridor (x ≈ 54.5) north-south unobstructed (facing west, KeyD=north, KeyA=south)
  await tpXYZ(page, 54.5, 7.2, 158.0)
  const e0 = await page.evaluate(() => window.__lcDebug.pos)
  await page.keyboard.down('KeyD')
  await page.waitForTimeout(1400)
  await page.keyboard.up('KeyD')
  const e1 = await page.evaluate(() => window.__lcDebug.pos)
  const eDistN = Math.abs(e1.z - e0.z)
  await page.keyboard.down('KeyA')
  await page.waitForTimeout(1400)
  await page.keyboard.up('KeyA')
  const e2 = await page.evaluate(() => window.__lcDebug.pos)
  const eDistS = Math.abs(e2.z - e1.z)
  console.log(`[w2] E-corridor north=${eDistN.toFixed(2)}m south=${eDistS.toFixed(2)}m`, e0, e1, e2)
  assert(eDistN > 1.5 && eDistS > 1.5, `E-zone corridor obstructed: N=${eDistN.toFixed(2)}m S=${eDistS.toFixed(2)}m`)

  assert.equal(errors.length, 0, 'V6-4 errors: ' + errors.join('; '))
  await ctx.close()
}

async function main() {
  const { srv, url } = await startServer()
  const browser = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  })
  const only = process.argv.slice(2).find(a => a.startsWith('--only='))?.slice(7)
  const tests = [
    ['1', 'V6-1 baby legs', () => testBabyLegs(browser, url)],
    ['2', 'V6-2 ground+wallCam', () => testGroundAndWallCam(browser, url)],
    ['3a', 'V6-3a mobile 844x390', () => checkMobileMultiTouch(browser, url, { width: 844, height: 390 }, false, 'shot-v6-mobile-land.png')],
    ['3b', 'V6-3b mobile sim-390x844', () => checkMobileMultiTouch(browser, url, { width: 390, height: 844 }, true, 'shot-v6-mobile-simland.png')],
    ['4', 'V6-4 TEACH_W2 remodel', () => testTeachW2Remodel(browser, url)],
  ].filter(([k]) => !only || only.split(',').includes(k))
  const failed = []
  try {
    for (const [, name, fn] of tests) {
      try { await fn(); console.log(`>>> PASS ${name}`) }
      catch (e) { failed.push([name, e.message || String(e)]); console.error(`>>> FAIL ${name}:`, e.message || e) }
    }
  } finally {
    await browser.close()
    srv.close()
  }
  console.log(`\nSUMMARY: ${tests.length - failed.length}/${tests.length} passed`)
  if (failed.length) process.exit(1)
}
main().catch(e => { console.error(e); process.exit(1) })
