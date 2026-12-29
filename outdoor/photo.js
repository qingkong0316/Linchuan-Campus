// Nostalgia Postcard Photo Mode for Linchuan No. 1 Middle School 3D Campus
// Self-contained overlay & Canvas 2D postcard renderer, offline HTML safe.

function questPos(ctx) {
 const p = ctx?.playerPos || ctx?.pos || null
 return {
  x: Number.isFinite(p?.x) ? p.x : (Number.isFinite(ctx?.x) ? ctx.x : NaN),
  y: Number.isFinite(p?.y) ? p.y : (Number.isFinite(ctx?.y) ? ctx.y : 0),
  z: Number.isFinite(p?.z) ? p.z : (Number.isFinite(ctx?.z) ? ctx.z : NaN),
  spot: String(ctx?.spotId || ''),
 }
}
const nearXY = (p, tx, tz, r) => Number.isFinite(p.x) && Number.isFinite(p.z) && Math.hypot(p.x - tx, p.z - tz) <= r

export const PHOTO_QUESTS = [
 {
  id: 'beeking', title: '与15班蜜蜂王合影', reward: 50, spotId: 'TEACH_W2',
  desc: '前往高三（15）班（3楼）与讲台蜜蜂王同框留念',
  hint: '子固楼 3F · 东3 15班讲台前',
  tp: { x: 23.0, y: 7.2, z: 154.0, yaw: -1.16, tilt: 0.02 },
  match: ctx => { const p = questPos(ctx); return p.x >= 16.6 && p.x <= 26.5 && p.z >= 144 && p.z <= 158.5 && p.y >= 6.5 },
 },
 {
  id: 'lake-koi', title: '黄昏北湖锦鲤倒影', reward: 40, spotId: 'LAKE',
  desc: '在北湖凉亭畔定格湖光倒影（落日时分拍摄氛围更佳）',
  hint: '北湖凉亭 · 推荐落日时段',
  tp: { x: -56.0, y: 0.05, z: -28.0, yaw: 0.64, tilt: 0.08 },
  match: ctx => { const p = questPos(ctx); return nearXY(p, -65, -40, 42) || p.spot === 'LAKE' },
 },
 {
  id: 'morning-flag', title: '清晨升旗台国旗', reward: 35, spotId: 'FLAG',
  desc: '仰拍迎风飘扬的五星红旗（清晨时段更有仪式感）',
  hint: '中心广场升旗台 · 推荐清晨',
  tp: { x: 105.0, y: 0.05, z: 79.0, yaw: 0, tilt: -0.22 },
  match: ctx => { const p = questPos(ctx); return nearXY(p, 105, 65, 32) || p.spot === 'FLAG' },
 },
 {
  id: 'gate-honor', title: '南门红榜青春', reward: 35, spotId: 'GATE',
  desc: '在南门高考光荣榜前记录临一人的荣光与青春',
  hint: '南大门广场 · 光荣榜两侧',
  tp: { x: 103.75, y: 0.05, z: 294.0, yaw: Math.PI, tilt: -0.06 },
  match: ctx => { const p = questPos(ctx); return nearXY(p, 103.75, 307.25, 36) || p.spot === 'GATE' },
 },
 {
  id: 'room302-sun', title: '九班窗边阳光', reward: 40, spotId: 'TEACH_W2',
  desc: '走进高三（9）班 302 教室，捕捉窗边的书桌与光影',
  hint: '子固楼 3F · 东2 302班教室内',
  tp: { x: 31.4, y: 7.2, z: 153.5, yaw: 0, tilt: 0.02 },
  match: ctx => { const p = questPos(ctx); return p.x >= 26.5 && p.x <= 36.3 && p.z >= 144 && p.z <= 158.5 && p.y >= 6.5 },
 },
 {
  id: 'track-night', title: '操场灯光运动场', reward: 45, spotId: 'TRACK',
  desc: '拍下田径场或南北篮球场的动感瞬间（夜景灯光更酷）',
  hint: '田径场 / 南北篮球场 · 推荐夜景',
  tp: { x: -144.0, y: 0.05, z: 177.0, yaw: 0.17, tilt: -0.04 },
  match: ctx => {
   const p = questPos(ctx)
   return nearXY(p, -99.75, 135.25, 76) || nearXY(p, -85, 242.25, 48) || nearXY(p, -187.75, -60.25, 52)
    || p.spot === 'TRACK' || p.spot === 'B_S' || p.spot === 'B_N'
  },
 },
 {
  id: 'statue-sage', title: '王安石雕塑仰拍', reward: 35, spotId: 'STATUE',
  desc: '在王安石雕像前低角度仰拍，致敬临川先贤文脉',
  hint: '王安石雕塑广场 · 建议仰拍',
  tp: { x: 105.0, y: 0.05, z: 254.0, yaw: 0, tilt: -0.18 },
  match: ctx => { const p = questPos(ctx); return nearXY(p, 105, 245, 30) || p.spot === 'STATUE' },
 },
 {
  id: 'bike-alley', title: '南广场林荫单车', reward: 35, spotId: 'GARDEN',
  desc: '在南广场校训花坛与子正楼林荫道边记录校园日常',
  hint: '校训花坛 / 子正楼前庭',
  tp: { x: 92.0, y: 0.05, z: 286.0, yaw: -1.04, tilt: 0.04 },
  match: ctx => {
   const p = questPos(ctx)
   return nearXY(p, 104, 279, 32) || (p.x >= 35 && p.x <= 118 && p.z >= 255 && p.z <= 315)
    || p.spot === 'GARDEN' || p.spot === 'TEACH_W4'
  },
 },
]

