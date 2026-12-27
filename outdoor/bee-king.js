import * as T from 'three'

export const BEE_QUOTES = [
 '在黎明到来之前，总有一段时间特别黑，你要偷偷努力，然后惊艳所有人！',
 '嗡嗡～今天的你也很认真，离梦想又近了一小步哦！',
 '别怕题海无边，蜜蜂王陪你一题一题酿出最甜的蜜！',
 '疲惫的时候就抬头看看窗外吧，风和阳光都在为你加油呢～',
 '每一页翻过的笔记、每一支用完的笔芯，都会在盛夏开出花来！',
 '高三（15）班永远为你亮灯，累了就来拍拍我充个电吧！',
 '慢慢来，比较快；稳住心跳，你比自己想象中更闪耀！',
 '愿你笔锋所至，皆是心之所向；金榜题名时，别忘了回来找蜜蜂王～',
]

let sharedTex = null

function getBeeTextures() {
 if (sharedTex) return sharedTex

 // 1. Soft velvet golden-yellow & warm cocoa-brown striped body texture
 const bc = document.createElement('canvas')
 bc.width = 512; bc.height = 256
 const bx = bc.getContext('2d')
 const bg = bx.createLinearGradient(0, 0, 0, 256)
 bg.addColorStop(0, '#ffe066')
 bg.addColorStop(0.5, '#ffd23f')
 bg.addColorStop(1, '#f4bc2c')
 bx.fillStyle = bg
 bx.fillRect(0, 0, 512, 256)

 // Soft fuzzy velvet mottling for plush toy look
 for (let i = 0; i < 420; i++) {
  bx.fillStyle = i % 2 ? 'rgba(255,250,210,0.08)' : 'rgba(180,120,18,0.06)'
  const px = (i * 73) % 512
  const py = (i * 41) % 256
  bx.beginPath()
  bx.ellipse(px, py, 10 + (i % 8), 5 + (i % 4), (i % 5) * 0.2, 0, Math.PI * 2)
  bx.fill()
 }

 // Rounded warm cocoa-brown stripes wrapping around v-axis
 bx.fillStyle = '#3a2318'
 for (const [y0, h] of [[42, 34], [108, 40], [178, 36]]) {
  const sg = bx.createLinearGradient(0, y0, 0, y0 + h)
  sg.addColorStop(0, '#4b2f21')
  sg.addColorStop(0.22, '#3a2318')
  sg.addColorStop(0.78, '#351f15')
  sg.addColorStop(1, '#4f3223')
  bx.fillStyle = sg
  bx.fillRect(0, y0, 512, h)
  bx.fillStyle = 'rgba(255,214,102,0.16)'
  bx.fillRect(0, y0, 512, 3)
  bx.fillRect(0, y0 + h - 3, 512, 3)
 }
 const bodyTex = new T.CanvasTexture(bc)
 bodyTex.colorSpace = T.SRGBColorSpace
 bodyTex.wrapS = T.RepeatWrapping

 // 2. Pearly iridescent translucent wing texture
 const wc = document.createElement('canvas')
 wc.width = 256; wc.height = 160
 const wx = wc.getContext('2d')
 wx.clearRect(0, 0, 256, 160)
 wx.save()
 wx.beginPath()
 wx.moveTo(16, 86)
 wx.bezierCurveTo(38, 12, 210, 4, 240, 62)
 wx.bezierCurveTo(254, 108, 186, 152, 82, 138)
 wx.bezierCurveTo(38, 132, 12, 110, 16, 86)
 wx.closePath()
 const wg = wx.createLinearGradient(16, 16, 240, 144)
 wg.addColorStop(0, 'rgba(255,255,255,0.92)')
 wg.addColorStop(0.45, 'rgba(255,248,220,0.72)')
 wg.addColorStop(0.78, 'rgba(220,242,255,0.68)')
 wg.addColorStop(1, 'rgba(255,228,242,0.78)')
 wx.fillStyle = wg
 wx.fill()
 wx.lineWidth = 4
 wx.strokeStyle = 'rgba(255,244,200,0.92)'
 wx.stroke()
 wx.restore()
 sharedTex = { bodyTex, wingTex: null, pollenTex: null, heartTex: null }
 finishSharedTextures(wx, wc)
 return sharedTex
}

