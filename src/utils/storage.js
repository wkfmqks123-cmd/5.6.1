const KEY = 'udp.v5.store';
const YEAR = new Date().getFullYear();
const EMPTY = () => ({ dailyUsage: [], dailyAmount: [], monthlyUsage: Array(12).fill(0), monthlyAmount: Array(12).fill(0) });
const DEFAULT = {
  year: YEAR,
  note: '', // optional operator note (e.g., '폭염 경보로 냉방 증가 예상')
  history: {}, // { '2024': { elec:{monthlyUsage, monthlyAmount}, ... } }
  usage: {
    elec: EMPTY(), water: EMPTY(), lpg: EMPTY(), ln2: EMPTY(),
    transformers: { 'TR#1': EMPTY(), 'TR#2': EMPTY(), 'TR#3': EMPTY(), 'TR#3-1': EMPTY(), 'TR#4': EMPTY(), 'TR#5': EMPTY() }
  }
};
export function loadStore() {
  try {
    const raw = localStorage.getItem(KEY);
    const base = raw ? JSON.parse(raw) : structuredClone(DEFAULT);
    if (!base.usage?.transformers) base.usage.transformers = structuredClone(DEFAULT.usage.transformers);
    if (base.year !== YEAR) {
      // rollover
      const snap = c => ({ monthlyUsage: c.monthlyUsage||Array(12).fill(0), monthlyAmount: c.monthlyAmount||Array(12).fill(0) });
      base.history[String(base.year)] = {
        elec: snap(base.usage.elec), water: snap(base.usage.water),
        lpg: snap(base.usage.lpg), ln2: snap(base.usage.ln2),
        transformers: Object.fromEntries(Object.entries(base.usage.transformers).map(([k,v]) => [k, snap(v)]))
      };
      const reset = () => ({ dailyUsage: [], dailyAmount: [], monthlyUsage: Array(12).fill(0), monthlyAmount: Array(12).fill(0) });
      base.usage.elec = reset(); base.usage.water = reset(); base.usage.lpg = reset(); base.usage.ln2 = reset();
      base.usage.transformers = Object.fromEntries(Object.keys(base.usage.transformers).map(k => [k, reset()]));
      base.year = YEAR;
    }
    return base;
  } catch { return structuredClone(DEFAULT) }
}
export function saveStore(data) { localStorage.setItem(KEY, JSON.stringify(data)) }
export function clearStore() { localStorage.removeItem(KEY) }
