// Unified Campus Interaction Engine: hotspots, zone context bars, sitting pose lock, and 3D-to-2D world bubbles.
// Pure ES module, zero external dependencies, offline single-file HTML safe.

export const INTERACT_ICONS = {
 ac: 'M3 4h18v10H3zM3 10h18M7 17v2m5-2v4m5-4v2',
 frontDoor: 'M13 4h3a2 2 0 0 1 2 2v14M2 20h20M13 4l-7 2v14l7-2V4M10 12h.01',
 backDoor: 'M11 4H8a2 2 0 0 0-2 2v14M2 20h20M11 4l7 2v14l-7-2V4M14 12h.01',
 light: 'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2',
 fan: 'M12 12a2 2 0 1 0 0 .01M12 10c0-3 1.5-6 4-6s2 3 0 6m-2 2c3 0 6 1.5 6 4s-3 2-6 0m-2-2c0 3-1.5 6-4 6s-2-3 0-6m2-2c-3 0-6-1.5-6-4s3-2 6 0',
 curtain: 'M3 4h18M5 4v16c3-1 4-4 4-8V4m10 0v16c-3-1-4-4-4-8V4',
 board: 'M3 5h18v12H3zM12 5v12M8 21l4-4 4 4',
 screen: 'M2 4h20v13H2zM8 21h8M12 17v4',
 sit: 'M6 4v9h12M6 13l-1 7M18 13l1 7M8 9h8',
 ball: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
 racket: 'M14 4a5 5 0 1 1-7 7 5 5 0 0 1 7-7ZM12 12l7 7M17 19l3-3',
 run: 'M14 4a1.8 1.8 0 1 1-3.6 0A1.8 1.8 0 1 1 14 4M7 11l3-2 4 2 3-2M10 11l-2 5-3 2M13 13l3 3-1 5',
 flag: 'M5 3v18M5 4h12l-2 4 2 4H5',
 music: 'M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm11-2a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0ZM9 18V6l11-2v12',
 food: 'M4 11h16a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6ZM3 11h18M8 7V5m4 2V4m4 2V5',
 mic: 'M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3ZM6 11a6 6 0 0 0 12 0M12 17v4M8 21h8',
 sparkle: 'M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4Z',
 exit: 'M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M16 17l5-5-5-5M21 12H9',
 default: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20ZM12 8v4m0 4h.01',
}

const _projOut = { x: 0, y: 0, z: 0, dist: 0, visible: false }

function readPos(raw, ctx, out) {
 const v = typeof raw === 'function' ? raw(ctx) : raw
 if (!v) return null
 if (Array.isArray(v)) {
  out.x = +v[0] || 0; out.y = v.length > 2 ? (+v[1] || 0) : 0; out.z = +(v.length > 2 ? v[2] : v[1]) || 0
  return out
 }
 if (typeof v.x === 'number' && typeof v.z === 'number') {
  out.x = v.x; out.y = typeof v.y === 'number' ? v.y : 0; out.z = v.z
  return out
 }
 return null
}

function keyToCode(key, explicit) {
 if (explicit) return explicit
 if (!key) return 'KeyF'
 const k = String(key).trim()
 if (k === '空格' || k.toLowerCase() === 'space') return 'Space'
 if (/^[a-z]$/i.test(k)) return 'Key' + k.toUpperCase()
 if (/^[0-9]$/.test(k)) return 'Digit' + k
 return k
}

function project3D(x, y, z, camera) {
 const ve = camera?.matrixWorldInverse?.elements
 const pe = camera?.projectionMatrix?.elements
 if (!ve || !pe) { _projOut.visible = false; return _projOut }
 const vx = ve[0] * x + ve[4] * y + ve[8] * z + ve[12]
 const vy = ve[1] * x + ve[5] * y + ve[9] * z + ve[13]
 const vz = ve[2] * x + ve[6] * y + ve[10] * z + ve[14]
 const wClip = pe[3] * vx + pe[7] * vy + pe[11] * vz + pe[15]
 if (wClip <= 1e-4) { _projOut.visible = false; return _projOut }
 const invW = 1 / wClip
 const nz = (pe[2] * vx + pe[6] * vy + pe[10] * vz + pe[14]) * invW
 _projOut.x = (pe[0] * vx + pe[4] * vy + pe[8] * vz + pe[12]) * invW
 _projOut.y = (pe[1] * vx + pe[5] * vy + pe[9] * vz + pe[13]) * invW
 _projOut.z = nz
 _projOut.dist = Math.hypot(vx, vy, vz)
 _projOut.visible = nz >= -1 && nz <= 1
 return _projOut
}

