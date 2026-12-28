// Round 4 Campus 3D Physics Engine — jump/vault & spatial-hash anti-clip solver.

export const JUMP_CONFIG = Object.freeze({
  velocity: 6.7,       // apex ~ 6.7^2 / (2 * 17.2) = 1.30m
  gravUp: 17.2,
  gravDown: 22.0,
  gravLowFactor: 0.34,
  coyoteTime: 0.11,
  jumpBuffer: 0.12,
  playerRadius: 0.28,
  playerHeight: 1.55,
  maxStepUp: 0.45,
  maxVaultHeight: 1.32,
})

const CELL_SIZE = 4
const GRID_W = 1120
const GRID_H = 1100
const GRID_OX = 280
const GRID_OZ = 170

const K_WALL = 1
const K_LOW = 2
const K_GUARD = 3
const K_STAIR = 4
const K_PILLAR = 5
const K_DIVIDER = 6
const K_CAM = 7

const SOLID_MAT_RE = /^(陶砖|砖红|连廊深红砖|楼梯间陶砖隔墙|教室内墙|走廊内墙|食堂暖陶砖|食堂浅灰砖|球馆暖墙|白模 · 主体|米白石材|灰白幕墙|礼堂石柱|围墙砖柱|文化墙红砖|展板 · 暗红|黑花岗岩|花岗灰座|菱形球网|球场墨绿钢管|雕塑暖石|汉白玉|碑石深灰|食堂混凝土顶|深炭平顶|梯间墙裙|柱脚瓷砖|看台立柱红)$/
const LOW_MAT_RE = /^(校界栏杆|门栏银灰|不锈钢栏杆|楼梯不锈钢|绿篱|LED绿篱|红叶绿篱|连廊灌木深|连廊红檵木|红檵木深红|红叶石楠|金叶女贞|花坛深绿)$/
const LOW_SHRUB_RE = /^(红檵木深红|金叶女贞|红叶石楠|花坛深绿|连廊灌木深|连廊红檵木)$/
const CAM_ONLY_MAT_RE = /^(深灰金属|教室门木|教室玻璃|蓝绿玻璃|浅窗|浅灰 · 暂估体块|楼梯踢面|楼梯侧帮|礼堂幕墙透玻|采光透玻|栏杆玻璃)$/
const IGNORE_MAT_RE = /场地|草坪|铺装|水面|道路|球场|跑道|花瓣|花簇|灌木|女贞|香樟|树|灯罩|采光透玻|礼堂幕墙透玻|场馆透玻|窗灯|自习窗灯|湖水面|庭院路缘|围网地梁/

const stripSuffix = name => (name ? name.replace(/\.\d+$/, '') : '')
const cellKey = (cx, cz) => ((cx + 512) << 11) | ((cz + 512) & 0x7ff)
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v)

export function createJumpBuffer(config = JUMP_CONFIG) {
  let coyoteTimer = 0
  let bufferTimer = 0
  return {
    pressJump() {
      bufferTimer = config.jumpBuffer
    },
    consume(isGrounded, dt = 0) {
      if (isGrounded) coyoteTimer = config.coyoteTime
      else if (dt > 0) coyoteTimer = Math.max(0, coyoteTimer - dt)
      if (dt > 0 && bufferTimer > 0) bufferTimer = Math.max(0, bufferTimer - dt)
      if (bufferTimer > 0 && coyoteTimer > 0) {
        bufferTimer = 0
        coyoteTimer = 0
        return true
      }
      return false
    },
    reset() {
      coyoteTimer = 0
      bufferTimer = 0
    },
    isBuffered() {
      return bufferTimer > 0
    },
    canCoyote() {
      return coyoteTimer > 0
    },
  }
}

function createFloatStore(cap = 4096) {
  let data = new Float32Array(cap)
  let len = 0
  return {
    get data() { return data },
    get length() { return len },
    push6(a, b, c, d, e, f) {
      if (len + 6 > data.length) {
        const next = new Float32Array(data.length * 2)
        next.set(data)
        data = next
      }
      data[len++] = a; data[len++] = b; data[len++] = c
      data[len++] = d; data[len++] = e; data[len++] = f
      return len - 6
    },
    push9(ax, ay, az, bx, by, bz, cx, cy, cz) {
      if (len + 9 > data.length) {
        const next = new Float32Array(data.length * 2)
        next.set(data)
        data = next
      }
      data[len++] = ax; data[len++] = ay; data[len++] = az
      data[len++] = bx; data[len++] = by; data[len++] = bz
      data[len++] = cx; data[len++] = cy; data[len++] = cz
      return len - 9
    },
  }
}

function createByteStore(cap = 1024) {
  let data = new Uint8Array(cap)
  let len = 0
  return {
    get data() { return data },
    get length() { return len },
    push(v) {
      if (len >= data.length) {
        const next = new Uint8Array(data.length * 2)
        next.set(data)
        data = next
      }
      data[len++] = v
      return len - 1
    },
  }
}

function createIntStore(cap = 1024) {
  let data = new Int32Array(cap)
  let len = 0
  return {
    get data() { return data },
    get length() { return len },
    push(v) {
      if (len >= data.length) {
        const next = new Int32Array(data.length * 2)
        next.set(data)
        data = next
      }
      data[len++] = v
      return len - 1
    },
  }
}

