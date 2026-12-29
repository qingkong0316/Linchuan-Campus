// Idempotently rebuilds TEACH_W1..W4 classrooms (6 equal rooms/floor) & seals C5 teacher office.
// Reads from docs/campus.orig.bin and build/outdoor/plan.orig.json; writes docs/campus.bin and build/outdoor/plan.json.
'use strict'

const fs = require('fs')
const path = require('path')
const zlib = require('zlib')

const ROOT = path.resolve(__dirname, '..')
const ORIG_BIN = path.join(ROOT, 'docs/campus.orig.bin')
const OUT_BIN = path.join(ROOT, 'docs/campus.bin')
const ORIG_PLAN = path.join(ROOT, 'build/outdoor/plan.orig.json')
const OUT_PLAN = path.join(ROOT, 'build/outdoor/plan.json')

const SLOPE = 1.5 / 86.5
const ROOM_X0 = -13.0
const ROOM_X1 = 46.2
const NUM_ROOMS = 6
const ROOM_W = (ROOM_X1 - ROOM_X0) / NUM_ROOMS // 9.8666666667m
const FLOOR_H = 3.6
const NUM_FLOORS = 6
const DOOR_OFF = 1.25
const DOOR_HALF = 0.62
const DOOR_H = 2.32
const TRANSOM_TOP = 2.90
const SWIN_HALF = 1.075
const SWIN_OFF = 1.22
const SWIN_BOT = 0.95
const SWIN_TOP = 2.90
const NWIN_HALF = 1.20
const NWIN_BOT = 0.92
const NWIN_TOP = 2.92

const BUILDINGS = [
  { id: 'TEACH_W1', zN: 99.0,  zS0: 113.86 },
  { id: 'TEACH_W2', zN: 144.0, zS0: 158.86 },
  { id: 'TEACH_W3', zN: 187.5, zS0: 202.36 },
  { id: 'TEACH_W4', zN: 231.0, zS0: 245.86 },
]

function zSouth(b, x) {
  return b.zS0 - SLOPE * (x + 5.0)
}

function makeBuf() {
  return { pos: [], norm: [], idx: [], vc: 0 }
}

function pushQuad(buf, p0, p1, p2, p3, nx, ny, nz) {
  const b = buf.vc
  buf.pos.push(
    p0[0], p0[1], p0[2],
    p1[0], p1[1], p1[2],
    p2[0], p2[1], p2[2],
    p3[0], p3[1], p3[2]
  )
  const len = Math.hypot(nx, ny, nz) || 1
  const ix = Math.max(-127, Math.min(127, Math.round((nx / len) * 127)))
  const iy = Math.max(-127, Math.min(127, Math.round((ny / len) * 127)))
  const iz = Math.max(-127, Math.min(127, Math.round((nz / len) * 127)))
  for (let i = 0; i < 4; i++) buf.norm.push(ix, iy, iz)
  buf.idx.push(b, b + 1, b + 2, b, b + 2, b + 3)
  buf.vc += 4
}

// Axis-aligned quad-prism (or sheared in Z along x: z0(x0), z1(x1) for north/south faces).
function pushPrism(buf, x0, x1, y0, y1, zn0, zn1, zs0, zs1) {
  if (x1 <= x0 + 1e-5 || y1 <= y0 + 1e-5) return
  const nzLen = Math.hypot(SLOPE, 1)
  const snx = (zs0 - zs1) / (x1 - x0), snz = 1
  const nnx = -(zn0 - zn1) / (x1 - x0), nnz = -1
  // South (+Zish), North (-Zish)
  pushQuad(buf, [x0, y0, zs0], [x1, y0, zs1], [x1, y1, zs1], [x0, y1, zs0], snx / nzLen, 0, snz / nzLen)
  pushQuad(buf, [x1, y0, zn1], [x0, y0, zn0], [x0, y1, zn0], [x1, y1, zn1], nnx / nzLen, 0, nnz / nzLen)
  // East (+X), West (-X)
  pushQuad(buf, [x1, y0, zs1], [x1, y0, zn1], [x1, y1, zn1], [x1, y1, zs1], 1, 0, 0)
  pushQuad(buf, [x0, y0, zn0], [x0, y0, zs0], [x0, y1, zs0], [x0, y1, zn0], -1, 0, 0)
  // Top (+Y), Bottom (-Y)
  pushQuad(buf, [x0, y1, zs0], [x1, y1, zs1], [x1, y1, zn1], [x0, y1, zn0], 0, 1, 0)
  pushQuad(buf, [x0, y0, zn0], [x1, y0, zn1], [x1, y0, zs1], [x0, y0, zs0], 0, -1, 0)
}