const PRESETS = [
 { id: 'original', label: '原色', css: 'none', tint: null, vignette: 0 },
 { id: 'film', label: '胶片暖调', css: 'sepia(0.24) contrast(1.06) saturate(1.14) brightness(1.02)', tint: 'rgba(255,196,120,0.09)', vignette: 0.24 },
 { id: 'jp', label: '日系清透', css: 'brightness(1.07) contrast(0.94) saturate(1.08) hue-rotate(-5deg)', tint: 'rgba(205,240,255,0.08)', vignette: 0.08 },
 { id: 'winter', label: '冬雪蓝调', css: 'contrast(1.05) saturate(0.90) brightness(1.02) hue-rotate(8deg)', tint: 'rgba(130,178,235,0.12)', vignette: 0.20 },
]

const SEASON_LABELS = { spring: '春季', summer: '夏季', autumn: '秋季', winter: '冬季' }
const PERIOD_LABELS = ['晴昼', '落日', '夜色']
const SHARD_KEYS = ['linchuan-shards-complete', 'linchuan-shards-v1', 'campus.shards', 'linchuan-memories-v1', 'campus.goldenFrame']

function detectGoldenUnlock(ctx) {
 if (ctx && typeof ctx.shardsComplete === 'boolean') return ctx.shardsComplete
 try {
  for (const key of SHARD_KEYS) {
   const raw = localStorage.getItem(key)
   if (!raw) continue
   if (raw === '1' || raw === 'true') return true
   try {
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed) && parsed.length >= 8) return true
    if (parsed && typeof parsed === 'object') {
     if (parsed.completed || parsed.all || parsed.unlocked) return true
     const list = parsed.collected || parsed.found || parsed.ids
     const total = parsed.total || 8
     if (Array.isArray(list) && list.length >= total) return true
    }
   } catch {}
  }
 } catch {}
 return false
}

