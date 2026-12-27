// Pure client-side progression, cosmetics & records store (sandbox-safe).
const STORAGE_KEY = 'linchuan-profile-v1'
const OSMANTHUS_TOTAL = 5

export const COSMETICS = [
  {
    id: 'crown',
    name: '蜜蜂王小皇冠',
    slot: 'head',
    cost: 80,
    icon: '👑',
    desc: '微微倾斜的鎏金三尖小皇冠，点缀红宝石光辉',
  },
  {
    id: 'beePet',
    name: '迷你小蜜蜂肩宠',
    slot: 'pet',
    cost: 180,
    freeHint: '集齐5朵金桂花可免费解锁',
    icon: '🐝',
    desc: '软萌迷你小蜜蜂环绕右肩轻盈振翅飞行',
  },
  {
    id: 'goldBike',
    name: '鎏金冠军单车',
    slot: 'bike',
    cost: 120,
    icon: '🚲',
    desc: '车架与轮毂切换为闪耀金属鎏金冠军涂装',
  },
  {
    id: 'rainbowTrail',
    name: '疾风彩虹尾迹',
    slot: 'trail',
    cost: 100,
    icon: '🌈',
    desc: '奔跑与骑行时在身后洒出柔和发光的彩虹粒子尾迹',
  },
  {
    id: 'fireworkCannon',
    name: '校园烟花礼炮',
    slot: 'emote',
    cost: 60,
    icon: '🎆',
    desc: '随时在头顶燃放绚烂 3D 校园庆祝烟花与彩带',
  },
]

const COSMETIC_MAP = new Map(COSMETICS.map(c => [c.id, c]))
const RECORD_KEYS = [
  'bballBest',
  'badmintonBest',
  'trackBest',
  'rushBest',
  'penaltyBest',
  'parkourBest',
  'quizBest',
]
const LIST_KEYS = new Set(['osmanthus', 'dishes', 'photos'])

const RANKS = [
  { min: 800, title: '临川状元', badge: '🏆', next: null },
  { min: 400, title: '才子之星', badge: '⭐', next: 800 },
  { min: 150, title: '书山行者', badge: '📘', next: 400 },
  { min: 0, title: '初入临一', badge: '🌱', next: 150 },
]

function emptyRecords() {
  return {
    bballBest: null,
    badmintonBest: null,
    trackBest: null,
    rushBest: null,
    penaltyBest: null,
    parkourBest: null,
    quizBest: null,
  }
}

function defaultState() {
  return {
    credits: 100,
    owned: [],
    equipped: {},
    osmanthus: [],
    dishes: [],
    photos: [],
    records: emptyRecords(),
  }
}

function uniqStrings(arr) {
  if (!Array.isArray(arr)) return []
  const out = []
  const seen = new Set()
  for (const v of arr) {
    const s = String(v ?? '').trim()
    if (s && !seen.has(s)) {
      seen.add(s)
      out.push(s)
    }
  }
  return out
}

function normalizeState(raw) {
  const base = defaultState()
  if (!raw || typeof raw !== 'object') return base
  const cr = Number(raw.credits)
  base.credits = Number.isFinite(cr) && cr >= 0 ? Math.floor(cr) : 100
  base.owned = uniqStrings(raw.owned).filter(id => COSMETIC_MAP.has(id))
  const ownedSet = new Set(base.owned)
  if (raw.equipped && typeof raw.equipped === 'object') {
    for (const [slot, id] of Object.entries(raw.equipped)) {
      const item = COSMETIC_MAP.get(id)
      if (item && item.slot === slot && ownedSet.has(id)) {
        base.equipped[slot] = id
      }
    }
  }
  base.osmanthus = uniqStrings(raw.osmanthus)
  base.dishes = uniqStrings(raw.dishes)
  base.photos = uniqStrings(raw.photos)
  if (raw.records && typeof raw.records === 'object') {
    for (const k of RECORD_KEYS) {
      const v = raw.records[k]
      base.records[k] = typeof v === 'number' && Number.isFinite(v) ? v : null
    }
  }
  return base
}

function cloneState(s) {
  return {
    credits: s.credits,
    owned: [...s.owned],
    equipped: { ...s.equipped },
    osmanthus: [...s.osmanthus],
    dishes: [...s.dishes],
    photos: [...s.photos],
    records: { ...s.records },
  }
}

function readStorage() {
  try {
    if (typeof localStorage === 'undefined') return null
    const text = localStorage.getItem(STORAGE_KEY)
    return text ? JSON.parse(text) : null
  } catch {
    return null
  }
}

