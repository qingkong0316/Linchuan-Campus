// Natural Lighting 3.0 & Touch Feel Module (natively integrated)
// Preserves volumetric clouds, 3D wind grass (1 merged draw call), masonry/micro-grain,
// enhanced lighting, and frame-rate-independent touch/joystick smoothing.
import { CanvasTexture, RepeatWrapping, MeshLambertMaterial, DoubleSide, Mesh, BufferGeometry, BufferAttribute } from 'three'

const STORAGE_KEY = 'lc-touch-light-v1'
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

export const FILM_FILTER_CSS = 'saturate(.90) contrast(1.065) brightness(1.018)'

export const CLOUD_SKY_UNIFORMS_GLSL = `
  uniform sampler2D lcCloudNoise;
  uniform float lcVolume;
  uniform int lcCloudSteps;
  float lcNoise3(vec3 p){
    vec3 q=floor(p),f=fract(p); f=f*f*(3.-2.*f);
    vec2 st=(q.xy+f.xy+vec2(37.,17.)*q.z+.5)/256.;
    vec2 zValues=texture2D(lcCloudNoise,st).rg;
    return mix(zValues.x,zValues.y,f.z);
  }
  float lcCloudBase(vec3 p){
    return lcNoise3(p)*.65+lcNoise3(p*2.14+vec3(12.4,7.,.3))*.35;
  }
  vec3 lcBanks(vec3 sky,vec3 ray,vec3 sunlight,float hdr){
    if(ray.y<.028||lcVolume<.5)return sky;
    float slope=max(ray.y,.105);
    float transmit=1.;
    vec3 color=vec3(0.);
    vec3 drift=vec3(clockTime*.021,clockTime*.007,0.);
    float rim=pow(max(0.,dot(ray,sunDir)),8.);
    float fSteps=float(max(lcCloudSteps,1));
    for(int i=0;i<11;i++){
      if(i>=lcCloudSteps)break;
      float h=(float(i)+.5)/fSteps;
      vec3 p=vec3(ray.xz*(2.55+1.45*h)/slope,h*1.45)+drift;
      float fade=smoothstep(.0,.27,h)*(1.-smoothstep(.58,1.,h));
      float shape=lcCloudBase(p)*.82+.13*lcNoise3(p*4.43)+.05*lcNoise3(p*9.3);
      float density=smoothstep(.457,.71,shape-.19*(1.-fade))*fade;
      if(density<.004)continue;
      float lit=clamp(.49+.35*h+2.65*(shape-lcCloudBase(p+sunDir.xzy*.36)),0.,1.);
      vec3 shade=mix(vec3(.34,.46,.62),vec3(.48,.285,.27),duskMix);
      vec3 scatter=mix(shade,sunlight*vec3(1.10,1.13,1.22),lit)+sunlight*rim*(.22+.8*lit);
      scatter=mix(scatter*brightness,vec3(.029,.044,.084)*(.6+lit),nightMix);
      float alpha=1.-exp(-density*(.71*(11./fSteps))/max(.44,slope));
      color+=transmit*alpha*scatter;
      transmit*=1.-alpha;
      if(transmit<.024)break;
    }
    return mix(sky,sky*transmit+color*min(hdr,1.15),smoothstep(.028,.22,ray.y));
  }
`