function pushBox(buf, x0, x1, y0, y1, z0, z1) {
  pushPrism(buf, x0, x1, y0, y1, z0, z0, z1, z1)
}

function pushSlopedBox(buf, b, x0, x1, y0, y1, offN, offS) {
  const z0 = zSouth(b, x0), z1 = zSouth(b, x1)
  pushPrism(buf, x0, x1, y0, y1, z0 + offN, z1 + offN, z0 + offS, z1 + offS)
}

function triBBox(pos, idx, i) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9, z1 = -1e9
  for (let j = 0; j < 3; j++) {
    const v = idx[i + j] * 3
    const x = pos[v], y = pos[v + 1], z = pos[v + 2]
    if (x < x0) x0 = x; if (x > x1) x1 = x
    if (y < y0) y0 = y; if (y > y1) y1 = y
    if (z < z0) z0 = z; if (z > z1) z1 = z
  }
  return [x0, x1, y0, y1, z0, z1]
}

function rebuildBatch(batch, keepFn, extraBuf) {
  const { pos, norm, idx } = batch
  const remap = new Map()
  const outPos = [], outNorm = [], outIdx = []
  let vc = 0
  for (let i = 0; i < idx.length; i += 3) {
    const bb = triBBox(pos, idx, i)
    if (!keepFn(bb)) continue
    for (let j = 0; j < 3; j++) {
      const ov = idx[i + j]
      let nv = remap.get(ov)
      if (nv === undefined) {
        nv = vc++
        remap.set(ov, nv)
        outPos.push(pos[ov * 3], pos[ov * 3 + 1], pos[ov * 3 + 2])
        outNorm.push(norm[ov * 3], norm[ov * 3 + 1], norm[ov * 3 + 2])
      }
      outIdx.push(nv)
    }
  }
  if (extraBuf && extraBuf.vc > 0) {
    for (let i = 0; i < extraBuf.pos.length; i++) outPos.push(extraBuf.pos[i])
    for (let i = 0; i < extraBuf.norm.length; i++) outNorm.push(extraBuf.norm[i])
    for (let i = 0; i < extraBuf.idx.length; i++) outIdx.push(extraBuf.idx[i] + vc)
    vc += extraBuf.vc
  }
  batch.pos = new Float32Array(outPos)
  batch.norm = new Int8Array(outNorm)
  batch.idx = vc <= 65535 ? new Uint16Array(outIdx) : new Uint32Array(outIdx)
}

function encodeLCP3({ pillars, netMime, netBytes, mats, batches }) {
  const batchMeta = []
  const chunks = []
  for (const b of batches) {
    const vc = b.pos.length / 3
    const ic = b.idx.length
    const i16 = vc <= 65535 ? 1 : 0
    const pBytes = Buffer.allocUnsafe(vc * 9)
    let px = 0, py = 0, pz = 0
    for (let i = 0; i < vc; i++) {
      const qx = Math.round(b.pos[i * 3] * 2000)
      const qy = Math.round(b.pos[i * 3 + 1] * 2000)
      const qz = Math.round(b.pos[i * 3 + 2] * 2000)
      const dx = qx - px; px = qx
      const dy = qy - py; py = qy
      const dz = qz - pz; pz = qz
      pBytes[i] = dx & 255; pBytes[vc + i] = (dx >> 8) & 255; pBytes[vc * 2 + i] = (dx >> 16) & 255
      pBytes[vc * 3 + i] = dy & 255; pBytes[vc * 4 + i] = (dy >> 8) & 255; pBytes[vc * 5 + i] = (dy >> 16) & 255
      pBytes[vc * 6 + i] = dz & 255; pBytes[vc * 7 + i] = (dz >> 8) & 255; pBytes[vc * 8 + i] = (dz >> 16) & 255
    }
    chunks.push(pBytes)
    const nBytes = Buffer.allocUnsafe(vc * 3)
    for (let i = 0; i < vc; i++) {
      nBytes[i] = b.norm[i * 3] & 255
      nBytes[vc + i] = b.norm[i * 3 + 1] & 255
      nBytes[vc * 2 + i] = b.norm[i * 3 + 2] & 255
    }
    chunks.push(nBytes)
    if (b.uv) chunks.push(Buffer.from(b.uv.buffer, b.uv.byteOffset, b.uv.byteLength))
    const iBytes = Buffer.allocUnsafe(ic * (i16 ? 2 : 4))
    let prev = 0
    for (let i = 0; i < ic; i++) {
      const cur = b.idx[i], d = (cur - prev) | 0; prev = cur
      iBytes[i] = d & 255; iBytes[ic + i] = (d >> 8) & 255
      if (!i16) { iBytes[ic * 2 + i] = (d >> 16) & 255; iBytes[ic * 3 + i] = (d >> 24) & 255 }
    }
    chunks.push(iBytes)
    batchMeta.push({ m: b.m, id: b.id, r: b.r, vc, ic, i16, uv: b.uv ? 1 : 0, rail: b.rail || 0 })
  }
  const metaBuf = Buffer.from(JSON.stringify({ pillars, netMime, netLen: netBytes ? netBytes.length : 0, mats, batches: batchMeta }), 'utf8')
  const hdr = Buffer.allocUnsafe(8)
  hdr.writeUInt32LE(0x3350434c, 0)
  hdr.writeUInt32LE(metaBuf.length, 4)
  return Buffer.concat([hdr, metaBuf, netBytes ? Buffer.from(netBytes) : Buffer.alloc(0), ...chunks])
}