function finishSharedTextures(wx, wc) {
 // Delicate golden-white wing veins
 wx.strokeStyle = 'rgba(255,232,165,0.65)'
 wx.lineWidth = 2.4
 wx.beginPath()
 wx.moveTo(26, 86); wx.quadraticCurveTo(118, 56, 214, 58)
 wx.moveTo(34, 92); wx.quadraticCurveTo(110, 96, 198, 96)
 wx.moveTo(78, 72); wx.quadraticCurveTo(132, 34, 184, 34)
 wx.moveTo(96, 94); wx.quadraticCurveTo(138, 120, 174, 126)
 wx.stroke()
 const wingTex = new T.CanvasTexture(wc)
 wingTex.colorSpace = T.SRGBColorSpace

 // 3. Soft glowing golden pollen bokeh texture
 const pc = document.createElement('canvas')
 pc.width = 64; pc.height = 64
 const px = pc.getContext('2d')
 const pg = px.createRadialGradient(32, 32, 2, 32, 32, 30)
 pg.addColorStop(0, 'rgba(255,252,200,1)')
 pg.addColorStop(0.45, 'rgba(255,214,68,0.88)')
 pg.addColorStop(1, 'rgba(255,190,40,0)')
 px.fillStyle = pg
 px.fillRect(0, 0, 64, 64)
 const pollenTex = new T.CanvasTexture(pc)
 pollenTex.colorSpace = T.SRGBColorSpace

 // 4. Crisp glowing pink heart texture
 const hc = document.createElement('canvas')
 hc.width = 128; hc.height = 128
 const hx = hc.getContext('2d')
 hx.save()
 hx.translate(64, 70)
 hx.beginPath()
 hx.moveTo(0, 38)
 hx.bezierCurveTo(-56, 6, -54, -46, -24, -46)
 hx.bezierCurveTo(-8, -46, 0, -32, 0, -24)
 hx.bezierCurveTo(0, -32, 8, -46, 24, -46)
 hx.bezierCurveTo(54, -46, 56, 6, 0, 38)
 hx.closePath()
 const hg = hx.createLinearGradient(0, -46, 0, 38)
 hg.addColorStop(0, '#ffb3ce')
 hg.addColorStop(0.55, '#ff6a9a')
 hg.addColorStop(1, '#f2437c')
 hx.fillStyle = hg
 hx.fill()
 hx.fillStyle = 'rgba(255,255,255,0.55)'
 hx.beginPath()
 hx.ellipse(-20, -22, 8, 5, -0.5, 0, Math.PI * 2)
 hx.fill()
 hx.restore()
 const heartTex = new T.CanvasTexture(hc)
 heartTex.colorSpace = T.SRGBColorSpace

 sharedTex.wingTex = wingTex
 sharedTex.pollenTex = pollenTex
 sharedTex.heartTex = heartTex
}

function makeCrownGroup(goldMat, rubyMat, mini = false) {
 const g = new T.Group()
 const s = mini ? 0.65 : 1.0
 const band = new T.Mesh(new T.CylinderGeometry(0.16 * s, 0.14 * s, 0.085 * s, 14, 1, true), goldMat)
 band.position.y = 0.04 * s
 g.add(band)
 const baseRim = new T.Mesh(new T.TorusGeometry(0.14 * s, 0.018 * s, 8, 16), goldMat)
 baseRim.rotation.x = Math.PI / 2
 g.add(baseRim)
 // 3 cute pointed crown peaks with golden pearls
 const peaks = [[0, 0.15, 0.16], [-0.115, 0.095, 0.125], [0.115, 0.095, 0.125]]
 for (const [px, pz, ph] of peaks) {
  const spike = new T.Mesh(new T.ConeGeometry(0.055 * s, ph * s, 8), goldMat)
  spike.position.set(px * s, (0.075 + ph * 0.5) * s, pz * s)
  g.add(spike)
  const pearl = new T.Mesh(new T.SphereGeometry(0.026 * s, 10, 8), goldMat)
  pearl.position.set(px * s, (0.075 + ph + 0.01) * s, pz * s)
  g.add(pearl)
 }
 // Glowing ruby center gem
 const gem = new T.Mesh(new T.OctahedronGeometry(0.042 * s, 0), rubyMat)
 gem.scale.set(0.9, 1.15, 0.55)
 gem.position.set(0, 0.055 * s, 0.155 * s)
 g.add(gem)
 return g
}