const KIND_NAMES = ['', 'wall', 'low', 'guardrail', 'stair-rail', 'pillar', 'divider', 'cam']

function classifyMesh(mesh) {
  const mat = mesh.material
  const raw = (mat && mat.name) || ''
  const name = stripSuffix(raw)
  if (mesh.userData && mesh.userData.rail) return { kind: K_LOW, name: name || 'rail' }
  if (LOW_MAT_RE.test(name)) {
    if (name === '不锈钢栏杆') return { kind: K_GUARD, name }
    if (name === '楼梯不锈钢') return { kind: K_STAIR, name }
    return { kind: K_LOW, name }
  }
  if (CAM_ONLY_MAT_RE.test(name)) return { kind: K_CAM, name }
  if (IGNORE_MAT_RE.test(name)) return null
  if (SOLID_MAT_RE.test(name)) return { kind: K_WALL, name }
  return null
}

// Fast ray vs AABB slab test; returns distance t >= 0 or -1 on miss.
function rayAABB(ox, oy, oz, invX, invY, invZ, minX, maxX, minY, maxY, minZ, maxZ, maxT) {
  const t1 = (minX - ox) * invX
  const t2 = (maxX - ox) * invX
  let tmin = t1 < t2 ? t1 : t2
  let tmax = t1 > t2 ? t1 : t2
  const t3 = (minY - oy) * invY
  const t4 = (maxY - oy) * invY
  const tymin = t3 < t4 ? t3 : t4
  const tymax = t3 > t4 ? t3 : t4
  if (tymin > tmin) tmin = tymin
  if (tymax < tmax) tmax = tymax
  const t5 = (minZ - oz) * invZ
  const t6 = (maxZ - oz) * invZ
  const tzmin = t5 < t6 ? t5 : t6
  const tzmax = t5 > t6 ? t5 : t6
  if (tzmin > tmin) tmin = tzmin
  if (tzmax < tmax) tmax = tzmax
  if (tmax < 0 || tmin > tmax || tmin > maxT) return -1
  return tmin >= 0 ? tmin : 0
}

// Exact point-to-segment distance squared in XZ (used for diagonal wall triangles).
function segDistSqXZ(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az
  const lenSq = dx * dx + dz * dz
  let t = lenSq > 1e-8 ? ((px - ax) * dx + (pz - az) * dz) / lenSq : 0
  if (t < 0) t = 0
  else if (t > 1) t = 1
  const ex = ax + dx * t - px, ez = az + dz * t - pz
  return ex * ex + ez * ez
}

function pointInTriXZ(px, pz, ax, az, bx, bz, cx, cz) {
  const d1 = (px - bx) * (az - bz) - (ax - bx) * (pz - bz)
  const d2 = (px - cx) * (bz - cz) - (bx - cx) * (pz - cz)
  const d3 = (px - ax) * (cz - az) - (cx - ax) * (pz - az)
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0
  return !(hasNeg && hasPos)
}

