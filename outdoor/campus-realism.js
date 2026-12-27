// Real-world Linchuan No. 1 Middle School (上顿渡校区) landmarks, PBR micro-props,
// animated twin-lake koi/lotus/lanterns, and 5 golden osmanthus quest collectibles.
// Designed for ultra-low draw calls (merged geometries + instancing + strict culling).
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const OSMANTHUS_SPOTS = [
 { id: 'garden', name: '校训花坛·金桂', x: 104.0, y: 1.35, z: 279.0 },
 { id: 'statue', name: '王安石雕塑·金桂', x: 105.0, y: 1.45, z: 237.2 },
 { id: 'lake', name: '北湖凉亭·金桂', x: -65.0, y: 1.35, z: -26.0 },
 { id: 'pond', name: '南湖折桥·金桂', x: -16.5, y: 1.45, z: 278.0 },
 { id: 'plaza2', name: '东广场·金桂', x: 173.25, y: 1.35, z: 71.0 },
]

const FOUR_SAGES = [
 { id: 'sage_wang', name: '王安石', era: '北宋 · 临川', pos: [97.2, 249.6], ry: 0.52,
   quote: '不畏浮云遮望眼，自缘身在最高层', bio: '政治家、文学家，唐宋八大家之一' },
 { id: 'sage_tang', name: '汤显祖', era: '明代 · 临川', pos: [112.8, 249.6], ry: -0.52,
   quote: '情不知所起，一往而深', bio: '戏曲家，《临川四梦》享誉世界' },
 { id: 'sage_zeng', name: '曾巩', era: '北宋 · 南丰', pos: [48.0, 74.0], ry: Math.PI / 2,
   quote: '古今之成大事者，未有不始于勤', bio: '散文家、史学家，唐宋八大家之一' },
 { id: 'sage_yan', name: '晏殊', era: '北宋 · 临川', pos: [161.5, 74.0], ry: -Math.PI / 2,
   quote: '无可奈何花落去，似曾相识燕归来', bio: '著名词人、宰相，一代文宗' },
]

const PLAQUES = [
 { title: '第一教学楼', sub: '子 正 楼', x: 74.44, y: 19.6, z: 237.7, ry: Math.PI / 2, w: 6.4, h: 1.85 },
 { title: '第二教学楼', sub: '同 叔 楼', x: 74.44, y: 19.6, z: 194.2, ry: Math.PI / 2, w: 6.4, h: 1.85 },
 { title: '第三教学楼', sub: '子 固 楼', x: 74.44, y: 19.6, z: 150.7, ry: Math.PI / 2, w: 6.4, h: 1.85 },
 { title: '第四教学楼', sub: '子 静 楼', x: 74.44, y: 19.6, z: 105.7, ry: Math.PI / 2, w: 6.4, h: 1.85 },
 { title: '第五教学楼', sub: '国际部', x: 133.06, y: 19.6, z: 120.2, ry: -Math.PI / 2, w: 6.0, h: 1.85 },
 { title: '第六教学楼', sub: '国际部', x: 133.06, y: 19.6, z: 164.7, ry: -Math.PI / 2, w: 6.0, h: 1.85 },
 { title: '泰 柏 楼', sub: '科学实验', x: 135.38, y: 19.6, z: 196.6, ry: -Math.PI / 2, w: 5.8, h: 1.85 },
 { title: '若 士 楼', sub: '学术报告厅', x: 172.0, y: 13.0, z: 275.75, ry: 0, w: 6.8, h: 1.95 },
]

function paintPart(geo, hex) {
 const ng = geo.index ? geo.toNonIndexed() : geo.clone()
 if (ng.attributes.uv) ng.deleteAttribute('uv')
 const n = ng.attributes.position.count, c = new T.Color(hex)
 const col = new Float32Array(n * 3)
 for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b }
 ng.setAttribute('color', new T.BufferAttribute(col, 3))
 return ng
}

function makeCanvasTex(w, h, draw) {
 const c = document.createElement('canvas')
 c.width = w; c.height = h
 const ctx = c.getContext('2d')
 draw(ctx, w, h)
 const tex = new T.CanvasTexture(c)
 tex.colorSpace = T.SRGBColorSpace
 tex.anisotropy = 4
 return tex
}

function addAABB(list, id, x, z, hx, hz, h, walkableTop = false, jumpable = false) {
 list.push({ id, minX: x - hx, maxX: x + hx, minY: 0, maxY: h, minZ: z - hz, maxZ: z + hz, walkableTop, jumpable })
}

function daysToGaokao() {
 const now = new Date()
 let target = new Date(now.getFullYear(), 5, 7)
 if (now > target) target = new Date(now.getFullYear() + 1, 5, 7)
 return Math.max(1, Math.ceil((target - now) / 86400000))
}

function makeQuadUV(w, h, u0, v0, u1, v1) {
 const g = new T.PlaneGeometry(w, h)
 const uv = g.attributes.uv
 uv.setXY(0, u0, v1); uv.setXY(1, u1, v1)
 uv.setXY(2, u0, v0); uv.setXY(3, u1, v0)
 return g
}

function makeHonorBoardTex() {
 return makeCanvasTex(1024, 384, (ctx, w, h) => {
  const bg = ctx.createLinearGradient(0, 0, 0, h)
  bg.addColorStop(0, '#7c1414'); bg.addColorStop(0.5, '#9e1c1c'); bg.addColorStop(1, '#5d0e0e')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#f2c65e'; ctx.lineWidth = 8; ctx.strokeRect(12, 12, w - 24, h - 24)
  ctx.lineWidth = 2; ctx.strokeRect(24, 24, w - 48, h - 48)
  ctx.fillStyle = '#f5d277'
  ctx.font = 'bold 48px "Microsoft YaHei", "KaiTi", serif'
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillText('金 榜 题 名  ·  高 考 光 荣 榜', w / 2, 74)
  ctx.font = '600 22px "Microsoft YaHei", sans-serif'
  ctx.fillStyle = '#ffeab0'
  ctx.fillText('江西省临川第一中学  ·  清华北大及双一流名校录取光荣册', w / 2, 120)
  const cols = [
   ['清华大学', '林明哲 · 周子昂', '陈雨轩 · 吴思源', '徐天宇 · 何嘉琦'],
   ['北京大学', '饶景行 · 王书瑶', '艾子墨 · 黄亦辰', '廖清扬 · 傅语桐'],
   ['复旦 / 交大', '邓宇航 · 蔡若琳', '章浩然 · 熊婉清', '李牧野 · 朱星河'],
   ['浙大 / 科中大', '宋嘉树 · 余晓彤', '邱正阳 · 彭知夏', '叶南枝 · 孙致远'],
  ]
  cols.forEach((col, i) => {
   const bx = 46 + i * 238, bw = 218
   ctx.fillStyle = 'rgba(255,228,150,0.12)'
   ctx.fillRect(bx, 152, bw, 194)
   ctx.strokeStyle = 'rgba(245,204,98,0.65)'; ctx.lineWidth = 2; ctx.strokeRect(bx, 152, bw, 194)
   ctx.fillStyle = '#ffd978'; ctx.font = 'bold 24px "Microsoft YaHei", sans-serif'
   ctx.fillText(col[0], bx + bw / 2, 184)
   ctx.fillStyle = '#fff5dc'; ctx.font = '20px "Microsoft YaHei", sans-serif'
   for (let r = 1; r < col.length; r++) ctx.fillText(col[r], bx + bw / 2, 196 + r * 42)
  })
 })
}