const MOVE_CODES = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

export function createSitState({ toast, audio, onChange } = {}) {
 let seat = null
 let standCooldownUntil = 0
 const tmpPos = { x: 0, y: 0, z: 0 }
 const tmpStand = { x: 0, y: 0, z: 0 }

 function sitAt(opts) {
  if (!opts) return null
  const p = readPos(opts.pos, null, tmpPos)
  if (!p) return null
  if (seat) standUp({ silent: true, switching: true })
  const yaw = typeof opts.yaw === 'number' ? opts.yaw : 0
  const offsetY = typeof opts.offsetY === 'number' ? opts.offsetY : 0
  const prev = opts.standPos ? readPos(opts.standPos, null, tmpStand)
   : opts.prevPos ? readPos(opts.prevPos, null, tmpStand) : null
  const standPos = prev
   ? { x: prev.x, y: prev.y, z: prev.z }
   : { x: p.x + Math.sin(yaw) * 0.48, y: p.y, z: p.z + Math.cos(yaw) * 0.48 }
  seat = {
   pos: { x: p.x, y: p.y, z: p.z },
   yaw,
   offsetY,
   label: opts.label || '座位',
   standLabel: opts.standLabel || '站起',
   seatId: opts.seatId || null,
   standPos,
   onStand: typeof opts.onStand === 'function' ? opts.onStand : null,
   since: performance.now(),
  }
  if (!opts.silent) {
   audio?.playClick?.()
   if (opts.msg !== false) toast?.(opts.msg || `已坐下 · ${seat.label}`)
  }
  onChange?.(seat)
  return seat
 }

 function standUp(opts = {}) {
  if (!seat) return false
  const prev = seat
  seat = null
  standCooldownUntil = performance.now() + 260
  prev.onStand?.(prev, opts)
  onChange?.(null)
  if (!opts.silent) {
   audio?.playClick?.()
   if (opts.msg) toast?.(opts.msg)
  }
  return { ok: true, standPos: prev.standPos, seat: prev }
 }

 return {
  sitAt,
  standUp,
  isSitting: () => seat !== null,
  getSeat: () => seat,
  canSit: () => seat === null && performance.now() >= standCooldownUntil,
  isMoveKey: code => MOVE_CODES.has(code),
  applyToPlayer(focus, setYaw) {
   if (!seat) return false
   if (focus?.set) focus.set(seat.pos.x, seat.pos.y + seat.offsetY, seat.pos.z)
   if (typeof setYaw === 'function') setYaw(seat.yaw)
   return true
  },
 }
}

function ensureInteractStyles() {
 if (typeof document === 'undefined' || document.getElementById('campus-interact-style')) return
 const style = document.createElement('style')
 style.id = 'campus-interact-style'
 style.textContent = [
  '.world-bubbles{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:2}',
  '.world-bubbles[data-root=body]{position:fixed}',
  '.wb-node{position:absolute;left:0;top:0;will-change:transform,opacity;max-width:210px;padding:6px 11px;border-radius:14px;font:600 12px/1.35 "Microsoft YaHei",sans-serif;text-align:center;box-shadow:0 4px 14px rgba(14,38,34,.22);white-space:pre-line;word-break:break-word;transform-origin:50% 100%}',
  '.wb-node[hidden]{display:none}',
  '.wb-node .wb-speaker{display:block;font-size:10px;font-weight:700;opacity:.72;margin-bottom:1px}',
  '.wb-node .wb-speaker:empty{display:none}',
  '.wb-node[data-kind=chat]{background:#fffef8f0;color:#173d36;border:1px solid #d9e3da}',
  '.wb-node[data-kind=chat]:after{content:"";position:absolute;left:50%;bottom:-6px;transform:translateX(-50%);border:6px solid transparent;border-top-color:#fffef8f0;border-bottom:0}',
  '.wb-node[data-kind=score]{background:linear-gradient(135deg,#136452,#1e8b70);color:#fff9dc;border:1px solid #ffe494;font-size:13px;letter-spacing:.3px}',
  '.wb-node[data-kind=record]{background:linear-gradient(135deg,#a9342b,#d45836);color:#fff7d6;border:1px solid #ffe184;font-size:13px;letter-spacing:.4px}',
  '.wb-node[data-kind=info]{background:#102f2ce6;color:#fffef4;border:1px solid rgba(255,255,255,.22)}',
 ].join('\n')
 document.head.append(style)
}

