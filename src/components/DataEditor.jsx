import React, { useState } from 'react'
import { loadStore, saveStore, clearStore } from '../utils/storage.js'
  import { parseTSVToMatrix, pickNumericColumns, flattenColumns, autoDetectApply } from '../utils/paste.js'

function parseList(txt) {
  if (!txt) return []
  try { if (txt.trim().startsWith('[')) return JSON.parse(txt) } catch {}
  return txt.split(/[^0-9.+-eE]+/).map(s=>s.trim()).filter(Boolean).map(Number).filter(n=>Number.isFinite(n))
}

function CatEditor({ title, unit, cat, onChange }) {
  const [dU, setDU] = useState((cat.dailyUsage||[]).join(', '))
  const [dA, setDA] = useState((cat.dailyAmount||[]).join(', '))
  const [mU, setMU] = useState((cat.monthlyUsage||[]).join(', '))
  const [mA, setMA] = useState((cat.monthlyAmount||[]).join(', '))
  const apply = () => onChange({ dailyUsage: parseList(dU), dailyAmount: parseList(dA), monthlyUsage: parseList(mU), monthlyAmount: parseList(mA) })
  return (
    <div className="card">
      <h3 style={{marginTop:0}}>{title}</h3>
      <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12}}>
        <label className="kpi"><span className="label">이번달 일일 사용량 ({unit})</span><textarea className="input" rows={5} value={dU} onChange={e=>setDU(e.target.value)} /></label>
        <label className="kpi"><span className="label">이번달 일일 금액 (KRW)</span><textarea className="input" rows={5} value={dA} onChange={e=>setDA(e.target.value)} /></label>
        <label className="kpi"><span className="label">올해 월별 사용량 ({unit})</span><textarea className="input" rows={5} value={mU} onChange={e=>setMU(e.target.value)} /></label>
        <label className="kpi"><span className="label">올해 월별 금액 (KRW)</span><textarea className="input" rows={5} value={mA} onChange={e=>setMA(e.target.value)} /></label>
      </div>
      <div style={{marginTop:8}}><button className="btn" onClick={apply}>이 섹션 저장</button></div>
    </div>
  )
}