function buildBeeMeshRig(opts = {}) {
 const mini = !!opts.mini
 const tex = getBeeTextures()
 const rig = new T.Group()
 const seg = mini ? 14 : 24
 const hSeg = mini ? 10 : 18

 const bodyMat = new T.MeshStandardMaterial({ map: tex.bodyTex, roughness: 0.68, metalness: 0.02 })
 const headMat = new T.MeshStandardMaterial({ color: 0xffda52, roughness: 0.60, metalness: 0.02 })
 const bellyMat = new T.MeshStandardMaterial({ color: 0xfff6d6, roughness: 0.72, metalness: 0.0 })
 const cocoaMat = new T.MeshStandardMaterial({ color: 0x3a2318, roughness: 0.56, metalness: 0.04 })
 const eyeMat = new T.MeshStandardMaterial({ color: 0x16100e, roughness: 0.06, metalness: 0.25 })
 const specMat = new T.MeshBasicMaterial({ color: 0xffffff })
 const blushMat = new T.MeshBasicMaterial({ color: 0xff8fab, transparent: true, opacity: 0.74, depthWrite: false })
 const goldMat = new T.MeshStandardMaterial({ color: 0xf5c842, roughness: 0.22, metalness: 0.85, emissive: 0x6b4700, emissiveIntensity: 0.16 })
 const rubyMat = new T.MeshStandardMaterial({ color: 0xe62958, roughness: 0.12, metalness: 0.35, emissive: 0xff1e56, emissiveIntensity: 0.68 })
 const bowMat = new T.MeshStandardMaterial({ color: 0xff5e7e, roughness: 0.45, metalness: 0.05 })
 const wingMat = new T.MeshStandardMaterial({
  map: tex.wingTex, transparent: true, opacity: 0.88, side: T.DoubleSide,
  roughness: 0.18, metalness: 0.08, emissive: 0xfff2c6, emissiveIntensity: 0.22, depthWrite: false,
 })

 // Plump striped body rotated so stripes wrap around waist/abdomen
 const bodyPivot = new T.Group()
 bodyPivot.position.set(0, 0.44, -0.02)
 rig.add(bodyPivot)
 const body = new T.Mesh(new T.SphereGeometry(0.41, seg, hSeg), bodyMat)
 body.scale.set(1.06, 1.15, 0.94)
 body.rotation.x = Math.PI / 2 - 0.18
 body.castShadow = !mini
 bodyPivot.add(body)

 // Creamy round belly patch on front (+Z)
 const belly = new T.Mesh(new T.SphereGeometry(0.28, mini ? 10 : 18, mini ? 8 : 14), bellyMat)
 belly.scale.set(0.95, 0.92, 0.50)
 belly.position.set(0, -0.04, 0.34)
 bodyPivot.add(belly)

 // Cute rounded mini stinger peeking at rear (-Z)
 const stinger = new T.Mesh(new T.ConeGeometry(0.068, 0.18, 12), cocoaMat)
 stinger.rotation.x = -Math.PI / 2 - 0.12
 stinger.position.set(0, -0.06, -0.49)
 bodyPivot.add(stinger)
 const stingerTip = new T.Mesh(new T.SphereGeometry(0.024, 8, 6), cocoaMat)
 stingerTip.position.set(0, -0.072, -0.575)
 bodyPivot.add(stingerTip)

 // Adorable ribbon / bowtie on chest
 const bow = new T.Group()
 bow.position.set(0, 0.18, 0.40)
 const bowKnot = new T.Mesh(new T.SphereGeometry(0.052, 10, 8), bowMat)
 bow.add(bowKnot)
 for (const side of [-1, 1]) {
  const loop = new T.Mesh(new T.SphereGeometry(0.078, 10, 8), bowMat)
  loop.scale.set(1.25, 0.80, 0.52)
  loop.position.set(side * 0.095, 0.008, -0.01)
  loop.rotation.z = side * 0.22
  bow.add(loop)
 }
 bodyPivot.add(bow)

 return {
  rig, bodyPivot, headMat, cocoaMat, eyeMat, specMat, blushMat,
  goldMat, rubyMat, wingMat, seg, hSeg, mini,
 }
}

