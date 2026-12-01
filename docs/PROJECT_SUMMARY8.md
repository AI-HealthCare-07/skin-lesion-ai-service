# MediGuide AI 개발 및 트러블슈팅 요약 (8차)

- **작성일자**: 2026-12-01
- **프로젝트**: 진료 기록 기반 복약 안내 및 생활 습관 개선 가이드 자동 생성 시스템 (MediGuide AI)
- **실행 환경**: Docker Compose (`docker-compose.fullstack.yml`), FastAPI (`https://localhost:8000`), React/Vite (`https://localhost:5173`)

---

## 1. 목적
- 로컬 HTTPS 보안 환경(`https://localhost:5173` ↔ `https://localhost:8000`) 전환 이후 발생한 Mixed Content, CORS, 컨테이너 환경변수 잔존 문제를 해결한다.
- Grad-CAM 히트맵 오버레이 시각화 및 회원가입 필드 정합성을 복구하고, 핵심 기능 전반에 대한 E2E(End-to-End) 동작을 검증한다.

---

## 2. 핵심 내용
- **보안 통신(HTTPS) 및 CORS 정책 통합**: 프론트엔드와 백엔드 간 프로토콜 불일치(`http` vs `https`)로 인한 API 통신 실패(`Failed to fetch`, `ERR_EMPTY_RESPONSE`)를 해소하고, 복약 알림 토글용 `PATCH` 메서드를 CORS 허용 목록에 반영함.
- **프론트엔드 API 엔드포인트 일원화**: `App.jsx`와 `ReportChatBox.jsx`에 남아 있던 `http://127.0.0.1:8000` 및 컨테이너 내부 `VITE_API_BASE_URL` 캐시를 `https://localhost:8000`으로 강제 치환하고 `frontend` 컨테이너를 재생성함.
- **Grad-CAM 히트맵 및 계정 데이터 정합성 복구**: 백엔드 응답 필드(`gradcam_image_url`, `name`)와 프론트엔드 바인딩(`gradcam_overlay_base64`, `full_name`) 간 불일치를 수정해 열화상 히트맵 오버레이와 회원가입·로그인 흐름을 정상화함.
- **핵심 기능 E2E 검증 완료**: 실제 병변 사진 업로드 및 비동기 AI 분석, Grad-CAM 투명도 슬라이더, 처방전 OCR 자동입력, 중복 스테로이드 DUR 경고 및 FTU 도포량 가이드, 리포트 연동 AI 복약·생활 Q&A 챗봇, 회원가입·로그인 및 `내 진단 히스토리` 과거 리포트 복원을 순차 검증함.

---

## 3. 변경 및 추가 사항
- **`[수정]` `backend/main.py`**
  - CORS 미들웨어 허용 오리진에 `https://localhost:5173`을 반영하고 `PATCH` 메서드를 허용하도록 정비함.
- **`[수정]` `frontend/src/ReportChatBox.jsx`**
  - `/api/v1/chat` 요청 시 사용되던 `http://127.0.0.1:8000` 주소를 `https://localhost:8000` 기준으로 통일함.
- **`[수정]` `frontend/src/App.jsx`**
  - `resolveImageUrl` 유틸리티 함수를 `[추가]`하여 백엔드 상대 경로(`uploads/...`)를 `${API_BASE}`(`https://localhost:8000`)와 결합하도록 수정함.
  - `gradcam-frame` 오버레이 `<img>`가 `report.screening.gradcam_image_url`을 우선 참조하도록 `[수정]`해 히트맵 투명도 조절 슬라이더(0~100%)가 실시간 반영되게 복구함.
  - 회원가입 요청 페이로드(`/api/v1/auth/register`) 및 상단 헤더·인쇄 영역 사용자 표기 필드를 백엔드 스키마에 맞춰 `full_name`에서 `name`으로 `[수정]`함.
- **`[수정]` `frontend/index.html`**
  - 브라우저 콘솔의 `favicon.ico` 404 오류를 제거하기 위해 인라인 아이콘 설정을 정리함.

---

## 4. 영향 범위
- **프론트엔드 (`frontend`)**: AI 스크리닝 비동기 폴링, Grad-CAM 오버레이 렌더링, 복약·생활 Q&A 챗봇, 처방전 OCR, 복약 알림 스케줄러, 회원가입·로그인 및 과거 진단 이력 복원 UI 전반.
- **백엔드 (`backend`)**: HTTPS 환경에서의 CORS 프리플라이트 처리 및 인증·리포트·채팅 엔드포인트 연동.
- **인프라 (`Docker`)**: `frontend` 컨테이너 환경변수 갱신(`docker compose -f docker-compose.fullstack.yml up -d --force-recreate frontend`).

---

## 5. 미결 및 확인 필요 사항
- **가족 공유 링크 보호자 요약 화면**: `/api/v1/share/{task_id}`로 발급된 `https://localhost:5173/?share=...` 링크의 브라우저 렌더링 최종 점검 (`확인 필요`).
- **보안 파일 Git 제외 확인**: 로컬 자체 서명 인증서(`certs/localhost.pem`, `certs/localhost-key.pem`)가 `.gitignore`에 포함되어 원격 저장소에 업로드되지 않도록 사전 점검 (`확인 필요`).
- **홈페이지 UI/UX 및 기능 고도화**: 메인 화면 및 서비스 전반의 개선 방향 논의 예정 (`미기재`).