function injectStyles() {
 if (typeof document === 'undefined' || document.getElementById('lc-photo-style')) return
 const style = document.createElement('style')
 style.id = 'lc-photo-style'
 style.textContent = `
#lcPhoto{position:fixed;inset:0;z-index:20;pointer-events:none;display:flex;flex-direction:column;justify-content:space-between;padding:clamp(12px,2vw,22px);font:13px "Microsoft YaHei",sans-serif;color:#fffef8}
#lcPhoto[hidden]{display:none}
#lcPhoto .ph-frame{position:fixed;inset:clamp(14px,3vw,34px) clamp(14px,4vw,52px) clamp(118px,16vh,152px);border:2px solid rgba(255,254,248,.85);border-radius:6px;box-shadow:0 0 0 9999px rgba(10,28,25,.28),inset 0 0 0 1px rgba(19,100,82,.25);pointer-events:none;transition:border-color .25s,box-shadow .25s}
#lcPhoto .ph-frame[hidden]{display:none}
#lcPhoto .ph-frame.gold{border:3px solid #e6c36a;box-shadow:0 0 0 9999px rgba(10,28,25,.30),inset 0 0 0 2px rgba(246,216,136,.55),0 0 22px rgba(230,195,106,.35)}
#lcPhoto .ph-frame-bar{position:absolute;left:0;right:0;bottom:0;background:rgba(255,253,245,.94);color:#163d36;padding:8px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid #d9d4c2}
#lcPhoto .ph-frame.gold .ph-frame-bar{background:linear-gradient(90deg,#fff9e6,#fdf1cb,#fff9e6);border-top-color:#d8ae4a}
#lcPhoto .ph-frame-title{font:700 15px/1.2 "STKaiti","KaiTi",SimSun,serif;letter-spacing:1.5px;color:#136452}
#lcPhoto .ph-frame.gold .ph-frame-title{color:#8c5e12}
#lcPhoto .ph-frame-meta{font-size:11.5px;color:#4a665e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#lcPhoto .ph-grid{position:fixed;inset:0;pointer-events:none;background:linear-gradient(to right,transparent 33.2%,rgba(255,255,255,.16) 33.3%,transparent 33.5%,transparent 66.5%,rgba(255,255,255,.16) 66.6%,transparent 66.8%),linear-gradient(to bottom,transparent 33.2%,rgba(255,255,255,.16) 33.3%,transparent 33.5%,transparent 66.5%,rgba(255,255,255,.16) 66.6%,transparent 66.8%)}
#lcPhoto .ph-flash{position:fixed;inset:0;background:#fff;opacity:0;pointer-events:none;transition:opacity .28s ease-out}
#lcPhoto .ph-top,#lcPhoto .ph-dock{position:relative;z-index:2;pointer-events:auto;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#lcPhoto .ph-top{justify-content:space-between}
#lcPhoto .ph-pill{background:rgba(16,47,44,.76);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.24);border-radius:16px;padding:7px 13px;display:flex;align-items:center;gap:8px;box-shadow:0 6px 20px rgba(8,26,23,.28)}
#lcPhoto .ph-dock{align-self:center;max-width:min(780px,96vw);background:rgba(16,47,44,.82);backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.24);border-radius:20px;padding:10px 14px;justify-content:center;box-shadow:0 10px 28px rgba(8,26,23,.38)}
#lcPhoto .ph-grp{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
#lcPhoto .ph-sep{width:1px;height:22px;background:rgba(255,255,255,.2)}
#lcPhoto button{height:32px;padding:0 11px;border-radius:11px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.10);color:#fffef8;font-size:12px;font-weight:600;cursor:pointer;display:inline-flex;align-items:center;gap:5px}
#lcPhoto button:hover{background:rgba(255,255,255,.22)}
#lcPhoto button[aria-pressed=true],#lcPhoto button.on{background:#136452;border-color:#8fd9c4;color:#fff}
#lcPhoto button.gold-btn[aria-pressed=true]{background:linear-gradient(135deg,#c4922c,#e7c56b);color:#2b1d04;border-color:#fff2bd}
#lcPhoto button.shutter{background:#fffef4;color:#123e36;border-color:#fff;padding:0 16px;height:36px;border-radius:18px;font-weight:700}
#lcPhoto button.shutter:hover{background:#e7f3ec}
#lcPhoto .ph-fov{display:flex;align-items:center;gap:6px;font-size:12px;font-variant-numeric:tabular-nums}
#lcPhoto .ph-quest-badge{height:28px;padding:0 10px;border-radius:999px;border:1px solid rgba(143,217,196,.42);background:rgba(19,100,82,.55);color:#e9fff6;font-size:11.5px;font-weight:700;display:inline-flex;align-items:center;gap:4px;white-space:nowrap}
#lcPhoto .ph-quest-badge.ready{border-color:#f2d27a;background:rgba(186,133,28,.55);color:#fff6d6}
#lcPhoto .ph-quest-badge.done{border-color:#ffe38f;background:linear-gradient(135deg,#b88422,#dfb854);color:#2b1d04}
#lcPhoto input[type=range]{width:92px;accent-color:#5fd1b2;cursor:pointer}
@media(max-width:640px){#lcPhoto{padding:10px}#lcPhoto .ph-dock{padding:8px 10px;gap:6px;border-radius:16px}#lcPhoto button{height:29px;padding:0 8px;font-size:11px}#lcPhoto .ph-sep{display:none}#lcPhoto input[type=range]{width:74px}#lcPhoto .ph-frame{inset:10px 10px 138px}}
body.sim-landscape #lcPhoto{top:0;left:0;right:auto;bottom:auto;width:var(--sim-w,100vh);height:var(--sim-h,100vw);transform-origin:0 0;transform:translateX(var(--sim-h,100vw)) rotate(90deg)}
body.sim-landscape #lcPhoto .ph-frame,body.sim-landscape #lcPhoto .ph-grid,body.sim-landscape #lcPhoto .ph-flash{position:absolute}
`
 document.head.appendChild(style)
}