function attachHeadAndLimbs(parts) {
 const { rig, bodyPivot, headMat, cocoaMat, eyeMat, specMat, blushMat, goldMat, rubyMat, wingMat, seg, hSeg, mini } = parts

 const headPivot = new T.Group()
 headPivot.position.set(0, 0.85, 0.14)
 rig.add(headPivot)
 const head = new T.Mesh(new T.SphereGeometry(0.36, seg, hSeg), headMat)
 head.scale.set(1.13, 0.96, 1.00)
 head.castShadow = !mini
 headPivot.add(head)

 // Glossy obsidian eyes with dual white specular highlights & natural blinking eyelids
 const eyelids = []
 for (const side of [-1, 1]) {
  const eyeG = new T.Group()
  eyeG.position.set(side * 0.155, 0.025, 0.305)
  eyeG.rotation.y = side * 0.24
  const eye = new T.Mesh(new T.SphereGeometry(0.068, mini ? 10 : 16, mini ? 8 : 12), eyeMat)
  eye.scale.set(0.92, 1.08, 0.56)
  eyeG.add(eye)
  const sp1 = new T.Mesh(new T.SphereGeometry(0.021, 8, 6), specMat)
  sp1.position.set(-0.018, 0.028, 0.036)
  const sp2 = new T.Mesh(new T.SphereGeometry(0.010, 6, 6), specMat)
  sp2.position.set(0.018, -0.022, 0.034)
  eyeG.add(sp1, sp2)
  const lid = new T.Mesh(new T.SphereGeometry(0.073, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52), headMat)
  lid.scale.set(0.96, 1.08, 0.62)
  lid.rotation.x = Math.PI * 0.50
  lid.visible = false
  eyeG.add(lid)
  eyelids.push(lid)
  headPivot.add(eyeG)

  // Soft rosy pink cheek blush
  const blush = new T.Mesh(new T.CircleGeometry(0.064, 14), blushMat)
  blush.scale.set(1.22, 0.72, 1)
  blush.position.set(side * 0.235, -0.075, 0.285)
  blush.rotation.y = side * 0.52
  headPivot.add(blush)
 }

 // Gentle curved smile
 const smile = new T.Mesh(new T.TorusGeometry(0.048, 0.011, 8, 16, Math.PI * 0.85), cocoaMat)
 smile.rotation.z = Math.PI + Math.PI * 0.075
 smile.position.set(0, -0.068, 0.342)
 headPivot.add(smile)

 // Two curved antennae with bouncy golden ball tips
 const antennae = []
 for (const side of [-1, 1]) {
  const ant = new T.Group()
  ant.position.set(side * 0.11, 0.31, 0.06)
  const curve = new T.QuadraticBezierCurve3(
   new T.Vector3(0, 0, 0),
   new T.Vector3(side * 0.09, 0.15, 0.05),
   new T.Vector3(side * 0.16, 0.21, 0.13),
  )
  ant.add(new T.Mesh(new T.TubeGeometry(curve, 10, 0.016, 8, false), cocoaMat))
  const tip = new T.Mesh(new T.SphereGeometry(0.040, 10, 8), goldMat)
  tip.position.set(side * 0.16, 0.21, 0.13)
  ant.add(tip)
  headPivot.add(ant)
  antennae.push({ g: ant, side })
 }

 // Slightly tilted Queen Bee metallic golden 3-point crown with glowing ruby gem
 const crown = makeCrownGroup(goldMat, rubyMat, mini)
 crown.position.set(-0.07, 0.315, 0.04)
 crown.rotation.set(0.10, 0.0, -0.22)
 headPivot.add(crown)

 // Two pairs of pearly iridescent wings (upper large + lower small)
 const wingGeoU = new T.PlaneGeometry(0.56, 0.34)
 wingGeoU.translate(0.28, 0.04, 0)
 const wingGeoL = new T.PlaneGeometry(0.40, 0.24)
 wingGeoL.translate(0.20, 0.02, 0)
 const wings = []
 for (const side of [-1, 1]) {
  const up = new T.Group()
  up.position.set(side * 0.18, 0.68, -0.14)
  const uMesh = new T.Mesh(wingGeoU, wingMat)
  uMesh.scale.x = side
  uMesh.rotation.set(-0.22, -side * 0.22, side * 0.34)
  up.add(uMesh)
  rig.add(up)

  const lo = new T.Group()
  lo.position.set(side * 0.15, 0.54, -0.20)
  const lMesh = new T.Mesh(wingGeoL, wingMat)
  lMesh.scale.x = side
  lMesh.rotation.set(-0.34, -side * 0.26, side * 0.08)
  lo.add(lMesh)
  rig.add(lo)
  wings.push({ up, lo, side })
 }

 // Cute stubby waving arms & tucked mini feet
 const arms = []
 for (const side of [-1, 1]) {
  const arm = new T.Group()
  arm.position.set(side * 0.39, 0.08, 0.12)
  const limb = new T.Mesh(new T.CapsuleGeometry(0.056, 0.11, 6, 10), cocoaMat)
  limb.position.set(side * 0.06, -0.05, 0.04)
  limb.rotation.z = side * 0.68
  arm.add(limb)
  bodyPivot.add(arm)
  arms.push({ g: arm, side })

  const foot = new T.Mesh(new T.SphereGeometry(0.072, 10, 8), cocoaMat)
  foot.scale.set(0.95, 0.66, 1.35)
  foot.position.set(side * 0.17, 0.052, 0.18)
  rig.add(foot)
 }

 return { headPivot, eyelids, antennae, crown, wings, arms }
}