function makeMottoBannerTex(sub = '江西省临川第一中学') {
 return makeCanvasTex(1024, 192, (ctx, w, h) => {
  const g = ctx.createLinearGradient(0, 0, w, 0)
  g.addColorStop(0, '#8f1616'); g.addColorStop(0.5, '#ba2222'); g.addColorStop(1, '#8f1616')
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#f5cc66'; ctx.lineWidth = 10; ctx.strokeRect(8, 8, w - 16, h - 16)
  ctx.fillStyle = '#ffe596'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = 'bold 74px "KaiTi", "Microsoft YaHei", serif'
  ctx.fillText('厚德博学  ·  体健创新', w / 2, sub ? 84 : h / 2)
  if (sub) {
   ctx.fillStyle = '#fff1c9'; ctx.font = '600 28px "Microsoft YaHei", sans-serif'
   ctx.fillText(sub, w / 2, 148)
  }
 })
}

function makeFourSagesAtlasTex() {
 return makeCanvasTex(1024, 1024, (ctx) => {
  FOUR_SAGES.forEach((s, idx) => {
   const ox = (idx % 2) * 512, oy = Math.floor(idx / 2) * 512
   const bg = ctx.createLinearGradient(ox, oy, ox, oy + 512)
   bg.addColorStop(0, '#2e3338'); bg.addColorStop(1, '#1e2226')
   ctx.fillStyle = bg; ctx.fillRect(ox, oy, 512, 512)
   ctx.strokeStyle = '#d9b25f'; ctx.lineWidth = 8; ctx.strokeRect(ox + 18, oy + 18, 476, 476)
   ctx.lineWidth = 2; ctx.strokeRect(ox + 32, oy + 32, 448, 448)
   ctx.fillStyle = '#f0cc75'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
   ctx.font = 'bold 34px "KaiTi", "Microsoft YaHei", serif'
   ctx.fillText('临 川 四 贤', ox + 256, oy + 78)
   ctx.fillStyle = '#ffe7a3'; ctx.font = 'bold 88px "KaiTi", "SimSun", serif'
   ctx.fillText(s.name, ox + 256, oy + 178)
   ctx.fillStyle = '#cfd4da'; ctx.font = '26px "Microsoft YaHei", sans-serif'
   ctx.fillText(s.era, ox + 256, oy + 250)
   ctx.fillStyle = '#f5d98a'; ctx.font = 'bold 26px "KaiTi", "Microsoft YaHei", serif'
   ctx.fillText('「' + s.quote.slice(0, 9) + '」', ox + 256, oy + 332)
   if (s.quote.length > 9) ctx.fillText(s.quote.slice(9), ox + 256, oy + 372)
   ctx.fillStyle = '#bcc4cc'; ctx.font = '22px "Microsoft YaHei", sans-serif'
   ctx.fillText(s.bio, ox + 256, oy + 436)
  })
 })
}

function makePlaquesAtlasTex() {
 return makeCanvasTex(1024, 1024, (ctx) => {
  PLAQUES.forEach((p, idx) => {
   const col = idx % 2, row = Math.floor(idx / 2)
   const ox = col * 512, oy = row * 256
   const g = ctx.createLinearGradient(ox, oy, ox, oy + 256)
   g.addColorStop(0, '#5a1616'); g.addColorStop(1, '#380b0b')
   ctx.fillStyle = g; ctx.fillRect(ox, oy, 512, 256)
   ctx.strokeStyle = '#f2c85b'; ctx.lineWidth = 10; ctx.strokeRect(ox + 10, oy + 10, 492, 236)
   ctx.lineWidth = 3; ctx.strokeRect(ox + 22, oy + 22, 468, 212)
   ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
   ctx.fillStyle = '#ffe594'; ctx.font = 'bold 64px "KaiTi", "Microsoft YaHei", serif'
   ctx.fillText(p.title, ox + 256, oy + 108)
   ctx.fillStyle = '#f5cc66'; ctx.font = 'bold 42px "Microsoft YaHei", sans-serif'
   ctx.fillText(p.sub, ox + 256, oy + 186)
  })
 })
}

function makeLifeAtlasTex(daysLeft) {
 return makeCanvasTex(512, 512, (ctx) => {
  // Top half: Gaokao Countdown LED panel
  ctx.fillStyle = '#180c0c'; ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 496, 240)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffdf85'; ctx.font = 'bold 34px "Microsoft YaHei", sans-serif'
  ctx.fillText('距离高考还有', 256, 60)
  ctx.fillStyle = '#ff4b3a'; ctx.font = 'bold 96px monospace'
  ctx.fillText(String(daysLeft).padStart(3, '0'), 224, 146)
  ctx.fillStyle = '#ffe294'; ctx.font = 'bold 40px "Microsoft YaHei", sans-serif'
  ctx.fillText('天', 346, 152)
  ctx.fillStyle = '#f0cc75'; ctx.font = '24px "Microsoft YaHei", sans-serif'
  ctx.fillText('乾坤未定  ·  你我皆是黑马', 256, 214)
  // Bottom half: Campus bulletin showcase
  const bg = ctx.createLinearGradient(0, 256, 0, 512)
  bg.addColorStop(0, '#f4efe2'); bg.addColorStop(1, '#e5dcc8')
  ctx.fillStyle = bg; ctx.fillRect(0, 256, 512, 256)
  ctx.fillStyle = '#9b1c1c'; ctx.fillRect(0, 256, 512, 46)
  ctx.fillStyle = '#ffe399'; ctx.font = 'bold 26px "Microsoft YaHei", sans-serif'
  ctx.fillText('临川一中 · 校园公告栏', 256, 280)
  ctx.fillStyle = '#332b24'; ctx.textAlign = 'left'; ctx.font = '20px "Microsoft YaHei", sans-serif'
  ctx.fillText('• 学科竞赛集训营本周六开班', 28, 338)
  ctx.fillText('• 第九届校园文化艺术节征稿启事', 28, 378)
  ctx.fillText('• 晚自习静音管理与图书馆延时开放', 28, 418)
  ctx.fillText('• 运动会田径报名截止至周五晚', 28, 458)
 })
}