function buildBuildingExtras(b) {
  const bufs = {
    tile: makeBuf(), podium: makeBuf(), inner: makeBuf(), corr: makeBuf(),
    brick: makeBuf(), stone: makeBuf(), mullion: makeBuf(), door: makeBuf(),
  }
  const zN = b.zN, zNBrick = zN - 0.01, zNMid = zN + 0.11, zNIn = zN + 0.25

  // Restore A-zone north exterior wall slice (x=[-24.20, -13.00], y=[3.60, 21.60])
  pushQuad(bufs.brick, [-13.0, 3.6, zN], [-24.2, 3.6, zN], [-24.2, 21.6, zN], [-13.0, 21.6, zN], 0, 0, -1)

  for (let f = 0; f < NUM_FLOORS; f++) {
    const zf = f * FLOOR_H
    const topY = zf + FLOOR_H
    const baseY = f === 0 ? 0.30 : zf

    // 7 solid north-to-south partition walls separating 6 equal classrooms
    for (let i = 0; i <= NUM_ROOMS; i++) {
      const wx = ROOM_X0 + i * ROOM_W
      const w0 = i === 0 ? ROOM_X0 : i === NUM_ROOMS ? ROOM_X1 - 0.24 : wx - 0.12
      const w1 = i === 0 ? ROOM_X0 + 0.24 : i === NUM_ROOMS ? ROOM_X1 : wx + 0.12
      const zsL = zSouth(b, w0) - 0.24, zsR = zSouth(b, w1) - 0.24
      pushPrism(bufs.inner, w0, w1, baseY, topY, zNIn, zNIn, zsL, zsR)
      // Exterior white stone vertical pilaster along south facade
      pushSlopedBox(bufs.stone, b, w0 - 0.01, w1 + 0.01, zf, topY, 0.0, 0.06)
    }

    for (let idx = 1; idx <= NUM_ROOMS; idx++) {
      const rx0 = ROOM_X0 + (idx - 1) * ROOM_W
      const rx1 = ROOM_X0 + idx * ROOM_W
      const inX0 = idx === 1 ? rx0 + 0.24 : rx0 + 0.12
      const inX1 = idx === NUM_ROOMS ? rx1 - 0.24 : rx1 - 0.12
      const zsIn0 = zSouth(b, inX0) - 0.24
      const zsIn1 = zSouth(b, inX1) - 0.24

      // Floor tile (0.015m slab seated cleanly at baseY + 0.01) & east podium (0.18m high)
      pushPrism(bufs.tile, inX0, inX1, baseY - 0.005, baseY + 0.01, zNIn, zNIn, zsIn0, zsIn1)
      const podX0 = rx1 - 1.82, podX1 = inX1 - 0.02
      const podZS0 = zSouth(b, podX0) - 0.24, podZS1 = zSouth(b, podX1) - 0.24
      pushPrism(bufs.podium, podX0, podX1, baseY, baseY + 0.18, zNIn + 0.02, zNIn + 0.02, podZS0 - 0.02, podZS1 - 0.02)

      // South corridor wall: 2 doorways + 2 windows aligned with classrooms.js (isNarrow)
      const dBack = rx0 + DOOR_OFF, dFront = rx1 - DOOR_OFF
      const cMid = (dBack + dFront) / 2
      const wL = cMid - SWIN_OFF, wR = cMid + SWIN_OFF
      const segs = [
        [rx0, dBack - DOOR_HALF, 'solid'],
        [dBack - DOOR_HALF, dBack + DOOR_HALF, 'door'],
        [dBack + DOOR_HALF, wL - SWIN_HALF, 'solid'],
        [wL - SWIN_HALF, wL + SWIN_HALF, 'win'],
        [wL + SWIN_HALF, wR - SWIN_HALF, 'solid'],
        [wR - SWIN_HALF, wR + SWIN_HALF, 'win'],
        [wR + SWIN_HALF, dFront - DOOR_HALF, 'solid'],
        [dFront - DOOR_HALF, dFront + DOOR_HALF, 'door'],
        [dFront + DOOR_HALF, rx1, 'solid'],
      ]
      for (const [sx0, sx1, kind] of segs) {
        if (sx1 <= sx0 + 0.005) continue
        if (kind === 'solid') {
          pushSlopedBox(bufs.corr, b, sx0, sx1, zf, topY, -0.10, 0.0)
          pushSlopedBox(bufs.inner, b, sx0, sx1, zf, topY, -0.24, -0.10)
        } else if (kind === 'door') {
          // Header above transom only — doorway stays open & walkable!
          pushSlopedBox(bufs.corr, b, sx0, sx1, zf + TRANSOM_TOP, topY, -0.10, 0.0)
          pushSlopedBox(bufs.inner, b, sx0, sx1, zf + TRANSOM_TOP, topY, -0.24, -0.10)
          // Thin wooden door jambs & lintel (skip on TEACH_W2 F3 idx=4,5 so swinging leaves mount cleanly)
          const isSpecial = b.id === 'TEACH_W2' && f === 2 && (idx === 4 || idx === 5)
          const jt = 0.05
          pushSlopedBox(bufs.door, b, sx0, sx0 + jt, baseY, zf + DOOR_H, -0.23, -0.01)
          pushSlopedBox(bufs.door, b, sx1 - jt, sx1, baseY, zf + DOOR_H, -0.23, -0.01)
          pushSlopedBox(bufs.door, b, sx0, sx1, zf + DOOR_H, zf + DOOR_H + (isSpecial ? 0.04 : 0.06), -0.23, -0.01)
        } else {
          // Window sill & header
          pushSlopedBox(bufs.corr, b, sx0, sx1, zf, zf + SWIN_BOT, -0.10, 0.0)
          pushSlopedBox(bufs.inner, b, sx0, sx1, zf, zf + SWIN_BOT, -0.24, -0.10)
          pushSlopedBox(bufs.corr, b, sx0, sx1, zf + SWIN_TOP, topY, -0.10, 0.0)
          pushSlopedBox(bufs.inner, b, sx0, sx1, zf + SWIN_TOP, topY, -0.24, -0.10)
          pushSlopedBox(bufs.stone, b, sx0 - 0.03, sx1 + 0.03, zf + SWIN_BOT - 0.05, zf + SWIN_BOT + 0.01, -0.04, 0.05)
        }
      }

      // North exterior wall: 3 windows aligned with classrooms.js (wf = 0.20, 0.50, 0.80)
      const nw = [0.20, 0.50, 0.80].map(wf => rx0 + ROOM_W * wf)
      const nSegs = [
        [rx0, nw[0] - NWIN_HALF, 'solid'],
        [nw[0] - NWIN_HALF, nw[0] + NWIN_HALF, 'win'],
        [nw[0] + NWIN_HALF, nw[1] - NWIN_HALF, 'solid'],
        [nw[1] - NWIN_HALF, nw[1] + NWIN_HALF, 'win'],
        [nw[1] + NWIN_HALF, nw[2] - NWIN_HALF, 'solid'],
        [nw[2] - NWIN_HALF, nw[2] + NWIN_HALF, 'win'],
        [nw[2] + NWIN_HALF, rx1, 'solid'],
      ]
      for (const [nx0, nx1, kind] of nSegs) {
        if (nx1 <= nx0 + 0.005) continue
        if (kind === 'solid') {
          pushBox(bufs.brick, nx0, nx1, zf, topY, zNBrick, zNMid)
          pushBox(bufs.inner, nx0, nx1, zf, topY, zNMid, zNIn)
        } else {
          pushBox(bufs.brick, nx0, nx1, zf, zf + NWIN_BOT, zNBrick, zNMid)
          pushBox(bufs.inner, nx0, nx1, zf, zf + NWIN_BOT, zNMid, zNIn)
          pushBox(bufs.brick, nx0, nx1, zf + NWIN_TOP, topY, zNBrick, zNMid)
          pushBox(bufs.inner, nx0, nx1, zf + NWIN_TOP, topY, zNMid, zNIn)
          // White stone sill + lintel & 2 slim vertical mullions
          pushBox(bufs.stone, nx0 - 0.04, nx1 + 0.04, zf + NWIN_BOT - 0.06, zf + NWIN_BOT + 0.01, zNBrick - 0.05, zNMid)
          pushBox(bufs.stone, nx0 - 0.04, nx1 + 0.04, zf + NWIN_TOP - 0.01, zf + NWIN_TOP + 0.05, zNBrick - 0.04, zNMid)
          for (const t of [1 / 3, 2 / 3]) {
            const mx = nx0 + (nx1 - nx0) * t
            pushBox(bufs.mullion, mx - 0.02, mx + 0.02, zf + NWIN_BOT, zf + NWIN_TOP, zNBrick + 0.01, zNBrick + 0.05)
          }
        }
      }
    }

    // C5 Teacher Office: (2) sole closed double-leaf main door on WEST wall (x=57.80 facing -X into E-zone)
    const dZ0 = zN + 9.8, dZ1 = zN + 11.6, dTop = zf + 2.40
    pushBox(bufs.door, 57.73, 57.80, baseY, dTop, dZ0, dZ1)
    pushBox(bufs.mullion, 57.71, 57.74, baseY, dTop + 0.05, dZ0 - 0.06, dZ0)
    pushBox(bufs.mullion, 57.71, 57.74, baseY, dTop + 0.05, dZ1, dZ1 + 0.06)
    pushBox(bufs.mullion, 57.71, 57.74, dTop, dTop + 0.06, dZ0 - 0.06, dZ1 + 0.06)
    pushBox(bufs.mullion, 57.705, 57.73, baseY, dTop, (dZ0 + dZ1) / 2 - 0.015, (dZ0 + dZ1) / 2 + 0.015)

    // C5 Teacher Office: (3) close ALL south doorways & windows flush (zero peeking/gaps)
    for (const [dx0, dx1] of [[59.25, 60.45], [68.75, 69.95]]) {
      pushSlopedBox(bufs.corr, b, dx0 - 0.02, dx1 + 0.02, zf, topY, -0.10, 0.0)
      pushSlopedBox(bufs.inner, b, dx0 - 0.05, dx1 + 0.05, zf, topY, -0.24, -0.10)
    }
    for (const [wx0, wx1] of [[61.52, 64.37], [64.83, 67.68]]) {
      pushSlopedBox(bufs.inner, b, wx0 - 0.02, wx1 + 0.02, zf + 0.85, zf + 2.96, -0.24, -0.11)
      pushSlopedBox(bufs.corr, b, wx0 - 0.02, wx1 + 0.02, zf + 0.85, zf + 2.96, -0.11, -0.05)
      pushSlopedBox(bufs.mullion, b, wx0 - 0.02, wx1 + 0.02, zf + 0.85, zf + 0.91, -0.06, 0.01)
      pushSlopedBox(bufs.mullion, b, wx0 - 0.02, wx1 + 0.02, zf + 2.90, zf + 2.96, -0.06, 0.01)
      pushSlopedBox(bufs.mullion, b, (wx0 + wx1) / 2 - 0.025, (wx0 + wx1) / 2 + 0.025, zf + 0.85, zf + 2.96, -0.06, 0.01)
    }
    // Back east-end window (71.32..73.07) with solid interior wall so nothing peeks inside
    pushSlopedBox(bufs.inner, b, 71.20, 73.20, zf + 0.85, zf + 3.00, -0.35, -0.22)
  }
  return bufs
}

