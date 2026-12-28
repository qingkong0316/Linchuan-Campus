// Dual-platform, sandbox-safe Cheat / Sandbox Console for Linchuan Campus
// Zero <form> elements; all buttons use type="button" + onclick.

const WAYPOINT_KEY = 'linchuan-waypoints-v1'
const WAYPOINT_COUNT = 5
const memStore = new Map()

const DEFAULT_CHEATS = Object.freeze({
 fly: false,
 noclip: false,
 speedMul: 1.0,
 jumpMul: 1.0,
 lowGravity: false,
 autoFps: true,
 fpsHud: false,
 sensitivity: 1.0,
})

const TELEPORT_GROUPS = [
 {
  title: '运动球场',
  items: [
   { label: '田径场起点', x: -100, y: 0, z: 199, yaw: 0, spotId: 'TRACK' },
   { label: '北篮球场', x: -187.75, y: 0, z: -60.25, spotId: 'B_N' },
   { label: '南篮球场', x: -85, y: 0, z: 242.25, spotId: 'B_S' },
   { label: '网球场', x: -169.75, y: 0, z: -119.25, spotId: 'TENNIS' },
   { label: '风雨操场', x: -89, y: 0.1, z: 11, spotId: 'GYM' },
  ],
 },
 {
  title: '场馆地标',
  items: [
   { label: '高三15班·蜜蜂王', x: 23.0, y: 7.2, z: 154.0, yaw: -1.16, spotId: 'TEACH_W2' },
   { label: '九班·三教302', x: 31.4, y: 7.2, z: 151.2, spotId: 'TEACH_W2' },
   { label: '三教3楼卫生间', x: -15.0, y: 7.2, z: 152.0, yaw: 1.57, spotId: 'TEACH_W2' },
   { label: '若士楼报告厅', x: 172, y: 3.4, z: 263, spotId: 'HALL' },
   { label: '食堂一层', x: 1, y: 0.5, z: 9, spotId: 'CANTEEN' },
   { label: '南门留言板', x: 104, y: 0, z: 297, spotId: 'GATE' },
   { label: '北湖凉亭', x: -60, y: 0.55, z: -26, spotId: 'LAKE' },
   { label: '南湖折桥', x: -10, y: 0.15, z: 297, spotId: 'POND' },
  ],
 },
 {
  title: '屋顶制高点',
  items: [
   { label: '信息大楼天台', x: 108, y: 22, z: -8, spotId: 'INFO', fly: true },
   { label: '三教天台', x: 25, y: 16, z: 151, spotId: 'TEACH_W2', fly: true },
   { label: '若士楼穹顶', x: 172, y: 20, z: 250, spotId: 'HALL', fly: true },
   { label: '南门城楼顶', x: 104, y: 15, z: 307, spotId: 'GATE', fly: true },
  ],
 },
]

function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v }

function safeGetItem(key) {
 try {
  if (typeof localStorage !== 'undefined') {
   const v = localStorage.getItem(key)
   if (v !== null) return v
  }
 } catch {}
 return memStore.has(key) ? memStore.get(key) : null
}

function safeSetItem(key, val) {
 const str = String(val)
 memStore.set(key, str)
 try {
  if (typeof localStorage !== 'undefined') localStorage.setItem(key, str)
 } catch {}
}

function loadWaypoints() {
 const slots = Array(WAYPOINT_COUNT).fill(null)
 try {
  const raw = safeGetItem(WAYPOINT_KEY)
  if (!raw) return slots
  const parsed = JSON.parse(raw)
  if (!Array.isArray(parsed)) return slots
  for (let i = 0; i < WAYPOINT_COUNT; i++) {
   const w = parsed[i]
   if (w && Number.isFinite(w.x) && Number.isFinite(w.y) && Number.isFinite(w.z)) {
    slots[i] = { x: +w.x, y: +w.y, z: +w.z, yaw: Number.isFinite(w.yaw) ? +w.yaw : undefined }
   }
  }
 } catch {}
 return slots
}

function saveWaypoints(slots) {
 try { safeSetItem(WAYPOINT_KEY, JSON.stringify(slots)) } catch {}
}