export function createCollisionWorld({
  plan = null,
  buildings = [],
  pillars = [],
  grid = null,
  classrooms = null,
  hall = null,
  roofAt = null,
  scene = null,
  rails = null,
  config = JUMP_CONFIG,
} = {}) {
  const boxes = createFloatStore(524288)
  const kinds = createByteStore(131072)
  const triRefs = createIntStore(131072)
  const tris = createFloatStore(16384)
  const cells = new Map()
  const dynList = []
  const dynCells = new Map()
  const matCounts = Object.create(null)
  const hitOut = { topY: 0, minY: 0, kind: '', id: '' }
  const moveOut = { ok: true, targetY: 0, vaulted: false, ground: null, overGap: false, blocker: null }
  const vertOut = { y: 0, jumpY: 0, jumpVy: 0, landed: false, impactSpeed: 0, onPlatform: false, bonked: false }

  let ready = false
  let initMs = 0
  let scannedMeshes = 0
  let sourceTris = 0
  let wallCount = 0
  let lowCount = 0
  let dividerCount = 0
  let pillarCount = 0
  let camCount = 0
  let dynSerial = 0

  function insertCell(map, id, minX, maxX, minZ, maxZ) {
    const x0 = Math.floor(minX / CELL_SIZE), x1 = Math.floor(maxX / CELL_SIZE)
    const z0 = Math.floor(minZ / CELL_SIZE), z1 = Math.floor(maxZ / CELL_SIZE)
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const k = cellKey(cx, cz)
        let arr = map.get(k)
        if (!arr) { arr = []; map.set(k, arr) }
        arr.push(id)
      }
    }
  }

  function addStaticBox(minX, maxX, minY, maxY, minZ, maxZ, kind, triOff = -1) {
    const id = kinds.length
    boxes.push6(minX, maxX, minY, maxY, minZ, maxZ)
    kinds.push(kind)
    triRefs.push(triOff)
    insertCell(cells, id, minX, maxX, minZ, maxZ)
    if (kind === K_WALL) wallCount++
    else if (kind === K_LOW || kind === K_GUARD || kind === K_STAIR) lowCount++
    else if (kind === K_DIVIDER) dividerCount++
    else if (kind === K_PILLAR) pillarCount++
    else if (kind === K_CAM) camCount++
    return id
  }

  function ingestDividers() {
    const decks = plan && plan.decks
    if (!decks) return
    for (let i = 0; i < decks.length; i++) {
      const d = decks[i]
      if (d.y1 !== undefined && d.y1 <= 0.5 && d.y0 > d.y1) {
        const v = d.eastWest ? d.z0 - 0.15 : d.x1 + 0.05
        if (d.eastWest) addStaticBox(d.x0 - 0.3, d.x1 + 0.3, 0, 19, v - 0.24, v + 0.24, K_DIVIDER)
        else addStaticBox(v - 0.24, v + 0.24, 0, 19, d.z0 - 0.3, d.z1 + 0.3, K_DIVIDER)
      }
      if (d.y1 !== undefined && Math.abs(d.y1 - 18) <= 0.05) {
        if (d.eastWest) addStaticBox(d.x1 - 0.32, d.x1 + 0.28, 17.8, 19.5, d.z1 - 0.06, d.z1 + 2.55, K_DIVIDER)
        else addStaticBox(d.x0 - (d.x1 - d.x0) - 0.2, d.x0 + 0.22, 17.8, 19.5, d.z1 - 0.32, d.z1 + 0.28, K_DIVIDER)
      }
    }
  }

  function ingestPillars() {
    if (!pillars) return
    for (let i = 0; i < pillars.length; i++) {
      const b = pillars[i]
      if (!b) continue
      if (b.min && b.max) {
        addStaticBox(b.min.x, b.max.x, b.min.y, b.max.y, b.min.z, b.max.z, K_PILLAR)
      } else if (typeof b.minX === 'number') {
        addStaticBox(b.minX, b.maxX, b.minY, b.maxY, b.minZ, b.maxZ, K_PILLAR)
      } else if (Array.isArray(b) && b.length >= 6) {
        addStaticBox(b[0], b[3], b[1], b[4], b[2], b[5], K_PILLAR)
      }
    }
  }

  function ingestLowMesh(pos, idx, count, kind, bucketXZ, bucketY, minHeight = 0.06) {
    const merged = new Map()
    for (let i = 0; i < count; i += 3) {
      const ia = (idx ? idx[i] : i) * 3
      const ib = (idx ? idx[i + 1] : i + 1) * 3
      const ic = (idx ? idx[i + 2] : i + 2) * 3
      const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2]
      const bx = pos[ib], by = pos[ib + 1], bz = pos[ib + 2]
      const cx = pos[ic], cy = pos[ic + 1], cz = pos[ic + 2]
      const minY = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy)
      const maxY = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy)
      if (maxY - minY < 0.06) continue
      const minX = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx)
      const maxX = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx)
      const minZ = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz)
      const maxZ = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz)
      const b0x = Math.floor(minX / bucketXZ), b1x = Math.floor(maxX / bucketXZ)
      const b0z = Math.floor(minZ / bucketXZ), b1z = Math.floor(maxZ / bucketXZ)
      const byk = Math.floor(minY / bucketY)
      for (let gx = b0x; gx <= b1x; gx++) {
        for (let gz = b0z; gz <= b1z; gz++) {
          const bk = ((gx + 2048) * 4096 + (gz + 2048)) * 64 + (byk + 8)
          let rec = merged.get(bk)
          const lx0 = gx * bucketXZ, lx1 = lx0 + bucketXZ
          const lz0 = gz * bucketXZ, lz1 = lz0 + bucketXZ
          const cmx0 = minX > lx0 ? minX : lx0, cmx1 = maxX < lx1 ? maxX : lx1
          const cmz0 = minZ > lz0 ? minZ : lz0, cmz1 = maxZ < lz1 ? maxZ : lz1
          if (!rec) {
            merged.set(bk, [cmx0, cmx1, minY, maxY, cmz0, cmz1])
          } else {
            if (cmx0 < rec[0]) rec[0] = cmx0
            if (cmx1 > rec[1]) rec[1] = cmx1
            if (minY < rec[2]) rec[2] = minY
            if (maxY > rec[3]) rec[3] = maxY
            if (cmz0 < rec[4]) rec[4] = cmz0
            if (cmz1 > rec[5]) rec[5] = cmz1
          }
        }
      }
    }
    for (const r of merged.values()) {
      if (r[3] - r[2] < minHeight) continue
      addStaticBox(r[0], r[1], r[2], r[3], r[4], r[5], kind)
    }
  }

  function ingestWallMesh(pos, idx, count) {
    for (let i = 0; i < count; i += 3) {
      const ia = (idx ? idx[i] : i) * 3
      const ib = (idx ? idx[i + 1] : i + 1) * 3
      const ic = (idx ? idx[i + 2] : i + 2) * 3
      const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2]
      const bx = pos[ib], by = pos[ib + 1], bz = pos[ib + 2]
      const cx = pos[ic], cy = pos[ic + 1], cz = pos[ic + 2]
      const minY = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy)
      const maxY = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy)
      const minX = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx)
      const maxX = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx)
      const minZ = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz)
      const maxZ = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz)
      const ux = bx - ax, uy = by - ay, uz = bz - az
      const vx = cx - ax, vy = cy - ay, vz = cz - az
      const nx = uy * vz - uz * vy
      const ny = uz * vx - ux * vz
      const nz = ux * vy - uy * vx
      const nLenSq = nx * nx + ny * ny + nz * nz
      if (nLenSq < 1e-10) continue
      if ((ny * ny) / nLenSq > 0.49) {
        // Horizontal building slabs (|ny|/nLen > 0.7): camera-only blocker.
        addStaticBox(minX, maxX, minY, maxY, minZ, maxZ, K_CAM, -1)
        continue
      }
      if (maxY - minY < 0.36) continue
      const dx = maxX - minX, dz = maxZ - minZ
      const kind = (minY < 0.35 && maxY <= 1.32) ? K_LOW : K_WALL
      const triOff = (dx >= 0.09 && dz >= 0.09)
        ? tris.push9(ax, ay, az, bx, by, bz, cx, cy, cz)
        : -1
      addStaticBox(minX, maxX, minY, maxY, minZ, maxZ, kind, triOff)
    }
  }

  function ingestCamMesh(pos, idx, count) {
    for (let i = 0; i < count; i += 3) {
      const ia = (idx ? idx[i] : i) * 3
      const ib = (idx ? idx[i + 1] : i + 1) * 3
      const ic = (idx ? idx[i + 2] : i + 2) * 3
      const ax = pos[ia], ay = pos[ia + 1], az = pos[ia + 2]
      const bx = pos[ib], by = pos[ib + 1], bz = pos[ib + 2]
      const cx = pos[ic], cy = pos[ic + 1], cz = pos[ic + 2]
      const minX = ax < bx ? (ax < cx ? ax : cx) : (bx < cx ? bx : cx)
      const maxX = ax > bx ? (ax > cx ? ax : cx) : (bx > cx ? bx : cx)
      const minY = ay < by ? (ay < cy ? ay : cy) : (by < cy ? by : cy)
      const maxY = ay > by ? (ay > cy ? ay : cy) : (by > cy ? by : cy)
      const minZ = az < bz ? (az < cz ? az : cz) : (bz < cz ? bz : cz)
      const maxZ = az > bz ? (az > cz ? az : cz) : (bz > cz ? bz : cz)
      if (maxX - minX < 1e-4 && maxY - minY < 1e-4 && maxZ - minZ < 1e-4) continue
      addStaticBox(minX, maxX, minY, maxY, minZ, maxZ, K_CAM, -1)
    }
  }

  function ingestCorridorGuards() {
    const SLOPE = 1.5 / 86.5
    const W_BLDS = [
      { zS0: 113.86 }, { zS0: 158.86 }, { zS0: 202.36 }, { zS0: 245.86 },
    ]
    // Continuous solid guard along TEACH_W1..W4 south brick parapet to prevent hollow-rail trapping.
    const spans = [[-12.45, 52.05, 2.90], [57.85, 74.05, 2.90]]
    for (const b of W_BLDS) {
      for (let f = 0; f < 6; f++) {
        const y0 = f === 0 ? 0.0 : f * 3.6
        const y1 = f === 0 ? 1.28 : y0 + 2.15
        const kind = f === 0 ? K_LOW : K_WALL
        for (const [sx0, sx1, offZ] of spans) {
          const steps = Math.max(1, Math.ceil((sx1 - sx0) / 4.0))
          const stepW = (sx1 - sx0) / steps
          for (let i = 0; i < steps; i++) {
            const x0 = sx0 + i * stepW, x1 = x0 + stepW
            const xm = (x0 + x1) * 0.5
            const zIn = b.zS0 - SLOPE * (xm + 5.0) + offZ
            addStaticBox(x0, x1, y0, y1, zIn - 0.14, zIn + 0.34, kind)
          }
        }
      }
    }
  }

  function ensureReady() {
    if (ready) return getStats()
    ready = true
    const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now()
    ingestDividers()
    ingestCorridorGuards()
    ingestPillars()
    const seen = new Set()
    const scanList = list => {
      if (!list) return
      for (let i = 0; i < list.length; i++) {
        const mesh = list[i]
        if (!mesh || seen.has(mesh) || !mesh.geometry || !mesh.geometry.attributes) continue
        const cls = classifyMesh(mesh)
        if (!cls) continue
        seen.add(mesh)
        const g = mesh.geometry
        const posAttr = g.attributes.position
        if (!posAttr || !posAttr.array) continue
        const pos = posAttr.array
        const idxAttr = g.index
        const idx = idxAttr ? idxAttr.array : null
        const count = idx ? idx.length : posAttr.count
        scannedMeshes++
        sourceTris += (count / 3) | 0
        matCounts[cls.name] = (matCounts[cls.name] || 0) + ((count / 3) | 0)
        if (cls.kind === K_CAM) ingestCamMesh(pos, idx, count)
        else if (cls.kind === K_STAIR) ingestLowMesh(pos, idx, count, cls.kind, 0.35, 1.0)
        else if (cls.kind === K_GUARD) ingestLowMesh(pos, idx, count, cls.kind, 0.5, 1.4)
        else if (cls.kind === K_LOW) {
          if (LOW_SHRUB_RE.test(cls.name)) ingestLowMesh(pos, idx, count, cls.kind, 0.30, 1.4, 0.42)
          else ingestLowMesh(pos, idx, count, cls.kind, 0.5, 1.4)
        }
        else ingestWallMesh(pos, idx, count)
      }
    }
    scanList(buildings)
    scanList(rails)
    if (scene && scene.children) scanList(scene.children)
    initMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0
    return getStats()
  }

  function rebuildDynCells() {
    dynCells.clear()
    for (let i = 0; i < dynList.length; i++) {
      const o = dynList[i]
      if (o && o.active) insertCell(dynCells, i, o.minX, o.maxX, o.minZ, o.maxZ)
    }
  }

  function addObstacle(spec) {
    if (!spec) return null
    const id = spec.id != null ? String(spec.id) : `obs-${++dynSerial}`
    const o = {
      id,
      prefix: spec.prefix || '',
      minX: spec.minX, maxX: spec.maxX,
      minY: spec.minY, maxY: spec.maxY,
      minZ: spec.minZ, maxZ: spec.maxZ,
      walkableTop: !!spec.walkableTop,
      jumpable: spec.jumpable !== false,
      active: true,
    }
    const idx = dynList.length
    dynList.push(o)
    insertCell(dynCells, idx, o.minX, o.maxX, o.minZ, o.maxZ)
    return id
  }

  function addObstacles(list) {
    if (!list) return 0
    let n = 0
    for (let i = 0; i < list.length; i++) {
      if (addObstacle(list[i]) !== null) n++
    }
    return n
  }

  function clearObstacles(prefix) {
    if (!prefix) {
      dynList.length = 0
      dynCells.clear()
      return
    }
    let kept = 0
    for (let i = 0; i < dynList.length; i++) {
      const o = dynList[i]
      if (o.prefix === prefix || o.id.startsWith(prefix)) continue
      dynList[kept++] = o
    }
    if (kept !== dynList.length) {
      dynList.length = kept
      rebuildDynCells()
    }
  }

  let lastOnPlatform = false

  function surface(x, z) {
    if (!grid) return null
    const u = Math.round((x + GRID_OX) * 2)
    const v = Math.round((z + GRID_OZ) * 2)
    if (u < 0 || v < 0 || u >= GRID_W || v >= GRID_H) return null
    const q = grid[v * GRID_W + u]
    return q === 255 ? null : q / 20
  }

  function deckHeight(d, x, z, tread) {
    if (x < d.x0 || x > d.x1 || z < d.z0 || z > d.z1) return null
    if (d.y1 === undefined) return d.y0
    const span = d.eastWest ? (d.x1 - d.x0) : (d.z1 - d.z0)
    const ratio = span > 1e-6 ? ((d.eastWest ? (x - d.x0) : (z - d.z0)) / span) : 0
    const h = d.y0 + (d.y1 - d.y0) * ratio
    if (!tread) return h
    const steps = d.steps || 10
    const base = d.y0 < d.y1 ? d.y0 : d.y1
    const stepH = Math.abs(d.y1 - d.y0) / steps
    return base + 0.04 + stepH * clamp(Math.ceil((h - base) / stepH), 1, steps)
  }

  function surfaceAt(x, z, curY, tread = false) {
    let best = null, bestD = 99
    lastOnPlatform = false
    const consider = (h, isPlat = false) => {
      if (h === null) return
      const d = Math.abs(h - curY)
      if (d <= 0.72 && d < bestD) { best = h; bestD = d; lastOnPlatform = isPlat }
    }
    const baseSurf = surface(x, z)
    consider(baseSurf, false)
    const decks = plan && plan.decks
    if (decks) {
      for (let i = 0; i < decks.length; i++) {
        const d = decks[i]
        if (x < d.x0 || x > d.x1 || z < d.z0 || z > d.z1) continue
        const h = deckHeight(d, x, z, false)
        if (d.y1 !== undefined && Math.abs(h - curY) <= 0.72) {
          lastOnPlatform = false
          return tread ? deckHeight(d, x, z, true) : h
        }
        consider(h, false)
      }
    }
    const bucket = dynCells.get(cellKey(Math.floor(x / CELL_SIZE), Math.floor(z / CELL_SIZE)))
    if (bucket) {
      for (let i = 0; i < bucket.length; i++) {
        const o = dynList[bucket[i]]
        if (!o || !o.walkableTop) continue
        if (x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ) consider(o.maxY, true)
      }
    }
    if (best === null && roofAt && curY >= 3.28 && (!tread || curY > 18.01)) {
      const roof = roofAt(x, z)
      if (roof !== null && curY >= roof && curY - roof <= 1.0) return roof
      consider(roof, false)
    }
    if (best === null && baseSurf === null) {
      let sum = 0, cnt = 0
      const n1 = surface(x + 0.55, z)
      if (n1 !== null && Math.abs(n1 - curY) <= 0.35) { sum += n1; cnt++ }
      const n2 = surface(x - 0.55, z)
      if (n2 !== null && Math.abs(n2 - curY) <= 0.35) { sum += n2; cnt++ }
      const n3 = surface(x, z + 0.55)
      if (n3 !== null && Math.abs(n3 - curY) <= 0.35) { sum += n3; cnt++ }
      const n4 = surface(x, z - 0.55)
      if (n4 !== null && Math.abs(n4 - curY) <= 0.35) { sum += n4; cnt++ }
      if (cnt >= 2) {
        lastOnPlatform = false
        return sum / cnt
      }
    }
    return best
  }

  function groundBelow(x, z, curY) {
    const cap = curY + config.maxStepUp
    const platCap = curY + 0.16
    let best = null
    let onPlat = false
    const consider = (h, isPlat) => {
      const lim = isPlat ? platCap : cap
      if (h === null || h > lim) return
      if (best === null || h > best) { best = h; onPlat = isPlat }
    }
    consider(surface(x, z), false)
    const decks = plan && plan.decks
    if (decks) {
      for (let i = 0; i < decks.length; i++) {
        const d = decks[i]
        if (x < d.x0 || x > d.x1 || z < d.z0 || z > d.z1) continue
        consider(deckHeight(d, x, z, false), false)
      }
    }
    const bucket = dynCells.get(cellKey(Math.floor(x / CELL_SIZE), Math.floor(z / CELL_SIZE)))
    if (bucket) {
      for (let i = 0; i < bucket.length; i++) {
        const o = dynList[bucket[i]]
        if (!o || !o.walkableTop) continue
        if (x >= o.minX && x <= o.maxX && z >= o.minZ && z <= o.maxZ) consider(o.maxY, true)
      }
    }
    if (best === null && roofAt && curY >= 3.28) consider(roofAt(x, z), false)
    lastOnPlatform = onPlat
    return best
  }

  function hitsCylinderAABB(cx, cz, r, minX, maxX, minZ, maxZ) {
    const qx = cx < minX ? minX : cx > maxX ? maxX : cx
    const qz = cz < minZ ? minZ : cz > maxZ ? maxZ : cz
    const dx = cx - qx, dz = cz - qz
    return dx * dx + dz * dz <= r * r
  }

  function hitsCylinderTriXZ(cx, cz, r, triOff) {
    const td = tris.data
    const ax = td[triOff], az = td[triOff + 2]
    const bx = td[triOff + 3], bz = td[triOff + 5]
    const px = td[triOff + 6], pz = td[triOff + 8]
    if (pointInTriXZ(cx, cz, ax, az, bx, bz, px, pz)) return true
    const rSq = r * r
    return segDistSqXZ(cx, cz, ax, az, bx, bz) <= rSq ||
      segDistSqXZ(cx, cz, bx, bz, px, pz) <= rSq ||
      segDistSqXZ(cx, cz, px, pz, ax, az) <= rSq
  }

  function isJumpableKind(k) {
    return k === K_LOW || k === K_GUARD || k === K_STAIR
  }

  function hitsSolid(x, y, z, radius = config.playerRadius, allowVaultTop = null, opts = null) {
    ensureReady()
    const bodyTop = y + config.playerHeight
    const wallOnly = opts ? !!opts.wallOnly : false
    const skipFurn = opts ? !!opts.skipFurniture : false
    let blocked = false
    let bestTop = -1e9, bestMin = 0, bestKind = '', bestId = ''

    const record = (topY, minY, kind, id) => {
      if (!blocked || topY > bestTop) {
        blocked = true; bestTop = topY; bestMin = minY; bestKind = kind; bestId = id
      }
    }

    if (!skipFurn && !wallOnly) {
      if (classrooms && classrooms.hitsFurniture && classrooms.hitsFurniture(x, y, z)) {
        record(y + 1.15, y, 'furniture', 'classroom')
      } else if (hall && hall.hitsFurniture && hall.hitsFurniture(x, y, z)) {
        record(y + 1.15, y, 'furniture', 'hall')
      }
    }

    const x0 = Math.floor((x - radius) / CELL_SIZE), x1 = Math.floor((x + radius) / CELL_SIZE)
    const z0 = Math.floor((z - radius) / CELL_SIZE), z1 = Math.floor((z + radius) / CELL_SIZE)
    const bd = boxes.data
    const kd = kinds.data
    const trd = triRefs.data

    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const key = cellKey(cx, cz)
        const sList = cells.get(key)
        if (sList) {
          for (let i = 0; i < sList.length; i++) {
            const id = sList[i]
            const k = kd[id]
            if (k === K_CAM) continue
            if (wallOnly && isJumpableKind(k)) continue
            const o = id * 6
            const minY = bd[o + 2], maxY = bd[o + 3]
            const footClear = k === K_LOW ? 0.14 : k === K_STAIR ? 0.22 : 0.2
            if (maxY <= y + footClear || minY >= bodyTop - 0.08) continue
            if (allowVaultTop !== null && isJumpableKind(k) && maxY <= allowVaultTop) continue
            const effR = k === K_STAIR ? Math.min(radius, 0.18) : k === K_DIVIDER ? 0.04 : radius
            if (!hitsCylinderAABB(x, z, effR, bd[o], bd[o + 1], bd[o + 4], bd[o + 5])) continue
            const triOff = trd[id]
            if (triOff >= 0 && !hitsCylinderTriXZ(x, z, effR, triOff)) continue
            record(maxY, minY, KIND_NAMES[k], `s-${id}`)
          }
        }
        const dList = dynCells.get(key)
        if (dList) {
          for (let i = 0; i < dList.length; i++) {
            const obs = dynList[dList[i]]
            if (!obs || !obs.active) continue
            if (wallOnly && obs.jumpable) continue
            if (obs.maxY <= y + 0.14 || obs.minY >= bodyTop - 0.08) continue
            if (allowVaultTop !== null && obs.jumpable && obs.maxY <= allowVaultTop) continue
            if (!hitsCylinderAABB(x, z, radius, obs.minX, obs.maxX, obs.minZ, obs.maxZ)) continue
            record(obs.maxY, obs.minY, obs.jumpable ? 'low' : 'wall', obs.id)
          }
        }
      }
    }
    if (!blocked) return false
    hitOut.topY = bestTop; hitOut.minY = bestMin; hitOut.kind = bestKind; hitOut.id = bestId
    return hitOut
  }

  const isVaultableKind = kind => kind === 'low' || kind === 'guardrail' || kind === 'stair-rail'

  function canCrossHorizontal(x, z, nextX, nextZ, footY, baseFloorY, opts = null) {
    ensureReady()
    const flying = opts ? !!opts.flying : false
    const noclip = opts ? !!opts.noclip : false
    const tread = opts ? !!opts.tread : false
    const radius = opts && typeof opts.radius === 'number' ? opts.radius : config.playerRadius
    const maxStep = opts && typeof opts.maxStepUp === 'number' ? opts.maxStepUp : config.maxStepUp

    moveOut.vaulted = false
    moveOut.overGap = false
    moveOut.blocker = null

    if (noclip) {
      moveOut.ok = true
      moveOut.ground = surfaceAt(nextX, nextZ, footY, tread)
      moveOut.targetY = moveOut.ground !== null ? moveOut.ground : footY
      return moveOut
    }
    if (flying) {
      const hit = hitsSolid(nextX, footY, nextZ, radius, null)
      moveOut.ok = !hit
      moveOut.blocker = hit || null
      moveOut.ground = null
      moveOut.targetY = footY
      return moveOut
    }

    const airAbove = footY - baseFloorY
    const nextSurf = surfaceAt(nextX, nextZ, baseFloorY, tread)
    const below = groundBelow(nextX, nextZ, footY)

    // Case A: grounded walking / stepping
    if (airAbove <= 0.12) {
      if (nextSurf === null || nextSurf - baseFloorY > maxStep) {
        moveOut.ok = false; moveOut.targetY = baseFloorY; moveOut.ground = nextSurf
        return moveOut
      }
      const hit = hitsSolid(nextX, nextSurf, nextZ, radius, null)
      if (hit) {
        moveOut.ok = false; moveOut.targetY = baseFloorY; moveOut.ground = nextSurf; moveOut.blocker = hit
        return moveOut
      }
      moveOut.ok = true; moveOut.targetY = nextSurf; moveOut.ground = nextSurf
      return moveOut
    }

    // Case B: airborne jumping — prevent high-floor outer void drops (>2m down)
    if (baseFloorY >= 3.2 && (below === null || below < baseFloorY - 2.0)) {
      const dx = nextX - x, dz = nextZ - z
      const len = Math.hypot(dx, dz) || 1
      const ax = nextX + (dx / len) * 0.65, az = nextZ + (dz / len) * 0.65
      const ahead = groundBelow(ax, az, footY)
      if (ahead === null || ahead < baseFloorY - 2.0) {
        moveOut.ok = false; moveOut.targetY = baseFloorY; moveOut.ground = null
        return moveOut
      }
    }

    const hit = hitsSolid(nextX, footY, nextZ, radius, null)
    if (hit) {
      const canVault = isVaultableKind(hit.kind) && footY >= hit.topY - 0.14
      if (!canVault) {
        moveOut.ok = false; moveOut.targetY = baseFloorY; moveOut.ground = below; moveOut.blocker = hit
        return moveOut
      }
      const upper = hitsSolid(nextX, footY + 0.12, nextZ, radius, null, { wallOnly: true, skipFurniture: true })
      if (upper) {
        moveOut.ok = false; moveOut.targetY = baseFloorY; moveOut.ground = below; moveOut.blocker = upper
        return moveOut
      }
      moveOut.ok = true; moveOut.vaulted = true
      moveOut.ground = below; moveOut.overGap = below === null
      moveOut.targetY = below !== null ? below : baseFloorY
      return moveOut
    }

    if (below === null) {
      if (airAbove <= 0.25) {
        moveOut.ok = false; moveOut.targetY = baseFloorY; moveOut.ground = null
        return moveOut
      }
      const upper = hitsSolid(nextX, footY + 0.12, nextZ, radius, null, { wallOnly: true, skipFurniture: true })
      if (upper) {
        moveOut.ok = false; moveOut.targetY = baseFloorY; moveOut.ground = null; moveOut.blocker = upper
        return moveOut
      }
      moveOut.ok = true; moveOut.vaulted = true; moveOut.overGap = true
      moveOut.ground = null; moveOut.targetY = baseFloorY
      return moveOut
    }

    moveOut.ok = true
    moveOut.ground = below
    moveOut.overGap = false
    moveOut.vaulted = airAbove > 0.18 && (nextSurf === null || below < footY - 0.08)
    moveOut.targetY = below
    return moveOut
  }

  function resolveVertical(x, z, curY, jumpY, jumpVy, dt, opts = null) {
    const noclip = opts ? !!opts.noclip : false
    const lowGravity = opts ? !!opts.lowGravity : false
    const maxCeiling = opts && typeof opts.maxCeiling === 'number' ? opts.maxCeiling : 75
    const ceilingAt = opts && opts.ceilingAt ? opts.ceilingAt : null

    const baseG = jumpVy > 0 ? config.gravUp : config.gravDown
    const g = lowGravity ? baseG * config.gravLowFactor : baseG
    let nextJ = jumpY + jumpVy * dt - 0.5 * g * dt * dt
    let nextVy = jumpVy - g * dt
    let bonked = false

    if (nextVy > 0 || jumpVy > 0) {
      if (!noclip) {
        const ceil = ceilingAt ? ceilingAt(x, z, curY + nextJ) : maxCeiling
        const maxJ = Math.max(0, ceil - curY)
        if (nextJ >= maxJ) {
          nextJ = maxJ
          nextVy = 0
          bonked = true
        }
      }
    }

    const worldY = curY + nextJ
    const below = groundBelow(x, z, Math.max(curY, worldY))
    const onPlat = lastOnPlatform
    const baseGround = below !== null ? below : curY

    if (nextVy <= 0 && worldY <= baseGround) {
      vertOut.y = baseGround
      vertOut.jumpY = 0
      vertOut.jumpVy = 0
      vertOut.landed = true
      vertOut.impactSpeed = Math.abs(nextVy)
      vertOut.onPlatform = onPlat
      vertOut.bonked = bonked
      return vertOut
    }

    vertOut.y = baseGround
    vertOut.jumpY = Math.max(0, worldY - baseGround)
    vertOut.jumpVy = nextVy
    vertOut.landed = false
    vertOut.impactSpeed = 0
    vertOut.onPlatform = false
    vertOut.bonked = bonked
    return vertOut
  }

  const CAM_MARGIN = 0.34

  function castCameraRay(ox, oy, oz, dx, dy, dz, length) {
    const maxT = length + CAM_MARGIN
    const invX = Math.abs(dx) > 1e-6 ? 1 / dx : 1e12
    const invY = Math.abs(dy) > 1e-6 ? 1 / dy : 1e12
    const invZ = Math.abs(dz) > 1e-6 ? 1 / dz : 1e12
    const ex = ox + dx * maxT, ez = oz + dz * maxT
    const x0 = Math.floor((ox < ex ? ox : ex) / CELL_SIZE)
    const x1 = Math.floor((ox > ex ? ox : ex) / CELL_SIZE)
    const z0 = Math.floor((oz < ez ? oz : ez) / CELL_SIZE)
    const z1 = Math.floor((oz > ez ? oz : ez) / CELL_SIZE)
    const bd = boxes.data, kd = kinds.data
    let best = length

    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const key = cellKey(cx, cz)
        const sList = cells.get(key)
        if (sList) {
          for (let i = 0; i < sList.length; i++) {
            const id = sList[i]
            const k = kd[id]
            if (k !== K_WALL && k !== K_PILLAR && k !== K_DIVIDER && k !== K_CAM) continue
            const o = id * 6
            const t = rayAABB(ox, oy, oz, invX, invY, invZ, bd[o], bd[o + 1], bd[o + 2], bd[o + 3], bd[o + 4], bd[o + 5], best + CAM_MARGIN)
            if (t >= 0) {
              const clamped = Math.max(0, t - CAM_MARGIN)
              if (clamped < best) best = clamped
            }
          }
        }
        const dList = dynCells.get(key)
        if (dList) {
          for (let i = 0; i < dList.length; i++) {
            const obs = dynList[dList[i]]
            if (!obs || !obs.active || obs.jumpable) continue
            const t = rayAABB(ox, oy, oz, invX, invY, invZ, obs.minX, obs.maxX, obs.minY, obs.maxY, obs.minZ, obs.maxZ, best + CAM_MARGIN)
            if (t >= 0) {
              const clamped = Math.max(0, t - CAM_MARGIN)
              if (clamped < best) best = clamped
            }
          }
        }
      }
    }
    if (dy < -1e-6) {
      const floorY = groundBelow(ox, oz, oy) ?? surface(ox, oz) ?? 0
      const distFloor = (oy - floorY - 0.25) / -dy
      if (distFloor < best) best = Math.max(0, distFloor)
    }
    return best
  }

  function getClearCameraDistance(origin, offset, length, rightVec = null, upVec = null) {
    ensureReady()
    const ox = origin.x, oy = origin.y, oz = origin.z
    const dx = offset.x, dy = offset.y, dz = offset.z
    let best = castCameraRay(ox, oy, oz, dx, dy, dz, length)
    if (rightVec && upVec && best > 0) {
      const rx = rightVec.x * 0.24, ry = rightVec.y * 0.24, rz = rightVec.z * 0.24
      const ux = upVec.x * 0.16, uy = upVec.y * 0.16, uz = upVec.z * 0.16
      for (let sr = -1; sr <= 1; sr += 2) {
        for (let su = -1; su <= 1; su += 2) {
          const d = castCameraRay(ox + sr * rx + su * ux, oy + sr * ry + su * uy, oz + sr * rz + su * uz, dx, dy, dz, best)
          if (d < best) best = d
        }
      }
    }
    return best
  }

  function getStats() {
    return {
      ready,
      initMs: Math.round(initMs * 100) / 100,
      scannedMeshes,
      sourceTris,
      walls: wallCount,
      lowRails: lowCount,
      dividers: dividerCount,
      pillars: pillarCount,
      camOnly: camCount,
      dynCount: dynList.length,
      cellCount: cells.size,
      matCounts: { ...matCounts },
    }
  }

  return {
    config,
    ensureReady,
    addObstacle,
    addObstacles,
    clearObstacles,
    surface,
    surfaceAt,
    groundBelow,
    hitsSolid,
    canCrossHorizontal,
    resolveVertical,
    getClearCameraDistance,
    getStats,
  }
}
