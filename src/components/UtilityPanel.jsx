import React, { useMemo } from 'react'
import Sparkline from './Sparkline.jsx'
import { groupBySeason, averageYear, projectMonthToDate, projectYearToDate, fmt0, fmt1, krw, buildInsight } from '../utils/calc.js'

export default function UtilityPanel({ unit, dailyUsage, monthlyUsage, dailyAmount, monthlyAmount, note }) {
  const seasons = useMemo(()=>{
    const y = new Date().getFullYear();
    const rec = monthlyUsage.map((v,i)=>({ date:new Date(y,i,1).toISOString(), value:v }));
    return groupBySeason(rec);
  },[monthlyUsage]);
  const yearAvg = useMemo(()=>averageYear(monthlyUsage.map((v,i)=>({ date:new Date(new Date().getFullYear(),i,1), value:v }))),[monthlyUsage]);
  const mUse = useMemo(()=>projectMonthToDate(dailyUsage),[dailyUsage]);
  const yUse = useMemo(()=>projectYearToDate(monthlyUsage),[monthlyUsage]);
  const mAmt = useMemo(()=>projectMonthToDate(dailyAmount),[dailyAmount]);
  const yAmt = useMemo(()=>projectYearToDate(monthlyAmount),[monthlyAmount]);
  const thisMonth = new Date().getMonth();
  const lastMonthUse = monthlyUsage[thisMonth-1] ?? 0;
  const lastMonthAmt = monthlyAmount[thisMonth-1] ?? 0;
  const insight = buildInsight({ monthUseF:mUse.forecast, monthAmtF:mAmt.forecast, lastMonthUse, lastMonthAmt, note });

  return (
    <div className="grid">
      <div className="card" style={{gridColumn:'span 12'}}>
        <div style={{display:'grid', gridTemplateColumns:'repeat(5,1fr)', gap:12}}>
          <div className="kpi"><div className="label">이번년도 평균</div><div className="big">{fmt1(yearAvg)} {unit}</div></div>
          <div className="kpi"><div className="label">봄 평균</div><div className="big">{fmt1(seasons['봄'])} {unit}</div></div>
          <div className="kpi"><div className="label">여름 평균</div><div className="big">{fmt1(seasons['여름'])} {unit}</div></div>
          <div className="kpi"><div className="label">가을 평균</div><div className="big">{fmt1(seasons['가을'])} {unit}</div></div>
          <div className="kpi"><div className="label">겨울 평균</div><div className="big">{fmt1(seasons['겨울'])} {unit}</div></div>
        </div>
      </div>
      <div className="card" style={{gridColumn:'span 6'}}>
        <h3>이번달 예상</h3>
        <div className="kpi"><div className="label">예상 사용량</div><div className="big">{fmt0(mUse.forecast)} {unit}</div></div>
        <div className="kpi"><div className="label">예상 금액</div><div className="big">{krw(mAmt.forecast)}</div></div>
        <div className="muted" style={{marginTop:6}}>누적 {fmt0(mUse.used)} {unit}, 금액 {krw(mAmt.used)} (입력 {mUse.dayCount}일) 기준</div>
        <div style={{marginTop:10}}><Sparkline values={dailyUsage} /></div>
      </div>
      <div className="card" style={{gridColumn:'span 6'}}>
        <h3>이번년도 예상</h3>
        <div className="kpi"><div className="label">예상 사용량</div><div className="big">{fmt0(yUse.forecast)} {unit}</div></div>
        <div className="kpi"><div className="label">예상 금액</div><div className="big">{krw(yAmt.forecast)}</div></div>
        <div className="muted" style={{marginTop:6}}>1~현재월 평균 기반</div>
        <div style={{marginTop:10}}><Sparkline values={monthlyUsage} /></div>
      </div>
      <div className="card" style={{gridColumn:'span 12'}}>
        <h3>AI 요약</h3>
        <div className="muted">{insight}</div>
      </div>
    </div>
  )
}
