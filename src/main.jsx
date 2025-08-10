import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './assets/styles.css'

try {
  const root = createRoot(document.getElementById('root'))
  root.render(<div><div style={{position:'fixed',top:8,right:8,opacity:.5,fontSize:12}}>v5.2</div><App/></div>)
} catch (e) {
  const el = document.createElement('div')
  el.style.cssText = 'position:fixed;inset:12px;z-index:99999;background:#2b2f45;color:#fff;padding:16px;border:1px solid #ff5a5f;border-radius:12px;font-family:ui-monospace,monospace;'
  el.innerHTML = '<b>앱 부팅 오류</b><br/>' + String(e)
  document.body.appendChild(el)
  console.error('Boot error:', e)
}