function patchBatches(decoded) {
  const { batches, mats } = decoded
  const bMap = new Map(BUILDINGS.map(b => [b.id, b]))
  const extrasByBld = new Map(BUILDINGS.map(b => [b.id, buildBuildingExtras(b)]))

  for (const batch of batches) {
    const matName = mats[batch.m].name
    // Remove protruding west-end E-zone red brick column (Fig 2 item 1) on CONN_W1..W3
    if (/^CONN_W[123]$/.test(batch.id) && batch.r === 0 && matName === '陶砖') {
      rebuildBatch(batch, bb => {
        if (bb[0] >= 51.80 && bb[1] <= 52.45 && bb[3] <= 21.65) {
          for (const b of BUILDINGS) {
            if (bb[4] >= b.zS0 - 0.95 && bb[5] <= b.zS0 - 0.20) return false
          }
        }
        return true
      }, null)
      continue
    }
    const b = bMap.get(batch.id)
    if (!b || batch.r !== 0) continue
    const ex = extrasByBld.get(b.id)
    const { zN, zS0 } = b
    const isHoriz = bb => Math.abs(bb[2] - bb[3]) < 0.01

    if (matName === '教室地砖') {
      rebuildBatch(batch, bb => bb[0] >= 46.5, ex.tile)
    } else if (matName === '讲台台阶') {
      rebuildBatch(batch, bb => bb[0] >= 46.5, ex.podium)
    } else if (matName === '教室玻璃') {
      // Drop old classroom glass AND C5 south door glass (Fig 2 item 3)
      rebuildBatch(batch, bb => !(bb[0] < 71.10 && bb[4] >= zN), null)
    } else if (matName === '教室内墙') {
      rebuildBatch(batch, bb => bb[0] >= 46.5, ex.inner)
    } else if (matName === '教室门木') {
      // Drop old classroom doors AND C5 south doors (Fig 2 items 2 & 3)
      rebuildBatch(batch, bb => !(bb[0] < 71.10 && bb[4] >= zN), ex.door)
    } else if (matName === '屋顶石板') {
      // Drop stray 10cm dark slate bars left along the corridor floor (Fig 1 left line + C5 wall foot)
      rebuildBatch(batch, bb => {
        if (bb[0] >= -13.1 && bb[1] <= 74.2 && bb[3] < 21.5 && (bb[3] - bb[2]) <= 0.35) {
          const zs = zSouth(b, Math.max(-13, Math.min(74, (bb[0] + bb[1]) * 0.5)))
          if (bb[4] >= zs - 0.85 && bb[5] <= zs + 0.85) return false
        }
        return true
      }, null)
    } else if (matName === '走廊内墙') {
      rebuildBatch(batch, bb => {
        // Keep horizontal top cap at y=3.6 in B-zone for test-finish-depth.cjs
        if (Math.abs(bb[2] - 3.6) < 0.005 && Math.abs(bb[3] - 3.6) < 0.005 && bb[0] < -8.0 && bb[1] > -8.0) return true
        if (bb[0] >= -13.10 && bb[1] <= 46.30 && bb[4] >= zN + 5.0 && bb[5] <= zS0 + 1.0) return false
        return true
      }, ex.corr)
    } else if (matName === '白模 · 主体') {
      rebuildBatch(batch, bb => {
        if (bb[0] >= -12.6 && bb[1] <= -4.9 && bb[4] >= zS0 - 0.15 && bb[5] <= zS0 + 0.35 && bb[3] <= 21.65) return false
        if (bb[0] >= -5.1 && bb[1] <= -4.9 && bb[4] >= zN - 0.3 && bb[5] <= zN - 0.05 && bb[3] <= 21.65) return false
        return true
      }, null)
    } else if (matName === '陶砖') {
      rebuildBatch(batch, bb => {
        if (isHoriz(bb) && bb[2] >= 3.5 && bb[2] <= 21.65 && bb[0] >= -13.1 && bb[1] <= -4.85) return true
        // Remove protruding west-end E-zone red brick column (Fig 2 item 1)
        if (bb[0] >= 51.98 && bb[1] <= 52.72 && bb[4] >= zSouth(b, 52) - 0.85 && bb[5] <= zSouth(b, 52) + 0.05 && bb[3] <= 21.65) return false
        // Giant A+B north wall quad (split: A-zone slice restored in ex.brick)
        if (bb[0] < -23.0 && bb[1] > -5.5 && bb[4] > zN - 0.05 && bb[5] < zN + 0.05 && bb[2] >= 3.55 && bb[3] <= 21.65) return false
        // B-zone solid walls
        if (bb[0] >= -13.10 && bb[1] <= -4.85 && bb[3] <= 21.65 && bb[4] >= zN - 0.05 && bb[5] <= zS0 + 0.25) return false
        // Old 4-classroom north wall & interior brick partitions (x=-4.89, 7.8, 20.6, 33.4, 46.09)
        if (!isHoriz(bb) && bb[0] >= -5.05 && bb[1] <= 46.25 && bb[3] <= 21.65 && bb[4] >= zN - 0.05 && bb[5] <= zS0 + 0.05) return false
        return true
      }, ex.brick)
    } else if (matName === '米白石材') {
      rebuildBatch(batch, bb => {
        // Drop ALL old south-wall stone sills/bars/door-glass trims across classrooms 1..6 AND C5
        // (keeps giant corridor floor/ceiling slabs width>=30m, ceiling beams yLoc>3.25, outer balcony columns z>zs+0.7)
        if (bb[0] >= -13.10 && bb[1] <= 71.20 && (bb[1] - bb[0]) < 30 && bb[2] >= 0.05 && bb[3] <= 21.55) {
          const xm = Math.max(-13, Math.min(71, (bb[0] + bb[1]) * 0.5))
          const zs = zSouth(b, xm)
          const yLoc = bb[2] % FLOOR_H
          if (bb[4] >= zs - 0.65 && bb[5] <= zs + 0.70 && yLoc >= 0.05 && yLoc <= 3.25) return false
        }
        if (bb[0] >= -13.05 && bb[1] <= 46.25 && bb[5] < zN + 0.05 && bb[2] >= 0.35 && bb[3] <= 21.35) return false
        return true
      }, ex.stone)
    } else if (matName === '浅灰 · 暂估体块') {
      rebuildBatch(batch, bb => {
        if (bb[0] >= -13.05 && bb[1] <= 46.25 && bb[5] < zN + 0.05 && bb[2] >= 0.35 && bb[3] <= 21.35) return false
        return true
      }, ex.mullion)
    } else if (matName === '浅窗' || matName === '蓝绿玻璃' || matName === '窗灯') {
      rebuildBatch(batch, bb => {
        if (bb[0] >= -13.05 && bb[1] <= -4.9 && bb[5] < zN + 0.05 && bb[3] <= 21.65) return false
        return true
      }, null)
    }
  }
}