function makeStatuePlaqueTex() {
 return makeCanvasTex(512, 256, (ctx) => {
  ctx.fillStyle = '#3c1414'; ctx.fillRect(0, 0, 512, 256)
  ctx.strokeStyle = '#e8c15e'; ctx.lineWidth = 8; ctx.strokeRect(10, 10, 492, 236)
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.fillStyle = '#ffe394'; ctx.font = 'bold 54px "KaiTi", "SimSun", serif'
  ctx.fillText('王 安 石', 256, 78)
  ctx.fillStyle = '#f2d9a0'; ctx.font = '24px "Microsoft YaHei", sans-serif'
  ctx.fillText('（1021—1086）  北宋临川人', 256, 134)
  ctx.fillStyle = '#d9c496'; ctx.font = '22px "KaiTi", "Microsoft YaHei", sans-serif'
  ctx.fillText('天变不足畏 · 祖宗不足法 · 人言不足恤', 256, 192)
 })
}

function buildSouthGateZone(root, obstacles, reflectiveMats) {
 const g = new T.Group()
 g.name = 'realism_gate'
 const frameParts = [], panelParts = [], glassMats = []
 const honorTex = makeHonorBoardTex()
 const mottoTex = makeMottoBannerTex('江西省临川第一中学')

 const addHonorKiosk = (cx, cz, ry, id) => {
  const m = new T.Matrix4().makeRotationY(ry).setPosition(cx, 0, cz)
  const push = (geo, hex) => { geo.applyMatrix4(m); frameParts.push(paintPart(geo, hex)) }
  push(new T.BoxGeometry(8.2, 0.32, 0.96).translate(0, 0.16, 0), 0x453e38)
  for (const px of [-3.85, 3.85]) push(new T.CylinderGeometry(0.11, 0.13, 3.35, 10).translate(px, 1.85, 0), 0x7d1818)
  push(new T.BoxGeometry(8.5, 0.24, 1.38).translate(0, 3.55, 0), 0x6b1414)
  push(new T.BoxGeometry(8.62, 0.08, 1.46).translate(0, 3.70, 0), 0xd8b155)
  push(new T.BoxGeometry(7.72, 2.86, 0.26).translate(0, 1.90, 0), 0x3b0e0e)
  for (const s of [1, -1]) {
   const pg = new T.PlaneGeometry(7.42, 2.78)
   if (s < 0) pg.rotateY(Math.PI)
   pg.translate(0, 1.90, s * 0.145)
   pg.applyMatrix4(m)
   panelParts.push(pg)
  }
  addAABB(obstacles, id, cx, cz, 4.15, 0.72, 3.8)
 }
 addHonorKiosk(84.5, 294.0, 0.22, 'honor_board_w')
 addHonorKiosk(123.5, 294.0, -0.22, 'honor_board_e')

 // Motto accent stone plaque at south plaza apron
 pushMottoPlaque(104.0, 281.4, frameParts)
 addAABB(obstacles, 'motto_plaque', 104.0, 281.4, 2.55, 0.42, 1.55)
 const mottoMat = new T.MeshStandardMaterial({ map: mottoTex, roughness: 0.34, metalness: 0.25, emissive: 0x3d1208, emissiveIntensity: 0.12 })
 const mottoMesh = new T.Mesh(new T.PlaneGeometry(4.6, 0.86), mottoMat)
 mottoMesh.position.set(104.0, 0.88, 281.64)
 const mottoBack = new T.Mesh(new T.PlaneGeometry(4.6, 0.86), mottoMat)
 mottoBack.rotation.y = Math.PI
 mottoBack.position.set(104.0, 0.88, 281.16)
 g.add(mottoMesh, mottoBack)
 glassMats.push(mottoMat)

 const frameMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.44, metalness: 0.45 })
 const panelMat = new T.MeshStandardMaterial({ map: honorTex, roughness: 0.18, metalness: 0.15, emissive: 0xffd288, emissiveMap: honorTex, emissiveIntensity: 0.12 })
 reflectiveMats?.add(frameMat); reflectiveMats?.add(panelMat)
 glassMats.push(panelMat)

 const frameMesh = new T.Mesh(mergeGeometries(frameParts), frameMat)
 const panelMesh = new T.Mesh(mergeGeometries(panelParts), panelMat)
 frameMesh.castShadow = frameMesh.receiveShadow = true
 g.add(frameMesh, panelMesh)
 root.add(g)
 return { group: g, center: new T.Vector3(104, 1.8, 290), mats: glassMats, range: 56, maxAlt: 42 }
}

function pushMottoPlaque(cx, cz, frameParts) {
 frameParts.push(paintPart(new T.BoxGeometry(5.1, 0.28, 0.72).translate(cx, 0.14, cz), 0x524c45))
 frameParts.push(paintPart(new T.BoxGeometry(4.84, 1.04, 0.42).translate(cx, 0.80, cz), 0x6b1414))
 frameParts.push(paintPart(new T.BoxGeometry(4.92, 0.08, 0.48).translate(cx, 1.35, cz), 0xdcb455))
}