const CHEAT_CSS_CORE = `
#lcCheatPanel,#lcCheatPanel *{box-sizing:border-box}
#lcCheatPanel[hidden],#lcFpsHud[hidden]{display:none!important}
#lcCheatPanel{position:fixed;top:76px;right:16px;width:min(368px,calc(100vw - 24px));max-height:calc(100dvh - 96px);z-index:25;display:flex;flex-direction:column;border-radius:16px;background:rgba(10,25,24,.88);backdrop-filter:blur(16px) saturate(1.3);-webkit-backdrop-filter:blur(16px) saturate(1.3);border:1px solid rgba(255,255,255,.14);box-shadow:0 18px 46px rgba(3,12,11,.55),inset 0 1px 0 rgba(255,255,255,.08);color:#eaf6f2;font:13px/1.45 "Microsoft YaHei",system-ui,sans-serif;pointer-events:auto;overflow:hidden;-webkit-user-select:none;user-select:none}
#lcCheatPanel .cp-head{display:flex;align-items:center;justify-content:space-between;padding:10px 12px 9px;border-bottom:1px solid rgba(255,255,255,.1);background:linear-gradient(90deg,rgba(20,96,79,.46),rgba(13,44,41,.28))}
#lcCheatPanel .cp-title{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14px;letter-spacing:.4px;color:#f5fbf8}
#lcCheatPanel .cp-kbd{font:600 10.5px/1 system-ui;padding:3px 6px;border-radius:6px;background:rgba(255,255,255,.11);border:1px solid rgba(255,255,255,.18);color:#b7dfd3}
#lcCheatPanel .cp-close{width:30px;height:30px;padding:0;border-radius:9px;background:rgba(255,255,255,.09);color:#eaf6f2;border:1px solid rgba(255,255,255,.12);font-size:16px;line-height:1;display:grid;place-items:center;cursor:pointer}
#lcCheatPanel .cp-close:hover{background:rgba(235,96,86,.32);border-color:rgba(248,132,122,.45)}
#lcCheatPanel .cp-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:7px 9px;background:rgba(6,16,16,.48);border-bottom:1px solid rgba(255,255,255,.08);flex-shrink:0}
#lcCheatPanel .cp-tab{height:34px;padding:0 4px;border-radius:9px;border:1px solid transparent;background:transparent;color:#a8cac0;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:3px;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s}
#lcCheatPanel .cp-tab:hover{background:rgba(255,255,255,.08);color:#fff}
#lcCheatPanel .cp-tab[aria-selected=true]{background:linear-gradient(135deg,#188369,#126250);border-color:rgba(138,242,211,.35);color:#fff;box-shadow:0 3px 10px rgba(8,46,38,.45)}
#lcCheatPanel .cp-body{flex:1;min-height:0;overflow-y:auto;padding:10px 11px 12px;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;display:flex;flex-direction:column;gap:9px}
#lcCheatPanel .cp-pane[hidden]{display:none!important}
#lcCheatPanel .cp-pane{display:flex;flex-direction:column;gap:8px}
#lcCheatPanel .cp-sec{font-size:11.5px;font-weight:700;letter-spacing:.6px;color:#8ad4be;margin:3px 2px 1px;display:flex;align-items:center;justify-content:space-between}
#lcCheatPanel .cp-toggle{width:100%;height:auto;min-height:44px;padding:8px 11px;border-radius:11px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#eef8f5;display:flex;align-items:center;justify-content:space-between;gap:10px;text-align:left;cursor:pointer;white-space:normal}
#lcCheatPanel .cp-toggle:hover{background:rgba(255,255,255,.11)}
#lcCheatPanel .cp-toggle[aria-pressed=true]{background:rgba(23,130,103,.32);border-color:rgba(76,222,182,.55)}
#lcCheatPanel .cp-tinfo{display:flex;flex-direction:column;gap:2px;min-width:0}
#lcCheatPanel .cp-tinfo strong{font-size:12.5px;font-weight:700;color:#f5fbf8}
#lcCheatPanel .cp-tinfo small{font-size:11px;color:#9cc2b7;line-height:1.35}
#lcCheatPanel .cp-pill{flex-shrink:0;width:38px;height:21px;border-radius:99px;background:rgba(255,255,255,.18);position:relative;transition:background .15s}
#lcCheatPanel .cp-pill::after{content:'';position:absolute;top:2.5px;left:3px;width:16px;height:16px;border-radius:50%;background:#dbece6;transition:transform .16s}
#lcCheatPanel .cp-toggle[aria-pressed=true] .cp-pill{background:#23b28c}
#lcCheatPanel .cp-toggle[aria-pressed=true] .cp-pill::after{transform:translateX(16px);background:#fff}
#lcCheatPanel .cp-slider{padding:8px 11px;border-radius:11px;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);display:flex;flex-direction:column;gap:5px}
#lcCheatPanel .cp-shead{display:flex;align-items:center;justify-content:space-between;font-size:12.5px;font-weight:600}
#lcCheatPanel .cp-shead output{font-variant-numeric:tabular-nums;color:#6ef0c9;font-weight:700}
#lcCheatPanel input[type=range]{width:100%;height:22px;margin:0;accent-color:#26bd95;cursor:pointer}
`