function patchPlan(plan) {
  const bIds = new Set(BUILDINGS.map(b => b.id))
  const keepRooms = plan.classrooms.filter(r => !bIds.has(r[0]))
  const newRooms = []
  for (const b of BUILDINGS) {
    for (let floor = 1; floor <= NUM_FLOORS; floor++) {
      const zf = +((floor - 1) * FLOOR_H).toFixed(2)
      for (let idx = 1; idx <= NUM_ROOMS; idx++) {
        const x0 = +(ROOM_X0 + (idx - 1) * ROOM_W).toFixed(4)
        const x1 = +(ROOM_X0 + idx * ROOM_W).toFixed(4)
        const doorFrontX = +(x1 - DOOR_OFF).toFixed(4)
        const ysIn = +(-(zSouth(b, x1) - 0.24)).toFixed(4)
        const ynIn = +(-(b.zN + 0.26)).toFixed(4)
        const ysFront = +(-(zSouth(b, doorFrontX) + 0.01)).toFixed(4)
        newRooms.push([b.id, floor, idx, x0, x1, ysIn, ynIn, zf, doorFrontX, ysFront, 1])
      }
    }
  }
  plan.classrooms = [...newRooms, ...keepRooms]

  // Rebuild classroom interior/doorway/podium decks for TEACH_W1..W4; delete C5 interior/doorway decks
  const keepDecks = plan.decks.filter(d => {
    for (const b of BUILDINGS) {
      const zMin = b.zN - 3.6, zMax = b.zS0 + 0.5
      if (d.z1 <= zMin || d.z0 >= zMax) continue
      const zWall = zSouth(b, Math.max(-13, d.x0))
      if (d.z0 >= zWall - 0.5) continue // keep corridor outer balcony decks
      if (d.x0 >= 58.2 && d.x1 <= 71.0 && d.z0 >= b.zN - 3.5) return false // C5 interior & doorways
      if (d.x0 >= -5.1 && d.x1 <= 46.3 && d.z0 >= b.zN - 0.2) return false // old 4 classrooms
    }
    return true
  }).map(d => {
    if (d.y1 !== undefined || d.x0 < -13 || d.x1 > 74.5) return d
    for (const b of BUILDINGS) {
      const zMid = zSouth(b, (d.x0 + d.x1) * 0.5)
      if (d.z0 >= zMid - 0.6 && d.z0 <= zMid + 0.8 && d.z1 >= zMid + 2.5 && d.z1 <= zMid + 3.4) {
        return { ...d, z1: +(d.z1 - 0.30).toFixed(2) }
      }
    }
    return d
  })
  const newDecks = []
  const r2 = v => +v.toFixed(2)
  for (const b of BUILDINGS) {
    for (let floor = 1; floor <= NUM_FLOORS; floor++) {
      const y0 = floor === 1 ? 0.3 : +((floor - 1) * FLOOR_H).toFixed(2)
      for (let idx = 1; idx <= NUM_ROOMS; idx++) {
        const rx0 = ROOM_X0 + (idx - 1) * ROOM_W
        const rx1 = ROOM_X0 + idx * ROOM_W
        const inX0 = rx0 + 0.24, inX1 = rx1 - 0.24
        const podX0 = rx1 - 1.82
        const zsPod = zSouth(b, podX0) - 0.42
        const zsEnd = zSouth(b, inX1) - 0.42
        const dFront = rx1 - DOOR_OFF, dBack = rx0 + DOOR_OFF
        newDecks.push({ x0: r2(inX0), x1: r2(podX0), z0: r2(b.zN + 0.45), z1: r2(zsPod), y0 })
        newDecks.push({ x0: r2(podX0 - 0.4), x1: r2(inX1), z0: r2(zsEnd - 1.5), z1: r2(zsPod), y0 })
        newDecks.push({ x0: r2(podX0), x1: r2(inX1), z0: r2(b.zN + 0.45), z1: r2(zsEnd - 1.4), y0: r2(y0 + 0.18) })
        newDecks.push({ x0: r2(dFront - 0.42), x1: r2(dFront + 0.42), z0: r2(zSouth(b, dFront) - 1.1), z1: r2(zSouth(b, dFront) + 1.5), y0 })
        newDecks.push({ x0: r2(dBack - 0.42), x1: r2(dBack + 0.42), z0: r2(zSouth(b, dBack) - 1.1), z1: r2(zSouth(b, dBack) + 1.5), y0 })
      }
    }
  }
  plan.decks = [...keepDecks, ...newDecks]
}