function buildBikeShelters(root, obstacles, reflectiveMats) {
 const g = new T.Group()
 g.name = 'realism_bikes'
 const shedParts = [], bikePositions = []
 const centers = [[80.0, 274.5, 'bike_shed_w'], [126.5, 274.5, 'bike_shed_e']]
 for (const [cx, cz, id] of centers) {
  for (const px of [-5.2, 0, 5.2]) for (const pz of [-1.25, 1.25]) {
   shedParts.push(paintPart(new T.CylinderGeometry(0.065, 0.075, 2.35, 8).translate(cx + px, 1.175, cz + pz), 0x3b4856))
  }
  const roof = new T.BoxGeometry(11.4, 0.12, 3.2).rotateX(0.08).translate(cx, 2.38, cz)
  shedParts.push(paintPart(roof, 0x2f5f78))
  shedParts.push(paintPart(new T.BoxGeometry(11.46, 0.08, 0.12).translate(cx, 2.26, cz + 1.6), 0x9aa9b4))
  shedParts.push(paintPart(new T.BoxGeometry(11.0, 0.07, 0.09).translate(cx, 0.08, cz - 1.1), 0x62707c))
  for (let i = 0; i < 12; i++) bikePositions.push([cx - 4.8 + i * 0.87, cz + (i % 2 ? 0.12 : -0.06)])
  addAABB(obstacles, id, cx, cz, 5.55, 1.45, 2.5)
 }
 const shedMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.52 })
 reflectiveMats?.add(shedMat)
 const shedMesh = new T.Mesh(mergeGeometries(shedParts), shedMat)
 shedMesh.castShadow = shedMesh.receiveShadow = true

 // Merged bike prototype (wheels, frame, handlebars, saddle, basket)
 const bp = []
 const wheel = (z) => {
  bp.push(paintPart(new T.TorusGeometry(0.32, 0.032, 6, 12).rotateY(Math.PI / 2).translate(0, 0.34, z), 0x22272c))
 }
 wheel(-0.52); wheel(0.52)
 bp.push(paintPart(new T.BoxGeometry(0.05, 0.05, 1.0).translate(0, 0.62, 0), 0xd8dee4))
 bp.push(paintPart(new T.BoxGeometry(0.05, 0.55, 0.05).rotateX(-0.28).translate(0, 0.62, -0.35), 0xd8dee4))
 bp.push(paintPart(new T.BoxGeometry(0.05, 0.62, 0.05).rotateX(0.22).translate(0, 0.66, 0.42), 0xd8dee4))
 bp.push(paintPart(new T.BoxGeometry(0.52, 0.04, 0.04).translate(0, 0.96, 0.36), 0x262e36))
 bp.push(paintPart(new T.BoxGeometry(0.18, 0.06, 0.24).translate(0, 0.88, -0.40), 0x2d2622))
 bp.push(paintPart(new T.BoxGeometry(0.28, 0.20, 0.22).translate(0, 0.84, 0.58), 0x45505a))
 const bikeGeo = mergeGeometries(bp)
 const bikeMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.42 })
 const bikes = new T.InstancedMesh(bikeGeo, bikeMat, bikePositions.length)
 const palette = [0x3d7aa8, 0xd44a42, 0x3f8f6a, 0xe8e4d8, 0x525b66, 0xd8a840]
 const dm = new T.Object3D(), col = new T.Color()
 bikePositions.forEach(([x, z], i) => {
  dm.position.set(x, 0, z); dm.rotation.set(0, ((i % 3) - 1) * 0.07, 0); dm.scale.set(1, 1, 1); dm.updateMatrix()
  bikes.setMatrixAt(i, dm.matrix)
  bikes.setColorAt(i, col.set(palette[i % palette.length]))
 })
 bikes.instanceMatrix.needsUpdate = true
 bikes.instanceColor.needsUpdate = true
 g.add(shedMesh, bikes)
 root.add(g)
 return { group: g, center: new T.Vector3(103.5, 1.5, 274.5), range: 52, maxAlt: 36 }
}

function buildStatueAndSages(root, obstacles, reflectiveMats) {
 const stoneParts = [], faceParts = [], mats = []
 const atlasTex = makeFourSagesAtlasTex()
 const statueTex = makeStatuePlaqueTex()
 const stoneMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48, metalness: 0.08 })
 const faceMat = new T.MeshStandardMaterial({ map: atlasTex, roughness: 0.34, metalness: 0.14, emissive: 0x261d0f, emissiveIntensity: 0.08 })
 const statueMat = new T.MeshStandardMaterial({ map: statueTex, roughness: 0.32, metalness: 0.16, emissive: 0x2c1b0c, emissiveIntensity: 0.10 })
 reflectiveMats?.add(stoneMat); reflectiveMats?.add(faceMat); reflectiveMats?.add(statueMat)
 mats.push(faceMat, statueMat)

 const gSouth = new T.Group(); gSouth.name = 'realism_statue_south'
 const gNorth = new T.Group(); gNorth.name = 'realism_sages_north'
 const nStone = [], nFace = []

 // Marble flower bowls at 4 corners of Wang Anshi pedestal
 for (const [dx, dz] of [[-5.1, -5.1], [5.1, -5.1], [-5.1, 5.1], [5.1, 5.1]]) {
  const bx = 105.0 + dx, bz = 245.0 + dz
  stoneParts.push(paintPart(new T.CylinderGeometry(0.42, 0.30, 0.46, 10).translate(bx, 0.25, bz), 0xeae5da))
  stoneParts.push(paintPart(new T.CylinderGeometry(0.56, 0.38, 0.32, 10).translate(bx, 0.62, bz), 0xf0ece2))
  stoneParts.push(paintPart(new T.DodecahedronGeometry(0.38, 1).scale(1.15, 0.62, 1.15).translate(bx, 0.86, bz), 0xc93a32))
  addAABB(obstacles, `statue_bowl_${dx > 0 ? 'e' : 'w'}${dz > 0 ? 's' : 'n'}`, bx, bz, 0.56, 0.56, 1.0, false, true)
 }
 // Pedestal front inscription plaque
 const sp = new T.Mesh(new T.PlaneGeometry(1.76, 0.64), statueMat)
 sp.position.set(105.0, 1.48, 246.30)
 gSouth.add(sp)

 FOUR_SAGES.forEach((s, idx) => {
  const targetStone = idx < 2 ? stoneParts : nStone
  const targetFace = idx < 2 ? faceParts : nFace
  const [sx, sz] = s.pos
  const m = new T.Matrix4().makeRotationY(s.ry).setPosition(sx, 0, sz)
  const push = (geo, hex) => { geo.applyMatrix4(m); targetStone.push(paintPart(geo, hex)) }
  push(new T.BoxGeometry(2.15, 0.34, 0.88).translate(0, 0.17, 0), 0x5c5854)
  push(new T.BoxGeometry(1.88, 2.38, 0.36).translate(0, 1.53, 0), 0x2e3338)
  push(new T.BoxGeometry(2.06, 0.20, 0.62).translate(0, 2.82, 0), 0x7b1d1d)
  push(new T.BoxGeometry(2.14, 0.06, 0.68).translate(0, 2.95, 0), 0xdcb455)
  const u0 = (idx % 2) * 0.5, v0 = idx < 2 ? 0.5 : 0.0
  for (const side of [1, -1]) {
   const fg = makeQuadUV(1.68, 2.18, u0, v0, u0 + 0.5, v0 + 0.5)
   if (side < 0) fg.rotateY(Math.PI)
   fg.translate(0, 1.54, side * 0.195)
   fg.applyMatrix4(m)
   targetFace.push(fg)
  }
  addAABB(obstacles, s.id, sx, sz, 1.05, 0.58, 2.95)
 })

 const smS = new T.Mesh(mergeGeometries(stoneParts), stoneMat)
 const fmS = new T.Mesh(mergeGeometries(faceParts), faceMat)
 smS.castShadow = smS.receiveShadow = true
 gSouth.add(smS, fmS)

 const smN = new T.Mesh(mergeGeometries(nStone), stoneMat)
 const fmN = new T.Mesh(mergeGeometries(nFace), faceMat)
 smN.castShadow = smN.receiveShadow = true
 gNorth.add(smN, fmN)

 root.add(gSouth, gNorth)
 return [
  { group: gSouth, center: new T.Vector3(105, 1.8, 245), mats, range: 58, maxAlt: 42 },
  { group: gNorth, center: new T.Vector3(105, 1.8, 74), mats, range: 85, maxAlt: 42 },
 ]
}

