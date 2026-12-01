# MediGuide AI 개발 및 개선 요약 (9차)

- **작성일**: 2026-12-01
- **대상 서비스**: MediGuide AI (AI 기반 피부 질환 스크리닝 및 맞춤형 복약 안내 웹서비스)

## 1. 목적
- 모바일(스마트폰) 환경에서의 다중 기기 접속 및 백엔드 API 실연동 구현
- 모바일 터치 조작 시 즉각적인 시각 피드백(토스트 알림 및 자동 스크롤) 제공
- 증상 분석 전 초기 화면에서도 AI 복약·생활 Q&A 챗봇을 상시 이용할 수 있도록 개선
- 홈 화면 좌우 컬럼 레이아웃 균형 및 체험 케이스 데이터 정합성 보완

## 2. 핵심 내용
- **다중 기기 동적 API 연결**: 프론트엔드 `API_BASE` 주소를 `window.location.hostname` 기반으로 동적 매핑하고, 백엔드 CORS 정책에 로컬 네트워크 대역(`192.168.x.x:5173`)을 허용하여 PC와 동일 Wi-Fi 내 스마트폰에서 전체 AI 분석 파이프라인 및 챗봇 정상 작동 검증 완료
- **모바일 터치 UX 강화**: 버튼 터치 축소 피드백(`:active`), 하단 플로팅 토스트 알림(`.toast-banner`), 예시 체험 선택 시 상단 입력 폼 자동 스크롤 적용
- **AI 챗봇 상시 활성화**: 플로팅 챗봇 위젯을 분석 결과 조건문(`report &&`) 외부로 분리하고, 분석 전(`report === null`) 일반 복약 상담 모드와 분석 후 리포트 연동 모드 자동 전환 구현

## 3. 변경 및 추가 사항

### 프론트엔드 (`frontend/src/`)
- `[이동]` **`MainWelcomePanel.jsx` → `App.jsx`**: `안심하고 이용하세요 · 안전 원칙` 신뢰 배너 카드를 우측 웰컴 패널에서 좌측 열 최하단(`복약 · 도포 알림 스케줄러` 아래)으로 이동하여 좌우 컬럼 높이 균형 조정
- `[수정]` **`MainWelcomePanel.jsx`**: `1초 빠른 체험` 클릭 시 `sc.title`을 함께 전달하도록 수정하고, `emergency_flag` 케이스의 알레르기 값을 한글 체크박스 라벨(`"항생제(페니실린·마크로라이드) 알레르기"`)과 일치시킴
- `[수정]` **`App.jsx` · `ReportChatBox.jsx`**: `API_BASE`를 `https://${window.location.hostname}:8000` 형태로 동적 연결하여 모바일 기기에서의 백엔드 통신 지원
- `[추가]` **`App.css` · `App.jsx`**: 버튼 `:active:not(:disabled)` 터치 반응, `.toast-banner` 플로팅 알림 스타일, `toastMsg` 상태 및 `triggerToast` 헬퍼(2.6초 자동 해제), 예시 선택 시 상단 자동 스크롤(`window.scrollTo`) 추가
- `[수정]` **`App.jsx` · `ReportChatBox.jsx`**: 우측 하단 플로팅 챗봇(`<aside className="no-print floating-chat-dock">`)을 조건부 렌더링 바깥으로 이동해 상시 노출하고, `report`가 `null`일 때 발생하던 `screening` 참조 오류 방지 및 일반 상담 추천 질문(`GENERAL_QUICK_QUESTIONS`) 분기 추가

### 백엔드 및 로컬 네트워크 (`backend/main.py` · Windows 환경)
- `[수정]` **`backend/main.py`**: `CORSMiddleware`에 `allow_origin_regex=r"https://(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+):5173"` 추가 및 `backend` 컨테이너 재시작
- `[추가]` **로컬 방화벽 및 인증서 확인**: Windows 인바운드 방화벽 규칙(`MediGuide_Local_Dev`, TCP `5173,8000`) 및 모바일 HTTPS 접속(`https://192.168.219.100:5173`, `https://192.168.219.100:8000/docs`) 동작 검증

## 4. 영향 범위
- **프론트엔드 UI/UX**: `frontend/src/App.jsx`, `frontend/src/App.css`, `frontend/src/MainWelcomePanel.jsx`, `frontend/src/ReportChatBox.jsx`
- **백엔드 API / CORS**: `backend/main.py` (`POST /api/v1/chat` 및 전체 분석 API의 로컬 네트워크 HTTPS 요청 허용)

## 5. 미결 및 확인 필요 사항
- **확인 필요**: 생성된 가족 공유 링크(`shareLinkInfo`)의 보호자 요약 화면 새 탭 열람 정상 동작 여부
- **확인 필요**: 모바일 세로 화면에서 하단 토스트 알림(`.toast-banner`)과 우측 하단 플로팅 챗봇 버튼(`.floating-chat-dock`) 간 위치 겹침 및 모바일 세로 스크롤 간격 추가 최적화 여부