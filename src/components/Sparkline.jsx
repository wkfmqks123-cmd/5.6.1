import React, { useMemo } from 'react'
export default function Sparkline({ values = [] }) {
  const d = useMemo(()=>{
    if(!values.length) return '';
    const w=240,h=44,p=2;
    const min=Math.min(...values), max=Math.max(...values), R=Math.max(1e-9,max-min);
    const pts=values.map((v,i)=>[p+(i/(values.length-1))*(w-p*2), h-p-((v-min)/R)*(h-p*2)]);
    return 'M '+pts.map(p=>p.join(',')).join(' L ');
  },[values]);
  return <svg className="sparkline" viewBox="0 0 240 44" preserveAspectRatio="none"><path d={d} fill="none" stroke="#6ea8fe" strokeWidth="2" vectorEffect="non-scaling-stroke"/></svg>
}
