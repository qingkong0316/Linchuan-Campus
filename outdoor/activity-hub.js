// Unified dark-jade glassmorphic Activity, Teleport, Quest & Wardrobe Hub.
import { COSMETICS } from './profile-store.js'

const GAMES = [
  { id: 'basketball-n', icon: '🏀', name: '北球场投篮 Pro', desc: '节奏蓄力抛投，连续空心命中连击加倍', recordKey: 'bballBest', unit: '分', reward: '+15~60 学分', spot: 'northCourt' },
  { id: 'basketball-s', icon: '🏀', name: '南球场投篮 Pro', desc: '南区阳光球场，挑战三分线高分纪录', recordKey: 'bballBest', unit: '分', reward: '+15~60 学分', spot: 'southCourt' },
  { id: 'badminton', icon: '🏸', name: '羽毛球对打 Pro', desc: '风雨操场轻盈扣杀，把握落点连胜回合', recordKey: 'badmintonBest', unit: '分', reward: '+20~60 学分', spot: 'gym' },
  { id: 'track400', icon: '🏃', name: '400m 田径冲刺 Pro', desc: '弯道加速与冲线节奏，刷新校园最快纪录', recordKey: 'trackBest', unit: '秒', lower: true, reward: '+25~70 学分', spot: 'track' },
  { id: 'gateRush', icon: '🚲', name: '迟到冲刺单车赛 Pro', desc: '赶在上课铃前冲过南门，躲避障碍吃加速', recordKey: 'rushBest', unit: '秒', lower: true, reward: '+25~70 学分', spot: 'southGate' },
  { id: 'penalty', icon: '⚽', name: '田径场足球点球大战', desc: '绿茵场五轮射门对决，挑角度骗过门将', recordKey: 'penaltyBest', unit: '球', reward: '+20~55 学分', spot: 'soccer' },
  { id: 'parkour', icon: '🤸', name: '校园 3D 栏杆跑酷', desc: '跨越教学楼前栏杆与台阶，连跳冲刺夺星', recordKey: 'parkourBest', unit: '分', reward: '+25~65 学分', spot: 'parkour' },
  { id: 'quiz', icon: '🐝', name: '蜜蜂王·临川学霸问答', desc: '高三(15)班挑战临川文化与校史趣味问答', recordKey: 'quizBest', unit: '题', reward: '+15~80 学分', spot: 'room315Podium' },
]

const SPOT_CARDS = [
  { id: 'room302', icon: '🏫', name: '高三（9）班 302', desc: '三教3F东2熟悉窗边座位、讲台与粉丝黑板' },
  { id: 'hall', icon: '🎭', name: '若士楼阶梯教室', desc: '宏伟报告厅，重温校级讲座与文艺汇演' },
  { id: 'canteen', icon: '🍜', name: '临川风味食堂', desc: '品尝瓦罐汤、临川牛杂粉等 8 道经典美食' },
  { id: 'flag', icon: '🚩', name: '升旗台广场', desc: '周一晨会与国歌声回荡的中心大道' },
  { id: 'wanganshi', icon: '🗿', name: '王安石雕塑与四贤碑', desc: '仰望临川文化先贤，打卡校园精神地标' },
  { id: 'honorBoard', icon: '📋', name: '南门高考光荣榜', desc: '闪耀红榜见证每一届临一人的荣耀时刻' },
  { id: 'northLake', icon: '🐟', name: '北湖锦鲤亭', desc: '湖畔垂柳与锦鲤池，微风拂面的背书圣地' },
  { id: 'southBridge', icon: '🌉', name: '南湖折桥', desc: '九曲折桥倒映晴空，最适合黄昏散步拍照' },
  { id: 'stand', icon: '🏟️', name: '田径场看台', desc: '俯瞰红色跑道与绿茵场，回忆运动会呐喊' },
  { id: 'messageBoard', icon: '💌', name: '毕业留言板', desc: '写下青春寄语，翻阅校友们的温暖回忆' },
  { id: 'infoRoof', icon: '🌇', name: '信息大楼天台', desc: '登高远眺全校轴线与夕阳余晖' },
  { id: 'bikeShed', icon: '🚲', name: '南门单车棚', desc: '放学推车出校的经典起点，开启骑行漫游' },
]

