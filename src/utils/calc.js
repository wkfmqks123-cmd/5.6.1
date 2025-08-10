// utils/calc.js — clean JS for Vite build

export function seasonOf(date = new Date()) {
  const m = date.getMonth() + 1;
  if ([3, 4, 5].includes(m)) return '봄';
  if ([6, 7, 8].includes(m)) return '여름';
  if ([9, 10, 11].includes(m)) return '가을';
  return '겨울';
}

export function groupBySeason(records) {
  const g = { '봄': [], '여름': [], '가을': [], '겨울': [] };
  for (const r of records) g[seasonOf(new Date(r.date))].push(r.value);
  const avg = arr => arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
  return { 봄: avg(g['봄']), 여름: avg(g['여름']), 가을: avg(g['가을']), 겨울: avg(g['겨울']) };
}

export function averageYear(records, year = new Date().getFullYear()) {
  const arr = records.filter(r => new Date(r.date).getFullYear() === year).map(r => r.value);
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

export function projectMonthToDate(daily) {
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayCount = Math.min(Array.isArray(daily) ? daily.length : 0, daysInMonth);
  const used = (Array.isArray(daily) ? daily.slice(0, dayCount) : [])
    .reduce((a, b) => a + (Number(b) || 0), 0);
  const avg = dayCount ? used / dayCount : 0;
  return { used, forecast: avg * daysInMonth, dayCount };
}

export function projectYearToDate(monthly) {
  const now = new Date();
  const m = now.getMonth();
  const used = (Array.isArray(monthly) ? monthly.slice(0, m + 1) : [])
    .reduce((a, b) => a + (Number(b) || 0), 0);
  const avg = (m + 1) ? used / (m + 1) : 0;
  return { used, forecast: avg * 12 };
}

export const fmt0 = n => new Intl.NumberFormat().format(Math.round(n ?? 0));
export const fmt1 = n => new Intl.NumberFormat().format(Math.round((n ?? 0) * 10) / 10);
export const krw = n => new Intl.NumberFormat('ko-KR', { style: 'currency', currency: 'KRW', maximumFractionDigits: 0 }).format(n ?? 0);

export function pctDelta(curr, prev) {
  if (!prev) return null;
  return (curr - prev) / prev * 100;
}

export function buildInsight({ monthUseF, monthAmtF, lastMonthUse, lastMonthAmt, note }) {
  const msgs = [];
  if (lastMonthUse > 0) {
    const d = pctDelta(monthUseF, lastMonthUse);
    if (d !== null) msgs.push(`사용량은 전월 대비 ${d > 0 ? '증가' : '감소'} 추세 (${fmt1(Math.abs(d))}%).`);
  }
  if (lastMonthAmt > 0) {
    const d = pctDelta(monthAmtF, lastMonthAmt);
    if (d !== null) msgs.push(`금액 기준으로는 ${d > 0 ? '증가' : '감소'} 전망 (${fmt1(Math.abs(d))}%).`);
  }
  if (note) msgs.push(note);
  if (!msgs.length) msgs.push('입력 데이터가 적어 보수적으로 추정합니다. 일일 입력을 늘리면 정확도가 향상됩니다.');
  return '• ' + msgs.join(' ');
}