function createPatParticles(root, tex) {
 const group = new T.Group()
 group.visible = false
 root.add(group)
 const pool = []
 const total = 20
 for (let i = 0; i < total; i++) {
  const isHeart = i < 8
  const mat = new T.SpriteMaterial({
   map: isHeart ? tex.heartTex : tex.pollenTex,
   transparent: true,
   opacity: 0,
   depthWrite: false,
   blending: isHeart ? T.NormalBlending : T.AdditiveBlending,
  })
  const sp = new T.Sprite(mat)
  group.add(sp)
  pool.push({ sp, mat, isHeart, life: 0, maxLife: 1.2, vx: 0, vy: 0, vz: 0, baseScale: isHeart ? 0.22 : 0.16 })
 }
 return {
  burst() {
   group.visible = true
   for (let i = 0; i < pool.length; i++) {
    const p = pool[i]
    const ang = (i / pool.length) * Math.PI * 2 + Math.random() * 0.45
    const spd = p.isHeart ? 0.55 + Math.random() * 0.45 : 0.75 + Math.random() * 0.85
    p.sp.position.set(Math.cos(ang) * 0.18, 0.78 + Math.random() * 0.35, Math.sin(ang) * 0.18)
    p.vx = Math.cos(ang) * spd
    p.vz = Math.sin(ang) * spd
    p.vy = p.isHeart ? 1.15 + Math.random() * 0.65 : 0.95 + Math.random() * 1.15
    p.maxLife = p.isHeart ? 1.35 + Math.random() * 0.35 : 0.95 + Math.random() * 0.45
    p.life = p.maxLife
    p.sp.scale.setScalar(p.baseScale)
    p.mat.opacity = 1
   }
  },
  update(dt) {
   if (!group.visible) return
   let alive = 0
   for (const p of pool) {
    if (p.life <= 0) { p.mat.opacity = 0; continue }
    alive++
    p.life -= dt
    const k = Math.max(0, p.life / p.maxLife)
    p.vy -= (p.isHeart ? 0.55 : 1.35) * dt
    p.sp.position.x += p.vx * dt
    p.sp.position.y += p.vy * dt
    p.sp.position.z += p.vz * dt
    p.vx *= 0.97; p.vz *= 0.97
    const pop = 1.0 + (1 - k) * (p.isHeart ? 0.38 : 0.18)
    p.sp.scale.setScalar(p.baseScale * pop * Math.min(1, k * 2.4))
    p.mat.opacity = Math.min(1, k * 1.5)
   }
   if (alive === 0) group.visible = false
  },
 }
}