export function createNaturalFx() {
  const defaults = { sensitivity: 100, vertical: 78, feel: 1, grain: 100, light: 1, hd: 0, wind: 100, grass: 1, cloud: 1, film: 1 }
  const options = { ...defaults }
  try {
    const old = JSON.parse(localStorage.getItem(STORAGE_KEY))
    for (const [k, lo, hi] of [['sensitivity', 50, 165], ['vertical', 40, 110], ['feel', 0, 2], ['grain', 0, 130], ['light', 0, 1], ['hd', 0, 1], ['wind', 0, 160], ['grass', 0, 1], ['cloud', 0, 1], ['film', 0, 1]])
      if (Number.isInteger(old?.[k])) options[k] = clamp(old[k], lo, hi)
  } catch {}

  const wind = { value: options.wind / 100 }
  const strength = { value: options.grain / 100 }
  const volume = { value: options.cloud }
  const cloudSteps = { value: 11 }
  const grade = { value: options.film }
  const clock = { value: 0 }
  const day = { value: 1 }
  let tickFn = () => {}, lightUpdate = () => {}, detailUpdate = () => {}, moveField = () => {}
  let panel = null, qualityTier = 'medium', resScaleNow = 1, isMobile = false

  function syncCloudBudget() {
    if (!options.cloud || (qualityTier === 'low' && !options.hd)) {
      volume.value = 0
      return
    }
    volume.value = 1
    if (options.hd || qualityTier === 'high') cloudSteps.value = 11
    else if (isMobile || resScaleNow < 0.9) cloudSteps.value = 7
    else cloudSteps.value = 9
  }

  function createTouchControls(io) {
    let dx = 0, dy = 0, mode = 0, stamp = 0, velocity = -1, sprint = false
    function clear() { dx = dy = stamp = 0; velocity = -1; mode = 0 }
    function begin(time) { flush(); clear(); mode = io.mode(); stamp = time }
    function flush() {
      if (mode === io.mode() && (dx || dy)) io.rotate(dx, dy, mode)
      dx = dy = 0
    }
    function slide(x, y, time) {
      const m = io.mode()
      if (mode !== m) { clear(); mode = m }
      if (!x && !y) return
      const [w, h] = io.size()
      const delta = clamp(time - stamp, 4, 45)
      const speed = Math.hypot(x, y) / delta * 800 / clamp(w, 500, 1200)
      velocity = (velocity < 0 || time - stamp > 90) ? speed : velocity + (speed - velocity) * (1 - Math.exp(-delta / 28))
      stamp = time
      const v = clamp((velocity - .12) / 1.12)
      const ramp = v * v * (3 - 2 * v)
      const gain = io.gain() * options.sensitivity * .01 * (m === 3 ? .32 : m === 4 ? .86 : 1)
      const k = [1, .84 + .33 * ramp, .78 + .24 * ramp][options.feel] * gain
      const ax = x * 3.95 / clamp(w, 490, 1180) * k
      const ay = y * 2.07 / clamp(h, 325, 680) * k * options.vertical / 100
      if (dx * ax < 0) { io.rotate(dx, 0, mode); dx = 0 }
      if (dy * ay < 0) { io.rotate(0, dy, mode); dy = 0 }
      dx += ax; dy += ay
    }
    function step(seconds) {
      if (!dx && !dy) return
      if (mode !== io.mode() || seconds > .19) { clear(); return }
      const tau = [0, .012, .026][options.feel]
      const blend = (!tau || !io.points.size) ? 1 : 1 - Math.exp(-seconds / tau)
      const x = dx * blend, y = dy * blend
      io.rotate(x, y, mode); dx -= x; dy -= y
      if (Math.abs(dx) + Math.abs(dy) < .00008) flush()
    }
    function stick(x, y, r) {
      const length = Math.hypot(x, y)
      const raw = clamp(length / r), travel = clamp((raw - .105) / .895)
      const amount = travel * (.68 + .32 * travel)
      sprint = raw > (sprint ? .735 : .87)
      const k = amount / Math.max(length, .001)
      io.move(x * k, y * k, sprint)
      const f = Math.min(1, r / Math.max(length, .001))
      return [x * f, y * f, sprint]
    }
    function endStick() { sprint = false; io.move(0, 0, false) }
    return { slide, step, begin, flush, clear, stick, endStick }
  }

  function attach(io) {
    isMobile = !!io.isMobile?.()
    syncCloudBudget()
    const ctl = createTouchControls(io)
    const { canvas, stick, points } = io
    const down = canvas.onpointerdown, up = canvas.onpointerup
    let gap = 0, dragging = false, thumb = null
    const distance = () => {
      const [a, b] = points.values()
      return a && b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0
    }
    canvas.onpointerdown = e => {
      if (e.pointerType === 'mouse') return down.call(canvas, e)
      if (io.isModal() || points.size >= 2) return
      down.call(canvas, e)
      ctl.begin(e.timeStamp)
      dragging = points.size > 1
      gap = distance()
    }
    canvas.onpointermove = e => {
      const old = points.get(e.pointerId)
      if (!old) return
      if (points.size > 1) {
        points.set(e.pointerId, e)
        const d = distance()
        if (d > 12 && gap > 12) io.zoom(clamp(gap / d, .75, 1.33))
        gap = d; return
      }
      let [x, y] = io.map(e.clientX - old.clientX, e.clientY - old.clientY)
      if (!dragging) {
        const n = Math.hypot(x, y)
        if (n < 2.6) return
        x *= 1 - 1.7 / n; y *= 1 - 1.7 / n
        dragging = true; io.drag()
      }
      points.set(e.pointerId, e)
      ctl.slide(x, y, e.timeStamp)
    }
    canvas.onpointerup = e => {
      if (e.pointerType === 'mouse') return up.call(canvas, e)
      if (!points.has(e.pointerId)) return
      if (points.size === 1 && dragging && e.type === 'pointerup') canvas.onpointermove(e)
      ctl.flush(); ctl.clear()
      up.call(canvas, e)
      gap = 0; dragging = !!points.size
      if (dragging) { ctl.begin(e.timeStamp); io.drag() }
    }
    canvas.onlostpointercapture = canvas.onpointercancel = e => {
      if (!points.delete(e.pointerId)) return
      ctl.clear(); gap = 0; dragging = !!points.size
      if (dragging) { ctl.begin(e.timeStamp); io.drag() }
    }
    stick.onpointerdown = e => {
      if (thumb !== null || io.isModal()) return
      e.preventDefault(); thumb = e.pointerId
      try { stick.setPointerCapture(thumb) } catch {}
      stick.onpointermove(e)
    }
    stick.onpointermove = e => {
      if (e.pointerId !== thumb) return
      const box = stick.getBoundingClientRect(), r = Math.max(28, Math.min(box.width, box.height) * .35)
      const [x, y] = io.map(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2)
      const [a, b, run] = ctl.stick(x, y, r)
      stick.firstElementChild.style.transform = `translate3d(${a}px,${b}px,0)`
      stick.classList.toggle('sprinting', run)
    }
    function stop(e) {
      if (e && e.pointerId !== thumb) return
      thumb = null; ctl.endStick()
      stick.firstElementChild.style.transform = 'none'
      stick.classList.remove('sprinting')
    }
    stick.onlostpointercapture = stick.onpointercancel = stick.onpointerup = stop
    function reset() { points.clear(); ctl.clear(); stop(); dragging = false; gap = 0 }
    for (const ev of ['blur', 'pagehide', 'resize', 'orientationchange']) window.addEventListener(ev, () => reset())
    document.addEventListener('visibilitychange', () => { if (document.hidden) reset() })
    tickFn = seconds => {
      if ((thumb !== null || points.size) && io.isModal()) reset()
      else ctl.step(seconds)
    }
    mountPanel(() => { reset(); io.release() }, io.resize)
  }

  function atmosphere(scene, surfaces, time) {
    const sheet = document.createElement('canvas'); sheet.width = sheet.height = 256
    const ctx = sheet.getContext('2d'), img = ctx.createImageData(256, 256)
    let seed = 299
    const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296
    const noise = Uint8Array.from({ length: 65536 }, () => rand() * 256)
    for (let j = 0; j < 65536; j++) {
      img.data[4 * j] = noise[j]
      img.data[4 * j + 1] = noise[(((j >> 8) + 17) & 255) * 256 + (((j & 255) + 37) & 255)]
      img.data[4 * j + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
    const cloudTex = new CanvasTexture(sheet)
    cloudTex.wrapS = cloudTex.wrapT = RepeatWrapping
    cloudTex.generateMipmaps = false; cloudTex.minFilter = cloudTex.magFilter; cloudTex.needsUpdate = true

    const cells = new Map(), tiles = new Map(), span = 4
    const key = (x, z) => x * 65536 + z
    for (const obj of surfaces) {
      const name = obj.material.name, isGrass = /草坪|草地|草皮|^场地$/.test(name)
      const g = obj.geometry, p = g.attributes.position, idx = g.index?.array
      if (!idx) continue
      for (let i = 0; i < idx.length; i += 3) {
        const a = idx[i], b = idx[i + 1], c = idx[i + 2], y = p.getY(a)
        if (y > 2 || y < -2 || Math.abs(y - p.getY(b)) > .12 || Math.abs(y - p.getY(c)) > .12) continue
        const x = p.getX(a), z = p.getZ(a), u = p.getX(b) - x, v = p.getZ(b) - z, w = p.getX(c) - x, h = p.getZ(c) - z
        const det = u * h - v * w; if (Math.abs(det) < .001) continue
        const tri = { x, z, y, a: h / det, b: -w / det, c: -v / det, d: u / det, isGrass, dy: p.getY(b) - y, dz: p.getZ(c) - y }
        const x0 = Math.floor((x + Math.min(0, u, w)) / span), x1 = Math.floor((x + Math.max(0, u, w)) / span)
        const z0 = Math.floor((z + Math.min(0, v, h)) / span), z1 = Math.floor((z + Math.max(0, v, h)) / span)
        for (let j = x0; j <= x1; j++) for (let k = z0; k <= z1; k++) {
          const id = key(j, k)
          if (!cells.has(id)) cells.set(id, [])
          cells.get(id).push(tri)
        }
      }
    }
    const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })
    mat.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if(!gl_FrontFacing)normal=-normal;')
      shader.uniforms.bladeTime = time; shader.uniforms.bladeWind = wind
      shader.vertexShader = 'uniform float bladeTime,bladeWind; attribute float bladeTip;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float lcNear=1.-smoothstep(6.,10.5,distance(position,cameraPosition));
      float lcRipple=sin(position.x*.94+position.z*.54+bladeTime*2.3)+.43*sin(position.z*2.3-bladeTime*3.64);
      transformed.xz+=vec2(.027,.014)*lcRipple*bladeTip*bladeWind*lcNear;
      transformed.y-=bladeTip*(1.-lcNear)*.21;
      `)
    }
    const grassMesh = new Mesh(new BufferGeometry(), mat)
    grassMesh.receiveShadow = true; grassMesh.castShadow = false; grassMesh.frustumCulled = false; grassMesh.visible = false
    scene.add(grassMesh)

    function buildTile(j, k, tris) {
      if (!tris?.some(t => t.isGrass)) return null
      seed = (Math.imul(j, 73856093) ^ Math.imul(k, 19349663) ^ 84371) | 0
      const samples = isMobile && !options.hd ? 300 : 460
      const pos = [], col = [], tip = [], norm = []
      for (let n = 0; n < samples; n++) {
        const x = (j + rand()) * span, z = (k + rand()) * span
        let top = -Infinity, lawn = false
        for (const t of tris) {
          const dx = x - t.x, dz = z - t.z, rx = dx * t.a + dz * t.b, rz = dx * t.c + dz * t.d
          if (rx < 0 || rz < 0 || rx + rz > 1) continue
          const height = t.y + rx * t.dy + rz * t.dz
          if (height > top + .001 || (!t.isGrass && height >= top - .001)) { top = height; lawn = t.isGrass }
        }
        if (!lawn) continue
        const shade = .76 + rand() * .48, H = .066 + .086 * rand(), hue = rand()
        for (let b = 0; b < 3; b++) {
          const a = b * 2.094 + rand() * 1.45, cos = Math.cos(a), sin = Math.sin(a), w = .008 + rand() * .008
          const xx = x + cos * .024, zz = z + sin * .024, lean = .018 + rand() * .044
          pos.push(xx - sin * w, top - .004, zz + cos * w, xx + sin * w, top - .004, zz - cos * w, xx + cos * lean, top + H * (.8 + rand() * .37), zz + sin * lean)
          for (const l of [.42, .52, 1.42]) {
            col.push((.095 + hue * .085) * shade * l, (.248 + hue * .105) * shade * l, (.036 + hue * .026) * shade * l)
            norm.push(-cos * .33, .944, -sin * .33)
          }
          tip.push(0, 0, 1)
        }
      }
      if (!tip.length) return null
      return { pos: new Float32Array(pos), norm: new Float32Array(norm), col: new Float32Array(col), tip: new Float32Array(tip) }
    }
    function rebuildMerged() {
      let totalVerts = 0
      for (const v of tiles.values()) if (v.data) totalVerts += v.data.tip.length
      if (!totalVerts) { grassMesh.visible = false; return }
      const pos = new Float32Array(totalVerts * 3), norm = new Float32Array(totalVerts * 3)
      const col = new Float32Array(totalVerts * 3), tip = new Float32Array(totalVerts)
      let off = 0
      for (const v of tiles.values()) {
        if (!v.data) continue
        const d = v.data, n = d.tip.length
        pos.set(d.pos, off * 3); norm.set(d.norm, off * 3); col.set(d.col, off * 3); tip.set(d.tip, off)
        off += n
      }
      const nextGeo = new BufferGeometry()
      nextGeo.setAttribute('position', new BufferAttribute(pos, 3))
      nextGeo.setAttribute('normal', new BufferAttribute(norm, 3))
      nextGeo.setAttribute('color', new BufferAttribute(col, 3))
      nextGeo.setAttribute('bladeTip', new BufferAttribute(tip, 1))
      grassMesh.geometry.dispose()
      grassMesh.geometry = nextGeo
      grassMesh.visible = true
    }
    let season = ''
    moveField = (camera, t, weather, phase) => {
      day.value = phase === 2 ? 0 : phase === 1 ? .62 : 1; clock.value = t
      const { x, y, z } = camera.position
      if (season !== weather) {
        season = weather; mat.color.set(weather === 'autumn' ? 0xffc583 : weather === 'summer' ? 0xd4ebcb : 0xffffff)
      }
      const enabled = options.grass && (qualityTier !== 'low' || options.hd) && y < 11 && weather !== 'winter'
      let dirty = false
      for (const [id, v] of tiles) {
        if (!enabled || (x - v.x) ** 2 + (z - v.z) ** 2 > 214) {
          if (v.data) dirty = true
          tiles.delete(id)
        }
      }
      if (!enabled) { if (dirty) rebuildMerged(); grassMesh.visible = false; return }
      const queue = []
      for (let j = Math.floor(x / span) - 3; j <= Math.floor(x / span) + 3; j++) for (let k = Math.floor(z / span) - 3; k <= Math.floor(z / span) + 3; k++) {
        const id = key(j, k); if (tiles.has(id) || !cells.has(id)) continue
        const cx = (j + .5) * span, cz = (k + .5) * span, d = (cx - x) ** 2 + (cz - z) ** 2
        if (d < 171) queue.push({ j, k, id, x: cx, z: cz, d })
      }
      queue.sort((a, b) => a.d - b.d)
      const start = performance.now()
      for (const v of queue) {
        v.data = buildTile(v.j, v.k, cells.get(v.id))
        tiles.set(v.id, v)
        if (v.data) dirty = true
        if (performance.now() - start > 2.3) break
      }
      if (dirty) rebuildMerged()
    }
    return { lcCloudNoise: { value: cloudTex }, lcVolume: volume, lcCloudSteps: cloudSteps }
  }

  function materials(list) {
    const coarse = typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches
    const size = coarse ? 512 : 1024, sScale = size / 1024
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d'), data = ctx.createImageData(size, size)
    let seed = 7391
    const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) >>> 8) / 16777216
    const noise = Float32Array.from({ length: size * size }, random)
    function sample(x, y, sx, sy) {
      const a = Math.floor(x / sx), b = Math.floor(y / sy)
      let fx = x / sx - a, fy = y / sy - b; fx *= fx * (3 - 2 * fx); fy *= fy * (3 - 2 * fy)
      const gw = size / sx, gh = size / sy
      const at = (u, v) => noise[(u % gw) + size * (v % gh)]
      return (at(a, b) * (1 - fx) + at(a + 1, b) * fx) * (1 - fy) + (at(a, b + 1) * (1 - fx) + at(a + 1, b + 1) * fx) * fy
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const index = (y * size + x) * 4, fine = noise[index / 4]
      data.data[index] = 255 * (fine * .7 + sample(x, y, 2, 2) * .3)
      data.data[index + 1] = 255 * (sample(x, y, Math.max(2, 32 * sScale), Math.max(2, 32 * sScale)) * .42 + sample(x, y, Math.max(2, 8 * sScale), Math.max(2, 8 * sScale)) * .24 + sample(x, y, Math.max(2, 64 * sScale), Math.max(2, 64 * sScale)) * .22 + sample(x, y, 2, 2) * .12)
      data.data[index + 2] = 255 * (sample((x + y) % size, y, 2, Math.max(2, 16 * sScale)) * .64 + sample(x, y, Math.max(2, 4 * sScale), Math.max(2, 8 * sScale)) * .36)
      data.data[index + 3] = 255
    }
    ctx.putImageData(data, 0, 0)
    const texture = new CanvasTexture(canvas)
    texture.wrapS = texture.wrapT = RepeatWrapping; texture.anisotropy = 8; texture.needsUpdate = true

    const n = coarse ? 512 : 1024, bw = n >> 3, bh = n >> 5, shift = bw >> 1
    const sheet = document.createElement('canvas'); sheet.width = sheet.height = n
    const pen = sheet.getContext('2d'), pixels = pen.createImageData(n, n)
    const tint = Float32Array.from({ length: 256 }, random)
    for (let y = 0; y < n; y++) {
      const row = (y / bh) | 0, fy = y % bh
      for (let x = 0; x < n; x++) {
        const u = (x + shift * (row % 2)) % n, fx = u % bw, id = row * 8 + ((u / bw) | 0), i = (y * n + x) * 4
        const d = Math.min(fx, bw - 1 - fx, fy, bh - 1 - fy), grit = (random() - .5) * 27
        pixels.data[i] = 128 + (tint[id] - .5) * 46 + grit + (fy === 1 ? 12 : fy === bh - 2 ? -13 : 0)
        pixels.data[i + 1] = d === 0 ? 242 : d === 1 ? 102 : 0
        pixels.data[i + 2] = d < 2 ? 42 : 128 + grit
        pixels.data[i + 3] = 255
      }
    }
    pen.putImageData(pixels, 0, 0)
    const bricks = new CanvasTexture(sheet)
    bricks.wrapS = bricks.wrapT = RepeatWrapping; bricks.anisotropy = 8; bricks.needsUpdate = true

    for (const mat of list) {
      const name = mat.name
      if (mat.transparent || /标线|白线|网架|玻璃|水面|屋顶|金属|灯罩/.test(name)) continue
      const category = /草坪|草地|草皮|^场地$/.test(name) ? 'lawn'
        : /塑胶|跑道|球场|场地/.test(name) ? 'track'
        : /陶砖|砖红|内墙|灰白幕墙|米黄石|米白石材|外墙/.test(name) ? 'wall'
        : /道路|路面|沥青|花岗岩|石板|地砖|铺装|人行道|水泥|混凝土|楼梯踏步|地面|平台|走廊地|楼板|连廊|台阶|路缘/.test(name) ? 'road' : ''
      if (!category) continue
      const original = mat.onBeforeCompile, key = mat.customProgramCacheKey?.() || ''
      if (!['turf', 'track', 'arch-ao', 'brick', 'curtain', 'corridor', 'hall-seam', 'limestone', 'plaza-brick', 'pave', 'tile60', 'tile80', 'hall-stone'].includes(key)) continue
      mat.customProgramCacheKey = () => key + '-lc2-' + category + (/沥青|道路|路面|台阶|楼梯/.test(name) ? '-flat' : '')
      const body = {
        lawn: 'diffuseColor.rgb*=vec3(1.01,1.035,.95)+(lcTex.b*.91+lcTex.g*.31+lcTex.r*.25+lcWide.b*.54+lcWide.g*.39)*vec3(.93,1.,.78);',
        track: 'diffuseColor.rgb*=1.+lcTex.r*.65+lcTex.g*.22+lcWide.r*.21+smoothstep(.32,.48,lcTex.r)*.10;',
        wall: 'diffuseColor.rgb*=1.+lcTex.r*.21+lcTex.g*.17;\ndiffuseColor.rgb*=1.-.065*(1.-smoothstep(.0,1.15,wp.y));',
        road: 'diffuseColor.rgb*=1.+lcTex.r*.45+lcTex.g*.23+lcWide.g*.18+lcWide.r*.23;\ndiffuseColor.rgb+=vec3(.030,.028,.024)*smoothstep(.28,.45,lcTex.r);',
      }[category]
      mat.onBeforeCompile = function (shader, renderer) {
        original?.call(this, shader, renderer)
        if (!shader.fragmentShader.includes('wp,wn')) return
        if (key === 'brick' && shader.fragmentShader.includes('float bRow=')) {
          shader.uniforms.lcBrick = { value: bricks }
          shader.fragmentShader = 'uniform sampler2D lcBrick;\n' + shader.fragmentShader.replace(/float bRow=[\s\S]*?bumpStr=\.046;/, `
            vec2 lcBrickUV=vec2(wp.x+wp.z,wp.y)/3.2;
            vec3 lcClay=texture2D(lcBrick,lcBrickUV).rgb;
            float lcJoint=lcClay.g;
            diffuseColor.rgb*=vec3(1.025,1.,.98)*(.99+(lcClay.r-.5)*.91+(grain-.5)*.065);
            diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.63+vec3(.087,.058,.041),lcJoint*.78);
            diffuseColor.rgb*=mix(.88,1.,smoothstep(.0,.93,wp.y));
            bumpH=(lcClay.b-.5)*.26; bumpStr=.018;
          `)
        }
        shader.uniforms.lcGrain = strength; shader.uniforms.lcTile = { value: texture }
        shader.uniforms.lcDay = day; shader.uniforms.lcGrade = grade
        shader.uniforms.lcSeconds = clock; shader.uniforms.lcCloudOn = volume
        const code = `
          vec2 lcUV=${category === 'wall' ? 'vec2(wp.x+wp.z,wp.y)*.39' : category === 'lawn' ? 'wp.xz*.29' : 'wp.xz*.34'};
          vec3 lcTex=texture2D(lcTile,lcUV).rgb-.5;
          vec3 lcWide=texture2D(lcTile,mat2(.8,-.6,.6,.8)*lcUV*.23).rgb-.5;
          float lcWeight=lcGrain*(1.-smoothstep(14.,62.,length(vViewPosition)));
          vec3 lcBase=diffuseColor.rgb;
          ${body}
          ${category === 'road' && key === 'arch-ao' && !/沥青|道路|路面|台阶|楼梯/.test(name) ? `
          vec2 lcP=wp.xz/vec2(1.2,.6);
          vec2 lcFoot=max(fwidth(lcP),vec2(.0001));
          vec2 lcDist=abs(fract(lcP+.5)-.5)/lcFoot;
          float lcSeam=(1.-smoothstep(.08,.93,min(lcDist.x,lcDist.y)))*(1.-smoothstep(.06,.28,max(lcFoot.x,lcFoot.y)));
          diffuseColor.rgb*=1.-.23*lcSeam*smoothstep(.85,.99,abs(wn.y));` : ''}
          ${category === 'lawn' ? 'diffuseColor.rgb*=vec3(.94,1.,.90)+vec3(.18,.08,-.07)*lcWide.g;' : ''}
          diffuseColor.rgb=mix(lcBase,diffuseColor.rgb,lcWeight);
          float lcDapple=texture2D(lcTile,wp.xz*.00086+vec2(.00036,.00011)*lcSeconds).g;
          float lcShade=smoothstep(.41,.67,lcDapple)*lcCloudOn*lcDay;
          diffuseColor.rgb*=1.-lcShade*vec3(.135,.108,.078);
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.955,.982,1.025),vec3(1.045,1.012,.965),lcDay),lcGrade);
        `
        const hook = '#include <roughnessmap_fragment>'
        shader.fragmentShader = 'uniform sampler2D lcTile; uniform float lcGrain,lcDay,lcSeconds,lcGrade,lcCloudOn;\n' + shader.fragmentShader.replace(hook, code + '\n' + hook)
      }
    }
  }

  function lights(sun, sky, renderer, scene, phase, profile, level, base) {
    const baseline = { sun: sun.color.clone(), intensity: sun.intensity, fog: scene.fog.base }
    detailUpdate = () => { level.value = Math.max(base(), options.grain > 0 ? .44 : 0) }
    lightUpdate = () => {
      const on = options.light
      sun.color.copy(baseline.sun)
      sky.color.set(profile[2]); sky.groundColor.set(profile[3])
      if (on) {
        sun.color.g *= [.969, .966, 1][phase]; sun.color.b *= [.90, .85, 1][phase]
        sky.color.lerp(sky.color.clone().set([0xaed6ff, 0xb8c6f2, 0x99bfff][phase]), .36)
        sky.groundColor.lerp(sky.groundColor.clone().set([0xf6d8af, 0xf3b780, 0xae9f96][phase]), .38)
      }
      sun.intensity = baseline.intensity * (on ? [1.34, 1.27, 1.15][phase] : 1)
      sky.intensity = profile[4] * (on ? [.96, .94, 1.18][phase] : 1)
      renderer.toneMappingExposure = ([1.05, 1.02, .96][phase]) * (on ? [.97, 1.016, 1.06][phase] : 1)
      scene.fog.base = baseline.fog * (on ? [.80, .91, .95][phase] : 1)
      detailUpdate()
    }
    lightUpdate()
  }

  function mountPanel(release, resize) {
    const menu = document.querySelector('#toolsMoreMenu')
    if (!menu || document.getElementById('lcTune')) return
    const button = document.createElement('button')
    button.id = 'lcTune'; button.title = '触控与自然光影'; button.type = 'button'
    button.setAttribute('aria-label', button.title); button.textContent = '调'
    menu.prepend(button)

    panel = document.createElement('dialog')
    panel.id = 'lcPanel'; panel.setAttribute('aria-label', '触控与自然光影')
    const slider = (key, title, min, max) => `<div><label for="lc-${key}">${title}<output></output></label><input type="range" id="lc-${key}" min="${min}" max="${max}" step="1"></div>`
    panel.innerHTML = `<header>自然光影 3.0<button type="button" id="lcClose" aria-label="关闭">×</button></header>
      <div class="choices"><button type="button">直接</button><button type="button">均衡</button><button type="button">柔和</button></div>
      <section>
        ${slider('sensitivity', '滑动灵敏度', 50, 165)}
        ${slider('vertical', '上下视角灵敏度', 40, 110)}
        ${slider('grain', '近景纹理', 0, 130)}
        <div><label>增强光照<input type="checkbox" id="lc-light"></label></div>
        ${slider('wind', '树冠风力', 0, 160)}
        <div><label>锁定高清<input type="checkbox" id="lc-hd"></label></div>
        <div><label>立体草叶<input type="checkbox" id="lc-grass"></label></div>
        <div><label>体积云<input type="checkbox" id="lc-cloud"></label></div>
        <div><label>写实滤镜<input type="checkbox" id="lc-film"></label></div>
      </section>
      <small id="lcInfo"></small>
      <footer><button type="button" id="lcReset">恢复默认</button><button type="button" id="lcOk">完成</button></footer>`
    document.body.append(panel)

    const find = q => panel.querySelector(q), choices = [...panel.querySelectorAll('.choices button')]
    let lastHD = options.hd
    function sync(save = true) {
      for (const k of ['cloud', 'film', 'grass']) find('#lc-' + k).checked = !!options[k]
      syncCloudBudget(); grade.value = options.film
      const screen = document.getElementById('world'), ph = document.getElementById('lcPhoto')
      if (screen && (!ph || ph.hidden)) screen.style.filter = options.film ? FILM_FILTER_CSS : 'none'
      wind.value = options.wind / 100; find('#lc-hd').checked = !!options.hd
      if (lastHD !== options.hd) { lastHD = options.hd; resize() }
      choices.forEach((el, i) => el.setAttribute('aria-pressed', String(i === options.feel)))
      for (const key of ['sensitivity', 'vertical', 'grain', 'wind']) {
        const el = find('#lc-' + key)
        el.value = options[key]; el.parentNode.querySelector('output').textContent = options[key] + '%'
      }
      find('#lc-light').checked = !!options.light
      find('#lcInfo').textContent = (options.hd ? '高清已锁定，卡顿时可关闭。' : '自动稳帧分辨率。') + ['直接跟随手指，转速固定。', '慢滑微调，快滑转身。', '过滤指尖轻微抖动，适合慢慢逛校园。'][options.feel] + ' 设置自动保存在本机。'
      strength.value = options.grain / 100; lightUpdate()
      if (save) try { localStorage.setItem(STORAGE_KEY, JSON.stringify(options)) } catch {}
    }
    panel.addEventListener('input', e => {
      const el = e.target
      if (el.tagName !== 'INPUT') return
      options[el.id.slice(3)] = el.type === 'checkbox' ? +el.checked : +el.value
      sync()
    })
    choices.forEach((el, i) => el.onclick = () => { options.feel = i; sync() })
    find('#lcReset').onclick = () => { Object.assign(options, defaults); sync() }
    find('#lcOk').onclick = find('#lcClose').onclick = () => panel.close()
    button.onclick = () => { release(); panel.showModal() }
    panel.addEventListener('keydown', e => e.stopPropagation())
    sync(false)
  }

  return {
    atmosphere,
    land: (...args) => moveField(...args),
    hd: () => !!options.hd,
    filmEnabled: () => !!options.film,
    wind,
    attach,
    materials,
    lights,
    detail: () => detailUpdate(),
    setQuality: tier => { qualityTier = tier || 'medium'; syncCloudBudget() },
    setResScale: s => { resScaleNow = s || 1; syncCloudBudget() },
    tick: s => tickFn(s),
    open: () => !!panel?.open,
  }
}
