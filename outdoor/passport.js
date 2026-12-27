// Campus Exploration Passport for Linchuan No. 1 Middle School
// Tracks 16 iconic real landmarks from plan.json & outdoor/main.js, persisted in localStorage.

const STORAGE_KEY = 'linchuan-passport-v1'

const DEFAULT_LANDMARKS = [
 { id: 'GATE', name: '南门', category: '中轴地标', x: 103.75, z: 307.25, radius: 26, seal: '临川正门',
   lore: '清晨六点半的书声与晚自习十点的星光，都曾在这座熟悉的大门前交汇。' },
 { id: 'TOWER', name: '校名塔', category: '中轴地标', x: 69, z: 304, radius: 22, seal: '校名铭柱',
   lore: '烫金校名巍然矗立，多少新生报到日的第一张全家福就在塔下定格。' },
 { id: 'GARDEN', name: '校训花坛', category: '中轴地标', x: 104, z: 279, radius: 22, seal: '校训花坛',
   lore: '花坛前立着毕业留言板，四季花开不谢，也留住了届届学子的青春祝愿。' },
 { id: 'STATUE', name: '王安石雕塑', category: '中轴地标', x: 105, z: 245, radius: 24, seal: '半山遗风',
   lore: '临川先贤半山先生凝望中轴大道，“不畏浮云遮望眼”的志气在此薪火相传。' },
 { id: 'HALL', name: '阶梯教室', category: '教学书院', x: 172, z: 249.75, radius: 28, seal: '若士讲堂',
   lore: '若士楼阶梯报告厅里，百日誓师的铿锵口号与竞赛讲座的掌声仿佛仍在回荡。' },
 { id: 'ADMIN', name: '行政楼', category: '中轴地标', x: 37.5, z: 272, radius: 26, seal: '红砖中枢',
   lore: '沉稳端庄的陶砖回廊迎接着每一届新生，也见证着一中百年办学的荣光。' },
 { id: 'TEACH_W2', name: '第三教学楼子固楼', category: '教学书院', x: 24.9, z: 151.5, radius: 30, seal: '子固书声',
   lore: '走进子固楼 302 教室，黑板粉笔灰与窗外微风，拼出了最滚烫的高三春秋。' },
 { id: 'TEACH_E1', name: '第五教学楼国际部', category: '教学书院', x: 165, z: 118.75, radius: 30, seal: '东区连廊',
   lore: '课间十分钟的风穿过东西连廊，伏在栏杆上眺望广场是无数人的共同记忆。' },
 { id: 'FLAG', name: '旗台', category: '中轴地标', x: 105, z: 65, radius: 24, seal: '朝阳升旗',
   lore: '每周一清晨的国歌声与国旗下讲话，全校方阵整齐肃立，晨光洒满肩头。' },
 { id: 'INFO', name: '信息大楼', category: '教学书院', x: 108.75, z: -8.25, radius: 28, seal: '格物求知',
   lore: '图书阅览与信息实验高地，午后靠窗翻书的静谧时光总显得格外悠长。' },
 { id: 'CANTEEN', name: '食堂', category: '校园烟火', x: 3.75, z: -17.75, radius: 32, seal: '一中食光',
   lore: '下课铃声一响便开启百米冲刺，热腾腾的饭菜香是最治愈的校园烟火气。' },
 { id: 'GYM', name: '风雨操场', category: '青春运动', x: -87.25, z: 11.5, radius: 32, seal: '风雨无阻',
   lore: '无论晴雨都能挥洒汗水，羽毛球拍声、欢呼声与晚会灯光都在此点亮。' },
 { id: 'TRACK', name: '田径场', category: '青春运动', x: -99.75, z: 135.25, radius: 42, seal: '追风跑道',
   lore: '四百米红白塑胶跑道上，有校运会的呐喊助威，也有晚风里并肩慢跑的身影。' },
 { id: 'B_S', name: '南篮球场', category: '青春运动', x: -85, z: 242.25, radius: 26, seal: '夕阳篮筐',
   lore: '放学后的半场约战总要打到路灯亮起，夕阳把空心刷网的弧线拉得很长。' },
 { id: 'LAKE', name: '北湖凉亭', category: '湖畔风物', x: -65, z: -40, radius: 24, seal: '北湖听风',
   lore: '飞檐凉亭枕水而立，早读背诗或考后散心，微风拂过湖面便吹散了倦意。' },
 { id: 'POND', name: '南湖折桥', category: '湖畔风物', x: -16.5, z: 278.0, radius: 24, seal: '南湖九曲',
   lore: '九曲折桥横卧碧波，春夏听荷风蝉鸣，冬日落雪时桥面如水墨画卷。' },
]

