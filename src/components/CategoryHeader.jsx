import React, { useEffect, useState } from 'react'
import { fetchWeatherSafe } from '../utils/weather.js'
export default function CategoryHeader({ title, note }) {
  const [wx, setWx] = useState({ temp: null, feels: null, rh: null, rain: null, ok: true })
  useEffect(()=>{ fetchWeatherSafe().then(setWx) }, [])
  return (
    <div className="card">
      <div className="section-title" style={{display:'flex', flexWrap:'wrap', gap:'4px', alignItems:'center'}}>
        <h3 style={{margin:0,fontSize:16}}>{title}</h3>
        <span className="muted">경기도 안성시 일죽면</span>
        {wx.ok ? (
          <span className="muted">
            | {wx.temp ?? '…'}°C / 체감 {wx.appTemp ?? '…'}°C · 습도 {wx.rh ?? '…'}% · 강수 {wx.prec ?? '…'}mm
          </span>
        ) : (
          <span className="muted">| 날씨 불러오기 실패</span>
        )}
      </div>
      {note ? <div className="muted">메모: {note}</div> : null}
    </div>
  )
}