function animateWings(wings, t, rapid, sideScale = 1) {
 const freq = rapid ? 50 : 21
 const amp = rapid ? 0.52 : 0.30
 const f1 = Math.sin(t * freq) * amp
 const f2 = Math.sin(t * freq - 0.55) * amp * 0.85
 for (const w of wings) {
  w.up.rotation.y = w.side * (0.28 + f1) * sideScale
  w.lo.rotation.y = w.side * (0.34 + f2) * sideScale
 }
}

export function createBeeKing(opts = {}) {
 const root = new T.Group()
 const parts = buildBeeMeshRig({ mini: false })
 const { rig, bodyPivot } = parts
 const anim = attachHeadAndLimbs(parts)
 root.add(rig)

 const pickables = []
 const tag = opts.tagKey || 'room315'
 const tagVal = opts.tagValue || 'beeKing'
 rig.traverse(o => {
  if (o.isMesh) {
   o.userData[tag] = tagVal
   pickables.push(o)
  }
 })

 const particles = createPatParticles(root, getBeeTextures())
 const baseYaw = opts.baseYaw ?? 0
 const worldPos = new T.Vector3()
 let curYaw = 0, patTimer = 0, quoteIdx = 0
 let blinkNext = 2.6, blinkTimer = 0, doubleBlink = false
 let waveBlend = 0

 function pat() {
  patTimer = 1.15
  particles.burst()
  const q = BEE_QUOTES[quoteIdx % BEE_QUOTES.length]
  quoteIdx++
  return q
 }

 function update(t, dt = 0.016, playerWorldPos = null) {
  if (!root.visible) return
  const step = Math.min(dt, 0.05)

  // Gentle hover/bob + breathing squash-stretch
  const breathe = Math.sin(t * 2.4) * 0.025
  let hopY = Math.sin(t * 2.1) * 0.032 + 0.02
  let spinY = 0
  let rapid = false

  if (patTimer > 0) {
   patTimer = Math.max(0, patTimer - step)
   const u = 1 - patTimer / 1.15
   hopY += Math.abs(Math.sin(u * Math.PI * 2)) * 0.24 * (1 - u * 0.45)
   spinY = Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5) * Math.PI * 2
   rapid = true
   rig.scale.set(1 + Math.sin(u * Math.PI * 4) * 0.07, 1 - Math.sin(u * Math.PI * 4) * 0.06, 1 + Math.sin(u * Math.PI * 4) * 0.07)
  } else {
   rig.scale.set(1 + breathe * 0.55, 1 - breathe * 0.7, 1 + breathe * 0.55)
  }
  rig.position.y = hopY

  // Smoothly turn to face nearby player (< 4.5m), warm waving (< 4.0m)
  let targetYaw = 0, wantWave = 0
  if (playerWorldPos) {
   root.getWorldPosition(worldPos)
   const dx = playerWorldPos.x - worldPos.x
   const dz = playerWorldPos.z - worldPos.z
   const dist = Math.hypot(dx, dz)
   if (dist < 4.5 && dist > 0.05) {
    let diff = Math.atan2(dx, dz) - (root.rotation.y || baseYaw)
    while (diff > Math.PI) diff -= Math.PI * 2
    while (diff < -Math.PI) diff += Math.PI * 2
    targetYaw = T.MathUtils.clamp(diff, -1.35, 1.35)
    if (dist < 4.0) wantWave = 1
   }
  }
  curYaw = T.MathUtils.damp(curYaw, targetYaw, 4.5, step)
  waveBlend = T.MathUtils.damp(waveBlend, wantWave || (rapid ? 1 : 0), 5.0, step)
  rig.rotation.y = curYaw + spinY

  // Periodic natural blinking (with occasional double-blink)
  blinkNext -= step
  if (blinkNext <= 0 && blinkTimer <= 0) {
   blinkTimer = 0.16
   doubleBlink = Math.random() < 0.28
  }
  let blinking = false
  if (blinkTimer > 0) {
   blinkTimer = Math.max(0, blinkTimer - step)
   blinking = true
   if (blinkTimer === 0) {
    blinkNext = doubleBlink ? 0.14 : 2.8 + Math.random() * 2.4
    doubleBlink = false
   }
  }
  for (const lid of anim.eyelids) lid.visible = blinking

  // Head tilt, bouncy antennae, crown sparkle, wings & warm arm waving
  anim.headPivot.rotation.z = Math.sin(t * 1.6) * 0.055 + (rapid ? Math.sin(t * 14) * 0.08 : 0)
  anim.headPivot.rotation.x = Math.sin(t * 1.2) * 0.03
  for (const a of anim.antennae) {
   a.g.rotation.x = Math.sin(t * 3.8 + a.side) * 0.08 + (rapid ? 0.18 : 0)
   a.g.rotation.z = a.side * (0.04 + Math.sin(t * 3.1) * 0.05)
  }
  anim.crown.rotation.z = -0.22 + Math.sin(t * 2.1) * 0.03
  animateWings(anim.wings, t, rapid, 1)
  for (const a of anim.arms) {
   const idleZ = a.side * (0.04 + Math.sin(t * 2.2) * 0.05)
   const waveZ = a.side * (1.18 + Math.sin(t * (rapid ? 14 : 7.5) + (a.side > 0 ? 0 : 0.4)) * 0.34)
   a.g.rotation.z = T.MathUtils.lerp(idleZ, waveZ, waveBlend)
  }
  bodyPivot.rotation.x = Math.sin(t * 2.1) * 0.03
  particles.update(step)
 }

 return {
  root,
  pickables,
  pat,
  update,
  get isPatting() { return patTimer > 0 },
  setVisible(v) { root.visible = !!v },
  dispose() {},
 }
}

export function createMiniBeePet() {
 const root = new T.Group()
 const parts = buildBeeMeshRig({ mini: true })
 const anim = attachHeadAndLimbs(parts)
 // Scale ~1.35m base rig down to ~0.28m adorable miniature shoulder companion
 parts.rig.scale.setScalar(0.21)
 root.add(parts.rig)
 return {
  root,
  update(t, dt = 0.016) {
   if (!root.visible) return
   parts.rig.position.y = Math.sin(t * 4.2) * 0.028
   parts.rig.rotation.z = Math.sin(t * 2.8) * 0.07
   anim.headPivot.rotation.z = Math.sin(t * 3.2) * 0.06
   for (const a of anim.antennae) {
    a.g.rotation.x = Math.sin(t * 6.5 + a.side) * 0.11
   }
   animateWings(anim.wings, t, true, 1)
   void dt
  },
 }
}