function formatMeta(ctx) {
 const spot = ctx.spotName || '上顿渡校区'
 const season = ctx.seasonLabel || SEASON_LABELS[ctx.season] || '春日'
 const time = ctx.timeText || ''
 const period = ctx.periodName || (typeof ctx.period === 'number' ? PERIOD_LABELS[ctx.period] : '')
 const timePart = [time, period].filter(Boolean).join(' · ')
 return [spot, season, timePart].filter(Boolean).join('  |  ')
}

function drawPostcardStamp(c, cx, cy, r, golden) {
 c.save()
 c.translate(cx, cy)
 c.rotate(-0.16)
 const ink = golden ? '#b47d19' : '#a83c31'
 c.strokeStyle = ink
 c.fillStyle = ink
 c.lineWidth = Math.max(2, r * 0.08)
 c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke()
 c.lineWidth = Math.max(1, r * 0.035)
 c.beginPath(); c.arc(0, 0, r * 0.82, 0, Math.PI * 2); c.stroke()
 c.textAlign = 'center'; c.textBaseline = 'middle'
 c.font = `700 ${Math.round(r * 0.34)}px "STKaiti","KaiTi",SimSun,serif`
 c.fillText('临川一中', 0, -r * 0.16)
 c.font = `600 ${Math.round(r * 0.22)}px "Microsoft YaHei",sans-serif`
 c.fillText(golden ? '★ 鎏金纪念' : '上顿渡邮戳', 0, r * 0.28)
 c.restore()
}