function buildPlaquesAndLife(root, obstacles, reflectiveMats) {
 const plaqueTex = makePlaquesAtlasTex()
 const frameParts = [], faceParts = []
 PLAQUES.forEach((p, idx) => {
  const m = new T.Matrix4().makeRotationY(p.ry).setPosition(p.x, p.y, p.z)
  const f = new T.BoxGeometry(p.w + 0.24, p.h + 0.22, 0.14)
  f.applyMatrix4(m); frameParts.push(paintPart(f, 0xd9b150))
  const col = idx % 2, row = Math.floor(idx / 2)
  const u0 = col * 0.5, v0 = 1 - (row + 1) * 0.25
  const fg = makeQuadUV(p.w, p.h, u0, v0, u0 + 0.5, v0 + 0.25)
  fg.translate(0, 0, 0.085); fg.applyMatrix4(m); faceParts.push(fg)
 })
 const gPlaques = new T.Group(); gPlaques.name = 'realism_plaques'
 const pfMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.76 })
 const pMat = new T.MeshStandardMaterial({ map: plaqueTex, roughness: 0.30, metalness: 0.35, emissive: 0x3b1f09, emissiveIntensity: 0.14 })
 reflectiveMats?.add(pfMat); reflectiveMats?.add(pMat)
 gPlaques.add(new T.Mesh(mergeGeometries(frameParts), pfMat), new T.Mesh(mergeGeometries(faceParts), pMat))
 root.add(gPlaques)

 // Courtyard Gaokao Countdown LED Totem + Bulletin Showcases + Water Kiosks
 const daysLeft = daysToGaokao()
 const lifeTex = makeLifeAtlasTex(daysLeft)
 const gLife = new T.Group(); gLife.name = 'realism_life'
 const lifeFrames = [], lifeFaces = []
 // Gaokao Countdown Totem at (109.5, 218.0)
 const tm = new T.Matrix4().makeRotationY(0).setPosition(109.5, 0, 218.0)
 const pT = (geo, hex) => { geo.applyMatrix4(tm); lifeFrames.push(paintPart(geo, hex)) }
 pT(new T.BoxGeometry(2.6, 0.36, 0.92).translate(0, 0.18, 0), 0x45494e)
 pT(new T.BoxGeometry(2.25, 3.65, 0.42).translate(0, 2.18, 0), 0x6b1414)
 pT(new T.BoxGeometry(2.42, 0.12, 0.54).translate(0, 4.04, 0), 0xdcb455)
 for (const s of [1, -1]) {
  const fg = makeQuadUV(2.05, 1.18, 0, 0.5, 1, 1)
  if (s < 0) fg.rotateY(Math.PI)
  fg.translate(0, 2.68, s * 0.225); fg.applyMatrix4(tm); lifeFaces.push(fg)
 }
 addAABB(obstacles, 'gaokao_totem', 109.5, 218.0, 1.32, 0.5, 4.1)

 // 2 Campus Bulletin Showcases flanking central axis
 for (const [bx, bz, id] of [[91.5, 174.0, 'bulletin_w'], [116.5, 174.0, 'bulletin_e']]) {
  const bm = new T.Matrix4().makeRotationY(0).setPosition(bx, 0, bz)
  const pB = (geo, hex) => { geo.applyMatrix4(bm); lifeFrames.push(paintPart(geo, hex)) }
  pB(new T.BoxGeometry(3.4, 0.22, 0.62).translate(0, 0.11, 0), 0x4f4b46)
  for (const px of [-1.52, 1.52]) pB(new T.BoxGeometry(0.12, 2.25, 0.14).translate(px, 1.24, 0), 0x7b1d1d)
  pB(new T.BoxGeometry(3.55, 0.16, 0.88).translate(0, 2.38, 0), 0x6b1414)
  pB(new T.BoxGeometry(3.0, 1.48, 0.16).translate(0, 1.48, 0), 0x3b1212)
  for (const s of [1, -1]) {
   const fg = makeQuadUV(2.86, 1.38, 0, 0, 1, 0.5)
   if (s < 0) fg.rotateY(Math.PI)
   fg.translate(0, 1.48, s * 0.092); fg.applyMatrix4(bm); lifeFaces.push(fg)
  }
  addAABB(obstacles, id, bx, bz, 1.72, 0.45, 2.46)
 }
 // 2 Drinking-Water Kiosks
 for (const [wx, wz, id] of [[83.0, 174.0, 'water_kiosk_w'], [125.0, 174.0, 'water_kiosk_e']]) {
  lifeFrames.push(paintPart(new T.BoxGeometry(1.1, 1.52, 0.56).translate(wx, 0.76, wz), 0xd8e0e6))
  lifeFrames.push(paintPart(new T.BoxGeometry(0.96, 0.58, 0.12).translate(wx, 1.04, wz + 0.26), 0x2a69a2))
  lifeFrames.push(paintPart(new T.BoxGeometry(1.26, 0.08, 0.82).translate(wx, 1.56, wz + 0.05), 0x3c789c))
  addAABB(obstacles, id, wx, wz, 0.62, 0.36, 1.6)
 }
 const lfMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0.42 })
 const lcMat = new T.MeshStandardMaterial({ map: lifeTex, roughness: 0.24, metalness: 0.12, emissive: 0xffc890, emissiveMap: lifeTex, emissiveIntensity: 0.14 })
 reflectiveMats?.add(lfMat); reflectiveMats?.add(lcMat)
 gLife.add(new T.Mesh(mergeGeometries(lifeFrames), lfMat), new T.Mesh(mergeGeometries(lifeFaces), lcMat))
 root.add(gLife)
 return {
  plaques: { group: gPlaques, mats: [pMat], maxAlt: 16.5, range: 95, points: PLAQUES.map(p => new T.Vector3(p.x, p.y, p.z)) },
  life: { group: gLife, center: new T.Vector3(104, 1.8, 192), mats: [lcMat], range: 64, maxAlt: 28 },
  daysLeft,
 }
}