export function createWorldBubbleLayer(container, opts = {}) {
 ensureInteractStyles()
 const root = container || (typeof document !== 'undefined' ? (document.getElementById('ui') || document.body) : null)
 const maxPool = Math.max(1, opts.poolSize || 24)
 const layer = typeof document !== 'undefined' ? document.createElement('div') : null
 if (layer && root) {
  layer.className = 'world-bubbles'
  if (root === document.body) layer.dataset.root = 'body'
  layer.setAttribute('aria-hidden', 'true')
  root.append(layer)
 }

 const free = []
 const active = new Map()
 let seq = 0

 function createNode() {
  if (!layer) return null
  const el = document.createElement('div')
  el.className = 'wb-node'
  el.hidden = true
  const speakerEl = document.createElement('small')
  speakerEl.className = 'wb-speaker'
  const textEl = document.createElement('span')
  textEl.className = 'wb-text'
  el.append(speakerEl, textEl)
  layer.append(el)
  return { el, speakerEl, textEl, lastTransform: '', lastOpacity: '', lastHidden: true }
 }

 function acquireNode() {
  if (free.length) return free.pop()
  if (active.size < maxPool) return createNode()
  let oldestKey = null, oldestBorn = Infinity
  for (const [k, item] of active) {
   if (item.transient && item.born < oldestBorn) { oldestKey = k; oldestBorn = item.born }
  }
  if (oldestKey === null) {
   for (const [k, item] of active) {
    if (item.born < oldestBorn) { oldestKey = k; oldestBorn = item.born }
   }
  }
  if (oldestKey !== null) {
   const recycled = active.get(oldestKey)
   active.delete(oldestKey)
   return recycled.node
  }
  return null
 }

 function releaseItem(id, item) {
  active.delete(id)
  if (!item?.node) return
  if (!item.node.lastHidden) { item.node.el.hidden = true; item.node.lastHidden = true }
  free.push(item.node)
 }

 function applyContent(node, cfg) {
  if (!node) return
  const kind = cfg.kind || 'chat'
  if (node.el.dataset.kind !== kind) node.el.dataset.kind = kind
  const sp = cfg.speaker || ''
  if (node.speakerEl.textContent !== sp) node.speakerEl.textContent = sp
  const tx = cfg.text == null ? '' : String(cfg.text)
  if (node.textEl.textContent !== tx) node.textEl.textContent = tx
 }

 function show(id, cfg) {
  if (id == null || !cfg) return null
  let item = active.get(id)
  if (!item) {
   const node = acquireNode()
   if (!node) return null
   item = { id, node, born: performance.now(), age: 0, transient: false }
   active.set(id, item)
  }
  item.pos = cfg.pos
  item.offsetY = typeof cfg.offsetY === 'number' ? cfg.offsetY : 0
  item.ttl = cfg.ttl === undefined ? 3.2 : cfg.ttl
  item.rise = typeof cfg.rise === 'number' ? cfg.rise : 0
  item.maxDist = typeof cfg.maxDist === 'number' ? cfg.maxDist : 32
  item.transient = !!cfg.transient
  item.age = 0
  applyContent(item.node, cfg)
  return id
 }

 function pop(cfg) {
  if (!cfg) return null
  const id = '__pop_' + (++seq)
  return show(id, { kind: 'score', ttl: 1.35, rise: 44, maxDist: 64, ...cfg, transient: true })
 }

 function hide(id) {
  const item = active.get(id)
  if (item) releaseItem(id, item)
 }

 function clear() {
  for (const [id, item] of Array.from(active.entries())) releaseItem(id, item)
 }

 const tmpPos = { x: 0, y: 0, z: 0 }
 function update(camera, dt = 0, viewInfo = null) {
  const hiddenAll = !!(viewInfo?.hidden)
  const w = viewInfo?.width || (root?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0))
  const h = viewInfo?.height || (root?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 0))
  for (const [id, item] of Array.from(active.entries())) {
   item.age += dt
   if (item.ttl > 0 && item.ttl !== Infinity && item.age >= item.ttl) {
    releaseItem(id, item); continue
   }
   const node = item.node
   if (!node || hiddenAll || !camera || w <= 0 || h <= 0) {
    if (node && !node.lastHidden) { node.el.hidden = true; node.lastHidden = true }
    continue
   }
   const p = readPos(item.pos, null, tmpPos)
   const proj = p ? project3D(p.x, p.y + item.offsetY, p.z, camera) : null
   const sx = proj && proj.visible ? (proj.x + 1) * w * 0.5 : -999
   const sy = proj && proj.visible ? (1 - proj.y) * h * 0.5 : -999
   const ok = !!(proj?.visible && proj.dist <= item.maxDist && sx >= -80 && sx <= w + 80 && sy >= 12 && sy <= h + 40)
   if (!ok) {
    if (!node.lastHidden) { node.el.hidden = true; node.lastHidden = true }
    continue
   }
   if (node.lastHidden) { node.el.hidden = false; node.lastHidden = false }
   const t = item.ttl > 0 && item.ttl !== Infinity ? Math.min(1, item.age / item.ttl) : 0
   const yLift = item.rise ? item.rise * (1 - (1 - t) * (1 - t)) : 0
   const scale = Math.max(0.82, Math.min(1.06, 1.08 - proj.dist * 0.008))
   const tf = `translate3d(${Math.round(sx)}px,${Math.round(sy - yLift)}px,0) translate(-50%,-100%) scale(${scale.toFixed(2)})`
   if (node.lastTransform !== tf) { node.el.style.transform = tf; node.lastTransform = tf }
   const alpha = item.ttl > 0 && item.ttl !== Infinity && t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1
   const op = alpha.toFixed(2)
   if (node.lastOpacity !== op) { node.el.style.opacity = op; node.lastOpacity = op }
  }
 }

 return {
  layer,
  show,
  pop,
  hide,
  clear,
  count: () => active.size,
  update,
  destroy() { clear(); layer?.remove() },
 }
}

