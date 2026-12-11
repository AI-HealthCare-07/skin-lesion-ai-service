# MediGuide AI — 작업 요약 (2026-12-11)

## 1. 주요 목표
- 실서비스 배포 수준의 보안·UX 마감 및 진료용 PDF 인쇄 레이아웃 최종 최적화

## 2. 세부 수정 내역

### ① 비로그인 히스토리 접근 차단 및 보안 격리 (`frontend/src/App.jsx`)
- 비로그인 상태에서 `내 진단 히스토리` 탭 진입 시 `fetchHistory` 호출 차단 및 상태 초기화
- 비로그인 사용자에게 개인 건강정보 보호 안내 및 로그인 유도 잠금 카드(🔒) 표시

### ② 히스토리 KST 시간 변환 및 부위 필터 정리 (`frontend/src/HistoryDashboard.jsx`)
- 서버 UTC 타임스탬프를 한국 시간(KST, UTC+9)으로 변환하는 `parseUtcTimestamp`, `formatKstDateTime` 헬퍼 추가
- 최근 증상 추이 그래프, 2건 경과 비교 박스, 히스토리 목록 카드 전체에 KST 포맷 적용
- `BODY_PART_LABELS` 기준 6개 부위 필터 고정 및 중복 출력되던 `팔·손` 필터 버튼 라벨 기준 중복 제거

### ③ 메인 웰컴 패널 UI/UX 정리 (`frontend/src/MainWelcomePanel.jsx`)
- `SKIN_HEALTH_TOPICS` 내 오타 수정 (`터뜨뜨리거나` → `터뜨리거나`)
- `WORKFLOW_STEPS` 3단계 문구 통일 (`음성 알림` → `복약 알림`)
- `5대 질환 · 응급 기준` 탭 활성화 시 상단 응급 배너 중복 노출 숨김 처리
- 1초 빠른 체험 3번 카드 제목 1줄 정렬 (`팔 습진 + 1·5등급 스테로이드 중복`)

### ④ 실서비스 UX 마감 및 입력 검증 강화 (`frontend/src/App.jsx`)
- 브라우저 기본 `alert()` 10개소를 `triggerToast()` 토스트 알림으로 전면 통일
- 병변 사진·처방전 OCR 업로드 시 확장자(`JPG, PNG, WebP`) 및 용량(최대 10MB) 검증 헬퍼(`validateImageFile`) 추가 및 `accept` 속성·안내 문구 동기화
- 분석 시작 전 민감 건강정보 처리 및 의료 면책 안내 `[필수]` 동의 체크박스 추가
- `handleResetCase` 실행 시 `itchScore`, `painScore`가 0으로 초기화되지 않던 누락 버그 수정

### ⑤ 진료용 PDF / 인쇄 레이아웃 최적화 (`frontend/src/App.jsx`)
- `@media print` A4 세로 기준 여백 및 페이지 분할(`break-inside`, `mg-print-break`) 조정으로 총 3페이지 깔끔하게 정렬
- 출처 카드 반토막 현상 및 섹션 제목만 페이지 끝에 남는 현상 해결
- 인쇄 시 종이에서 클릭 불가한 외부 링크(`target="_blank"`) 자동 숨김 처리
- 1페이지 의료진 열람용 QR 코드 박스 너비(`138px`) 및 `keep-all` 줄바꿈 보완

## 3. 변경 파일 목록
- `frontend/src/App.jsx`
- `frontend/src/HistoryDashboard.jsx`
- `frontend/src/MainWelcomePanel.jsx`
- `PROJECT_SUMMARY14.md`