function buildTwinLakes(root) {
 const g = new T.Group(); g.name = 'realism_lakes'
 // Streamlined 3D Koi fish prototype (head facing +Z, tail along -Z)
 const kp = []
 kp.push(paintPart(new T.SphereGeometry(0.16, 8, 6).scale(0.62, 0.52, 2.3).translate(0, 0, 0.04), 0xffffff))
 kp.push(paintPart(new T.ConeGeometry(0.13, 0.34, 6).rotateX(-Math.PI / 2).scale(0.45, 0.95, 1).translate(0, 0, -0.44), 0xffffff))
 kp.push(paintPart(new T.BoxGeometry(0.24, 0.02, 0.14).translate(0, -0.02, 0.16), 0xffe6cc))
 const koiGeo = mergeGeometries(kp)
 const koiTime = { value: 0 }
 const koiMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.25, metalness: 0.08 })
 koiMat.onBeforeCompile = (shader) => {
  shader.uniforms.uKoiT = koiTime
  shader.vertexShader = 'uniform float uKoiT;\n' + shader.vertexShader.replace(
   '#include <begin_vertex>',
   '#include <begin_vertex>\n float tail = max(0., -position.z); transformed.x += sin(uKoiT * 7.5 + float(gl_InstanceID) * 1.9 - position.z * 5.2) * tail * 0.18;'
  )
 }
 koiMat.customProgramCacheKey = () => 'koi-swim'
 const koiOrbits = []
 for (let i = 0; i < 9; i++) koiOrbits.push({ cx: -65.0 + (i % 3 - 1) * 5.2, cz: -39.5 + (Math.floor(i / 3) - 1) * 3.8, rx: 3.8 + (i % 3) * 1.1, rz: 2.4 + (i % 2) * 1.1, spd: 0.38 + (i % 4) * 0.09, ph: i * 1.15 })
 for (let i = 0; i < 5; i++) koiOrbits.push({ cx: -4.2, cz: 277.0 + (i - 2) * 2.4, rx: 2.4 + (i % 2) * 0.6, rz: 4.5 + (i % 3) * 0.8, spd: 0.34 + (i % 3) * 0.11, ph: i * 1.3 })
 for (let i = 0; i < 4; i++) koiOrbits.push({ cx: -28.5, cz: 273.5 + (i - 1.5) * 3.0, rx: 2.6 + (i % 2) * 0.8, rz: 3.6 + (i % 2) * 1.2, spd: 0.36 + (i % 3) * 0.1, ph: i * 1.6 })
 const koiMesh = new T.InstancedMesh(koiGeo, koiMat, koiOrbits.length)
 const koiCols = [0xff6b24, 0xffa629, 0xfff0d6, 0xe83b28, 0xffc84a]
 const col = new T.Color(), dm = new T.Object3D()
 koiOrbits.forEach((_, i) => koiMesh.setColorAt(i, col.set(koiCols[i % koiCols.length])))
 koiMesh.instanceColor.needsUpdate = true
 koiMesh.frustumCulled = false

 // Lotus pads & blossoms (1 merged mesh, visible only in spring/summer)
 const lp = []
 const lotusPts = [
  [-69, -42], [-64, -44], [-59, -37], [-72, -35], [-55, -42],
  [-4.5, 271], [-2.5, 281], [-5.2, 284], [-27.5, 268], [-30.0, 278], [-25.5, 282],
 ]
 lotusPts.forEach(([x, z], i) => {
  lp.push(paintPart(new T.CylinderGeometry(0.68, 0.68, 0.03, 12, 1, false, 0.25, Math.PI * 1.85).rotateY(i * 1.3).translate(x, 0.095, z), 0x2f7040))
  lp.push(paintPart(new T.CylinderGeometry(0.45, 0.45, 0.025, 10).translate(x + 0.92, 0.09, z - 0.55), 0x3b804a))
  if (i % 2 === 0) {
   lp.push(paintPart(new T.DodecahedronGeometry(0.18, 0).scale(1.1, 0.72, 1.1).translate(x + 0.08, 0.22, z + 0.05), i % 4 === 0 ? 0xffb8ca : 0xfff0f5))
   lp.push(paintPart(new T.SphereGeometry(0.08, 6, 5).translate(x + 0.08, 0.26, z + 0.05), 0xffd24a))
  }
 })
 const lotusMesh = new T.Mesh(mergeGeometries(lp), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }))

 // Warm glowing Chinese courtyard lanterns (pavilion eaves + bridge posts + north lake)
 const lPos = []
 for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2 + 0.26
  lPos.push([-16.45 + Math.cos(a) * 4.25, 3.65, 278.0 + Math.sin(a) * 4.15])
 }
 for (const [x, z] of [[-12.2, 265], [-18.5, 290], [-61, -28], [-69, -28]]) lPos.push([x, 2.35, z])
 const lnParts = []
 const lnBody = new T.SphereGeometry(0.24, 10, 8).scale(1.0, 1.24, 1.0).toNonIndexed()
 lnBody.deleteAttribute('uv')
 {
  const pos = lnBody.attributes.position, n = pos.count, col = new Float32Array(n * 3)
  const cEdge = new T.Color(0xb81a14), cCore = new T.Color(0xff9c38), tmp = new T.Color()
  for (let i = 0; i < n; i++) {
   const k = Math.max(0, 1 - Math.abs(pos.getY(i)) / 0.28)
   tmp.copy(cEdge).lerp(cCore, k * k * 0.72)
   col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b
  }
  lnBody.setAttribute('color', new T.BufferAttribute(col, 3))
  lnParts.push(lnBody)
 }
 lnParts.push(paintPart(new T.CylinderGeometry(0.12, 0.14, 0.07, 8).translate(0, 0.29, 0), 0xc8962e))
 lnParts.push(paintPart(new T.CylinderGeometry(0.11, 0.09, 0.06, 8).translate(0, -0.29, 0), 0xc8962e))
 lnParts.push(paintPart(new T.CylinderGeometry(0.025, 0.04, 0.26, 6).translate(0, -0.45, 0), 0xf0c250))
 const lanternMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: 0xe6451e, emissiveIntensity: 0.20 })
 const lanterns = new T.InstancedMesh(mergeGeometries(lnParts), lanternMat, lPos.length)
 const postParts = []
 for (const [x, z] of [[-12.2, 265], [-18.5, 290], [-61, -28], [-69, -28]]) {
  postParts.push(paintPart(new T.CylinderGeometry(0.05, 0.065, 2.75, 8).translate(x, 1.38, z), 0x3b2c26))
  postParts.push(paintPart(new T.BoxGeometry(0.10, 0.06, 0.42).translate(x, 2.72, z), 0x3b2c26))
 }
 const lanternPosts = new T.Mesh(mergeGeometries(postParts), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.65 }))
 lPos.forEach(([x, y, z], i) => {
  dm.position.set(x, y, z); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix()
  lanterns.setMatrixAt(i, dm.matrix)
 })
 lanterns.instanceMatrix.needsUpdate = true
 g.add(koiMesh, lotusMesh, lanterns, lanternPosts)
 root.add(g)

 return {
  group: g,
  lotusMesh,
  lanternMat,
  centers: [new T.Vector3(-65, 0.5, -39), new T.Vector3(-16.5, 0.5, 278)],
  range: 54,
  maxAlt: 44,
  update(t) {
   koiTime.value = t
   koiOrbits.forEach((o, i) => {
    const a = t * o.spd + o.ph
    const x = o.cx + Math.cos(a) * o.rx
    const z = o.cz + Math.sin(a) * o.rz
    const dx = -Math.sin(a) * o.rx * o.spd
    const dz = Math.cos(a) * o.rz * o.spd
    dm.position.set(x, 0.015, z)
    dm.rotation.set(0, Math.atan2(dx, dz), 0)
    dm.scale.setScalar(0.85 + (i % 3) * 0.18)
    dm.updateMatrix()
    koiMesh.setMatrixAt(i, dm.matrix)
   })
   koiMesh.instanceMatrix.needsUpdate = true
  },
 }
}

