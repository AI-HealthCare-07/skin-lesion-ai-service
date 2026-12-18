# 🩺 MediGuide AI

> **설명 가능한(XAI) 피부 병변 스크리닝 및 식약처 DUR 기반 맞춤형 복약·생활 가이드 플랫폼**

![Python](https://img.shields.io/badge/Python-3.11-3776AB?style=flat-square&logo=python&logoColor=white) ![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?style=flat-square&logo=fastapi&logoColor=white) ![PyTorch](https://img.shields.io/badge/PyTorch-ResNet50_XAI-EE4C2C?style=flat-square&logo=pytorch&logoColor=white) ![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black) ![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white) ![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white) ![Docker](https://img.shields.io/badge/Docker_Compose-Fullstack-2496ED?style=flat-square&logo=docker&logoColor=white) ![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white) ![Redis](https://img.shields.io/badge/Redis-EDA_Queue-DC382D?style=flat-square&logo=redis&logoColor=white) ![Qdrant](https://img.shields.io/badge/Qdrant-Vector_RAG-FF4B4B?style=flat-square)

[문서 폴더](./docs/) · [UI 리뉴얼 로그](./docs/2026-12-18_ui-polish-log.md) · [프론트엔드](./frontend/) · [백엔드](./backend/)

> ⚠️ **의료 면책 안내:** 본 시스템의 AI 분석 및 복약 가이드는 환자의 이해와 의료진 상담을 돕기 위한 임상 의사결정 보조(CDSS) 참고 자료이며, 의사의 전문적인 의학적 진단이나 처방을 대체할 수 없습니다.

## 📌 프로젝트 개요

**MediGuide AI**는 피부 병변 이미지와 환자 문진 데이터(발생 부위, 가려움·통증 지수, 처방·보유 의약품, 기저질환·알레르기)를 결합하여 1차 피부 질환 스크리닝(Grad-CAM 시각화)과 **식약처 의약품안전나라(e약은요)·심평원 DUR 기준 맞춤형 복약 가이드**를 제공하는 풀스택 AI 헬스케어 웹 서비스입니다.

* **비동기 이벤트 기반(EDA) 추론 분리**: API 서버와 무거운 딥러닝·RAG 워커를 Redis 태스크 큐로 분리하여 병목 없이 실시간 진행률(`0% → 100%`)을 추적합니다.
* **환자 중심 안전 설계(CDSS)**: 안면부(`FACE`) 초강력 스테로이드 금기 경고, 동일 효능군(외용 스테로이드) 중복 도포 주의 알림, 부위별 FTU(Finger-Tip Unit) 정량 도포 가이드를 자동 산출합니다.
* **Clean Medical Teal UI & 진료 연계**: 딥네이비·블루·메디컬 틸·민트 톤으로 전 화면을 통일했으며, 의료진 제출용 PDF 인쇄 레이아웃, 보호자용 큰 글씨·음성(TTS) 공유 링크, 처방전 OCR 자동 입력, 원클릭 프리셋·드롭다운 복약 스케줄러, 우측 상단 플로팅 알림 및 모바일·PC 실시간 HTTPS 연동과 상시 AI 복약 상담 챗봇을 지원합니다.

## 💡 왜 만들었나

* 피부 병변은 육안만으로 습진·감염·화상 구분이 어렵고, 스테로이드 등급이나 부위(얼굴·접히는 부위)를 잘못 선택하면 증상이 악화될 수 있음
* 문진 증상·통증/가려움 점수·보유 약물 정보를 함께 반영해 **오인 도포 경고**, **FTU 도포량**, **진료용 질문 리스트**를 한 번에 제공하기 위해 기획함

## 🏗️ 시스템 아키텍처 (Event-Driven Architecture)

```text
[React + Vite Frontend (:5173, HTTPS)]  <-- PC · 모바일 다중 기기 지원
       │  REST API / FormData / Polling
       ▼
[FastAPI Backend (:8000, HTTPS)] ──▶ [MySQL 8.0] (환자 문진 · 진단 이력 · 복약 스케줄 · 공유 토큰)
       │
       │  Task Push (task_id)
       ▼
[Redis 7 Task Queue]
       │
       ▼
[Python AI Inference Worker]
  ├── 1. PyTorch ResNet50 피부 병변 분류 + Grad-CAM 히트맵 오버레이 생성
  ├── 2. Qdrant Vector DB 의학·의약품 지식 검색 (RAG)
  └── 3. 식약처 e약은요 · 심평원 DUR 금기·중복 검증 & FTU 정량 계산
```

## ✨ 핵심 기능 상세

| 구분 | 주요 기능 | 구현 내용 |
| :--- | :--- | :--- |
| **다중 문진 & OCR** | 환자 문진 및 처방전 자동 입력 | 발생 부위(`FACE`, `NECK`, `TRUNK` 등), 자각 증상(가려움/통증 `0~10`), 보유 의약품 및 처방전 OCR 자동 인식 |
| **XAI 병변 스크리닝** | 딥러닝 분류 & Grad-CAM 시각화 | Top-1 예측 질환·신뢰도, Top-3 후보 질환 확률 분포 막대, 병변 주목 부위 Grad-CAM 히트맵 투명도 비교 슬라이더 |
| **맞춤형 복약 & DUR** | 식약처·심평원 기반 안전 가이드 | 부위별 권장 도포량(FTU / g 환산), 약품별 1\~7등급 스테로이드 강도 배지, 중복 효능군·알레르기 교차 경고 |
| **의약품 성분 사전** | 외용제·항히스타민 비교 | 성분·스테로이드 등급·안면부 주의 여부 필터링 및 빠른 연동 |
| **경과 히스토리** | 리포트 보관함 & 비교 | 완료 리포트 필터/검색, 자각 증상 추이 차트, 2건 경과 비교 및 재분석 |
| **상시 AI 복약 Q&A** | 리포트 연동 · 일반 복약 챗봇 | 분석 전 일반 피부·복약 상담 및 분석 후 진단 결과·DUR 데이터를 컨텍스트로 결합한 실시간 RAG Q&A |
| **진료 준비 & 공유** | PDF 출력 · 가족 공유 · 알림 | 진료용 A4 PDF 인쇄 최적화, 보호자용 큰 글씨·음성(TTS) 공유 링크 발급, 프리셋·드롭다운 스케줄러 및 플로팅 알림 |

## 📱 화면 미리보기

> 이미지 저장 경로: `docs/screenshots/` (레포지토리 루트 기준 `./docs/screenshots/...` 상대 경로 사용, 앱 내부 히어로용 `frontend/public/hero-mediguide.png`와 분리) 모바일 실기기 테스트는 `192.168.219.100` 환경에서 확인했습니다. (최종 배포 포트/HTTPS 최종 구성은 확인 필요)

| 파일명 (`docs/screenshots/`) | 구분 | 부가설명 |
| :--- | :--- | :--- |
| `desktop-home.png` | 데스크톱 메인 | 좌측 문진·약물 입력 패널과 우측 Clean Medical Teal 히어로 배너, 1초 빠른 체험, 보습 골든타임 가이드가 결합된 웹 기본 화면 |
| `mobile-header-intake.png` | 모바일 상단·문진 | 모바일 접속 시 상단 탭 전환, 로그인/알림/큰 글씨 액션, 부위·발병 시기·증상 입력 폼 구성 |
| `mobile-hero-overview.png` | 모바일 히어로 | 딥네이비·틸 그라데이션 배너, `병변 사진 바로 올리기` CTA, 3단계 핵심 요약 카드 |
| `mobile-quick-demo.png` | 모바일 빠른 체험 | DUR 금기·응급 징후·스테로이드 중복 시나리오 카드와 주제별 복약 핵심 가이드 |
| `mobile-drug-cabinet.png` | 모바일 성분 사전 | 27종 외용제·항히스타민 분류 필터, 안면부 주의/가능 뱃지, `+ 담기` 연동 카드 |
| `mobile-safety-faq.png` | 모바일 안전·FAQ | 119/129 응급 안내, 3대 안전 원칙(식약처·DUR·개인정보·PDF), FAQ 아코디언 |

| 데스크톱 메인 |
| :---: |
| ![데스크톱 메인](./docs/screenshots/desktop-home.png) |

| 모바일 문진·헤더 | 모바일 히어로 | 모바일 빠른 체험 | 모바일 성분 사전 | 모바일 안전·FAQ |
| :---: | :---: | :---: | :---: | :---: |
| ![모바일 문진·헤더](./docs/screenshots/mobile-header-intake.jpg) | ![모바일 히어로](./docs/screenshots/mobile-hero-overview.jpg) | ![모바일 빠른 체험](./docs/screenshots/mobile-quick-demo.jpg) | ![모바일 성분 사전](./docs/screenshots/mobile-drug-cabinet.jpg) | ![모바일 안전·FAQ](./docs/screenshots/mobile-safety-faq.jpg) |


## 🧱 기술 구조

* **프론트엔드:** React, Vite, CSS-in-JS / `App.css` (`@media print` 대응, Clean Medical Teal 디자인 시스템)
* **백엔드:** FastAPI, SQLAlchemy, Alembic
* **비동기·데이터:** Redis(큐/Pub-Sub), AI Worker, MySQL 8.0, Qdrant Vector DB
* **협업·문서:** GitHub (`JangJiseong1`), `docs/` 마크다운 기술 문서

## 📂 디렉터리 구조

```text
AI-based-web-service-project/
├── backend/                     # FastAPI 백엔드 애플리케이션 (API 라우터, JWT 인증, DB 모델, DUR 로직)
├── ai_worker/                   # Redis 비동기 AI 추론 워커 (ResNet50, Grad-CAM, Qdrant RAG 파이프라인)
├── frontend/                    # React + Vite 프론트엔드 SPA
│   ├── public/
│   │   └── hero-mediguide.png   # 메인 히어로 배너용 3D 일러스트
│   └── src/
│       ├── App.jsx              # 메인 대시보드, 2단 문진/XAI 리포트, 플로팅 알림 및 Q&A 도크
│       ├── MainWelcomePanel.jsx # 서비스 이용 가이드, 1초 빠른 체험 케이스, 5대 질환·스킨 루틴 탭
│       ├── DrugReferencePanel.jsx # 의약품 성분 사전 및 안전 필터링
│       ├── HistoryDashboard.jsx # 진단 히스토리, 증상 추이 차트 및 2건 경과 비교
│       ├── MedicationGuideCard.jsx # FTU 도포량 및 맞춤형 복약 가이드 (2구역)
│       ├── ClinicalGuideCard.jsx # 생활 관리 수칙, 진료 질문 체크리스트 및 출처 (3구역)
│       ├── MedicationSchedulerCard.jsx # 프리셋·드롭다운 기반 복약·도포 알림 스케줄러
│       ├── ReportChatBox.jsx    # 분석 전·후 문맥 전환형 AI 복약·생활 Q&A 상담 컴포넌트
│       ├── AppFooter.jsx        # 하단 브랜드 및 의료 면책 푸터
│       ├── PersonalDurBanner.jsx# 개인 알레르기·기저질환·부위별 DUR 경고 배너
│       ├── EmergencyTriageBanner.jsx # 응급 레드플래그 트리아제 경고 배너
│       └── alertHelper.js       # 브라우저 푸시 알림, 요약 파싱 및 Web Speech API TTS 유틸
├── scripts/                     # 모델 학습(train_derm_model.py) 및 Qdrant 벡터 적재(ingest_rag_data.py)
├── docs/                        # 설계 명세서, UI 리뉴얼 로그 및 화면 캡처
│   ├── 2026-12-18_ui-polish-log.md
│   └── screenshots/
├── docker-compose.fullstack.yml # MySQL, Redis, Qdrant, Backend, Worker, Frontend 통합 오케스트레이션
├── Dockerfile.backend           # 백엔드 및 AI 워커 공용 Python 환경 이미지
├── .env.example                 # 환경변수 설정 템플릿 (실제 비밀키 제외)
└── start_all.ps1                # Windows 환경 원클릭 실행 스크립트
```

## 🚀 로컬 실행 방법

1. **환경변수 파일 준비**

   ```powershell
   Copy-Item .env.example .env
   ```

   생성된 `.env` 파일에 데이터베이스 비밀번호 및 LLM API 키를 입력합니다.

2. **로컬 HTTPS 인증서 발급 (`certs/` 폴더)**

   ```powershell
   mkcert -cert-file certs/localhost.pem -key-file certs/localhost-key.pem localhost 127.0.0.1 ::1
   ```

3. **Docker Compose 전체 서비스 실행**

   ```powershell
   docker compose -f docker-compose.fullstack.yml up -d --build
   ```

   * 프론트엔드 접속: `https://localhost:5173`
   * 백엔드 API 문서(Swagger): `https://localhost:8000/docs`

## 📋 미결 및 확인 필요 사항

* 모바일 화면 우측 하단 `AI 복약 · 피부 상담` 플로팅 버튼의 본문 카드 겹침 오프셋은 다음 주 UI QA에서 재확인 필요
* 분석 리포트 3용지 PDF 인쇄 시 페이지 경계 잘림(`안전 우선 필터링`, Top-3 차트 꼬리) 및 `break-inside: avoid` 규칙은 다음 주 QA에서 보완 예정
* `docs/screenshots/` 폴더에 위 6개 캡처 파일 실제 저장 후 GitHub 상대 경로 링크 확인 필요