function renderPostcardCanvas(sourceCanvas, preset, { framed, golden, ctx }) {
 const sw = sourceCanvas.width || 1280
 const sh = sourceCanvas.height || 720
 const padX = framed ? Math.round(sw * 0.045) : 0
 const padTop = framed ? Math.round(sh * 0.055) : 0
 const padBottom = framed ? Math.max(92, Math.round(sh * 0.155)) : 0
 const out = document.createElement('canvas')
 out.width = sw + padX * 2
 out.height = sh + padTop + padBottom
 const g = out.getContext('2d')

 if (framed) {
  if (golden) {
   const bg = g.createLinearGradient(0, 0, out.width, out.height)
   bg.addColorStop(0, '#fff9e6'); bg.addColorStop(0.5, '#f9ebbf'); bg.addColorStop(1, '#fff6da')
   g.fillStyle = bg
  } else {
   g.fillStyle = '#fffdf5'
  }
  g.fillRect(0, 0, out.width, out.height)
 }

 g.save()
 g.beginPath(); g.rect(padX, padTop, sw, sh); g.clip()
 const activeFilter = (preset.css && preset.css !== 'none') ? preset.css : (sourceCanvas.style?.filter && sourceCanvas.style.filter !== 'none' ? sourceCanvas.style.filter : '')
 try { if (activeFilter) g.filter = activeFilter } catch {}
 g.drawImage(sourceCanvas, padX, padTop, sw, sh)
 g.filter = 'none'
 if (preset.tint) {
  g.fillStyle = preset.tint
  g.fillRect(padX, padTop, sw, sh)
 }
 if (preset.vignette > 0) {
  const cx = padX + sw / 2, cy = padTop + sh / 2
  const rad = Math.hypot(sw, sh) * 0.56
  const vig = g.createRadialGradient(cx, cy, rad * 0.42, cx, cy, rad)
  vig.addColorStop(0, 'rgba(0,0,0,0)')
  vig.addColorStop(1, `rgba(14,22,26,${preset.vignette})`)
  g.fillStyle = vig
  g.fillRect(padX, padTop, sw, sh)
 }
 g.restore()

 if (framed) {
  g.strokeStyle = golden ? '#c9972e' : '#d5cfc0'
  g.lineWidth = Math.max(2, Math.round(sw * 0.0022))
  g.strokeRect(padX, padTop, sw, sh)
  if (golden) {
   const m = Math.max(10, Math.round(padX * 0.34))
   const borderGrad = g.createLinearGradient(0, 0, out.width, out.height)
   borderGrad.addColorStop(0, '#c8962e'); borderGrad.addColorStop(0.5, '#f2d57e'); borderGrad.addColorStop(1, '#a9771d')
   g.strokeStyle = borderGrad
   g.lineWidth = Math.max(4, Math.round(sw * 0.0045))
   g.strokeRect(m, m, out.width - m * 2, out.height - m * 2)
  }
  const baseY = padTop + sh
  const titleSize = Math.max(22, Math.round(padBottom * 0.31))
  const metaSize = Math.max(14, Math.round(padBottom * 0.175))
  g.textBaseline = 'middle'; g.textAlign = 'left'
  g.fillStyle = golden ? '#865710' : '#136452'
  g.font = `700 ${titleSize}px "STKaiti","KaiTi",SimSun,serif`
  g.fillText('临川一中 · 上顿渡校区', padX + 4, baseY + padBottom * 0.38)
  g.fillStyle = golden ? '#6e5627' : '#4a665e'
  g.font = `500 ${metaSize}px "Microsoft YaHei",sans-serif`
  g.fillText(formatMeta(ctx), padX + 6, baseY + padBottom * 0.72)
  const r = Math.min(padBottom * 0.34, sw * 0.055)
  drawPostcardStamp(g, padX + sw - r * 1.15, baseY + padBottom * 0.5, r, golden)
 }
 return out
}