function buildStadiumCorner(root, obstacles, reflectiveMats) {
 const g = new T.Group(); g.name = 'realism_stadium'
 const bannerTex = makeCanvasTex(2048, 128, (ctx, w, h) => {
  const bg = ctx.createLinearGradient(0, 0, w, 0)
  bg.addColorStop(0, '#8f1616'); bg.addColorStop(0.5, '#b82020'); bg.addColorStop(1, '#8f1616')
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#f5cc66'; ctx.lineWidth = 8; ctx.strokeRect(8, 8, w - 16, h - 16)
  ctx.fillStyle = '#ffe596'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  ctx.font = 'bold 64px "KaiTi", "Microsoft YaHei", serif'
  ctx.fillText('厚 德 博 学   ·   体 健 创 新', w / 2, 54)
  ctx.fillStyle = '#fff1c9'; ctx.font = '600 24px "Microsoft YaHei", sans-serif'
  ctx.fillText('江 西 省 临 川 第 一 中 学  ·  阳 光 体 育 运 动 场', w / 2, 98)
 })
 const bannerMat = new T.MeshStandardMaterial({ map: bannerTex, roughness: 0.42, metalness: 0.1, emissive: 0x3b120c, emissiveIntensity: 0.10 })
 const banner = new T.Mesh(new T.PlaneGeometry(28.0, 1.75), bannerMat)
 banner.rotation.y = Math.PI / 2
 banner.position.set(-151.52, 9.75, 131.0)
 g.add(banner)

 const p = []
 // Outdoor fitness rack (pull-up & parallel bars) south of grandstand
 const fx = -153.5, fz = 203.0
 for (const dx of [-1.2, 0, 1.2]) p.push(paintPart(new T.CylinderGeometry(0.05, 0.055, 2.35, 8).translate(fx + dx, 1.175, fz), 0x2f6aa4))
 p.push(paintPart(new T.CylinderGeometry(0.032, 0.032, 2.5, 8).rotateZ(Math.PI / 2).translate(fx, 2.25, fz), 0xe6b83e))
 for (const dz of [1.8, 2.65]) {
  for (const dx of [-1.1, 1.1]) p.push(paintPart(new T.CylinderGeometry(0.04, 0.045, 1.25, 8).translate(fx + dx, 0.625, fz + dz), 0x2f6aa4))
  p.push(paintPart(new T.CylinderGeometry(0.03, 0.03, 2.3, 8).rotateZ(Math.PI / 2).translate(fx, 1.22, fz + dz), 0xe6b83e))
 }
 addAABB(obstacles, 'fitness_rack', fx, fz + 1.1, 1.35, 1.65, 2.35)

 // PA loudspeaker pole at grandstand south canopy corner (off running lanes)
 const px = -152.0, pz = 148.5
 p.push(paintPart(new T.CylinderGeometry(0.08, 0.11, 5.2, 8).translate(px, 2.6, pz), 0xd8dfe6))
 p.push(paintPart(new T.ConeGeometry(0.24, 0.42, 8).rotateZ(-Math.PI / 2).translate(px + 0.25, 5.05, pz), 0xe6e8eb))
 p.push(paintPart(new T.ConeGeometry(0.24, 0.42, 8).rotateZ(-Math.PI / 2).rotateY(0.55).translate(px + 0.20, 4.78, pz - 0.18), 0xe6e8eb))
 addAABB(obstacles, 'stadium_pa_pole', px, pz, 0.25, 0.25, 5.2)

 // Low flush long-jump sandpit border accent
 p.push(paintPart(new T.BoxGeometry(8.2, 0.09, 0.22).translate(-145.5, 0.05, 196.2), 0xeae6dc))
 p.push(paintPart(new T.BoxGeometry(8.2, 0.09, 0.22).translate(-145.5, 0.05, 200.4), 0xeae6dc))
 p.push(paintPart(new T.BoxGeometry(0.22, 0.09, 4.4).translate(-149.6, 0.05, 198.3), 0xeae6dc))
 p.push(paintPart(new T.BoxGeometry(0.22, 0.09, 4.4).translate(-141.4, 0.05, 198.3), 0xeae6dc))
 p.push(paintPart(new T.BoxGeometry(8.0, 0.06, 4.0).translate(-145.5, 0.035, 198.3), 0xd9bf8c))

 const pMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 })
 reflectiveMats?.add(pMat)
 const pMesh = new T.Mesh(mergeGeometries(p), pMat)
 pMesh.castShadow = pMesh.receiveShadow = true
 g.add(pMesh)
 root.add(g)
 return { group: g, center: new T.Vector3(-151, 3.5, 155), mats: [bannerMat], range: 105, maxAlt: 48 }
}