export default function DataEditor({ onApplied }) {

  const store = loadStore()
  const next = structuredClone(store)
  const setCat = (key, data) => { next.usage[key] = { ...next.usage[key], ...data } }
  const setTr  = (name, data) => { next.usage.transformers[name] = { ...next.usage.transformers[name], ...data } }
  const saveAll = () => { saveStore(next); onApplied?.(); alert('입력 데이터 저장/적용 완료') }
  const wipe = () => { clearStore(); onApplied?.(); alert('저장값 초기화 완료') }

  const [note, setNote] = useState(store.note||'')
  const saveNote = () => { next.note = note; saveStore(next); onApplied?.(); alert('메모 저장됨') }

  
  const [target, setTarget] = useState('elec');
  const [period, setPeriod] = useState('dailyUsage');
  const [pasteText, setPasteText] = useState('');
  const doSmartApply = () => {
    const mat = parseTSVToMatrix(pasteText);
    const cols = pickNumericColumns(mat);
    const arr = flattenColumns(cols);
    if (!arr.length) { alert('숫자 데이터를 찾지 못했습니다.'); return }
    const applyTo = (obj) => { obj[period] = arr; };
    if (target.startsWith('TR::')) {
      const name = target.slice(4);
      const obj = next.usage.transformers[name];
      if (!obj) { alert('대상 변압기를 찾지 못했습니다.'); return }
      applyTo(obj);
    } else {
      const obj = next.usage[target];
      if (!obj) { alert('대상 카테고리를 찾지 못했습니다.'); return }
      applyTo(obj);
    }
    saveStore(next); onApplied?.(); alert('엑셀 붙여넣기 데이터가 적용되었습니다.');
  };
return (
    <div className="grid">
      <div className="card" style={{gridColumn:'span 12'}}>
        <h3 style={{marginTop:0}}>스마트 붙여넣기 (Excel/Google Sheets)</h3>
        <div className="muted" style={{marginBottom:6}}>엑셀에서 범위를 복사(Ctrl+C) → 아래 상자에 붙여넣기(Ctrl+V). 숫자 열을 자동 인식합니다.</div>
        <div style={{display:'grid', gridTemplateColumns:'1fr 1fr 1fr 1fr', gap:10, marginBottom:8}}>
          <label className="kpi">
            <span className="label">대상 카테고리</span>
            <select className="input" value={target} onChange={e=>setTarget(e.target.value)}>
              <option value="elec">전기</option>
              <option value="water">수도</option>
              <option value="lpg">가스 - LPG</option>
              <option value="ln2">가스 - LN2</option>
              {Object.keys(store.usage.transformers).map(name => (
                <option key={name} value={"TR::"+name}>변압기 - {name}</option>
              ))}
            </select>
          </label>
          <label className="kpi">
            <span className="label">주기</span>
            <select className="input" value={period} onChange={e=>setPeriod(e.target.value)}>
              <option value="dailyUsage">일일 사용량</option>
              <option value="dailyAmount">일일 금액</option>
              <option value="monthlyUsage">월별 사용량</option>
              <option value="monthlyAmount">월별 금액</option>
            </select>
          </label>
          <div className="kpi">
            <span className="label">붙여넣기</span>
            <textarea className="input" rows={5} value={pasteText} onChange={e=>setPasteText(e.target.value)} placeholder="엑셀에서 복사한 데이터를 붙여넣으세요 (열/행 자동 인식)" />
          </div>
          <div className="kpi">
            <span className="label">작업</span>
            <div style={{display:'grid', gap:8}}>
              <button className="btn" onClick={doSmartApply}>적용</button>
              <button className="btn ghost" onClick={()=>setPasteText('')}>지우기</button>
            </div>
          </div>
        </div>
        <div className="muted">규칙: 첫 행에 한글/영문 헤더가 있어도 자동 무시됩니다. 숫자 열만 추출하여 첫 번째 열을 사용합니다.</div>
          <div style={{marginTop:8, display:'flex', gap:8}}>
            <button className="btn" onClick={()=>{
              const mat = parseTSVToMatrix(pasteText);
              const updates = autoDetectApply(mat, next);
              if (!updates) { alert('해석할 데이터가 없습니다.'); return }
              // merge updates into next
              function mergeCat(dst, src) {
                if (!src) return
                dst.dailyUsage = src.dailyUsage?.length? src.dailyUsage : dst.dailyUsage
                dst.dailyAmount = src.dailyAmount?.length? src.dailyAmount : dst.dailyAmount
                dst.monthlyUsage = src.monthlyUsage?.length? src.monthlyUsage : dst.monthlyUsage
                dst.monthlyAmount = src.monthlyAmount?.length? src.monthlyAmount : dst.monthlyAmount
              }
              if (updates.usage) {
                mergeCat(next.usage.elec, updates.usage.elec)
                mergeCat(next.usage.water, updates.usage.water)
                mergeCat(next.usage.lpg, updates.usage.lpg)
                mergeCat(next.usage.ln2, updates.usage.ln2)
                if (updates.usage.transformers) {
                  for (const [k,v] of Object.entries(updates.usage.transformers)) {
                    if (!next.usage.transformers[k]) next.usage.transformers[k] = { dailyUsage:[], dailyAmount:[], monthlyUsage:Array(12).fill(0), monthlyAmount:Array(12).fill(0) }
                    mergeCat(next.usage.transformers[k], v)
                  }
                }
              }
              saveStore(next); onApplied?.(); alert('자동 인식으로 데이터를 반영했습니다.');
            }}>자동 인식 적용</button>
            <div className="muted">헤더 예시: <code>전기 사용량</code>, <code>전기 금액</code>, <code>수도 월별 사용량</code>, <code>TR#3 일일 금액</code> 등. 날짜 열이 있으면 행 수에 따라 일/월 자동판단.</div>
          </div>
      </div>

    <div className="grid">
      <div className="card" style={{gridColumn:'span 12'}}>
        <h3 style={{marginTop:0}}>운영상 메모</h3>
        <div className="muted" style={{marginBottom:6}}>예: 폭염/한파, 설비 점검, 휴무 등 — AI 요약에 참고로 반영됩니다.</div>
        <textarea className="input" rows={3} value={note} onChange={e=>setNote(e.target.value)} placeholder="예: 폭염으로 냉방 부하 증가 예상" />
        <div style={{marginTop:8}}><button className="btn" onClick={saveNote}>메모 저장</button></div>
      </div>

      </div>
        <div style={{gridColumn:'span 12'}}><div className="muted">입력은 CSV 또는 JSON 배열을 허용합니다. 예) <code>100,120,98</code> 또는 <code>[100,120,98]</code></div></div>
      <div style={{gridColumn:'span 12'}}><CatEditor title="전기" unit="kWh" cat={store.usage.elec} onChange={(d)=>setCat('elec', d)} /></div>
      <div style={{gridColumn:'span 12'}}><CatEditor title="수도" unit="m³"   cat={store.usage.water} onChange={(d)=>setCat('water', d)} /></div>
      <div style={{gridColumn:'span 12'}}><CatEditor title="가스 - LPG" unit="kg" cat={store.usage.lpg} onChange={(d)=>setCat('lpg', d)} /></div>
      <div style={{gridColumn:'span 12'}}><CatEditor title="가스 - LN2" unit="kg" cat={store.usage.ln2} onChange={(d)=>setCat('ln2', d)} /></div>

      <div className="card" style={{gridColumn:'span 12'}}>
        <h3 style={{marginTop:0}}>변압기별 (TR#1, TR#2, TR#3, TR#3-1, TR#4, TR#5)</h3>
        <div style={{display:'grid', gap:12}}>
          {Object.keys(store.usage.transformers).map(name => (
            <CatEditor key={name} title={name} unit="kWh" cat={store.usage.transformers[name]} onChange={(d)=>setTr(name, d)} />
          ))}
        </div>
      </div>

      <div style={{display:'flex', gap:8, gridColumn:'span 12'}}>
        <button className="btn" onClick={saveAll}>모든 입력 저장/적용</button>
        <button className="btn ghost" onClick={wipe}>모든 입력 초기화</button>
      </div>
    </div>
  )
}
