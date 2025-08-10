// utils/paste.js
// Parse Excel/Google Sheets clipboard data (TSV). Returns numeric matrix.
export function parseTSVToMatrix(text) {
  if (!text) return []
  // Normalize line endings
  const rows = text.replace(/\r\n?|\u2028|\u2029/g, '\n').split('\n').filter(r => r.trim().length)
  const matrix = rows.map(r => r.split('\t'))
  return matrix
}
export function pickNumericColumns(matrix) {
  if (!matrix.length) return []
  // Detect header: if first row has any non-numeric in majority, treat as header and drop
  const first = matrix[0]
  const numericLike = v => v != null && /^-?\d+(\.\d+)?$/.test(String(v).trim())
  const nonNumCount = first.filter(v => !numericLike(v)).length
  const hasHeader = nonNumCount > first.length/2
  const data = hasHeader ? matrix.slice(1) : matrix
  // Convert to columns
  const cols = []
  const maxC = Math.max(...data.map(r => r.length))
  for (let c=0; c<maxC; c++) {
    const col = []
    for (let r=0; r<data.length; r++) {
      const v = (data[r][c] ?? '').toString().trim().replace(/,/g,'')
      const n = parseFloat(v)
      if (!isNaN(n)) col.push(n)
    }
    cols.push(col)
  }
  return cols
}
export function flattenColumns(cols) {
  // Interleave row-wise into a single array (or just return first column)
  if (!cols.length) return []
  return cols[0]
}

function normalize(s){ return String(s||'').trim().toLowerCase() }
const catAliases = [
  { key:'elec', terms:['전기','electric','elec','kwh','전력'] },
  { key:'water', terms:['수도','물','water','m3','m³'] },
  { key:'lpg', terms:['lpg','lp가스','액화석유','propane'] },
  { key:'ln2', terms:['ln2','질소','액체질소','liquid nitrogen'] },
];
// TR columns: TR#1, TR#2, ...
function detectCategory(headerCell) {
  const h = normalize(headerCell)
  if (/^tr#\d+(?:-\d+)?$/.test(h.replace(/\s+/g,''))) return { cat:'transformers', name: headerCell.trim() }
  for (const {key,terms} of catAliases) {
    if (terms.some(t => h.includes(t))) return { cat:key }
  }
  return null
}
function detectPeriod(cell, rowCount) {
  const h = normalize(cell)
  if (/(일일|daily|day)/.test(h)) return 'daily'
  if (/(월|monthly|month)/.test(h)) return 'monthly'
  // fallback by row count
  if (rowCount <= 13) return 'monthly'
  return 'daily'
}
function detectValueType(cell) {
  const h = normalize(cell)
  if (/(금액|원|krw|cost|amount|fee)/.test(h)) return 'amount'
  if (/(사용|usage|kwh|m3|m³|kg)/.test(h)) return 'usage'
  return null
}
function isDateLike(s) {
  return /^\d{4}[-./]\d{1,2}([-.\/]\d{1,2})?$/.test(String(s).trim())
}
function toNumber(s) {
  const v = String(s??'').replace(/,/g,'').trim()
  const n = parseFloat(v); return isNaN(n) ? null : n
}
export function autoDetectApply(matrix, store) {
  // Return an updates object to merge into store: { usage: { elec:{...}, transformers:{'TR#1':{...}}, ... } }
  if (!matrix || !matrix.length) return null
  const head = matrix[0]
  const data = (matrix.length>1 && head.some(h => isNaN(parseFloat(String(h).replace(/,/g,''))))) ? matrix.slice(1) : matrix

  // If first column looks like date, try date-driven mapping (single category via UI will still be available in guided mode)
  const firstCol = data.map(r => r[0])
  const dateDriven = firstCol.every(v => isDateLike(v))
  const updates = { usage: { elec:null, water:null, lpg:null, ln2:null, transformers:{} } }

  if (dateDriven) {
    // Heuristic: pick next numeric column(s); prefer amount if header says so
    const hdr2 = head[1] ?? ''
    const typePref = detectValueType(hdr2) || 'usage'
    const vals = data.map(r => toNumber(r[1])).filter(v => v!=null)
    // Decide monthly vs daily by number of rows
    const now = new Date()
    const dim = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate()
    const period = data.length <= 13 ? 'monthly' : 'daily'
    const arr = vals
    // default category: electricity if unknown
    const target = 'elec'
    const obj = { dailyUsage:[], dailyAmount:[], monthlyUsage:Array(12).fill(0), monthlyAmount:Array(12).fill(0) }
    if (period==='daily') {
      if (typePref==='amount') obj.dailyAmount = arr; else obj.dailyUsage = arr
    } else {
      if (typePref==='amount') obj.monthlyAmount = arr; else obj.monthlyUsage = arr
    }
    updates.usage[target] = { ...(updates.usage[target]||{}), ...obj }
    return updates
  }

  // Otherwise, map by headers: each column can contain a category + value type + period
  // Build column metadata
  const cols = []
  for (let c=0; c<head.length; c++) {
    const meta = { c, header: head[c], cat: null, trName:null, period: null, vtype: null }
    const cat = detectCategory(head[c])
    if (cat) { meta.cat = cat.cat; meta.trName = cat.name || null }
    meta.period = detectPeriod(head[c], data.length)
    meta.vtype = detectValueType(head[c])
    // if not detected, also peek next header cell (e.g. "전기 사용량")
    if (!meta.cat || !meta.vtype) {
      const combo = String(head[c])
      for (const {key,terms} of catAliases) if (!meta.cat && terms.some(t=>normalize(combo).includes(t))) meta.cat=key
      if (!meta.vtype) {
        if (/(사용|usage|kwh|m3|m³|kg)/i.test(combo)) meta.vtype='usage'
        if (/(금액|원|krw|cost|amount|fee)/i.test(combo)) meta.vtype='amount'
      }
    }
    cols.push(meta)
  }

  // Extract and place
  const ensureCatObj = (catKey, name=null) => {
    if (catKey==='transformers') {
      const key = name
      if (!updates.usage.transformers[key]) updates.usage.transformers[key] = { dailyUsage:[], dailyAmount:[], monthlyUsage:Array(12).fill(0), monthlyAmount:Array(12).fill(0) }
      return updates.usage.transformers[key]
    } else {
      if (!updates.usage[catKey]) updates.usage[catKey] = { dailyUsage:[], dailyAmount:[], monthlyUsage:Array(12).fill(0), monthlyAmount:Array(12).fill(0) }
      return updates.usage[catKey]
    }
  }

  for (const meta of cols) {
    if (!meta.cat || !meta.vtype) continue
    const arr = []
    for (let r=0; r<data.length; r++) {
      const n = toNumber(data[r][meta.c])
      if (n!=null) arr.push(n)
    }
    const obj = ensureCatObj(meta.cat, meta.trName)
    if (meta.period==='daily') {
      if (meta.vtype==='usage') obj.dailyUsage = arr
      else obj.dailyAmount = arr
    } else {
      if (meta.vtype==='usage') obj.monthlyUsage = arr
      else obj.monthlyAmount = arr
    }
  }
  return updates
}