function buildOsmanthus(root) {
 const g = new T.Group(); g.name = 'realism_osmanthus'
 const parts = []
 // Crisp sculpted golden osmanthus blossom (center bud + 4 petals + jade leaf + slim halo ring)
 parts.push(paintPart(new T.SphereGeometry(0.11, 8, 6).translate(0, 0.08, 0), 0xffa818))
 for (let i = 0; i < 4; i++) {
  const a = (i / 4) * Math.PI * 2 + 0.4
  parts.push(paintPart(new T.SphereGeometry(0.10, 7, 5).scale(1.15, 0.55, 0.85).rotateY(-a).translate(Math.cos(a) * 0.16, 0.06, Math.sin(a) * 0.16), 0xffdf59))
 }
 parts.push(paintPart(new T.CylinderGeometry(0.018, 0.024, 0.24, 6).translate(0, -0.06, 0), 0x3b7840))
 parts.push(paintPart(new T.SphereGeometry(0.11, 6, 4).scale(1.5, 0.22, 0.65).rotateZ(0.32).rotateY(0.6).translate(0.13, -0.09, 0.05), 0x2f6b3a))
 parts.push(paintPart(new T.TorusGeometry(0.30, 0.016, 6, 18).rotateX(Math.PI / 2 + 0.38).rotateZ(0.42).translate(0, 0.04, 0), 0xffe885))
 const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.18, emissive: 0xffb324, emissiveIntensity: 0.62 })
 const mesh = new T.InstancedMesh(mergeGeometries(parts), mat, OSMANTHUS_SPOTS.length)
 mesh.frustumCulled = false
 g.add(mesh)
 root.add(g)

 const collected = new Set()
 const dm = new T.Object3D()
 const update = (t, camPos) => {
  const altOk = camPos.y < 42
  const maxR = camPos.y >= 12 ? 48 : 75
  let anyNear = false
  OSMANTHUS_SPOTS.forEach((s, i) => {
   if (collected.has(s.id)) { dm.scale.setScalar(0); dm.updateMatrix(); mesh.setMatrixAt(i, dm.matrix); return }
   const d = Math.hypot(camPos.x - s.x, camPos.z - s.z)
   if (d < maxR && altOk) anyNear = true
   dm.position.set(s.x, s.y - 0.15 + Math.sin(t * 2.4 + i * 1.3) * 0.10, s.z)
   dm.rotation.set(0, t * 1.2 + i, 0)
   dm.scale.setScalar(d < maxR && altOk ? 1 + Math.sin(t * 4 + i) * 0.06 : 0)
   dm.updateMatrix()
   mesh.setMatrixAt(i, dm.matrix)
  })
  mesh.visible = anyNear
  mesh.instanceMatrix.needsUpdate = true
  mat.emissiveIntensity = 0.48 + Math.sin(t * 3.2) * 0.20
 }
 return {
  group: g,
  spots: OSMANTHUS_SPOTS,
  collect(id) {
   const ok = OSMANTHUS_SPOTS.some(s => s.id === id) && !collected.has(id)
   if (ok) collected.add(id)
   return ok
  },
  getCollected: () => [...collected],
  reset() { collected.clear() },
  update,
 }
}

export function buildCampusRealism(scene, opts = {}) {
 const reflectiveMats = opts.reflectiveMats || null
 const group = new T.Group()
 group.name = 'campus_realism_root'
 const obstacles = []

 const gateZone = buildSouthGateZone(group, obstacles, reflectiveMats)
 const bikeZone = buildBikeShelters(group, obstacles, reflectiveMats)
 const sageZones = buildStatueAndSages(group, obstacles, reflectiveMats)
 const { plaques, life, daysLeft } = buildPlaquesAndLife(group, obstacles, reflectiveMats)
 const lakes = buildTwinLakes(group)
 const stadium = buildStadiumCorner(group, obstacles, reflectiveMats)
 const osmanthus = buildOsmanthus(group)

 scene.add(group)

 const emissiveMats = [
  ...gateZone.mats,
  ...sageZones[0].mats,
  ...plaques.mats,
  ...life.mats,
  ...stadium.mats,
 ]
 let lastNight = -1, lastSeason = ''
 const cullZones = [gateZone, bikeZone, ...sageZones, life, stadium]

 function nearAny(camPos, list, range) {
  const r2 = range * range
  for (const pt of list) {
   const dx = camPos.x - pt.x, dz = camPos.z - pt.z
   if (dx * dx + dz * dz < r2) return true
  }
  return false
 }

 function update(t, dt, camPos, night = 0, season = 'spring') {
  if (!camPos) return
  const alt = camPos.y
  // Cull entire outdoor realism root when camera is inside the enclosed HALL auditorium
  const inHall = camPos.x >= 145.5 && camPos.x <= 198.5 && camPos.z >= 222.5 && camPos.z <= 275.0 && alt < 16.5
  group.visible = !inHall
  if (inHall) return
  // Strict distance + altitude culling so overview/bench views add 0 excess draw calls
  for (const z of cullZones) {
   if (alt > z.maxAlt) { z.group.visible = false; continue }
   const dx = camPos.x - z.center.x, dz = camPos.z - z.center.z
   z.group.visible = (dx * dx + dz * dz) < (z.range * z.range)
  }
  plaques.group.visible = alt <= plaques.maxAlt && nearAny(camPos, plaques.points, plaques.range)
  const lakeVis = alt <= lakes.maxAlt && nearAny(camPos, lakes.centers, lakes.range)
  lakes.group.visible = lakeVis
  if (lakeVis) lakes.update(t)
  osmanthus.update(t, camPos)

  const n = typeof night === 'number' ? night : (night ? 1 : 0)
  if (Math.abs(n - lastNight) > 0.02) {
   lastNight = n
   for (const m of emissiveMats) m.emissiveIntensity = 0.12 + n * 0.72
   lakes.lanternMat.emissiveIntensity = 0.20 + n * 0.85
  }
  if (season !== lastSeason) {
   lastSeason = season
   lakes.lotusMesh.visible = season === 'spring' || season === 'summer'
  }
 }

 function registerInteractions(interact, iOpts = {}) {
  if (!interact?.registerHotspot) return []
  const offs = []
  const notify = iOpts.toast || (() => {})
  OSMANTHUS_SPOTS.forEach((s) => {
   offs.push(interact.registerHotspot({
    id: `osm_${s.id}`,
    pos: [s.x, s.y, s.z],
    radius: 3.0,
    label: `采集 ${s.name}`,
    key: 'F',
    enabled: () => !osmanthus.getCollected().includes(s.id),
    onTrigger: () => {
     if (osmanthus.collect(s.id)) {
      iOpts.onCollectOsmanthus?.(s, osmanthus.getCollected().length, OSMANTHUS_SPOTS.length)
      notify(`已采集 ${s.name}（${osmanthus.getCollected().length}/${OSMANTHUS_SPOTS.length}）`)
     }
    },
   }))
  })
  FOUR_SAGES.forEach((s) => {
   offs.push(interact.registerHotspot({
    id: s.id, pos: [s.pos[0], 1.3, s.pos[1]], radius: 3.2,
    label: `瞻仰「${s.name}」石碑`, key: 'F',
    onTrigger: () => notify(`${s.name}（${s.era}）：${s.quote}`),
   }))
  })
  offs.push(interact.registerHotspot({
   id: 'honor_gallery_read', pos: [84.5, 1.5, 294.0], radius: 4.5,
   label: '查看高考光荣榜', key: 'F',
   onTrigger: () => notify('临川一中 · 金榜题名高考光荣榜（清华、北大等名校云集）'),
  }))
  offs.push(interact.registerHotspot({
   id: 'gaokao_totem_read', pos: [109.5, 1.5, 218.0], radius: 3.6,
   label: '查看高考倒计时', key: 'F',
   onTrigger: () => notify(`距离高考还有 ${daysLeft} 天 · 乾坤未定，你我皆是黑马！`),
  }))
  return offs
 }

 return {
  group,
  update,
  registerInteractions,
  getObstacles: () => obstacles.slice(),
  osmanthus,
  getInfo: () => ({ obstacles: obstacles.length, osmanthus: OSMANTHUS_SPOTS.length, plaques: PLAQUES.length, sages: FOUR_SAGES.length, daysLeft }),
 }
}