const CHEAT_CSS_EXT = `
#lcCheatPanel .cp-row{display:grid;grid-template-columns:repeat(2,1fr);gap:6px}
#lcCheatPanel .cp-row-3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#lcCheatPanel .cp-row-4{display:grid;grid-template-columns:repeat(4,1fr);gap:5px}
#lcCheatPanel .cp-btn{height:35px;padding:0 9px;border-radius:10px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12);color:#e8f5f0;font-size:12px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:5px;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;transition:background .14s,border-color .14s}
#lcCheatPanel .cp-btn:hover{background:rgba(255,255,255,.16);border-color:rgba(255,255,255,.26)}
#lcCheatPanel .cp-btn:disabled{opacity:.42;cursor:not-allowed}
#lcCheatPanel .cp-btn[aria-pressed=true],#lcCheatPanel .cp-btn.active{background:linear-gradient(135deg,#1b9174,#136753);border-color:rgba(128,243,210,.55);color:#fff}
#lcCheatPanel .cp-btn.hero{height:40px;font-size:13px;background:linear-gradient(135deg,#1d9e7e,#0f6a56);border-color:rgba(146,247,218,.5);color:#fff;box-shadow:0 4px 14px rgba(13,92,74,.45)}
#lcCheatPanel .cp-btn.hero:hover{background:linear-gradient(135deg,#24b490,#137e66)}
#lcCheatPanel .cp-btn.gold{background:rgba(232,184,74,.18);border-color:rgba(244,202,102,.42);color:#fde6a8}
#lcCheatPanel .cp-btn.gold:hover{background:rgba(232,184,74,.3)}
#lcCheatPanel .cp-btn.danger{background:rgba(208,74,64,.22);border-color:rgba(242,126,118,.4);color:#ffd2ce}
#lcCheatPanel .cp-btn.danger:hover{background:rgba(208,74,64,.36)}
#lcCheatPanel .cp-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}
#lcCheatPanel .cp-xyz{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
#lcCheatPanel .cp-xyz label{display:flex;flex-direction:column;gap:3px;font-size:11px;color:#9cc2b7;font-weight:600}
#lcCheatPanel .cp-xyz input{width:100%;height:34px;padding:0 8px;border-radius:9px;background:rgba(4,14,14,.68);border:1px solid rgba(255,255,255,.16);color:#f4fbf8;font:600 12.5px system-ui;font-variant-numeric:tabular-nums;-webkit-user-select:text;user-select:text}
#lcCheatPanel .cp-xyz input:focus{outline:1.5px solid #35d4a8;border-color:#35d4a8}
#lcCheatPanel .cp-wp{display:flex;flex-direction:column;gap:5px}
#lcCheatPanel .cp-wp-row{display:flex;align-items:center;gap:5px;padding:5px 7px;border-radius:10px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09)}
#lcCheatPanel .cp-wp-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
#lcCheatPanel .cp-wp-meta b{font-size:11.5px;color:#dff2ec}
#lcCheatPanel .cp-wp-meta span{font-size:10.5px;color:#8cb3a8;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#lcCheatPanel .cp-wp-row .cp-btn{height:28px;padding:0 7px;font-size:11px;flex-shrink:0}
#lcFpsHud{position:fixed;top:calc(var(--gap,16px) + 118px);left:var(--edge,16px);z-index:24;pointer-events:none;padding:6px 10px;border-radius:11px;background:rgba(9,24,23,.82);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border:1px solid rgba(255,255,255,.14);box-shadow:0 6px 20px rgba(0,0,0,.34);color:#e6f6f0;font:600 11.5px/1.45 ui-monospace,Consolas,"Microsoft YaHei",monospace;font-variant-numeric:tabular-nums;display:flex;flex-direction:column;gap:2px;max-width:calc(100vw - 28px)}
#lcFpsHud .fps-main{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#lcFpsHud .fps-val{font-weight:800;font-size:13px;color:#4be8b8}
#lcFpsHud .fps-val.warn{color:#f5c556}
#lcFpsHud .fps-val.low{color:#ff7b72}
#lcFpsHud .fps-sub{font-size:10.5px;color:#9fc4b9}
@media(max-width:640px){
 #lcCheatPanel{top:auto;left:10px;right:10px;bottom:max(10px,env(safe-area-inset-bottom));width:auto;max-height:min(74dvh,540px);border-radius:16px}
 #lcCheatPanel .cp-kbd{display:none}
 #lcFpsHud{top:calc(var(--gap,12px) + 138px);left:var(--edge,12px);padding:5px 8px;font-size:10.5px}
}
@media(max-height:500px) and (orientation:landscape){
 #lcCheatPanel{top:52px;right:12px;left:auto;bottom:10px;width:min(352px,calc(100vw - 24px));max-height:calc(100dvh - 62px)}
 #lcCheatPanel .cp-head{padding:7px 10px}
 #lcCheatPanel .cp-tabs{padding:5px 7px}
 #lcCheatPanel .cp-tab{height:30px;font-size:11.5px}
 #lcCheatPanel .cp-body{padding:8px 9px 10px;gap:7px}
 #lcCheatPanel .cp-btn{height:32px;font-size:11.5px}
 #lcFpsHud{top:96px;left:var(--edge,12px)}
}
body.sim-landscape #lcCheatPanel{position:absolute;top:50px;right:var(--edge-r,12px);left:auto;bottom:10px;width:min(356px,calc(var(--sim-w,100vh) - 24px));max-height:calc(var(--sim-h,100vw) - 60px);pointer-events:auto}
body.sim-landscape #lcCheatPanel .cp-kbd{display:none}
body.sim-landscape #lcCheatPanel .cp-head{padding:7px 10px}
body.sim-landscape #lcCheatPanel .cp-tabs{padding:5px 7px}
body.sim-landscape #lcCheatPanel .cp-tab{height:30px;font-size:11.5px}
body.sim-landscape #lcCheatPanel .cp-body{padding:8px 9px 10px;gap:7px}
body.sim-landscape #lcCheatPanel .cp-btn{height:32px;font-size:11.5px}
body.sim-landscape #lcFpsHud{position:absolute;top:88px;left:var(--edge-l,12px);padding:4px 8px;font-size:10.5px;max-width:calc(var(--sim-w,100vh) - 24px)}
`

