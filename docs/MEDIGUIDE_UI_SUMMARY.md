# 🩺 MediGuide AI — 프론트엔드 UI/UX 리뉴얼 및 배포·모바일 구축 정리

> **작업 일자:** 2026-12-21\
> **주요 목표:** MediGuide AI 전 화면의 디자인 언어를 **Medical Teal (`#0f766e` · `#f0fdfa` · `#5eead4`)** 테마로 통일하고, 모바일 환경 호환성 및 사용자 인터랙션 완성도 향상

---

## 1. 오늘 완료한 프론트엔드 리뉴얼 내역

### 🎨 전역 디자인 시스템 (`App.css`)

* **서체 및 배경 통일:** `Pretendard` 웹폰트 적용, 은은한 민트-슬레이트 배경 그라데이션, 커스텀 틸 스크롤바 및 텍스트 드래그(`::selection`) 색상 통일
* **중복 토큰 정리 및 애니메이션 추가:** 중복 선언된 `:root` 변수와 `.toast-banner` 통합, 탭·리포트 구역 전환 시 부드러운 `mgFadeSlideUp` 모션 적용 (`@media print`에서는 자동 비활성화)

### 🧩 핵심 컴포넌트별 리뉴얼 및 기능 보완

1. **상단 내비게이션 · 문진 · 리포트 통합 (`App.jsx`)**
   * 헤더 로고, 3개 메인 탭(`AI 스크리닝 · 가이드`, `의약품 성분 사전`, `내 진단 히스토리`), 우측 유틸리티 버튼 높이(`34px`) 및 틸 포커스 링 통일
   * `EmergencyTriageBanner`에 `symptoms`, `userMemo`, `painScore` Props 정상 연결 복구
   * 로그인/회원가입 모달, 비로그인 히스토리 잠금 카드, 결과 리포트 3구역(`1. AI 병변 분석` · `2. 연고 정량/복약법` · `3. 생활 관리/진료 질문`) 세로 포인트 바 및 버튼 호버 적용
2. **외부 약국 링크 모바일 호환 분기 (`App.jsx`, `AppFooter.jsx`)**
   * PC 고정 폭 사이트(`pharm114.or.kr`)가 모바일에서 세로로 깨지는 문제를 해결하기 위해 디바이스·뷰포트 기준 네이티브 분기 적용
   * **PC 접속:** 대한약사회 휴일지킴이약국(`https://www.pharm114.or.kr/`) 연결
   * **모바일 접속:** 보건복지부 응급의료포털 반응형 페이지(`https://www.e-gen.or.kr/`) 연결
3. **27종 의약품 성분 백과사전 (`DrugReferencePanel.jsx`)**
   * 검색창 포커스 링, 분류 필터 칩, `얼굴·민감부위 가능만 보기` 토글, `문진 선택됨` 카드 하이라이트 및 외부 링크(`.mg-drug-ext-link`) 호버 복구
   * 검색 결과 0건 시 `↺ 검색·필터 초기화` 버튼 추가
4. **내 진단 히스토리 대시보드 (`HistoryDashboard.jsx`)**
   * 상단 통계 카드, 최근 6건 자각 증상(가려움·통증) 추이 차트, `Before → After` 2건 경과 비교 박스를 Medical Teal 톤으로 통일
5. **맞춤형 복약 · 임상 가이드 (`MedicationGuideCard.jsx`, `ClinicalGuideCard.jsx`)**
   * FTU 정량 안내 박스, 질환 참고 약물 안전 필터링 경고, 2x2 일상 관리 수칙, 진료 질문 복사 및 `💬 AI에게 바로 묻기` 직통 버튼 스타일 통일
   * PDF 인쇄 시 개별 약품 카드가 페이지 중간에 잘리지 않도록 `break-inside: avoid` 보강
6. **응급 트리아제 경보 배너 (`EmergencyTriageBanner.jsx`)**
   * 맥동(Pulse) 경보 인디케이터, 감지된 레드플래그 카드 리스트, `📋 위험 징후 복사` · `🏥 가까운 피부과` · `🚑 가까운 응급실 찾기` 액션 바, 즉시 대처 3단계 안내 카드 추가
7. **복약 · 도포 알림 스케줄러 (`MedicationSchedulerCard.jsx`)**
   * 퀵 프리셋 3종 선택 강조, 약품명 `✏️ 직접 입력` / `📋 목록 선택` 전환 기능, 브라우저 알림 권한 상태 배지 및 권한 요청 버튼 추가
8. **AI 복약 · 피부 상담 챗봇 & 푸터 (`ReportChatBox.jsx`, `AppFooter.jsx`)**
   * 챗봇 입력창 틸 포커스 링, 급성 외상 연동 경고 말풍선 강조, `!res.ok` 서버 오류 예외 처리 보강
   * 푸터에 의료 면책 박스, 4종 핵심 엔진 배지, `응급 119 · 보건복지상담 129 · 부작용 신고 1644-6223` 상담 바 및 `↑ 맨 위로` 버튼 추가

---

## 2. Git 저장소 커밋 가이드

터미널에서 아래 명령어로 변경된 프론트엔드 파일과 정리 문서를 스테이징하고 커밋해 두세요.

```bash
git status
git add frontend/src/ MEDIGUIDE_UI_SUMMARY.md
git commit -m "feat(ui): Medical Teal 테마 전 구역 UI/UX 리뉴얼 및 모바일 약국 링크 분기 적용"
git push origin main
```

---

## 3. 향후 서버 배포 및 모바일 완전 구축 로드맵

### Phase 1. 클라우드 서버 배포 및 HTTPS 연결

* **운영 빌드 및 컨테이너 기동:** AWS EC2 등 클라우드 서버 환경에서 `docker-compose.fullstack.yml` 기반으로 프론트엔드(Nginx 정적 빌드), FastAPI 백엔드, AI 추론 워커, PostgreSQL/Redis 일괄 배포
* **HTTPS 도메인 적용:** 모바일 브라우저의 카메라 접근, 클립보드 복사, 웹 푸시(Service Worker) 권한 확보를 위해 SSL/TLS 인증서(Let's Encrypt 등) 연결

### Phase 2. 모바일 백그라운드 복약 알림 완전 구축 (PWA + Web Push)

1. **PWA 설정 (`manifest.json` & `sw.js`):** 모바일 홈 화면 추가 지원 및 백그라운드 푸시 수신용 서비스 워커 등록
2. **백엔드 Web Push 연동:** FastAPI 스케줄러(`APScheduler` 등)에서 설정된 복약 시각(`alarm_time`)마다 VAPID 키 기반 웹 푸시(`pywebpush`) 발송 구현
3. **보조 수단 (`.ics` 캘린더 내보내기):** iOS 사파리 미설치 사용자까지 커버하기 위한 일일 반복 캘린더 일정(`.ics`) 다운로드 버튼 병행 지원