export function createInteractRegistry({
 promptEl = typeof document !== 'undefined' ? document.getElementById('boardPrompt') : null,
 barEl = typeof document !== 'undefined' ? document.getElementById('roomBar') : null,
 uiEl = typeof document !== 'undefined' ? document.getElementById('ui') : null,
 toast = null,
 audio = null,
 icons = null,
} = {}) {
 ensureInteractStyles()
 const iconMap = icons ? { ...INTERACT_ICONS, ...icons } : INTERACT_ICONS
 const hotspots = new Map()
 const zones = new Map()
 const zoneCache = new Map()
 const sitState = createSitState({ toast, audio })

 let activeHotspot = null
 let activeZone = null
 let lastPromptKey = ''
 let currentPromptText = ''
 let promptKbd = null
 let promptTextNode = null
 let lastCtx = { x: 0, y: 0, z: 0, walking: true, air: false }

 function registerHotspot(cfg) {
  if (!cfg?.id) throw new Error('registerHotspot requires an id')
  const strictKey = !!cfg.strictKey
  const rawKey = cfg.key == null || String(cfg.key).trim() === '' ? 'F' : String(cfg.key).trim()
  const key = !strictKey && rawKey.toUpperCase() === 'E' ? 'F' : rawKey
  const explicitCode = !strictKey && cfg.code === 'KeyE' && key === 'F' ? 'KeyF' : cfg.code
  const entry = {
   id: cfg.id,
   zone: cfg.zone || null,
   pos: cfg.pos || null,
   near: typeof cfg.near === 'function' ? cfg.near : null,
   radius: typeof cfg.radius === 'number' ? cfg.radius : 2.6,
   yRange: cfg.yRange === undefined ? 2.2 : cfg.yRange,
   label: cfg.label ?? cfg.id,
   key,
   code: keyToCode(key, explicitCode),
   strictKey,
   priority: typeof cfg.priority === 'number' ? cfg.priority : 0,
   enabled: cfg.enabled === undefined ? true : cfg.enabled,
   whenSitting: !!cfg.whenSitting,
   allowFly: !!cfg.allowFly,
   allowAir: !!cfg.allowAir,
   onTrigger: typeof cfg.onTrigger === 'function' ? cfg.onTrigger : null,
  }
  hotspots.set(entry.id, entry)
  return () => unregisterHotspot(entry.id)
 }

 function unregisterHotspot(id) {
  hotspots.delete(id)
  if (activeHotspot?.id === id) activeHotspot = null
 }

 function registerZone(cfg) {
  if (!cfg?.id || typeof cfg.contains !== 'function') throw new Error('registerZone requires id and contains(x,y,z)')
  const entry = {
   id: cfg.id,
   title: cfg.title || cfg.ariaLabel || '区域互动',
   priority: typeof cfg.priority === 'number' ? cfg.priority : 0,
   uiClass: cfg.uiClass || null,
   allowFly: !!cfg.allowFly,
   contains: cfg.contains,
   onEnter: typeof cfg.onEnter === 'function' ? cfg.onEnter : null,
   onLeave: typeof cfg.onLeave === 'function' ? cfg.onLeave : null,
   actions: cfg.actions || [],
  }
  zones.set(entry.id, entry)
  clearZoneCache(entry.id)
  return () => unregisterZone(entry.id)
 }

 function clearZoneCache(id) {
  const cached = zoneCache.get(id)
  if (cached) {
   for (const u of cached) u.btn.remove()
   zoneCache.delete(id)
  }
 }

 function unregisterZone(id) {
  if (activeZone?.id === id) setActiveZone(null, lastCtx)
  clearZoneCache(id)
  zones.delete(id)
 }

 function iconPathFor(action) {
  if (action.iconPath) return action.iconPath
  return iconMap[action.icon] || iconMap[action.id] || iconMap.default
 }

 function getZoneButtons(zone) {
  let list = zoneCache.get(zone.id)
  if (list) return list
  const actions = typeof zone.actions === 'function' ? zone.actions(lastCtx) : zone.actions
  list = []
  if (!barEl || typeof document === 'undefined') { zoneCache.set(zone.id, list); return list }
  for (const action of actions || []) {
   const btn = document.createElement('button')
   btn.type = 'button'
   btn.dataset.interactZone = zone.id
   btn.dataset.actionId = action.id
   const path = iconPathFor(action)
   btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`
   const textNode = document.createTextNode(action.name ?? action.id)
   btn.append(textNode)
   btn.onclick = () => triggerAction(zone.id, action.id)
   btn.hidden = true
   barEl.append(btn)
   list.push({ action, btn, textNode })
  }
  zoneCache.set(zone.id, list)
  return list
 }

 function isLegacyRoom302Active() {
  return !zones.has('room302') && !!uiEl?.classList.contains('in-302')
 }

 function syncZoneBar(ctx = lastCtx) {
  if (!barEl) return
  if (isLegacyRoom302Active()) {
   for (const list of zoneCache.values()) {
    for (const u of list) if (!u.btn.hidden) u.btn.hidden = true
   }
   delete barEl.dataset.interactZone
   return
  }
  const hiddenUI = !!ctx.uiHidden || !!ctx.dialogOpen
  let visibleCount = 0
  for (const [zid, list] of zoneCache) {
   const isCurrent = !hiddenUI && activeZone?.id === zid
   for (const u of list) {
    const a = u.action
    const vis = isCurrent && (a.visible === undefined ? true : (typeof a.visible === 'function' ? !!a.visible(ctx) : !!a.visible))
    if (u.btn.hidden === vis) u.btn.hidden = !vis
    if (!vis) continue
    visibleCount++
    const on = typeof a.getState === 'function' ? !!a.getState(ctx) : false
    u.btn.classList.toggle('active', on)
    const lbl = typeof a.label === 'function' ? a.label(ctx) : (a.label ?? a.name ?? a.id)
    if (u.btn.title !== lbl) u.btn.title = lbl
    const nm = typeof a.name === 'function' ? a.name(ctx) : (a.name ?? a.id)
    if (u.textNode.nodeValue !== nm) u.textNode.nodeValue = nm
    const dis = typeof a.disabled === 'function' ? !!a.disabled(ctx) : !!a.disabled
    if (u.btn.disabled !== dis) u.btn.disabled = dis
   }
  }
  const showBar = visibleCount > 0
  if (barEl.hidden === showBar) barEl.hidden = !showBar
  if (showBar && activeZone) {
   if (barEl.dataset.interactZone !== activeZone.id) barEl.dataset.interactZone = activeZone.id
   if (barEl.dataset.btnCount !== String(visibleCount)) barEl.dataset.btnCount = String(visibleCount)
   if (barEl.getAttribute('aria-label') !== activeZone.title) barEl.setAttribute('aria-label', activeZone.title)
  } else {
   delete barEl.dataset.interactZone
   delete barEl.dataset.btnCount
  }
 }

 function setActiveZone(next, ctx) {
  if (activeZone === next) return
  if (activeZone) {
   if (activeZone.uiClass) uiEl?.classList.remove(activeZone.uiClass)
   activeZone.onLeave?.(ctx)
  }
  activeZone = next
  if (activeZone) {
   getZoneButtons(activeZone)
   if (activeZone.uiClass) uiEl?.classList.add(activeZone.uiClass)
   activeZone.onEnter?.(ctx)
  }
 }

 function pickZone(ctx) {
  if (ctx.uiHidden || ctx.dialogOpen || isLegacyRoom302Active()) return null
  let best = null
  for (const zone of zones.values()) {
   if (!ctx.walking && !zone.allowFly) continue
   if (!zone.contains(ctx.x, ctx.y, ctx.z, ctx)) continue
   if (!best || zone.priority > best.priority) best = zone
  }
  return best
 }

 const tmpPos = { x: 0, y: 0, z: 0 }
 function pickHotspot(ctx) {
  if (ctx.uiHidden || ctx.dialogOpen) return null
  const sitting = sitState.isSitting()
  let best = null, bestPri = -Infinity, bestDist = Infinity
  for (const h of hotspots.values()) {
   if (!ctx.walking && !h.allowFly) continue
   if (ctx.air && !h.allowAir) continue
   if (sitting && !h.whenSitting) continue
   const ok = typeof h.enabled === 'function' ? h.enabled(ctx) : h.enabled
   if (!ok) continue
   let d = Infinity
   if (h.near) {
    const res = h.near(ctx.x, ctx.y, ctx.z, ctx)
    if (res === false || res == null || res < 0) continue
    d = typeof res === 'number' ? res : 0
   } else {
    const p = readPos(h.pos, ctx, tmpPos)
    if (!p) continue
    d = Math.hypot(ctx.x - p.x, ctx.z - p.z)
    if (d > h.radius) continue
    if (h.yRange != null) {
     const dy = ctx.y - p.y
     if (Array.isArray(h.yRange)) {
      if (dy < h.yRange[0] || dy > h.yRange[1]) continue
     } else if (Math.abs(dy) > h.yRange) continue
    }
   }
   if (h.priority > bestPri || (h.priority === bestPri && d < bestDist)) {
    best = h; bestPri = h.priority; bestDist = d
   }
  }
  return best
 }

 function computePrompt(ctx) {
  const sitting = sitState.isSitting() && ctx.walking && !ctx.uiHidden && !ctx.dialogOpen
  let key = '', label = ''
  if (activeHotspot) {
   key = activeHotspot.key || 'F'
   label = typeof activeHotspot.label === 'function' ? activeHotspot.label(ctx) : String(activeHotspot.label || '')
  } else if (sitting) {
   key = 'F'
   label = sitState.getSeat()?.standLabel || '站起'
  }
  label = label ? String(label).trim() : ''
  return { key, label }
 }

 function renderPrompt(ctx) {
  const { key, label } = computePrompt(ctx)
  currentPromptText = label
  if (!promptEl) return label
  const show = !!label
  if (show) {
   const pk = key + '|' + label
   if (pk !== lastPromptKey) {
    if (!promptKbd) {
     promptKbd = document.createElement('kbd')
     promptTextNode = document.createTextNode('')
     promptEl.replaceChildren(promptKbd, promptTextNode)
    }
    promptKbd.textContent = key
    promptTextNode.nodeValue = ' ' + label
    lastPromptKey = pk
   }
  }
  if (promptEl.hidden === show) promptEl.hidden = !show
  return label
 }

 function applyTriggerResult(res, defaultSound = true) {
  if (!res) { if (defaultSound) audio?.playClick?.(); return res }
  if (res.msg) toast?.(res.msg)
  if (defaultSound && !res.silent && res.ok !== false) audio?.playClick?.()
  return res
 }

 function triggerAction(zoneId, actionId, extraCtx = null) {
  const zone = zones.get(zoneId)
  const list = zoneCache.get(zoneId)
  const item = list?.find(u => u.action.id === actionId)
  if (!zone || !item || item.btn.hidden || item.btn.disabled) return null
  const ctx = extraCtx ? { ...lastCtx, ...extraCtx } : lastCtx
  const res = item.action.onTrigger?.(ctx)
  applyTriggerResult(res, true)
  syncZoneBar(ctx)
  return res
 }

 function isHotspotTriggerCode(hotspot, code) {
  if (!hotspot || !code) return false
  if (code === hotspot.code) return true
  if (hotspot.strictKey) return false
  if (code === 'KeyF') return true
  if (code === 'KeyE' && hotspot.code === 'KeyF') return true
  return false
 }

 function triggerActive(extraCtx = null) {
  const ctx = extraCtx ? { ...lastCtx, ...extraCtx } : lastCtx
  if (activeHotspot) {
   const res = activeHotspot.onTrigger?.(ctx)
   applyTriggerResult(res, true)
   syncZoneBar(ctx)
   return res ?? true
  }
  if (sitState.isSitting()) {
   const res = sitState.standUp()
   renderPrompt(ctx)
   syncZoneBar(ctx)
   return res
  }
  return false
 }

 function triggerPrimary(extraCtx = null) {
  if (sitState.isSitting()) {
   const ctx = extraCtx ? { ...lastCtx, ...extraCtx } : lastCtx
   const res = sitState.standUp()
   renderPrompt(ctx)
   syncZoneBar(ctx)
   return res
  }
  return triggerActive(extraCtx)
 }

 function handleKeyDown(e, extraCtx = null) {
  if (!e || e.repeat) return false
  if (typeof document !== 'undefined') {
   if (document.querySelector('dialog[open]')) return false
   if (e.target?.matches?.('input,textarea,select,[contenteditable]')) return false
  }
  if (sitState.isSitting()) {
   if (e.code === 'KeyF' || e.code === 'KeyE' || e.code === 'Space') {
    e.preventDefault()
    if (activeHotspot && isHotspotTriggerCode(activeHotspot, e.code)) triggerActive(extraCtx)
    else {
     sitState.standUp()
     renderPrompt(lastCtx)
     syncZoneBar(lastCtx)
    }
    return true
   }
   if (sitState.isMoveKey(e.code)) {
    sitState.standUp()
    renderPrompt(lastCtx)
    syncZoneBar(lastCtx)
    return false
   }
  }
  if (activeHotspot && isHotspotTriggerCode(activeHotspot, e.code)) {
   e.preventDefault()
   triggerActive(extraCtx)
   return true
  }
  return false
 }

 function update(state = {}) {
  const p = state.pos ? readPos(state.pos, null, tmpPos) : null
  const ctx = {
   ...state,
   x: p ? p.x : (+state.x || 0),
   y: p ? p.y : (+state.y || 0),
   z: p ? p.z : (+state.z || 0),
   walking: state.walking !== undefined ? !!state.walking : true,
   air: !!state.air,
   uiHidden: state.uiHidden !== undefined ? !!state.uiHidden : !!uiEl?.hidden,
   dialogOpen: state.dialogOpen !== undefined ? !!state.dialogOpen : (typeof document !== 'undefined' && !!document.querySelector('dialog[open]')),
  }
  lastCtx = ctx
  if (sitState.isSitting()) {
   if (!ctx.walking || ctx.air) sitState.standUp({ silent: true })
   else if (ctx.moving) sitState.standUp()
  }
  activeHotspot = pickHotspot(ctx)
  const promptText = renderPrompt(ctx)
  setActiveZone(pickZone(ctx), ctx)
  syncZoneBar(ctx)
  return { hotspot: activeHotspot, zone: activeZone, sitting: sitState.isSitting(), promptText }
 }

 const onPromptClick = () => { triggerActive() }
 promptEl?.addEventListener('click', onPromptClick)

 return {
  registerHotspot,
  unregisterHotspot,
  registerZone,
  unregisterZone,
  refreshZone(id) {
   clearZoneCache(id)
   if (activeZone?.id === id) { getZoneButtons(activeZone); syncZoneBar(lastCtx) }
  },
  syncZoneBar,
  update,
  triggerActive,
  triggerPrimary,
  triggerAction,
  handleKeyDown,
  sitState,
  getActiveHotspot: () => activeHotspot,
  getActiveZone: () => activeZone,
  getPromptText: () => currentPromptText,
  getHotspots: () => Array.from(hotspots.values()),
  getZones: () => Array.from(zones.values()),
  destroy() {
   promptEl?.removeEventListener('click', onPromptClick)
   setActiveZone(null, lastCtx)
   for (const id of Array.from(zoneCache.keys())) clearZoneCache(id)
   hotspots.clear(); zones.clear()
  },
 }
}