function injectStyles() {
 if (typeof document === 'undefined' || document.getElementById('lc-cheat-style')) return null
 const style = document.createElement('style')
 style.id = 'lc-cheat-style'
 style.textContent = CHEAT_CSS_CORE + CHEAT_CSS_EXT
 document.head.appendChild(style)
 return style
}

function el(tag, attrs, text) {
 const node = document.createElement(tag)
 if (attrs) {
  for (const [k, v] of Object.entries(attrs)) {
   if (v !== undefined && v !== null) node.setAttribute(k, String(v))
  }
 }
 if (text !== undefined) node.textContent = text
 return node
}

function mkBtn(text, cls, onClick, attrs) {
 const btn = el('button', { type: 'button', class: cls, ...attrs }, text)
 btn.onclick = onClick
 return btn
}

function mkToggle(title, subtitle, onClick, attrs) {
 const btn = el('button', { type: 'button', class: 'cp-toggle', 'aria-pressed': 'false', ...attrs })
 const info = el('span', { class: 'cp-tinfo' })
 info.append(el('strong', null, title))
 if (subtitle) info.append(el('small', null, subtitle))
 btn.append(info, el('span', { class: 'cp-pill', 'aria-hidden': 'true' }))
 btn.onclick = onClick
 return btn
}

function mkSlider(label, { id, min, max, step, value, fmt, onInput }) {
 const wrap = el('div', { class: 'cp-slider' })
 const head = el('div', { class: 'cp-shead' })
 const out = el('output', { for: id }, fmt(value))
 head.append(el('label', { for: id }, label), out)
 const input = el('input', { id, type: 'range', min, max, step, value })
 input.oninput = () => {
  const num = parseFloat(input.value)
  out.textContent = fmt(num)
  onInput(num)
 }
 wrap.append(head, input)
 return { wrap, input, out, fmt }
}