function loadState() {
 try {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return {}
  const data = JSON.parse(raw)
  return data && typeof data.stamps === 'object' && data.stamps ? data.stamps : {}
 } catch { return {} }
}

function saveState(stamps) {
 try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1, stamps })) } catch {}
}

function formatDate(ts) {
 try {
  const d = new Date(ts)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}.${m}.${day}`
 } catch { return '' }
}

function injectStyles() {
 if (typeof document === 'undefined' || document.getElementById('lc-passport-style')) return
 const style = document.createElement('style')
 style.id = 'lc-passport-style'
 style.textContent = `
#lcPassport{width:min(860px,94vw);max-width:none;max-height:90dvh;padding:24px 26px;background:#fffdf5;color:#163d36;border:0;border-top:5px solid #a23c32;border-radius:18px;box-shadow:0 18px 60px rgba(8,28,24,.34);overflow:hidden;font:14px "Microsoft YaHei",sans-serif}
#lcPassport[open]{display:flex;flex-direction:column;gap:14px}
#lcPassport::backdrop{background:rgba(14,39,41,.48);backdrop-filter:blur(4px)}
#lcPassport .pp-close{position:absolute;right:14px;top:14px;width:34px;height:34px;padding:0;border-radius:50%;border:none;background:#e5eeea;color:#183b3a;font-size:18px;line-height:1;cursor:pointer;display:grid;place-items:center}
#lcPassport .pp-close:hover{background:#d4e4dc}
#lcPassport .pp-head{padding-right:42px}
#lcPassport .pp-kicker{display:block;color:#a23c32;font-size:11.5px;font-weight:700;letter-spacing:2.4px;margin-bottom:4px}
#lcPassport h2{margin:0;font:700 24px/1.25 "STKaiti","KaiTi",SimSun,serif;color:#143e37;display:flex;align-items:center;gap:10px;flex-wrap:wrap}
#lcPassport .pp-rank{font:600 12px "Microsoft YaHei",sans-serif;background:#e6f1eb;color:#136452;padding:3px 10px;border-radius:99px}
#lcPassport .pp-rank.done{background:linear-gradient(135deg,#f6df95,#e7bc4c);color:#5c3b04}
#lcPassport .pp-prog-row{display:flex;align-items:center;gap:12px;margin-top:10px;flex-wrap:wrap}
#lcPassport .pp-bar{flex:1;min-width:150px;height:8px;background:#e5ece6;border-radius:99px;overflow:hidden}
#lcPassport .pp-bar span{display:block;height:100%;background:linear-gradient(90deg,#136452,#2fa07c);border-radius:99px;transition:width .35s ease}
#lcPassport .pp-count{font-weight:700;color:#136452;font-variant-numeric:tabular-nums;font-size:13px}
#lcPassport .pp-tabs{display:flex;gap:6px;flex-wrap:wrap}
#lcPassport .pp-tabs button{height:30px;padding:0 12px;border-radius:99px;border:1px solid #d1dfd7;background:#f2f6f2;color:#274e46;font-size:12px;font-weight:600;cursor:pointer}
#lcPassport .pp-tabs button[aria-pressed=true]{background:#136452;border-color:#136452;color:#fff}
#lcPassport .pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(230px,100%),1fr));gap:12px;overflow:auto;padding:2px 2px 6px;-webkit-overflow-scrolling:touch;scrollbar-color:#95aea5 transparent}
#lcPassport .pp-card{position:relative;display:flex;flex-direction:column;gap:7px;padding:13px 14px;border-radius:13px;background:#fffaf0;border:1px solid #e3dac6;transition:transform .16s,border-color .16s}
#lcPassport .pp-card.stamped{background:linear-gradient(180deg,#fffdf7,#fbf4e3);border-color:#d4b388}
#lcPassport .pp-card:hover{border-color:#136452}
#lcPassport .pp-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
#lcPassport .pp-cat{font-size:10.5px;font-weight:700;color:#4f7067;background:#eaf1ec;padding:2px 7px;border-radius:6px;display:inline-block;margin-bottom:4px}
#lcPassport .pp-name{font:700 16px/1.3 "STKaiti","KaiTi",SimSun,serif;color:#163d36;margin:0}
#lcPassport .pp-lore{margin:0;font-size:12px;line-height:1.62;color:#4a615b;flex:1}
#lcPassport .pp-seal{width:54px;height:54px;flex-shrink:0;border-radius:50%;display:grid;place-items:center;text-align:center;font:700 11px/1.15 "STKaiti","KaiTi",SimSun,serif;transform:rotate(-13deg)}
#lcPassport .pp-seal.locked{border:1.5px dashed #c8c1b0;color:#aaa393}
#lcPassport .pp-seal.unlocked{border:2px solid #b53a2d;color:#b53a2d;background:rgba(181,58,45,.06);box-shadow:inset 0 0 0 2px #fffaf0,inset 0 0 0 3px rgba(181,58,45,.55)}
#lcPassport .pp-card-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:6px;border-top:1px dashed #e2dac9;margin-top:2px}
#lcPassport .pp-date{font-size:11px;color:#7a8d86;font-variant-numeric:tabular-nums}
#lcPassport .pp-go{height:28px;padding:0 12px;border-radius:99px;border:none;background:#136452;color:#fff;font-size:12px;font-weight:600;cursor:pointer}
#lcPassport .pp-go:hover{background:#0d4d3f}
@media(max-width:560px){#lcPassport{padding:16px 14px;max-height:92dvh}#lcPassport h2{font-size:20px}#lcPassport .pp-grid{gap:9px}#lcPassport .pp-card{padding:11px 12px}}
body.sim-landscape #lcPassport[open]{position:fixed;top:50%;left:50%;margin:0;transform:translate(-50%,-50%) rotate(90deg);width:min(760px,calc(var(--sim-w,100vh) - 24px));max-height:calc(var(--sim-h,100vw) - 18px);padding:12px 16px;gap:8px}
body.sim-landscape #lcPassport h2{font-size:18px}
`
 document.head.appendChild(style)
}

function mergeSpots(spots) {
 const map = new Map()
 if (Array.isArray(spots)) {
  for (const s of spots) {
   if (Array.isArray(s) && s.length >= 4) map.set(s[0], { name: s[1], x: s[2], z: s[3] })
   else if (s && typeof s === 'object' && s.id) map.set(s.id, s)
  }
 } else if (spots && typeof spots === 'object') {
  for (const [id, s] of Object.entries(spots)) {
   if (Array.isArray(s) && s.length >= 4) map.set(id, { name: s[1], x: s[2], z: s[3] })
   else if (s && typeof s === 'object') map.set(id, s)
  }
 }
 return DEFAULT_LANDMARKS.map(item => {
  const found = map.get(item.id)
  if (!found) return { ...item }
  return {
   ...item,
   name: found.name || item.name,
   x: Number.isFinite(found.x) ? found.x : item.x,
   z: Number.isFinite(found.z) ? found.z : item.z,
  }
 })
}

function rankFor(count, total) {
 if (count >= total) return { label: '临川一中荣誉校友', done: true }
 if (count >= 12) return { label: '半山行者', done: false }
 if (count >= 6) return { label: '校园探索者', done: false }
 return { label: '初入上顿渡', done: false }
}

export function createPassport({ spots, toast, audio, onVisitSpot } = {}) {
 injectStyles()
 const landmarks = mergeSpots(spots)
 const byId = new Map(landmarks.map(l => [l.id, l]))
 const stamps = loadState()
 let filterMode = 'all'

 const dialog = document.createElement('dialog')
 dialog.id = 'lcPassport'
 dialog.setAttribute('aria-labelledby', 'lcPassportTitle')
 dialog.innerHTML = `
  <button type="button" class="pp-close" aria-label="关闭探索护照">×</button>
  <div class="pp-head">
   <span class="pp-kicker">临 川 一 中  ·  上 顿 渡 校 区  ·  一 中 记 忆</span>
   <h2 id="lcPassportTitle">校园探索护照 <span class="pp-rank"></span></h2>
   <div class="pp-prog-row">
    <div class="pp-bar"><span></span></div>
    <span class="pp-count"></span>
    <div class="pp-tabs" role="group" aria-label="印章筛选">
     <button type="button" data-filter="all" aria-pressed="true">全部</button>
     <button type="button" data-filter="unlocked" aria-pressed="false">已打卡</button>
     <button type="button" data-filter="locked" aria-pressed="false">未打卡</button>
    </div>
   </div>
  </div>
  <div class="pp-grid" role="list"></div>
 `
 document.body.appendChild(dialog)

 const q = sel => dialog.querySelector(sel)
 const rankEl = q('.pp-rank'), barFill = q('.pp-bar span'), countEl = q('.pp-count')
 const gridEl = q('.pp-grid'), tabsEl = q('.pp-tabs')

 function isUnlocked(id) { return Boolean(stamps[id]) }

 function getProgress() {
  const ids = landmarks.filter(l => stamps[l.id]).map(l => l.id)
  const unlocked = ids.length, total = landmarks.length
  return { unlocked, total, ratio: total ? unlocked / total : 0, ids, completed: unlocked >= total }
 }

 function render() {
  const { unlocked, total, ratio } = getProgress()
  const rank = rankFor(unlocked, total)
  rankEl.textContent = rank.label
  rankEl.classList.toggle('done', rank.done)
  barFill.style.width = `${Math.round(ratio * 100)}%`
  countEl.textContent = `已盖章 ${unlocked} / ${total}`
  tabsEl.querySelectorAll('button').forEach(b => {
   b.setAttribute('aria-pressed', String(b.dataset.filter === filterMode))
  })
  const rows = landmarks.filter(item => {
   const hit = isUnlocked(item.id)
   return filterMode === 'all' || (filterMode === 'unlocked' ? hit : !hit)
  })
  gridEl.replaceChildren()
  if (!rows.length) {
   const empty = document.createElement('p')
   empty.style.cssText = 'grid-column:1/-1;text-align:center;color:#5a746c;padding:28px 0;margin:0'
   empty.textContent = filterMode === 'unlocked' ? '尚未盖下任何印章，去校园里走走看吧。' : '恭喜！全部 16 处临川一中地标均已打卡完成。'
   gridEl.appendChild(empty)
   return
  }
  const frag = document.createDocumentFragment()
  for (const item of rows) {
   const ts = stamps[item.id]
   const card = document.createElement('article')
   card.className = 'pp-card' + (ts ? ' stamped' : '')
   card.setAttribute('role', 'listitem')
   card.innerHTML = `
    <div class="pp-card-top">
     <div><span class="pp-cat">${item.category}</span><h3 class="pp-name">${item.name}</h3></div>
     <div class="pp-seal ${ts ? 'unlocked' : 'locked'}"><span>${ts ? item.seal : '待打卡'}</span></div>
    </div>
    <p class="pp-lore">${item.lore}</p>
    <div class="pp-card-foot">
     <span class="pp-date">${ts ? '打卡于 ' + formatDate(ts) : '步入或前往即盖章'}</span>
     <button type="button" class="pp-go" data-spot="${item.id}">前往</button>
    </div>
   `
   frag.appendChild(card)
  }
  gridEl.appendChild(frag)
 }

 function stamp(id, silent = false) {
  const item = byId.get(id)
  if (!item || stamps[id]) return false
  stamps[id] = Date.now()
  saveState(stamps)
  const { unlocked, total } = getProgress()
  if (!silent) {
   audio?.playStamp?.()
   if (unlocked >= total) {
    setTimeout(() => audio?.playChime?.(), 180)
    if (toast) toast(`探索护照已集满 ${total}/${total} · 荣获「临川一中荣誉校友」！`)
   } else if (toast) {
    toast(`探索护照盖章：${item.name}（${unlocked}/${total}）`)
   }
  }
  if (dialog.open) render()
  return true
 }

 function checkProximity(x, z, spotId) {
  const newly = []
  if (spotId && byId.has(spotId) && !stamps[spotId]) {
   if (stamp(spotId)) newly.push(spotId)
  }
  if (Number.isFinite(x) && Number.isFinite(z)) {
   for (const item of landmarks) {
    if (stamps[item.id]) continue
    const dx = x - item.x, dz = z - item.z
    if (dx * dx + dz * dz <= item.radius * item.radius) {
     if (stamp(item.id)) newly.push(item.id)
    }
   }
  }
  return newly.length ? newly : null
 }

 function open() {
  render()
  if (!dialog.open) {
   audio?.playClick?.()
   if (typeof dialog.showModal === 'function') dialog.showModal()
   else dialog.setAttribute('open', '')
  }
 }

 function close() {
  if (!dialog.open) return
  if (typeof dialog.close === 'function') dialog.close()
  else dialog.removeAttribute('open')
 }

 q('.pp-close').onclick = () => { audio?.playClick?.(); close() }
 dialog.onclick = e => { if (e.target === dialog) close() }
 tabsEl.onclick = e => {
  const b = e.target.closest('[data-filter]')
  if (!b) return
  audio?.playClick?.()
  filterMode = b.dataset.filter
  render()
 }
 gridEl.onclick = e => {
  const b = e.target.closest('[data-spot]')
  if (!b) return
  const id = b.dataset.spot
  audio?.playClick?.()
  close()
  if (typeof onVisitSpot === 'function') onVisitSpot(id)
 }

 function reset() {
  for (const k of Object.keys(stamps)) delete stamps[k]
  saveState(stamps)
  if (dialog.open) render()
 }

 function dispose() { close(); dialog.remove() }

 return {
  checkProximity, stamp, open, close,
  toggle: () => (dialog.open ? close() : open()),
  isOpen: () => dialog.open,
  getProgress, isUnlocked,
  getLandmarks: () => landmarks.map(l => ({ ...l })),
  reset, dispose,
 }
}
