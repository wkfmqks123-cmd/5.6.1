import React, { useEffect, useRef, useState } from 'react'
import CategoryHeader from './components/CategoryHeader.jsx'
import UtilityPanel from './components/UtilityPanel.jsx'
import TransformersPanel from './components/TransformersPanel.jsx'
import DataEditor from './components/DataEditor.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import { loadStore } from './utils/storage.js'

const IDLE_MINUTES = 10
const AUTO_INTERVAL_SECONDS = 60

function useMockSeries() {
  const now = new Date()
  const dim = new Date(now.getFullYear(), now.getMonth()+1, 0).getDate()
  const daily = (base, amp=0.2) => Array.from({length: dim}, (_,i)=>{
    const seasonal = 1 + amp*Math.sin(i/6)
    return Math.max(0, base*seasonal + (Math.random()-0.5)*base*0.1)
  })
  const monthly = (base, amp=0.25) => Array.from({length:12}, (_,m)=>{
    const seasonal = 1 + amp*Math.sin(m/2.5)
    return Math.max(0, base*seasonal + (Math.random()-0.5)*base*0.08)
  })
  return {
    elec: { daily: daily(120), monthly: monthly(3200) },
    water:{ daily: daily(18),  monthly: monthly(420)  },
    lpg:  { daily: daily(40),  monthly: monthly(1000) },
    ln2:  { daily: daily(60),  monthly: monthly(1500) },
  }
}

export default function App() {
  const [active, setActive] = useState('요약')
  const timers = useRef({ idle:null, auto:null })
  const mock = useMockSeries()
  const store = loadStore()

  // adopt user monthly/daily usage if provided; amounts come from store only
  const pick = (orig, cat) => (store.usage[cat] && (store.usage[cat].dailyUsage?.length || store.usage[cat].monthlyUsage?.length))
    ? { daily: store.usage[cat].dailyUsage?.length ? store.usage[cat].dailyUsage : orig.daily,
        monthly: store.usage[cat].monthlyUsage?.length ? store.usage[cat].monthlyUsage : orig.monthly }
    : orig
  const series = {
    elec: pick(mock.elec, 'elec'),
    water: pick(mock.water, 'water'),
    lpg: pick(mock.lpg, 'lpg'),
    ln2: pick(mock.ln2, 'ln2'),
  }

  // idle auto-rotate
  useEffect(()=>{
    const reset = () => {
      if (timers.current.auto) { clearInterval(timers.current.auto); timers.current.auto = null }
      if (timers.current.idle) clearTimeout(timers.current.idle)
      timers.current.idle = setTimeout(()=>{
        timers.current.auto = setInterval(()=>{
          setActive(prev => {
            const order = ['요약','전기','수도','가스-LPG','가스-LN2','변압기']
            const i = order.indexOf(prev); return order[(i+1)%order.length]
          })
        }, AUTO_INTERVAL_SECONDS*1000)
      }, IDLE_MINUTES*60*1000)
    }
    reset()
    const evs=['mousemove','keydown','wheel','touchstart','click']
    evs.forEach(e=>window.addEventListener(e, reset))
    return ()=>{ evs.forEach(e=>window.removeEventListener(e, reset)); if(timers.current.idle)clearTimeout(timers.current.idle); if(timers.current.auto)clearInterval(timers.current.auto) }
  }, [])

  const Tab = ({ id, label }) => <button className={'tab ' + (active===id?'active':'')} onClick={()=>setActive(id)}>{label}</button>

  return (
    <div className="app">
      <aside>
        <div className="brand"><div className="brand-badge">UD</div><div><h1>Utility Dashboard Stable</h1><div className="muted">Vite + React</div></div></div>
        <div className="nav-title">Categories</div>
        <div className={"nav-item " + (active==='요약'?'active':'')} onClick={()=>setActive('요약')}>📊 요약</div>
        <div className={"nav-item " + (active==='전기'?'active':'')} onClick={()=>setActive('전기')}>⚡ 전기</div>
        <div className={"nav-item " + (active==='수도'?'active':'')} onClick={()=>setActive('수도')}>🚰 수도</div>
        <div className={"nav-item " + (active==='가스-LPG'?'active':'')} onClick={()=>setActive('가스-LPG')}>🔥 가스-LPG</div>
        <div className={"nav-item " + (active==='가스-LN2'?'active':'')} onClick={()=>setActive('가스-LN2')}>❄️ 가스-LN2</div>
        <div className={"nav-item " + (active==='변압기'?'active':'')} onClick={()=>setActive('변압기')}>🏭 변압기별</div>
        <div className={"nav-item " + (active==='데이터'?'active':'')} onClick={()=>setActive('데이터')}>📝 데이터 입력</div>
      </aside>

      <ErrorBoundary>
        <main>
          <div className="toolbar">
            <div className="tabs">
              <Tab id="요약" label="요약" />
              <Tab id="전기" label="전기" />
              <Tab id="수도" label="수도" />
              <Tab id="가스-LPG" label="가스-LPG" />
              <Tab id="가스-LN2" label="가스-LN2" />
              <Tab id="변압기" label="변압기별" />
              <Tab id="데이터" label="데이터 입력" />
            </div>
            <div style={{flex:1}} />
            <span className="muted">연도: {store.year}</span>
          </div>

          {active==='요약' && (
            <>
              <CategoryHeader title="요약 화면" note={store.note} />
              <div className="grid">
                <div className="card" style={{gridColumn:'span 12'}}>
                  <h3>안내</h3>
                  <div className="muted">왼쪽의 <b>데이터 입력</b> 탭에서 사용량/금액을 붙여넣고 저장하면 각 화면의 예상치와 AI 요약이 바로 갱신됩니다. (네트워크 호출 없음)</div>
                </div>
              </div>
            </>
          )}

          {active==='전기' && (<><CategoryHeader title="전기" note={store.note} /><UtilityPanel unit="kWh" dailyUsage={series.elec.daily} monthlyUsage={series.elec.monthly} dailyAmount={store.usage.elec.dailyAmount} monthlyAmount={store.usage.elec.monthlyAmount} note={store.note} /></>)}
          {active==='수도' && (<><CategoryHeader title="수도" note={store.note} /><UtilityPanel unit="m³" dailyUsage={series.water.daily} monthlyUsage={series.water.monthly} dailyAmount={store.usage.water.dailyAmount} monthlyAmount={store.usage.water.monthlyAmount} note={store.note} /></>)}
          {active==='가스-LPG' && (<><CategoryHeader title="가스 - LPG" note={store.note} /><UtilityPanel unit="kg" dailyUsage={series.lpg.daily} monthlyUsage={series.lpg.monthly} dailyAmount={store.usage.lpg.dailyAmount} monthlyAmount={store.usage.lpg.monthlyAmount} note={store.note} /></>)}
          {active==='가스-LN2' && (<><CategoryHeader title="가스 - LN2" note={store.note} /><UtilityPanel unit="kg" dailyUsage={series.ln2.daily} monthlyUsage={series.ln2.monthly} dailyAmount={store.usage.ln2.dailyAmount} monthlyAmount={store.usage.ln2.monthlyAmount} note={store.note} /></>)}
          {active==='변압기' && (<><CategoryHeader title="변압기별 사용량" note={store.note} /><TransformersPanel dataMap={store.usage.transformers} note={store.note} /></>)}
          {active==='데이터' && (<><CategoryHeader title="데이터 입력" /><DataEditor onApplied={()=>location.reload()} /></>)}
        </main>
      </ErrorBoundary>
    </div>
  )
}
