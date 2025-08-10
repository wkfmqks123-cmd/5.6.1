# Utility Dashboard Stable (Vite + React) — v5

✅ 네트워크 호출 없음, ✅ vercel.json 포함, ✅ SPA 라우팅 안전, ✅ 부팅/런타임 오류 표시
- 카테고리: 요약, 전기, 수도, 가스-LPG, 가스-LN2, 변압기별, 데이터 입력
- 입력: 사용량(일/월), 금액(일/월) — CSV/JSON 붙여넣기, localStorage 저장
- 예상: 이번달/이번년도 사용량·금액 외삽
- 요약: 전월 대비 증감 + 운영 메모 반영한 AI 스타일 문장
- 자동 순환: 무입력 10분 → 1분 간격 화면 전환
- 연도 자동 축적: 해가 바뀌면 월별 데이터가 history로 이월되고 새해 데이터 초기화

## 실행
```bash
npm install
npm run dev
# http://localhost:5173
```

## Vercel
- Install: `npm install`
- Build: `npm run build`
- Output: `dist`
- `vercel.json` 포함으로 정적 자산 우선 서빙 + SPA 폴백