const TABS = [
  { id: 'games', label: '小游戏直达' },
  { id: 'spots', label: '教室与打卡' },
  { id: 'quests', label: '任务与碎片' },
  { id: 'shop', label: '学分装扮' },
]

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]))
}

function fmtBest(val, unit, lower) {
  if (val === null || val === undefined || !Number.isFinite(Number(val))) return '暂无纪录'
  const n = Number(val)
  const txt = lower ? n.toFixed(2) : (Number.isInteger(n) ? String(n) : n.toFixed(1))
  return `最佳 ${txt}${unit || ''}`
}

function lookupSpot(spots, key) {
  if (!spots) return null
  if (Array.isArray(spots)) return spots.find(s => s && (s.id === key || s.key === key)) || null
  if (typeof spots === 'object' && spots[key]) return spots[key]
  return null
}

function playBeep(audio, kind = 'click') {
  try {
    if (audio && typeof audio[kind] === 'function') audio[kind]()
    else if (audio && typeof audio.play === 'function') audio.play(kind)
  } catch {}
}

function injectStyles() {
  if (document.getElementById('lcHubStyles')) return
  const st = document.createElement('style')
  st.id = 'lcHubStyles'
  st.textContent = `
#lcHubModal{position:fixed;inset:0;z-index:1200;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(4,12,11,.56);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;color:#e8f6f1;box-sizing:border-box}
#lcHubModal.open{display:flex}
#lcHubModal *{box-sizing:border-box}
.lch-shell{width:min(920px,100%);max-height:min(86dvh,720px);display:flex;flex-direction:column;background:linear-gradient(155deg,rgba(12,28,25,.94),rgba(8,20,19,.92));border:1px solid rgba(110,231,183,.26);border-radius:18px;box-shadow:0 24px 64px rgba(0,0,0,.52),inset 0 1px 0 rgba(255,255,255,.08);overflow:hidden}
.lch-head{display:flex;align-items:center;gap:12px;padding:14px 18px 10px;border-bottom:1px solid rgba(110,231,183,.14);flex-shrink:0}
.lch-title{margin:0;font-size:17px;font-weight:700;letter-spacing:.4px;color:#ecfdf5;display:flex;align-items:center;gap:8px;white-space:nowrap}
.lch-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:600;background:rgba(244,197,66,.14);border:1px solid rgba(244,197,66,.38);color:#fde68a;white-space:nowrap}
.lch-pill.rank{background:rgba(52,211,153,.14);border-color:rgba(52,211,153,.35);color:#a7f3d0}
.lch-spacer{flex:1}
.lch-close{width:32px;height:32px;border-radius:10px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.06);color:#e8f6f1;font-size:18px;line-height:1;cursor:pointer;display:grid;place-items:center;transition:.16s}
.lch-close:hover{background:rgba(239,68,68,.24);border-color:rgba(248,113,113,.5)}
.lch-tabs{display:flex;gap:6px;padding:8px 18px;border-bottom:1px solid rgba(110,231,183,.12);overflow-x:auto;flex-shrink:0;scrollbar-width:none}
.lch-tabs::-webkit-scrollbar{display:none}
.lch-tab{appearance:none;border:1px solid rgba(110,231,183,.16);background:rgba(255,255,255,.04);color:#b7ded2;padding:6px 14px;border-radius:999px;font-size:13px;font-weight:600;cursor:pointer;white-space:nowrap;transition:.16s}
.lch-tab:hover{background:rgba(52,211,153,.12);color:#ecfdf5}
.lch-tab.active{background:linear-gradient(135deg,#10b981,#059669);border-color:#6ee7b7;color:#052e23;box-shadow:0 4px 14px rgba(16,185,129,.32)}
.lch-body{padding:14px 18px 18px;overflow-y:auto;-webkit-overflow-scrolling:touch;flex:1;min-height:0}
.lch-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(255px,1fr));gap:10px}
.lch-card{background:rgba(255,255,255,.045);border:1px solid rgba(110,231,183,.15);border-radius:14px;padding:12px 13px;display:flex;flex-direction:column;gap:8px;transition:border-color .16s,transform .16s}
.lch-card:hover{border-color:rgba(110,231,183,.38);transform:translateY(-1px)}
.lch-card.featured{grid-column:1/-1;background:linear-gradient(125deg,rgba(244,197,66,.18),rgba(16,185,129,.16));border:1px solid rgba(244,197,66,.52);box-shadow:0 8px 24px rgba(244,197,66,.12)}
.lch-card.done{border-color:rgba(52,211,153,.42);background:rgba(16,185,129,.09)}
.lch-card-top{display:flex;align-items:flex-start;gap:10px}
.lch-ico{font-size:24px;line-height:1.1;flex-shrink:0}
.lch-name{margin:0;font-size:14.5px;font-weight:700;color:#f0fdf9}
.lch-desc{margin:3px 0 0;font-size:12px;line-height:1.45;color:#a8cfc2}
.lch-meta{display:flex;flex-wrap:wrap;gap:6px;font-size:11.5px;color:#fde68a}
.lch-tag{padding:2px 8px;border-radius:999px;background:rgba(255,255,255,.07);color:#d1fae5;border:1px solid rgba(255,255,255,.1)}
.lch-tag.gold{background:rgba(244,197,66,.16);color:#fde68a;border-color:rgba(244,197,66,.35)}
.lch-actions{display:flex;gap:7px;margin-top:auto;flex-wrap:wrap}
.lch-btn{appearance:none;border:1px solid rgba(110,231,183,.28);background:rgba(16,185,129,.14);color:#d1fae5;border-radius:9px;padding:6px 11px;font-size:12px;font-weight:600;cursor:pointer;transition:.14s;flex:1;min-width:86px;text-align:center}
.lch-btn:hover{background:rgba(16,185,129,.26);color:#fff}
.lch-btn.primary{background:linear-gradient(135deg,#10b981,#0d9488);border-color:#6ee7b7;color:#052e23}
.lch-btn.gold{background:linear-gradient(135deg,#f6d05b,#e5a91f);border-color:#fef08a;color:#3b2504}
.lch-btn.ghost{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.16);color:#d6ebe4}
.lch-btn:disabled{opacity:.5;cursor:not-allowed}
`
  document.head.appendChild(st)
}