export function createCheatPanel({ getState, actions, toast, audio } = {}) {
 const act = actions || {}
 const readState = typeof getState === 'function' ? getState : () => ({})
 const notify = typeof toast === 'function' ? toast : () => {}
 const clickSfx = () => { try { audio?.playClick?.() } catch {} }
 const styleEl = injectStyles()

 const cheats = { ...DEFAULT_CHEATS }
 let waypoints = loadWaypoints()
 let panelOpen = false
 let activeTab = 'move'

 const toggleRefs = {}
 const sliderRefs = {}
 const lightBtns = []
 const seasonBtns = []
 const qualityBtns = []
 let bikeBtn = null
 let pauseBtn = null
 let wpListEl = null
 let tpInputs = null
 let panel = null
 let hudEl = null
 let hudNodes = null
 const tabBtns = {}
 const panes = {}

  function getCheats() { return { ...cheats } }

 function syncControls() {
  for (const [k, btn] of Object.entries(toggleRefs)) {
   btn.setAttribute('aria-pressed', cheats[k] ? 'true' : 'false')
  }
  for (const [k, s] of Object.entries(sliderRefs)) {
   s.input.value = String(cheats[k])
   s.out.textContent = s.fmt(cheats[k])
  }
  if (hudEl) hudEl.hidden = !cheats.fpsHud
 }

 function emitCheat(key, val) {
  const map = {
   fly: act.setFly, noclip: act.setNoclip, speedMul: act.setSpeedMul,
   jumpMul: act.setJumpMul, lowGravity: act.setLowGravity,
   autoFps: act.setAutoFps, fpsHud: act.setFpsHud, sensitivity: act.setSensitivity,
  }
  try { map[key]?.(val) } catch {}
  try { act.onCheatChange?.(key, val, getCheats()) } catch {}
 }

 function setCheat(key, value, opts = {}) {
  if (!(key in DEFAULT_CHEATS)) return undefined
  let next
  if (key === 'speedMul') next = Math.round(clamp(Number(value) || 1, 1, 5) * 100) / 100
  else if (key === 'jumpMul') next = Math.round(clamp(Number(value) || 1, 1, 4) * 100) / 100
  else if (key === 'sensitivity') next = Math.round(clamp(Number(value) || 1, 0.3, 2.5) * 10) / 10
  else next = !!value
  cheats[key] = next
  syncControls()
  if (opts.emit !== false) emitCheat(key, next)
  return next
 }

 function resetCheats(opts = {}) {
  for (const [k, v] of Object.entries(DEFAULT_CHEATS)) {
   cheats[k] = v
   if (opts.emit !== false) emitCheat(k, v)
  }
  try { if (opts.emit !== false) act.onResetCheats?.(getCheats()) } catch {}
  syncUI()
  if (!opts.silent) { clickSfx(); notify('已重置所有作弊项') }
  return getCheats()
 }

 function readCurrentPos() {
  const st = readState() || {}
  const p = st.pos
  if (Array.isArray(p) && p.length >= 3) {
   return { x: +p[0] || 0, y: +p[1] || 0, z: +p[2] || 0, yaw: Number.isFinite(st.yaw) ? +st.yaw : undefined }
  }
  if (p && typeof p === 'object') {
   return { x: +p.x || 0, y: +p.y || 0, z: +p.z || 0, yaw: Number.isFinite(st.yaw ?? p.yaw) ? +(st.yaw ?? p.yaw) : undefined }
  }
  return { x: 0, y: 0, z: 0, yaw: undefined }
 }

 function fillCoordsFromCurrent(silent = false) {
  if (!tpInputs) return
  const p = readCurrentPos()
  tpInputs.x.value = p.x.toFixed(1)
  tpInputs.y.value = p.y.toFixed(1)
  tpInputs.z.value = p.z.toFixed(1)
  if (!silent) { clickSfx(); notify(`已读取当前坐标 (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`) }
 }

 function runTeleport(target) {
  clickSfx()
  if (target.fly && !cheats.fly) setCheat('fly', true, { silent: true })
  try { act.teleportTo?.({ ...target }) } catch {}
  if (target.label) notify(`已传送至：${target.label}`)
 }

 function switchTab(id) {
  activeTab = id
  for (const [k, btn] of Object.entries(tabBtns)) {
   btn.setAttribute('aria-selected', k === id ? 'true' : 'false')
  }
  for (const [k, pane] of Object.entries(panes)) {
   pane.hidden = k !== id
  }
 }
  function renderWaypoints() {
  if (!wpListEl) return
  wpListEl.textContent = ''
  for (let i = 0; i < WAYPOINT_COUNT; i++) {
   const slot = waypoints[i]
   const row = el('div', { class: 'cp-wp-row', 'data-slot': i })
   const meta = el('div', { class: 'cp-wp-meta' })
   meta.append(
    el('b', null, `锚点 #${i + 1}`),
    el('span', null, slot ? `${slot.x.toFixed(1)}, ${slot.y.toFixed(1)}, ${slot.z.toFixed(1)}` : '空槽位'),
   )
   const saveBtn = mkBtn('保存锚点', 'cp-btn', () => {
    const p = readCurrentPos()
    waypoints[i] = { x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), yaw: p.yaw }
    saveWaypoints(waypoints)
    renderWaypoints()
    clickSfx()
    notify(`已保存锚点 #${i + 1}`)
   }, { 'data-wp-save': i })
   const goBtn = mkBtn('传送', 'cp-btn', () => {
    if (!waypoints[i]) return
    runTeleport({ ...waypoints[i], label: `锚点 #${i + 1}` })
   }, { 'data-wp-go': i })
   goBtn.disabled = !slot
   const delBtn = mkBtn('删除', 'cp-btn danger', () => {
    if (!waypoints[i]) return
    waypoints[i] = null
    saveWaypoints(waypoints)
    renderWaypoints()
    clickSfx()
    notify(`已删除锚点 #${i + 1}`)
   }, { 'data-wp-del': i })
   delBtn.disabled = !slot
   row.append(meta, saveBtn, goBtn, delBtn)
   wpListEl.append(row)
  }
 }

 function syncUI() {
  const st = readState() || {}
  if (typeof st.autoFps === 'boolean' && st.autoFps !== cheats.autoFps) cheats.autoFps = st.autoFps
  if (Number.isFinite(st.sensitivity)) {
   const s = Math.round(clamp(st.sensitivity, 0.3, 2.5) * 10) / 10
   if (s !== cheats.sensitivity) cheats.sensitivity = s
  }
  syncControls()
  lightBtns.forEach((b, idx) => b.setAttribute('aria-pressed', st.light === idx ? 'true' : 'false'))
  seasonBtns.forEach(({ btn, key }) => btn.setAttribute('aria-pressed', st.season === key ? 'true' : 'false'))
  qualityBtns.forEach(({ btn, key }) => btn.setAttribute('aria-pressed', st.quality === key ? 'true' : 'false'))
  if (bikeBtn) {
   bikeBtn.setAttribute('aria-pressed', st.riding ? 'true' : 'false')
   bikeBtn.textContent = st.riding ? '🚲 下自行车' : '🚲 骑/下自行车'
  }
  if (pauseBtn) {
   pauseBtn.setAttribute('aria-pressed', st.paused ? 'true' : 'false')
   pauseBtn.textContent = st.paused ? '▶ 恢复校园时间' : '⏸ 冻结校园时间'
  }
  renderWaypoints()
 }

 function buildMovePane() {
  const pane = el('div', { class: 'cp-pane', 'data-pane': 'move' })
  toggleRefs.fly = mkToggle(
   '全角色自由飞行',
   '男/女/奶娃/骑车均可飞 · PC Space升 / Ctrl降 / Shift极速 · 手机右侧 ↑/↓',
   () => { clickSfx(); const v = setCheat('fly', !cheats.fly); notify(v ? '自由飞行已开启' : '自由飞行已关闭') },
   { 'data-cheat': 'fly' },
  )
  toggleRefs.noclip = mkToggle(
   '穿墙模式 (NoClip)',
   '无视建筑墙体与屋顶碰撞',
   () => { clickSfx(); const v = setCheat('noclip', !cheats.noclip); notify(v ? '穿墙模式已开启' : '穿墙模式已关闭') },
   { 'data-cheat': 'noclip' },
  )
  sliderRefs.speedMul = mkSlider('移速倍率', {
   id: 'lcCheatSpeed', min: 1.0, max: 5.0, step: 0.25, value: cheats.speedMul,
   fmt: v => `${v.toFixed(2)}×`,
   onInput: v => setCheat('speedMul', v),
  })
  sliderRefs.jumpMul = mkSlider('跳跃倍率', {
   id: 'lcCheatJump', min: 1.0, max: 4.0, step: 0.25, value: cheats.jumpMul,
   fmt: v => `${v.toFixed(2)}×`,
   onInput: v => setCheat('jumpMul', v),
  })
  toggleRefs.lowGravity = mkToggle(
   '月球低重力',
   '轻盈起跳与低重力缓降',
   () => { clickSfx(); const v = setCheat('lowGravity', !cheats.lowGravity); notify(v ? '月球低重力已开启' : '已恢复正常重力') },
   { 'data-cheat': 'lowGravity' },
  )
  const actRow = el('div', { class: 'cp-row' })
  bikeBtn = mkBtn('🚲 骑/下自行车', 'cp-btn', () => { clickSfx(); try { act.toggleBike?.() } catch {} syncUI() }, { 'data-action': 'toggleBike' })
  const laughBtn = mkBtn('😄 奶娃大笑', 'cp-btn', () => { clickSfx(); try { act.laugh?.() } catch {} }, { 'data-action': 'laugh' })
  actRow.append(bikeBtn, laughBtn)
  pane.append(toggleRefs.fly, toggleRefs.noclip, sliderRefs.speedMul.wrap, sliderRefs.jumpMul.wrap, toggleRefs.lowGravity, actRow)
  return pane
 }

  function buildTpPane() {
  const pane = el('div', { class: 'cp-pane', 'data-pane': 'tp', hidden: '' })
  const blinkBtn = mkBtn('🎯 准星「指哪传哪」', 'cp-btn hero', () => {
   clickSfx()
   try { act.blinkCrosshair?.() } catch {}
  }, { id: 'lcBlinkBtn', 'data-action': 'blinkCrosshair' })
  pane.append(blinkBtn)

  for (const grp of TELEPORT_GROUPS) {
   pane.append(el('div', { class: 'cp-sec' }, grp.title))
   const grid = el('div', { class: 'cp-grid' })
   for (const item of grp.items) {
    const label = item.fly ? `✈ ${item.label}` : item.label
    grid.append(mkBtn(label, 'cp-btn', () => runTeleport(item), { 'data-tp': item.label }))
   }
   pane.append(grid)
  }

  pane.append(el('div', { class: 'cp-sec' }, '自定义坐标传送'))
  const xyz = el('div', { class: 'cp-xyz' })
  const mkNum = (axis, id, def) => {
   const lb = el('label', null, axis)
   const inp = el('input', { id, type: 'number', step: '0.5', value: String(def) })
   lb.append(inp)
   xyz.append(lb)
   return inp
  }
  tpInputs = {
   x: mkNum('X 东/西', 'lcTpX', 104),
   y: mkNum('Y 高度', 'lcTpY', 0),
   z: mkNum('Z 南/北', 'lcTpZ', 297),
  }
  const xyzRow = el('div', { class: 'cp-row' })
  xyzRow.append(
   mkBtn('📌 读取当前坐标', 'cp-btn', () => fillCoordsFromCurrent(false), { 'data-action': 'readCoords' }),
   mkBtn('⚡ 传送到此坐标', 'cp-btn hero', () => {
    const x = parseFloat(tpInputs.x.value)
    const y = parseFloat(tpInputs.y.value)
    const z = parseFloat(tpInputs.z.value)
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z)) {
     notify('请输入有效的 X / Y / Z 坐标')
     return
    }
    runTeleport({ x, y, z, label: `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})` })
   }, { 'data-action': 'tpCustom' }),
  )
  pane.append(xyz, xyzRow)

  pane.append(el('div', { class: 'cp-sec' }, '本地坐标锚点（5 槽位）'))
  wpListEl = el('div', { class: 'cp-wp', id: 'lcWaypointList' })
  pane.append(wpListEl)
  return pane
 }

  function buildWorldPane() {
  const pane = el('div', { class: 'cp-pane', 'data-pane': 'world', hidden: '' })
  pane.append(el('div', { class: 'cp-sec' }, '光照时段'))
  const lRow = el('div', { class: 'cp-row-3' })
  ;['☀ 晴昼', '🌇 落日', '🌙 夜色'].forEach((label, i) => {
   const btn = mkBtn(label, 'cp-btn', () => { clickSfx(); try { act.setLight?.(i) } catch {} syncUI() }, { 'data-light': i, 'aria-pressed': 'false' })
   lightBtns.push(btn)
   lRow.append(btn)
  })
  pane.append(lRow)

  pane.append(el('div', { class: 'cp-sec' }, '校园四季'))
  const sRow = el('div', { class: 'cp-row-4' })
  ;[['spring', '🌸 春'], ['summer', '🌿 夏'], ['autumn', '🍁 秋'], ['winter', '❄ 冬']].forEach(([key, label]) => {
   const btn = mkBtn(label, 'cp-btn', () => { clickSfx(); try { act.setSeason?.(key) } catch {} syncUI() }, { 'data-season': key, 'aria-pressed': 'false' })
   seasonBtns.push({ btn, key })
   sRow.append(btn)
  })
  pane.append(sRow)

  pane.append(el('div', { class: 'cp-sec' }, '天气与时间控制'))
  const wRow = el('div', { class: 'cp-row' })
  wRow.append(
   mkBtn('❄ 暴雪 100%', 'cp-btn', () => { clickSfx(); try { act.setSnow?.(100) } catch {} syncUI() }, { 'data-action': 'snow100' }),
   mkBtn('🌤 停雪', 'cp-btn', () => { clickSfx(); try { act.setSnow?.(0) } catch {} syncUI() }, { 'data-action': 'snow0' }),
  )
  pauseBtn = mkBtn('⏸ 冻结校园时间', 'cp-btn', () => { clickSfx(); try { act.togglePause?.() } catch {} syncUI() }, { 'data-action': 'togglePause', 'aria-pressed': 'false' })
  pane.append(wRow, pauseBtn)

  pane.append(el('div', { class: 'cp-sec' }, '趣味解锁与重置'))
  const uRow = el('div', { class: 'cp-row' })
  uRow.append(
   mkBtn('🏅 解锁全部 16 印章', 'cp-btn gold', () => { clickSfx(); try { act.unlockAllPassport?.() } catch {} }, { 'data-action': 'unlockPassport' }),
   mkBtn('✨ 集齐 12 青春碎片', 'cp-btn gold', () => { clickSfx(); try { act.unlockAllShards?.() } catch {} }, { 'data-action': 'unlockShards' }),
   mkBtn('💳 食堂饭卡 +¥999', 'cp-btn gold', () => { clickSfx(); try { act.addCanteenMoney?.(999) } catch {} }, { 'data-action': 'addMoney' }),
   mkBtn('↺ 一键重置作弊项', 'cp-btn danger', () => resetCheats(), { 'data-action': 'resetCheats' }),
  )
  pane.append(uRow)
  return pane
 }

 function buildPerfPane() {
  const pane = el('div', { class: 'cp-pane', 'data-pane': 'perf', hidden: '' })
  pane.append(el('div', { class: 'cp-sec' }, '画质档位'))
  const qRow = el('div', { class: 'cp-row-3' })
  ;[['low', '流畅'], ['medium', '标准'], ['high', '精致']].forEach(([key, label]) => {
   const btn = mkBtn(label, 'cp-btn', () => { clickSfx(); try { act.setQuality?.(key) } catch {} syncUI() }, { 'data-quality': key, 'aria-pressed': 'false' })
   qualityBtns.push({ btn, key })
   qRow.append(btn)
  })
  pane.append(qRow)

  toggleRefs.autoFps = mkToggle(
   '45–60 FPS 智能稳帧',
   '自动调节动态分辨率保持流畅帧率',
   () => { clickSfx(); const v = setCheat('autoFps', !cheats.autoFps); notify(v ? '智能稳帧已开启' : '智能稳帧已关闭') },
   { 'data-cheat': 'autoFps' },
  )
  toggleRefs.fpsHud = mkToggle(
   '实时 FPS 性能监视器',
   '左上角显示帧率、耗时、Draw Calls 与坐标',
   () => { clickSfx(); const v = setCheat('fpsHud', !cheats.fpsHud); notify(v ? 'FPS 监视器已开启' : 'FPS 监视器已关闭') },
   { 'data-cheat': 'fpsHud' },
  )
  sliderRefs.sensitivity = mkSlider('视角灵敏度', {
   id: 'lcCheatSens', min: 0.3, max: 2.5, step: 0.1, value: cheats.sensitivity,
   fmt: v => `${v.toFixed(1)}×`,
   onInput: v => setCheat('sensitivity', v),
  })
  pane.append(toggleRefs.autoFps, toggleRefs.fpsHud, sliderRefs.sensitivity.wrap)
  return pane
 }

  function mountDom() {
  if (typeof document === 'undefined') return
  const host = document.getElementById('ui') || document.body
  document.getElementById('lcCheatPanel')?.remove()
  document.getElementById('lcFpsHud')?.remove()

  panel = el('aside', { id: 'lcCheatPanel', role: 'dialog', 'aria-label': '作弊控制台', hidden: '' })
  const head = el('div', { class: 'cp-head' })
  const title = el('div', { class: 'cp-title' })
  title.append(el('span', null, '⚡ 作弊控制台'), el('span', { class: 'cp-kbd' }, 'Tab'))
  const closeBtn = mkBtn('✕', 'cp-close', () => close(), { id: 'lcCheatClose', 'aria-label': '关闭作弊菜单' })
  head.append(title, closeBtn)

  const tabs = el('div', { class: 'cp-tabs', role: 'tablist', 'aria-label': '作弊功能分类' })
  ;[
   ['move', '🚀 飞行'],
   ['tp', '📍 传送'],
   ['world', '🌤 世界'],
   ['perf', '📊 帧率'],
  ].forEach(([id, label]) => {
   const btn = mkBtn(label, 'cp-tab', () => { clickSfx(); switchTab(id) }, {
    role: 'tab', 'data-tab': id, 'aria-selected': id === activeTab ? 'true' : 'false',
   })
   tabBtns[id] = btn
   tabs.append(btn)
  })

  const body = el('div', { class: 'cp-body' })
  panes.move = buildMovePane()
  panes.tp = buildTpPane()
  panes.world = buildWorldPane()
  panes.perf = buildPerfPane()
  body.append(panes.move, panes.tp, panes.world, panes.perf)
  panel.append(head, tabs, body)

  const stopEv = e => e.stopPropagation()
  ;['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach(t => panel.addEventListener(t, stopEv))
  panel.addEventListener('keydown', e => {
   if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return }
   if (e.key !== 'Tab') e.stopPropagation()
  })

  hudEl = el('div', { id: 'lcFpsHud', hidden: '', 'aria-live': 'off' })
  const mainRow = el('div', { class: 'fps-main' })
  const fpsVal = el('span', { class: 'fps-val' }, '-- FPS')
  const metaVal = el('span', null, '0.0 ms · 0 calls · 0k tris')
  const subRow = el('div', { class: 'fps-sub' }, '画质: 标准 · 缩放 100% · XYZ (0, 0, 0)')
  mainRow.append(fpsVal, metaVal)
  hudEl.append(mainRow, subRow)
  hudNodes = { fpsVal, metaVal, subRow }

  host.append(panel, hudEl)
 }
  function open() {
  if (panelOpen) { syncUI(); return true }
  panelOpen = true
  if (panel) panel.hidden = false
  syncUI()
  fillCoordsFromCurrent(true)
  clickSfx()
  try { act.onOpen?.() } catch {}
  return true
 }

 function close() {
  if (!panelOpen) return false
  panelOpen = false
  if (panel) panel.hidden = true
  try { act.onClose?.() } catch {}
  return false
 }

 function toggle() { return panelOpen ? close() : open() }
 function isOpen() { return panelOpen }

 const Q_NAMES = { low: '流畅', medium: '标准', high: '精致' }

 function updateHud({ fps, frameMs, calls, tris, pos, quality, resScale } = {}) {
  if (!cheats.fpsHud || !hudEl || !hudNodes) return
  const f = Number.isFinite(fps) ? Math.round(fps) : 0
  hudNodes.fpsVal.textContent = `${f} FPS`
  hudNodes.fpsVal.className = f < 30 ? 'fps-val low' : f < 45 ? 'fps-val warn' : 'fps-val'
  const ms = Number.isFinite(frameMs) ? frameMs.toFixed(1) : '0.0'
  const c = Number.isFinite(calls) ? Math.round(calls) : 0
  const tk = Number.isFinite(tris) ? `${(tris / 1000).toFixed(tris >= 100000 ? 0 : 1)}k` : '0k'
  hudNodes.metaVal.textContent = `${ms} ms · ${c} calls · ${tk} tris`
  const qText = Q_NAMES[quality] || quality || '标准'
  const rs = Number.isFinite(resScale) ? `${Math.round(resScale * 100)}%` : '100%'
  let px = 0, py = 0, pz = 0
  if (Array.isArray(pos) && pos.length >= 3) { px = +pos[0] || 0; py = +pos[1] || 0; pz = +pos[2] || 0 }
  else if (pos && typeof pos === 'object') { px = +pos.x || 0; py = +pos.y || 0; pz = +pos.z || 0 }
  hudNodes.subRow.textContent = `画质: ${qText} · 缩放 ${rs} · XYZ (${px.toFixed(1)}, ${py.toFixed(1)}, ${pz.toFixed(1)})`
 }

 function dispose() {
  if (panelOpen) close()
  panel?.remove()
  hudEl?.remove()
  styleEl?.remove()
  panel = hudEl = hudNodes = wpListEl = tpInputs = null
 }

 mountDom()
 syncUI()

 return {
  open,
  close,
  toggle,
  isOpen,
  getCheats,
  setCheat,
  resetCheats,
  syncUI,
  updateHud,
  dispose,
 }
}