function writeStorage(state) {
  try {
    if (typeof localStorage === 'undefined') return false
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

export function createProfileStore() {
  let state = normalizeState(readStorage())
  const listeners = new Set()

  const persist = () => writeStorage(state)
  const emit = (meta = {}) => {
    const snap = cloneState(state)
    for (const fn of listeners) {
      try { fn(snap, meta) } catch {}
    }
  }

  const getRank = () => {
    const c = state.credits
    const tier = RANKS.find(r => c >= r.min) || RANKS[RANKS.length - 1]
    return { title: tier.title, badge: tier.badge, credits: c, min: tier.min, next: tier.next }
  }

  const addCredits = (n, reason = '') => {
    const delta = Math.round(Number(n) || 0)
    if (delta === 0) return state.credits
    state.credits = Math.max(0, state.credits + delta)
    persist()
    emit({ type: 'credits', delta, reason })
    return state.credits
  }

  const unlockFree = (id, reason = '') => {
    const item = COSMETIC_MAP.get(id)
    if (!item) return { ok: false, error: '未知装扮' }
    if (state.owned.includes(id)) return { ok: true, alreadyOwned: true, item }
    state.owned.push(id)
    state.equipped[item.slot] = id
    persist()
    emit({ type: 'unlock', itemId: id, item, reason })
    return { ok: true, alreadyOwned: false, item, reason }
  }

  const buyCosmetic = id => {
    const item = COSMETIC_MAP.get(id)
    if (!item) return { ok: false, error: '未知装扮' }
    if (state.owned.includes(id)) return { ok: false, error: '已拥有该装扮', alreadyOwned: true }
    if (state.credits < item.cost) {
      return { ok: false, error: `学分不足（需 ${item.cost} 学分）`, needed: item.cost - state.credits }
    }
    state.credits -= item.cost
    state.owned.push(id)
    state.equipped[item.slot] = id
    persist()
    emit({ type: 'buy', itemId: id, item, cost: item.cost })
    return { ok: true, item, credits: state.credits }
  }

  const toggleEquip = id => {
    const item = COSMETIC_MAP.get(id)
    if (!item) return { ok: false, error: '未知装扮' }
    if (!state.owned.includes(id)) return { ok: false, error: '尚未拥有该装扮' }
    const active = state.equipped[item.slot] === id
    if (active) delete state.equipped[item.slot]
    else state.equipped[item.slot] = id
    persist()
    emit({ type: 'equip', itemId: id, slot: item.slot, equipped: !active })
    return { ok: true, slot: item.slot, itemId: id, equipped: !active }
  }

  const recordScore = (key, val, lowerIsBetter = false) => {
    const num = Number(val)
    if (!Number.isFinite(num) || !Object.prototype.hasOwnProperty.call(state.records, key)) {
      return { improved: false, best: state.records[key] ?? null }
    }
    const prev = state.records[key]
    const improved = prev === null || (lowerIsBetter ? num < prev : num > prev)
    if (improved) {
      state.records[key] = num
      persist()
      emit({ type: 'record', key, val: num, prev })
    }
    return { improved, best: state.records[key], prev }
  }

  const markCollected = (listKey, id, bonusCredits = 0) => {
    if (!LIST_KEYS.has(listKey)) return { ok: false, added: false }
    const itemId = String(id ?? '').trim()
    if (!itemId) return { ok: false, added: false }
    const list = state[listKey]
    if (list.includes(itemId)) return { ok: true, added: false, count: list.length }
    list.push(itemId)
    const bonus = Math.max(0, Math.round(Number(bonusCredits) || 0))
    if (bonus > 0) state.credits += bonus
    let unlockedBeePet = false
    if (listKey === 'osmanthus' && list.length >= OSMANTHUS_TOTAL && !state.owned.includes('beePet')) {
      const pet = COSMETIC_MAP.get('beePet')
      if (pet) {
        state.owned.push('beePet')
        state.equipped[pet.slot] = 'beePet'
        unlockedBeePet = true
      }
    }
    persist()
    emit({ type: 'collect', listKey, id: itemId, bonus, count: list.length, unlockedBeePet })
    return { ok: true, added: true, count: list.length, bonus, unlockedBeePet }
  }

  const reset = () => {
    state = defaultState()
    persist()
    emit({ type: 'reset' })
    return cloneState(state)
  }

  const onChange = fn => {
    if (typeof fn !== 'function') return () => {}
    listeners.add(fn)
    return () => listeners.delete(fn)
  }

  return {
    getState: () => cloneState(state),
    addCredits,
    buyCosmetic,
    toggleEquip,
    unlockFree,
    recordScore,
    markCollected,
    getRank,
    reset,
    onChange,
    COSMETICS,
  }
}