function injectResponsiveStyles() {
  if (document.getElementById('lcHubRespStyles')) return
  const st = document.createElement('style')
  st.id = 'lcHubRespStyles'
  st.textContent = `
.lch-section{margin-bottom:16px}
.lch-section:last-child{margin-bottom:0}
.lch-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px}
.lch-sec-title{margin:0;font-size:13.5px;font-weight:700;color:#6ee7b7;letter-spacing:.3px}
.lch-prog{font-size:12px;color:#fde68a;font-weight:600}
.lch-banner{display:flex;align-items:center;flex-wrap:wrap;gap:10px;padding:11px 14px;border-radius:13px;background:rgba(244,197,66,.12);border:1px solid rgba(244,197,66,.32);margin-bottom:12px;font-size:12.5px;color:#fef3c7}
.lch-banner strong{color:#fde68a;font-size:14px}
.lch-chip-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(175px,1fr));gap:8px}
.lch-chip{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:11px;background:rgba(255,255,255,.04);border:1px solid rgba(110,231,183,.14);font-size:12.5px}
.lch-chip.done{border-color:rgba(52,211,153,.4);background:rgba(16,185,129,.1)}
.lch-chip-meta{flex:1;min-width:0}
.lch-chip-name{font-weight:600;color:#ecfdf5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lch-chip-sub{font-size:11px;color:#9fc6b8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lch-mini-btn{appearance:none;border:1px solid rgba(110,231,183,.28);background:rgba(16,185,129,.15);color:#d1fae5;border-radius:8px;padding:4px 8px;font-size:11px;font-weight:600;cursor:pointer;white-space:nowrap;flex-shrink:0}
@media (max-width:560px){
  #lcHubModal{padding:8px;align-items:flex-end}
  .lch-shell{max-height:92dvh;border-radius:16px 16px 12px 12px}
  .lch-head{padding:11px 13px 8px;gap:8px;flex-wrap:wrap}
  .lch-title{font-size:15px}
  .lch-tabs{padding:7px 13px;gap:5px}
  .lch-tab{padding:5px 11px;font-size:12px}
  .lch-body{padding:10px 12px 14px}
  .lch-grid{grid-template-columns:1fr;gap:8px}
  .lch-chip-grid{grid-template-columns:1fr 1fr}
}
@media (max-height:460px){
  #lcHubModal{padding:6px 10px}
  .lch-shell{max-height:96dvh;border-radius:14px}
  .lch-head{padding:7px 13px 6px}
  .lch-title{font-size:14px}
  .lch-tabs{padding:5px 13px;gap:5px}
  .lch-tab{padding:4px 10px;font-size:11.5px}
  .lch-body{padding:9px 12px 12px}
  .lch-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .lch-card{padding:9px 10px;gap:6px}
}
body.sim-landscape #lcHubModal{position:absolute;inset:0;padding:8px 14px;align-items:center;pointer-events:auto}
body.sim-landscape .lch-shell{max-height:calc(var(--sim-h,100vw) - 16px);width:min(760px,calc(var(--sim-w,100vh) - 28px));border-radius:14px}
body.sim-landscape .lch-head{padding:7px 13px 6px}
body.sim-landscape .lch-tabs{padding:5px 13px;gap:5px}
body.sim-landscape .lch-tab{padding:4px 10px;font-size:11.5px}
body.sim-landscape .lch-body{padding:9px 12px 12px}
body.sim-landscape .lch-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
body.sim-landscape .lch-card{padding:9px 10px;gap:6px}
body.sim-landscape .lch-chip-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
`
  document.head.appendChild(st)
}

