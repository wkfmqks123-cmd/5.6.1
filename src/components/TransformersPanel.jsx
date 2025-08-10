import React from 'react'
import UtilityPanel from './UtilityPanel.jsx'
export default function TransformersPanel({ dataMap, note }) {
  return (
    <div style={{display:'grid', gap:14}}>
      {Object.entries(dataMap).map(([name, d]) => (
        <div key={name} className="card" style={{padding:0}}>
          <div style={{padding:'12px 14px', borderBottom:'1px solid rgba(255,255,255,.06)'}}><b>{name}</b></div>
          <div style={{padding:'12px 14px'}}>
            <UtilityPanel unit="kWh"
              dailyUsage={d.dailyUsage} monthlyUsage={d.monthlyUsage}
              dailyAmount={d.dailyAmount} monthlyAmount={d.monthlyAmount}
              note={note}
            />
          </div>
        </div>
      ))}
    </div>
  )
}