export function createPhotoMode({ renderer, scene, camera, getContext, onToggleUI, audio, toast, profile, onQuestComplete } = {}) {
 injectStyles()
 let openState = false
 let presetIdx = 0
 let framed = true
 let goldenForce = null
 let goldenEnabled = true
 let savedFov = camera ? camera.fov : 49
 let currentFov = savedFov
 let savedFilter = ''
 const fallbackPhotos = new Set()

 const getDoneIds = () => {
  const arr = profile?.getState?.()?.photos
  return new Set(Array.isArray(arr) ? arr : fallbackPhotos)
 }
 const getQuestProgress = () => {
  const doneSet = getDoneIds()
  const ids = PHOTO_QUESTS.filter(q => doneSet.has(q.id)).map(q => q.id)
  return { done: ids.length, total: PHOTO_QUESTS.length, ids }
 }

 const root = document.createElement('div')
 root.id = 'lcPhoto'
 root.hidden = true
 root.setAttribute('role', 'dialog')
 root.setAttribute('aria-label', '校园明信片拍照模式')
 root.innerHTML = `
  <div class="ph-grid" aria-hidden="true"></div>
  <div class="ph-frame">
   <div class="ph-frame-bar">
    <span class="ph-frame-title">临川一中 · 上顿渡校区</span>
    <span class="ph-frame-meta"></span>
   </div>
  </div>
  <div class="ph-flash" aria-hidden="true"></div>
  <div class="ph-top">
   <div class="ph-pill"><strong>明信片取景器</strong><span class="ph-sub" style="opacity:.82;font-size:12px">拖动画面构图</span></div>
   <div class="ph-pill"><button type="button" data-ph="close">退出 <kbd style="opacity:.75;font-size:10px">Esc</kbd></button></div>
  </div>
  <div class="ph-dock">
   <div class="ph-grp" data-ph="presets"></div>
   <span class="ph-sep"></span>
   <label class="ph-fov">焦距 <input type="range" min="38" max="96" step="1" value="49" data-ph="fov"><span data-ph="fovVal">49°</span></label>
   <span class="ph-sep"></span>
   <div class="ph-grp">
    <button type="button" data-ph="frame" aria-pressed="true">明信片相框</button>
    <button type="button" data-ph="gold" class="gold-btn" aria-pressed="false" hidden>鎏金边框</button>
   </div>
   <span class="ph-sep" data-ph="poseSep" hidden></span>
   <div class="ph-grp" data-ph="poses" hidden>
    <button type="button" data-pose="wave">挥手</button>
    <button type="button" data-pose="cheer">欢呼</button>
    <button type="button" data-pose="front">看正面</button>
   </div>
   <span class="ph-sep"></span>
   <span class="ph-quest-badge" data-ph="questBadge" aria-live="polite">打卡 0/8</span>
   <button type="button" class="shutter" data-ph="capture">拍摄保存 PNG</button>
  </div>
 `
 document.body.appendChild(root)

 const q = sel => root.querySelector(sel)
 const frameEl = q('.ph-frame'), frameMeta = q('.ph-frame-meta'), flashEl = q('.ph-flash')
 const presetWrap = q('[data-ph="presets"]'), fovInput = q('[data-ph="fov"]'), fovVal = q('[data-ph="fovVal"]')
 const frameBtn = q('[data-ph="frame"]'), goldBtn = q('[data-ph="gold"]')
 const poseWrap = q('[data-ph="poses"]'), poseSep = q('[data-ph="poseSep"]')
 const questBadge = q('[data-ph="questBadge"]')

 const presetBtns = PRESETS.map((p, idx) => {
  const b = document.createElement('button')
  b.type = 'button'
  b.textContent = p.label
  b.setAttribute('aria-pressed', String(idx === 0))
  b.onclick = () => { audio?.playClick?.(); setPreset(idx) }
  presetWrap.appendChild(b)
  return b
 })

 function getCtxSafe() {
  let base = {}
  try { base = (typeof getContext === 'function' ? getContext() : null) || {} } catch {}
  if (!base.playerPos && !base.pos && camera?.position) {
   return { ...base, pos: { x: camera.position.x, y: camera.position.y, z: camera.position.z } }
  }
  return base
 }

 function getMatchingPending(ctx) {
  const doneSet = getDoneIds()
  return PHOTO_QUESTS.filter(q => {
   if (doneSet.has(q.id)) return false
   try { return !!q.match(ctx) } catch { return false }
  })
 }

 function isGoldenUnlocked(ctx) {
  return goldenForce !== null ? goldenForce : detectGoldenUnlock(ctx)
 }

 function applyCanvasFilter() {
  const el = renderer?.domElement
  if (!el || !openState) return
  el.style.filter = (PRESETS[presetIdx].css && PRESETS[presetIdx].css !== 'none') ? PRESETS[presetIdx].css : (savedFilter || 'none')
 }

 function refreshUI() {
  const ctx = getCtxSafe()
  const unlocked = isGoldenUnlocked(ctx)
  const useGold = framed && unlocked && goldenEnabled
  frameEl.hidden = !framed
  frameEl.classList.toggle('gold', useGold)
  frameMeta.textContent = formatMeta(ctx)
  frameBtn.setAttribute('aria-pressed', String(framed))
  goldBtn.hidden = !unlocked
  goldBtn.setAttribute('aria-pressed', String(useGold))
  const showPoses = !!ctx.walking
  poseWrap.hidden = !showPoses
  poseSep.hidden = !showPoses
  const prog = getQuestProgress()
  const ready = getMatchingPending(ctx)
  const allDone = prog.done >= prog.total
  questBadge.classList.toggle('done', allDone)
  questBadge.classList.toggle('ready', !allDone && ready.length > 0)
  questBadge.textContent = allDone
   ? `打卡 ${prog.done}/${prog.total}`
   : (ready.length > 0 ? `可打卡 · ${prog.done}/${prog.total}` : `打卡 ${prog.done}/${prog.total}`)
  questBadge.title = ready.length > 0
   ? `当前机位可完成：${ready.map(x => `「${x.title}」`).join('、')}`
   : `已完成 ${prog.done}/${prog.total} 个主题摄影打卡任务`
  presetBtns.forEach((b, i) => b.setAttribute('aria-pressed', String(i === presetIdx)))
  fovInput.value = String(Math.round(currentFov))
  fovVal.textContent = Math.round(currentFov) + '°'
  applyCanvasFilter()
 }

 function setPreset(indexOrId) {
  const idx = typeof indexOrId === 'number'
   ? Math.max(0, Math.min(PRESETS.length - 1, indexOrId))
   : Math.max(0, PRESETS.findIndex(p => p.id === indexOrId || p.label === indexOrId))
  presetIdx = idx
  refreshUI()
 }

 function setFrame(on) { framed = !!on; refreshUI() }
 function setGoldenUnlocked(val) { goldenForce = val === null ? null : !!val; refreshUI() }

 fovInput.oninput = () => {
  currentFov = Math.max(38, Math.min(96, Number(fovInput.value) || 49))
  fovVal.textContent = Math.round(currentFov) + '°'
  if (camera) { camera.fov = currentFov; camera.updateProjectionMatrix() }
 }
 frameBtn.onclick = () => { audio?.playClick?.(); framed = !framed; refreshUI() }
 goldBtn.onclick = () => { audio?.playClick?.(); goldenEnabled = !goldenEnabled; refreshUI() }
 poseWrap.onclick = e => {
  const b = e.target.closest('[data-pose]')
  if (!b) return
  audio?.playClick?.()
  const pose = b.dataset.pose
  const ctx = getCtxSafe()
  if (typeof ctx.onPose === 'function') ctx.onPose(pose)
  else if (pose === 'front') document.getElementById('front')?.click()
  if (toast) toast({ wave: '已触发挥手动作', cheer: '已触发欢呼动作', front: '已切换正面视角' }[pose] || '已触发动作')
 }

 function triggerFlash() {
  flashEl.style.transition = 'none'
  flashEl.style.opacity = '0.88'
  void flashEl.offsetWidth
  flashEl.style.transition = 'opacity .32s ease-out'
  flashEl.style.opacity = '0'
 }

 function capture() {
  const ctx = getCtxSafe()
  const source = renderer?.domElement || document.getElementById('world')
  if (!source) return null
  if (camera) { camera.fov = currentFov; camera.updateProjectionMatrix() }
  try {
   if (typeof ctx.renderFrame === 'function') ctx.renderFrame()
   else if (renderer && scene && camera) renderer.render(scene, camera)
  } catch {}
  audio?.playShutter?.()
  triggerFlash()
  const preset = PRESETS[presetIdx]
  const golden = framed && isGoldenUnlocked(ctx) && goldenEnabled
  const out = renderPostcardCanvas(source, preset, { framed, golden, ctx })
  const dataUrl = out.toDataURL('image/png')
  const link = document.createElement('a')
  const spotPart = String(ctx.spotName || '上顿渡校区').replace(/[\\/:*?"<>|\s]+/g, '')
  link.href = dataUrl
  link.download = `临川一中-${spotPart}-${preset.label}.png`
  document.body.appendChild(link)
  link.click()
  link.remove()
  const newlyDone = []
  for (const quest of getMatchingPending(ctx)) {
   let added = true
   if (profile?.markCollected) {
    const res = profile.markCollected('photos', quest.id, quest.reward)
    added = !(res && res.added === false)
   } else {
    fallbackPhotos.add(quest.id)
   }
   if (added) {
    newlyDone.push(quest)
    try { onQuestComplete?.(quest) } catch {}
   }
  }
  if (newlyDone.length > 0) {
   audio?.playChime?.()
   const prog = getQuestProgress()
   const q0 = newlyDone[0]
   const bonusNote = q0.id === 'lake-koi' && ctx.period === 1 ? '（落日氛围满分！）' : (q0.id === 'track-night' && ctx.period === 2 ? '（夜色灯光绝美！）' : '')
   const titles = newlyDone.map(x => `「${x.title}」`).join('、')
   const pts = newlyDone.reduce((s, x) => s + x.reward, 0)
   const allTag = prog.done >= prog.total ? ' · 已集齐全部 8/8 摄影打卡！' : `（${prog.done}/${prog.total}）`
   toast?.(`摄影打卡 ${titles} 完成${bonusNote} +${pts} 学分${allTag}`)
   refreshUI()
  } else if (toast) {
   toast(framed ? `已保存校园明信片（${preset.label}）` : `已保存照片（${preset.label}）`)
  }
  return dataUrl
 }

 function toggleMainUI(visible) {
  if (typeof onToggleUI === 'function') onToggleUI(visible)
  else {
   const ui = document.getElementById('ui')
   if (ui) ui.hidden = !visible
  }
 }

 function open() {
  if (openState) { refreshUI(); return }
  openState = true
  if (camera) {
   savedFov = camera.fov
   currentFov = Math.max(38, Math.min(96, Math.round(camera.fov)))
  }
  const el = renderer?.domElement
  savedFilter = el ? el.style.filter : ''
  toggleMainUI(false)
  root.hidden = false
  refreshUI()
  audio?.playClick?.()
 }

 function close() {
  if (!openState) return
  openState = false
  root.hidden = true
  const el = renderer?.domElement
  if (el) el.style.filter = savedFilter
  if (camera) { camera.fov = savedFov; camera.updateProjectionMatrix() }
  toggleMainUI(true)
 }

 const onKeyDown = e => {
  if (!openState) return
  if (e.code === 'Escape' || e.key === 'Escape') {
   e.preventDefault(); e.stopImmediatePropagation()
   close()
  }
 }
 window.addEventListener('keydown', onKeyDown, true)
 const offProfile = profile?.onChange?.(() => { if (openState) refreshUI() })
 q('[data-ph="close"]').onclick = () => { audio?.playClick?.(); close() }
 q('[data-ph="capture"]').onclick = capture

 function dispose() {
  close()
  window.removeEventListener('keydown', onKeyDown, true)
  try { offProfile?.() } catch {}
  root.remove()
 }

 return {
  open, close, toggle: () => (openState ? close() : open()),
  isOpen: () => openState, getFov: () => currentFov,
  getQuestProgress, quests: PHOTO_QUESTS,
  capture, setPreset, setFrame, setGoldenUnlocked, refreshUI, dispose,
 }
}