export function createActivityHub({
  profile,
  spots = {},
  shards = [],
  photoQuests = [],
  dishes = [],
  osmanthusSpots = [],
  onTeleport,
  onStartGame,
  onTriggerFirework,
  onOpenChange,
  toast,
  audio,
} = {}) {
  injectStyles()
  injectResponsiveStyles()

  let modal = document.getElementById('lcHubModal')
  if (modal) modal.remove()
  modal = document.createElement('div')
  modal.id = 'lcHubModal'
  modal.setAttribute('role', 'dialog')
  modal.setAttribute('aria-modal', 'true')
  modal.setAttribute('aria-label', '玩法与打卡直达中心')
  modal.innerHTML = `
    <div class="lch-shell">
      <div class="lch-head">
        <h2 class="lch-title">🧭 玩法与打卡直达中心</h2>
        <span class="lch-pill" id="lchCredits">💰 0 学分</span>
        <span class="lch-pill rank" id="lchRank">🌱 初入临一</span>
        <span class="lch-spacer"></span>
        <button type="button" class="lch-close" id="lchClose" aria-label="关闭">×</button>
      </div>
      <div class="lch-tabs" id="lchTabs">
        ${TABS.map(t => `<button type="button" class="lch-tab" data-tab="${t.id}">${esc(t.label)}</button>`).join('')}
      </div>
      <div class="lch-body" id="lchBody"></div>
    </div>
  `
  ;(document.getElementById('ui') || document.body).appendChild(modal)

  const creditsEl = modal.querySelector('#lchCredits')
  const rankEl = modal.querySelector('#lchRank')
  const tabsEl = modal.querySelector('#lchTabs')
  const bodyEl = modal.querySelector('#lchBody')
  let activeTab = 'games'
  let opened = false

  const safeNotify = msg => { try { toast?.(msg) } catch {} }
  const doTeleport = (spotKey, label, customTarget) => {
    playBeep(audio, 'click')
    const found = customTarget || lookupSpot(spots, spotKey) || spotKey
    close()
    try { onTeleport?.(found, label, spotKey) } catch {}
  }

  function renderGames(state) {
    return `<div class="lch-grid">${GAMES.map(g => {
      const best = fmtBest(state.records?.[g.recordKey], g.unit, g.lower)
      return `
        <div class="lch-card">
          <div class="lch-card-top">
            <span class="lch-ico">${g.icon}</span>
            <div>
              <h3 class="lch-name">${esc(g.name)}</h3>
              <p class="lch-desc">${esc(g.desc)}</p>
            </div>
          </div>
          <div class="lch-meta">
            <span class="lch-tag">${esc(best)}</span>
            <span class="lch-tag gold">${esc(g.reward)}</span>
          </div>
          <div class="lch-actions">
            <button type="button" class="lch-btn ghost" data-act="tp-game" data-spot="${esc(g.spot)}" data-label="${esc(g.name)}">传送前往</button>
            <button type="button" class="lch-btn primary" data-act="start-game" data-game="${esc(g.id)}">直达开玩</button>
          </div>
        </div>`
    }).join('')}</div>`
  }

  function renderSpots() {
    const pinned = `
      <div class="lch-card featured">
        <div class="lch-card-top">
          <span class="lch-ico">🐝</span>
          <div>
            <h3 class="lch-name">高三（15）班 · 蜜蜂王教室</h3>
            <p class="lch-desc">「在黎明到来之前，总有一段时间特别黑，你要偷偷努力，然后惊艳所有人 —— 蜜蜂王」</p>
          </div>
        </div>
        <div class="lch-meta">
          <span class="lch-tag gold">三教3F · 东3特色教室</span>
          <span class="lch-tag">摸一摸蜜蜂王触发鼓励彩蛋</span>
        </div>
        <div class="lch-actions">
          <button type="button" class="lch-btn gold" data-act="tp-spot" data-spot="room315Podium" data-label="蜜蜂王讲台">传送到讲台蜜蜂王前</button>
          <button type="button" class="lch-btn primary" data-act="tp-spot" data-spot="room315Door" data-label="高三(15)班门牌">传送到15班门牌</button>
        </div>
      </div>`
    const cards = SPOT_CARDS.map(s => `
      <div class="lch-card">
        <div class="lch-card-top">
          <span class="lch-ico">${s.icon}</span>
          <div>
            <h3 class="lch-name">${esc(s.name)}</h3>
            <p class="lch-desc">${esc(s.desc)}</p>
          </div>
        </div>
        <div class="lch-actions">
          <button type="button" class="lch-btn primary" data-act="tp-spot" data-spot="${esc(s.id)}" data-label="${esc(s.name)}">一键传送</button>
        </div>
      </div>`).join('')
    return `<div class="lch-grid">${pinned}${cards}</div>`
  }

  function renderQuests(state) {
    const shardDone = shards.filter(s => s && (s.collected || s.isCollected?.())).length
    const osmSet = new Set(state.osmanthus || [])
    const photoSet = new Set(state.photos || [])
    const dishSet = new Set(state.dishes || [])

    const shardHtml = shards.length ? shards.map((s, idx) => {
      const done = !!(s.collected || s.isCollected?.())
      const title = s.title || s.name || `青春碎片 ${idx + 1}`
      const clue = s.clue || s.hint || s.desc || '探索校园寻找发光碎片'
      return `<div class="lch-chip ${done ? 'done' : ''}">
        <span>${done ? '✅' : '✨'}</span>
        <div class="lch-chip-meta"><div class="lch-chip-name">${esc(title)}</div><div class="lch-chip-sub">${esc(clue)}</div></div>
        <button type="button" class="lch-mini-btn" data-act="tp-shard" data-idx="${idx}">传送附近</button>
      </div>`
    }).join('') : `<div class="lch-desc">暂无碎片数据</div>`

    const osmHtml = osmanthusSpots.length ? osmanthusSpots.map((o, idx) => {
      const done = osmSet.has(o.id)
      const clue = o.clue || o.hint || o.desc || '金桂飘香处仔细找找'
      return `<div class="lch-chip ${done ? 'done' : ''}">
        <span>${done ? '✅' : '🌼'}</span>
        <div class="lch-chip-meta"><div class="lch-chip-name">${esc(o.name || `金桂花 #${idx + 1}`)}</div><div class="lch-chip-sub">${esc(clue)}</div></div>
        <button type="button" class="lch-mini-btn" data-act="tp-osm" data-idx="${idx}">传送线索</button>
      </div>`
    }).join('') : `<div class="lch-desc">集齐 5 朵金桂花可免费解锁「迷你小蜜蜂肩宠」</div>`

    const photoHtml = photoQuests.length ? photoQuests.map((q, idx) => {
      const done = photoSet.has(q.id)
      const cond = q.desc || q.condition || q.hint || '切换拍照模式记录此刻'
      return `<div class="lch-chip ${done ? 'done' : ''}">
        <span>${done ? '✅' : '📷'}</span>
        <div class="lch-chip-meta"><div class="lch-chip-name">${esc(q.title || q.name || `机位 ${idx + 1}`)}</div><div class="lch-chip-sub">${esc(cond)}${q.reward ? ` · +${q.reward}学分` : ''}</div></div>
        <button type="button" class="lch-mini-btn" data-act="tp-photo" data-idx="${idx}">前往机位</button>
      </div>`
    }).join('') : `<div class="lch-desc">暂无摄影任务数据</div>`

    const dishHtml = dishes.length ? dishes.map(d => {
      const done = dishSet.has(d.id)
      return `<div class="lch-chip ${done ? 'done' : ''}">
        <span>${done ? '✅' : (d.icon || '🍲')}</span>
        <div class="lch-chip-meta"><div class="lch-chip-name">${esc(d.name || d.id)}</div><div class="lch-chip-sub">${esc(done ? '已品尝' : (d.desc || '前往食堂品尝'))}</div></div>
      </div>`
    }).join('') : `<div class="lch-desc">前往临川风味食堂品尝 8 道特色菜品</div>`

    return `
      <div class="lch-section">
        <div class="lch-sec-head"><h3 class="lch-sec-title">✨ 青春碎片</h3><span class="lch-prog">${shardDone} / ${shards.length || 12}</span></div>
        <div class="lch-chip-grid">${shardHtml}</div>
      </div>
      <div class="lch-section">
        <div class="lch-sec-head"><h3 class="lch-sec-title">🌼 金桂花寻宝（集齐免费送肩宠）</h3><span class="lch-prog">${osmSet.size} / ${osmanthusSpots.length || 5}</span></div>
        <div class="lch-chip-grid">${osmHtml}</div>
      </div>
      <div class="lch-section">
        <div class="lch-sec-head"><h3 class="lch-sec-title">📷 主题摄影打卡</h3><span class="lch-prog">${photoSet.size} / ${photoQuests.length || 8}</span></div>
        <div class="lch-chip-grid">${photoHtml}</div>
      </div>
      <div class="lch-section">
        <div class="lch-sec-head"><h3 class="lch-sec-title">🍜 临川美食图鉴</h3><span class="lch-prog">${dishSet.size} / ${dishes.length || 8}</span></div>
        <div class="lch-chip-grid">${dishHtml}</div>
      </div>`
  }

  function renderShop(state, rank) {
    const owned = new Set(state.owned || [])
    const eq = state.equipped || {}
    const items = (profile?.COSMETICS || COSMETICS)
    const hasFirework = owned.has('fireworkCannon')
    const banner = `
      <div class="lch-banner">
        <span>💰 当前学分 <strong>${state.credits}</strong></span>
        <span>${esc(rank.badge)} 头衔 <strong>${esc(rank.title)}</strong>${rank.next ? `（距下一头衔还差 ${rank.next - state.credits} 学分）` : '（最高荣誉）'}</span>
        <span style="margin-left:auto;color:#d1fae5">开局赠送 100 学分，参与小游戏/拍照/美食持续赚取！</span>
        ${hasFirework ? `<button type="button" class="lch-btn gold" style="flex:0 0 auto;min-width:110px" data-act="firework">🎆 燃放烟花</button>` : ''}
      </div>`
    const cards = items.map(item => {
      const isOwned = owned.has(item.id)
      const isEq = eq[item.slot] === item.id
      const canBuy = state.credits >= item.cost
      return `
        <div class="lch-card ${isEq ? 'done' : ''}">
          <div class="lch-card-top">
            <span class="lch-ico">${item.icon || '✨'}</span>
            <div>
              <h3 class="lch-name">${esc(item.name)}</h3>
              <p class="lch-desc">${esc(item.desc)}</p>
            </div>
          </div>
          <div class="lch-meta">
            <span class="lch-tag gold">${isOwned ? '已拥有' : `${item.cost} 学分`}</span>
            ${isEq ? `<span class="lch-tag">穿戴中</span>` : ''}
            ${!isOwned && item.freeHint ? `<span class="lch-tag">${esc(item.freeHint)}</span>` : ''}
          </div>
          <div class="lch-actions">
            ${isOwned
              ? `<button type="button" class="lch-btn ${isEq ? 'ghost' : 'primary'}" data-act="toggle-equip" data-id="${esc(item.id)}">${isEq ? '卸下' : '穿戴'}</button>`
              : `<button type="button" class="lch-btn ${canBuy ? 'gold' : 'ghost'}" data-act="buy" data-id="${esc(item.id)}" ${canBuy ? '' : 'disabled'}>${canBuy ? `兑换（${item.cost}）` : `学分不足（${item.cost}）`}</button>`}
            ${item.id === 'fireworkCannon' && isOwned ? `<button type="button" class="lch-btn gold" data-act="firework">燃放</button>` : ''}
          </div>
        </div>`
    }).join('')
    return `${banner}<div class="lch-grid">${cards}</div>`
  }

  function syncUI() {
    if (!profile) return
    const state = profile.getState()
    const rank = profile.getRank()
    creditsEl.textContent = `💰 ${state.credits} 学分`
    rankEl.textContent = `${rank.badge} ${rank.title}`
    tabsEl.querySelectorAll('.lch-tab').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab)
    })
    if (activeTab === 'games') bodyEl.innerHTML = renderGames(state)
    else if (activeTab === 'spots') bodyEl.innerHTML = renderSpots()
    else if (activeTab === 'quests') bodyEl.innerHTML = renderQuests(state)
    else bodyEl.innerHTML = renderShop(state, rank)
  }

  function open(tab) {
    if (tab && TABS.some(t => t.id === tab)) activeTab = tab
    opened = true
    syncUI()
    modal.classList.add('open')
    try { onOpenChange?.(true) } catch {}
  }

  function close() {
    if (!opened) return
    opened = false
    modal.classList.remove('open')
    try { onOpenChange?.(false) } catch {}
  }

  function toggle(tab) {
    if (opened && (!tab || tab === activeTab)) close()
    else open(tab || activeTab)
  }

  modal.addEventListener('click', e => {
    if (e.target === modal) { close(); return }
    const tabBtn = e.target.closest('[data-tab]')
    if (tabBtn) {
      playBeep(audio, 'click')
      activeTab = tabBtn.dataset.tab
      syncUI()
      return
    }
    const btn = e.target.closest('[data-act]')
    if (!btn) return
    const act = btn.dataset.act
    if (act === 'tp-spot' || act === 'tp-game') {
      doTeleport(btn.dataset.spot, btn.dataset.label)
    } else if (act === 'start-game') {
      playBeep(audio, 'click')
      const gid = btn.dataset.game
      close()
      try { onStartGame?.(gid) } catch {}
    } else if (act === 'tp-shard') {
      const s = shards[Number(btn.dataset.idx)]
      if (s) doTeleport(s.spot || s.id, s.title || s.name || '青春碎片', s.pos ? { name: s.title || s.name, pos: s.pos, look: s.look } : null)
    } else if (act === 'tp-osm') {
      const o = osmanthusSpots[Number(btn.dataset.idx)]
      if (o) doTeleport(o.spot || o.id, o.name || '金桂花线索', o.pos ? { name: o.name, pos: o.pos, look: o.look } : null)
    } else if (act === 'tp-photo') {
      const q = photoQuests[Number(btn.dataset.idx)]
      if (q) doTeleport(q.spot || q.id, q.title || q.name || '摄影机位', (q.spot && typeof q.spot === 'object') ? q.spot : (q.pos ? { name: q.title || q.name, pos: q.pos, look: q.look } : null))
    } else if (act === 'buy') {
      const res = profile?.buyCosmetic(btn.dataset.id)
      if (res?.ok) { playBeep(audio, 'reward'); safeNotify(`✨ 已兑换并穿戴「${res.item.name}」！`) }
      else if (res?.error) safeNotify(res.error)
      syncUI()
    } else if (act === 'toggle-equip') {
      const res = profile?.toggleEquip(btn.dataset.id)
      if (res?.ok) { playBeep(audio, 'click'); safeNotify(res.equipped ? '已穿戴装扮' : '已卸下装扮') }
      syncUI()
    } else if (act === 'firework') {
      playBeep(audio, 'reward')
      close()
      try { onTriggerFirework?.() } catch {}
      safeNotify('🎆 校园烟花礼炮已燃放！')
    }
  })

  modal.querySelector('#lchClose').addEventListener('click', close)
  window.addEventListener('keydown', e => {
    if (opened && e.key === 'Escape') { e.stopPropagation(); close() }
  })
  if (profile?.onChange) profile.onChange(() => { if (opened) syncUI() })

  return { open, close, toggle, isOpen: () => opened, syncUI }
}