module.exports = { SLOPE, ROOM_X0, ROOM_X1, NUM_ROOMS, ROOM_W, FLOOR_H, NUM_FLOORS, BUILDINGS, zSouth }

if (require.main === module) {
  ;(async () => {
    const codecSrc = fs.readFileSync(path.join(__dirname, 'model-codec.js')).toString('base64')
    const { decodeLCP3 } = await import('data:text/javascript;base64,' + codecSrc)
    const rawOrig = zlib.gunzipSync(fs.readFileSync(ORIG_BIN))
    const decoded = decodeLCP3(rawOrig.buffer.slice(rawOrig.byteOffset, rawOrig.byteOffset + rawOrig.length))
    const origTris = decoded.batches.reduce((s, b) => s + b.idx.length / 3, 0)
    patchBatches(decoded)
    const newTris = decoded.batches.reduce((s, b) => s + b.idx.length / 3, 0)
    const packed = zlib.gzipSync(encodeLCP3(decoded), { level: 9 })
    fs.writeFileSync(OUT_BIN, packed)

    const plan = JSON.parse(fs.readFileSync(ORIG_PLAN, 'utf8'))
    const origRooms = plan.classrooms.length, origDecks = plan.decks.length
    patchPlan(plan)
    fs.writeFileSync(OUT_PLAN, JSON.stringify(plan))

    console.log(`Patched campus.bin: ${decoded.batches.length} batches, tris ${origTris} -> ${newTris}, ${(packed.length / 1e6).toFixed(2)} MB`)
    console.log(`Patched plan.json: classrooms ${origRooms} -> ${plan.classrooms.length}, decks ${origDecks} -> ${plan.decks.length}`)
    for (const id of ['TEACH_W1', 'TEACH_W2', 'TEACH_W3', 'TEACH_W4', 'TEACH_E1', 'TEACH_E2']) {
      console.log(`  ${id}: ${plan.classrooms.filter(r => r[0] === id).length} classrooms`)
    }
    console.log('\nTEACH_W2 F3 idx=4 (15班蜜蜂王):', JSON.stringify(plan.classrooms.find(r => r[0] === 'TEACH_W2' && r[1] === 3 && r[2] === 4)))
    console.log('TEACH_W2 F3 idx=5 (九班 302):', JSON.stringify(plan.classrooms.find(r => r[0] === 'TEACH_W2' && r[1] === 3 && r[2] === 5)))
  })().catch(err => { console.error(err); process.exit(1) })
}
