import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import EmergencyTriageBanner from "./EmergencyTriageBanner";
import PersonalDurBanner from "./PersonalDurBanner";
import ClinicalGuideCard from "./ClinicalGuideCard";
import ReportChatBox from "./ReportChatBox";
import MainWelcomePanel from "./MainWelcomePanel";
import AppFooter from "./AppFooter";
import { parseMedicationSummary } from "./alertHelper";

const RAW_API_BASE = import.meta.env.VITE_API_BASE_URL || "https://localhost:8000";
const API_BASE =
  import.meta.env.VITE_API_BASE_URL && !import.meta.env.VITE_API_BASE_URL.includes("localhost")
    ? import.meta.env.VITE_API_BASE_URL
    : `https://${window.location.hostname}:8000`;
const resolveImageUrl = (rawUrl) => {
  if (!rawUrl) return "";
  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://") || rawUrl.startsWith("blob:")) {
    return rawUrl;
  }
  return `${API_BASE}${rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`}`;
};

const BODY_PART_LABELS = {
  FACE: "얼굴",
  NECK: "목·귀 주변",
  TRUNK: "몸통·등·가슴",
  UPPER_EXTREMITY: "팔·손",
  ARM: "팔·손",
  LOWER_EXTREMITY: "다리·발",
  INTERTRIGINUOUS: "접히는 부위·사타구니",
};

const TRIAGE_LABELS = {
  EMERGENCY_ER: "응급 진료 권장",
  HIGH_URGENT: "우선 진료 권장",
  HIGH: "우선 진료 권장",
  ROUTINE_OUTPATIENT: "일반 외래 권장",
  MEDIUM: "일반 외래 권장",
  SELF_CARE: "보습·경과 관찰",
  LOW: "보습·경과 관찰",
};

const ALLERGY_OPTIONS = [
  "스테로이드 외용제 과민증",
  "항히스타민제 졸음·과민",
  "항생제(페니실린·마크로라이드) 알레르기",
  "진통소염제(NSAIDs) 알레르기",
  "라놀린·보습제 성분 접촉 알레르기",
];

const CONDITION_OPTIONS = [
  { code: "PREGNANT", label: "임신 중 또는 수유부" },
  { code: "INFANT_CHILD", label: "영유아·소아 환자" },
  { code: "DIABETES", label: "당뇨병 (피부 감염·위축 주의)" },
  { code: "HYPERTENSION", label: "고혈압·심혈관 질환" },
  { code: "GLAUCOMA_CATARACT", label: "녹내장·백내장 (안면 스테로이드 주의)" },
];

const QUICK_MED_CHIPS = [
  "더모베이트연고0.05%",
  "리도멕스크림0.15%",
  "에바스텔정10mg",
  "비판텐연고",
];

// 다빈도 피부 증상 원클릭 빠른 추가 칩
const QUICK_SYMPTOM_CHIPS = [
  "가려움",
  "붉어짐(홍반)",
  "각질·건조",
  "물집·수포",
  "진물",
  "따가움·화끈거림",
];

const isCompletedHistoryItem = (item) =>
  Boolean(
    item &&
      item.primary_disease_name &&
      !item.primary_disease_name.includes("대기") &&
      !item.primary_disease_name.includes("진행")
  );

const buildQrImageUrl = (targetUrl) =>
  `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(
    targetUrl
  )}`;

export default function App() {
  // 인증 및 사용자 상태
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authPregnant, setAuthPregnant] = useState(false);

  // 탭 및 과거 이력 상태
  const [activeTab, setActiveTab] = useState("analyze");
  const [historyList, setHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyOnlyCompleted, setHistoryOnlyCompleted] = useState(true);
  const [historyBodyFilter, setHistoryBodyFilter] = useState("ALL");
  const [historySearch, setHistorySearch] = useState("");
  const [historyVisibleCount, setHistoryVisibleCount] = useState(6);
  const [compareIds, setCompareIds] = useState([]);

  // 접근성 큰 글씨 모드 상태
  const [largeText, setLargeText] = useState(false);

  // 1. 문진 및 이미지 입력 상태
  const [bodyPart, setBodyPart] = useState("TRUNK");
  const [symptoms, setSymptoms] = useState("");
  const [itchScore, setItchScore] = useState(0);
  const [painScore, setPainScore] = useState(0);
  const [medications, setMedications] = useState("");
  const [selectedAllergies, setSelectedAllergies] = useState([]);
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [clinicalNote, setClinicalNote] = useState("");
  const [showExtraIntake, setShowExtraIntake] = useState(false);

  // 이미지 업로드 & Grad-CAM 투명도
  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.65);

  // OCR 상태
  const [ocrLoading, setOcrLoading] = useState(false);
  const ocrInputRef = useRef(null);

  // 비동기 태스크 및 결과 리포트 상태
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentTaskId, setCurrentTaskId] = useState(null);
  const [taskStatus, setTaskStatus] = useState(null);
  const [report, setReport] = useState(null);
  const [sampleNotice, setSampleNotice] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [mobileTab, setMobileTab] = useState("form");
  const [reportZone, setReportZone] = useState("screening");

  const triggerToast = (msg) => {
    setToastMsg(msg);
    window.clearTimeout(window.__mediguideToastTimer);
    window.__mediguideToastTimer = window.setTimeout(() => {
      setToastMsg("");
    }, 2600);
  };

  // 가족 공유 링크 & PDF 인쇄 상태
  const [shareLinkInfo, setShareLinkInfo] = useState(null);
  const [sharedCaregiverView, setSharedCaregiverView] = useState(null);
  const [isPreparingPrint, setIsPreparingPrint] = useState(false);
  const [qrLoadFailed, setQrLoadFailed] = useState(false);

  useEffect(() => {
    const shareToken = new URLSearchParams(window.location.search).get("share");
    if (!shareToken) return;
    fetch(`${API_BASE}/api/v1/share/${shareToken}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.detail || "공유 링크 조회 실패");
        setSharedCaregiverView(data);
      })
      .catch((err) => alert(err.message));
  }, []);

  // 복약 스케줄러 & 알림 상태
  const [schedules, setSchedules] = useState([]);
  const [newAlarmDrug, setNewAlarmDrug] = useState("리도멕스크림0.15%");
  const [newAlarmNote, setNewAlarmNote] = useState("보습제 15분 후 환부에 2.5 FTU 도포");
  const [newAlarmTime, setNewAlarmTime] = useState("21:00");
  const [activeAlertBanner, setActiveAlertBanner] = useState(null);
  const [showScheduler, setShowScheduler] = useState(false);

  const triggeredMinuteRef = useRef("");

  // 로그인 세션 복원
  useEffect(() => {
    const token = localStorage.getItem("mediguide_token");
    if (!token) return;
    fetch(`${API_BASE}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((user) => {
        if (user) {
          setCurrentUser(user);
          if (user.is_pregnant_or_nursing) {
            setSelectedConditions((prev) => (prev.includes("PREGNANT") ? prev : [...prev, "PREGNANT"]));
          }
        } else {
          localStorage.removeItem("mediguide_token");
        }
      })
      .catch(() => {});
  }, []);

  // 복약 스케줄 초기 로드
  const fetchSchedules = async () => {
    try {
      const token = localStorage.getItem("mediguide_token");
      if (!token) {
        setSchedules([]);
        return;
      }
      const res = await fetch(`${API_BASE}/api/v1/schedules`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setSchedules(data);
      }
    } catch (e) {
      console.error("스케줄 조회 실패:", e);
    }
  };

  useEffect(() => {
    fetchSchedules();
  }, [currentUser]);

  // 인쇄(PDF) 실행 직전 모든 결과 구역 및 RAG 근거 상세 보기 자동 펼침
  useEffect(() => {
    const handleBeforePrint = () => {
      document.querySelectorAll(".mg-report-zone-panel details").forEach((el) => {
        el.setAttribute("open", "true");
      });
    };
    window.addEventListener("beforeprint", handleBeforePrint);
    return () => window.removeEventListener("beforeprint", handleBeforePrint);
  }, []);

  // 15초 주기로 현재 시각(HH:MM)과 활성 스케줄 비교하여 알람 트리거
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      const currentHHMM = `${hh}:${mm}`;

      if (triggeredMinuteRef.current === currentHHMM) return;

      const matched = schedules.filter((s) => s.is_active && s.alarm_time === currentHHMM);
      if (matched.length > 0) {
        triggeredMinuteRef.current = currentHHMM;
        const target = matched[0];
        const msg = `⏰ [${currentHHMM}] ${target.drug_name} 복약·도포 시간입니다! (${target.dosage_note})`;
        setActiveAlertBanner(msg);
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification("MediGuide AI 복약·도포 알림", { body: msg });
        }
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [schedules]);

  // 과거 진료 이력 조회
  const fetchHistory = async () => {
    setLoadingHistory(true);
    try {
      const token = localStorage.getItem("mediguide_token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${API_BASE}/api/v1/history?limit=30`, { headers });
      if (res.ok) {
        const data = await res.json();
        setHistoryList(data);
        setHistoryVisibleCount(6);
      }
    } catch (e) {
      console.error("이력 조회 실패:", e);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (activeTab === "history") {
      fetchHistory();
    }
  }, [activeTab, currentUser]);

  // 비동기 태스크 폴링 (1.2초 간격)
  useEffect(() => {
    if (!currentTaskId) return;
    const interval = setInterval(async () => {
      try {
        const statusRes = await fetch(`${API_BASE}/api/v1/tasks/${currentTaskId}`);
        if (!statusRes.ok) return;
        const st = await statusRes.json();
        if (!st || !st.status) return;
        setTaskStatus(st);

        if (st.status === "COMPLETED") {
          clearInterval(interval);
          setIsSubmitting(false);
          const repRes = await fetch(`${API_BASE}/api/v1/reports/${currentTaskId}`);
          if (repRes.ok) {
            const repData = await repRes.json();
            setReport(repData);
            setReportZone("screening");
          }
        } else if (st.status === "FAILED" || st.status === "LOW_CONFIDENCE") {
          clearInterval(interval);
          setIsSubmitting(false);
        }
      } catch (err) {
        console.error("폴링 오류:", err);
      }
    }, 1200);

    return () => clearInterval(interval);
  }, [currentTaskId]);

  // 회원가입 / 로그인 제출
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    try {
      const endpoint = authMode === "login" ? "/api/v1/auth/login" : "/api/v1/auth/register";
      const payload =
        authMode === "login"
          ? { email: authEmail, password: authPassword }
          : {
              email: authEmail,
              password: authPassword,
              name: authName || "환자 사용자",
              is_pregnant_or_nursing: authPregnant,
            };

      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "인증 실패");
      localStorage.setItem("mediguide_token", data.access_token);
      setCurrentUser(data.user);
      if (data.user?.is_pregnant_or_nursing) {
        setSelectedConditions((prev) => (prev.includes("PREGNANT") ? prev : [...prev, "PREGNANT"]));
      }
      setShowAuthModal(false);
      setAuthEmail("");
      setAuthPassword("");
      setAuthName("");
    } catch (err) {
      alert(err.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("mediguide_token");
    setCurrentUser(null);
    setReport(null);
    setTaskStatus(null);
  };

  const handleSelectHistoryItem = async (item) => {
    if (!item.task_id) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/reports/${item.task_id}`);
      if (!res.ok) {
        alert("아직 분석이 완료되지 않은 기록입니다.");
        return;
      }
      const repData = await res.json();
      setCurrentTaskId(item.task_id);
      setReport(repData);
      setReportZone("screening");
      if (item.body_part) setBodyPart(item.body_part);
      if (Array.isArray(item.symptoms)) setSymptoms(item.symptoms.join(", "));
      if (typeof item.itch_score === "number") setItchScore(item.itch_score);
      if (typeof item.pain_score === "number") setPainScore(item.pain_score);
      if (Array.isArray(repData?.guide?.medication_guide)) {
        const cleanedMeds = repData.guide.medication_guide
          .map((m) => String(m.drug_name || "").replace(/^\[[^\]]+\]\s*/, "").trim())
          .filter(Boolean);
        setMedications(Array.from(new Set(cleanedMeds)).join(", "));
      }
      setShareLinkInfo(null);
      setQrLoadFailed(false);
      setTaskStatus({
        status: "COMPLETED",
        progress_percent: 100,
        message: `[${item.created_at}] 과거 진단 리포트를 불러왔습니다.`,
      });
      setActiveTab("analyze");
    } catch (err) {
      alert("과거 리포트 조회 오류: " + err.message);
    }
  };

  const handleDeleteHistoryItem = async (recordId, diseaseName) => {
    const label = isCompletedHistoryItem({ primary_disease_name: diseaseName })
      ? diseaseName
      : "미완료 진단";
    if (!window.confirm(`'${label}' 기록을 삭제하시겠습니까?\n삭제된 기록은 복구할 수 없습니다.`)) {
      return;
    }
    try {
      const token = localStorage.getItem("mediguide_token");
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch(`${API_BASE}/api/v1/history/${recordId}`, {
        method: "DELETE",
        headers,
      });
      if (!res.ok && res.status !== 404 && res.status !== 405) {
        throw new Error("기록 삭제에 실패했습니다.");
      }
      setHistoryList((prev) => prev.filter((item) => item.record_id !== recordId));
      setCompareIds((prev) => prev.filter((id) => id !== recordId));
      triggerToast("🗑️ 진단 기록이 삭제되었습니다");
    } catch (err) {
      alert("기록 삭제 오류: " + err.message);
    }
  };

  const handleReanalyzeFromHistory = (item) => {
    if (item.body_part) {
      setBodyPart(item.body_part === "ARM" ? "UPPER_EXTREMITY" : item.body_part);
    }
    if (Array.isArray(item.symptoms)) {
      setSymptoms(item.symptoms.join(", "));
    }
    if (typeof item.itch_score === "number") setItchScore(item.itch_score);
    if (typeof item.pain_score === "number") setPainScore(item.pain_score);
    setReport(null);
    setTaskStatus(null);
    setSampleNotice("과거 기록의 부위와 증상이 문진 폼에 입력되었습니다. 약물·사진을 확인한 뒤 분석을 시작하세요.");
    triggerToast("📋 과거 증상을 문진 폼으로 불러왔습니다");
    setActiveTab("analyze");
    setMobileTab("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleCompare = (recordId) => {
    setCompareIds((prev) => {
      if (prev.includes(recordId)) {
        return prev.filter((id) => id !== recordId);
      }
      if (prev.length >= 2) {
        return [prev[1], recordId];
      }
      return [...prev, recordId];
    });
  };

  const handleAddSchedule = async (e) => {
    e.preventDefault();
    try {
      if ("Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission();
      }
      const token = localStorage.getItem("mediguide_token");
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const res = await fetch(`${API_BASE}/api/v1/schedules`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          drug_name: newAlarmDrug,
          alarm_time: newAlarmTime,
          dosage_note: newAlarmNote,
        }),
      });
      if (res.ok) {
        await fetchSchedules();
      }
    } catch (err) {
      alert("알림 등록 실패: " + err.message);
    }
  };

  const handleToggleSchedule = async (scheduleId) => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/schedules/${scheduleId}/toggle`, {
        method: "PATCH",
      });
      if (res.ok) {
        await fetchSchedules();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    try {
      await fetch(`${API_BASE}/api/v1/schedules/${scheduleId}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.error(err);
    } finally {
      setSchedules((prev) => prev.filter((item) => item.schedule_id !== scheduleId));
    }
  };

  const handleQuickAddSchedule = async (drugName, noteText) => {
    try {
      if ("Notification" in window && Notification.permission === "default") {
        await Notification.requestPermission();
      }
      const token = localStorage.getItem("mediguide_token");
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };
      const res = await fetch(`${API_BASE}/api/v1/schedules`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          drug_name: drugName,
          alarm_time: "09:00",
          dosage_note: noteText || "1일 1~2회 권장 정량 도포·복용",
        }),
      });
      if (res.ok) {
        await fetchSchedules();
        setShowScheduler(true);
        triggerToast(`⏰ '${drugName}' 알림이 등록되었습니다`);
      }
    } catch (err) {
      alert("원클릭 알림 등록 오류: " + err.message);
    }
  };

  // 처방약 원클릭 빠른 추가 칩 핸들러
  const handleQuickAddMedicationChip = (drugName) => {
    const currentList = medications
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (currentList.includes(drugName)) {
      const filtered = currentList.filter((item) => item !== drugName);
      setMedications(filtered.join(", "));
    } else {
      setMedications([...currentList, drugName].join(", "));
    }
  };

  // 주요 증상 원클릭 빠른 추가 칩 핸들러
  const handleQuickAddSymptomChip = (symptomName) => {
    const currentList = symptoms
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (currentList.includes(symptomName)) {
      const filtered = currentList.filter((item) => item !== symptomName);
      setSymptoms(filtered.join(", "));
    } else {
      setSymptoms([...currentList, symptomName].join(", "));
    }
  };

  // 대표 임상 케이스 1초 자동 입력
  const handleApplySample = (sample) => {
    setBodyPart(sample.bodyPart === "ARM" ? "UPPER_EXTREMITY" : sample.bodyPart);
    setSymptoms(sample.symptoms);
    setItchScore(sample.itchScore);
    setPainScore(sample.painScore);
    setMedications(sample.medications);
    setClinicalNote(sample.userMemo || "");
    setSelectedAllergies(sample.allergies || []);
    setSelectedConditions(sample.conditions || []);
    const label = sample.title || "선택한 예시";
    setSampleNotice(`'${label}' 문진이 입력되었습니다. 아래 버튼을 눌러 분석을 시작해 보세요.`);
    triggerToast(`✅ '${label}' 증상이 입력되었습니다`);
    setMobileTab("form");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // 가족/보호자 안심 공유 링크 생성
  const handleCreateShareLink = async () => {
    if (!currentTaskId) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/share/${currentTaskId}`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "공유 링크 발급 실패");
      }
      setShareLinkInfo(data);
      setQrLoadFailed(false);
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(data.share_url);
      }
    } catch (err) {
      alert("공유 링크 생성 오류: " + err.message);
    }
  };

  // 진료용 PDF / 인쇄 실행 (공유 QR 코드 자동 발급 및 이미지 프리로드 후 출력)
  const handlePrintReport = async () => {
    if (isPreparingPrint) return;
    setIsPreparingPrint(true);
    setQrLoadFailed(false);

    try {
      let activeShare = shareLinkInfo;
      if (!activeShare && currentTaskId) {
        const res = await fetch(`${API_BASE}/api/v1/share/${currentTaskId}`, {
          method: "POST",
        });
        if (res.ok) {
          activeShare = await res.json();
          setShareLinkInfo(activeShare);
        }
      }

      if (activeShare?.share_url) {
        const qrSrc = buildQrImageUrl(activeShare.share_url);
        await new Promise((resolve) => {
          const img = new window.Image();
          const timer = window.setTimeout(resolve, 1500);
          img.onload = () => {
            window.clearTimeout(timer);
            resolve();
          };
          img.onerror = () => {
            window.clearTimeout(timer);
            setQrLoadFailed(true);
            resolve();
          };
          img.src = qrSrc;
        });
      }
    } catch (err) {
      console.error("인쇄용 QR 준비 중 오류:", err);
    } finally {
      setIsPreparingPrint(false);
      window.setTimeout(() => {
        window.print();
      }, 120);
    }
  };

  // 다음 환자 초기화
  const handleResetCase = () => {
    setReport(null);
    setTaskStatus(null);
    setCurrentTaskId(null);
    setShareLinkInfo(null);
    setQrLoadFailed(false);
    setImageFile(null);
    setImagePreviewUrl(null);
    setSymptoms("");
    setMedications("");
    setSelectedAllergies([]);
    setSelectedConditions([]);
    setClinicalNote("");
    setSampleNotice("");
    setReportZone("screening");
    triggerToast("🔄 입력 내용이 초기화되었습니다");
  };

  // 처방전/약봉투 OCR 자동 입력
  const handleOcrFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setOcrLoading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/api/v1/ocr/prescription`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) throw new Error("OCR 추출 실패");
      const data = await res.json();
      if (data.detected_medications && data.detected_medications.length > 0) {
        const existing = medications
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const merged = Array.from(new Set([...existing, ...data.detected_medications]));
        setMedications(merged.join(", "));
        alert(`[OCR 인식 완료] 처방 의약품 ${data.detected_medications.join(", ")} 자동 입력되었습니다.`);
      } else {
        alert("이미지에서 등록된 피부과 처방 약품명을 찾지 못했습니다.");
      }
    } catch (err) {
      alert("처방전 OCR 처리 오류: " + err.message);
    } finally {
      setOcrLoading(false);
      e.target.value = "";
    }
  };

  // 병변 이미지 파일 선택
  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
  };

  // AI 분석 태스크 제출
  const handleSubmitAnalysis = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setReport(null);
    setShareLinkInfo(null);
    setQrLoadFailed(false);
    setSampleNotice("");
    triggerToast("🔬 AI 정밀 스크리닝 분석을 시작합니다...");
    setTaskStatus({
      status: "PENDING",
      progress_percent: 5,
      message: "비동기 분석 작업 큐에 요청을 등록하는 중...",
    });

    try {
      let uploadedFilename = null;
      if (imageFile) {
        const imgForm = new FormData();
        imgForm.append("file", imageFile);
        const upRes = await fetch(`${API_BASE}/api/v1/uploads/lesion-image`, {
          method: "POST",
          body: imgForm,
        });
        if (upRes.ok) {
          const upData = await upRes.json();
          uploadedFilename = upData.filename;
        }
      }

      const symptomList = symptoms
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const medList = medications
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const token = localStorage.getItem("mediguide_token");
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      const res = await fetch(`${API_BASE}/api/v1/analyze/async`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          body_part: bodyPart,
          symptoms: symptomList.length > 0 ? symptomList : ["국소 발진"],
          itch_score: Number(itchScore),
          pain_score: Number(painScore),
          current_medications: medList,
          allergies: selectedAllergies,
          underlying_conditions: selectedConditions,
          clinical_note: clinicalNote,
          image_filename: uploadedFilename,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || "분석 요청 실패");
      setCurrentTaskId(data.task_id);
    } catch (err) {
      setIsSubmitting(false);
      setTaskStatus({
        status: "FAILED",
        progress_percent: 0,
        message: "요청 오류: " + err.message,
      });
    }
  };

  const toggleAllergy = (item) => {
    setSelectedAllergies((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const toggleCondition = (code) => {
    setSelectedConditions((prev) =>
      prev.includes(code) ? prev.filter((x) => x !== code) : [...prev, code]
    );
  };

  const activeScheduleCount = schedules.filter((s) => s.is_active).length;
  const medCount = report?.guide?.medication_guide?.length || 0;

  // 히스토리 대시보드 계산 데이터
  const completedHistoryList = historyList.filter(isCompletedHistoryItem);
  const availableBodyParts = Array.from(
    new Set(historyList.map((h) => h.body_part).filter(Boolean))
  );

  const mostFrequentBodyPart = (() => {
    const targetList = completedHistoryList.length > 0 ? completedHistoryList : historyList;
    if (targetList.length === 0) return "-";
    const counts = {};
    targetList.forEach((item) => {
      if (item.body_part) {
        counts[item.body_part] = (counts[item.body_part] || 0) + 1;
      }
    });
    const topKey = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    return topKey ? `${BODY_PART_LABELS[topKey] || topKey} (${counts[topKey]}회)` : "-";
  })();

  const recentTrendItems = [...completedHistoryList].slice(0, 6).reverse();

  const filteredHistoryList = historyList.filter((item) => {
    if (historyOnlyCompleted && !isCompletedHistoryItem(item)) return false;
    if (historyBodyFilter !== "ALL" && item.body_part !== historyBodyFilter) return false;
    if (historySearch.trim()) {
      const kw = historySearch.trim().toLowerCase();
      const diseaseText = String(item.primary_disease_name || "").toLowerCase();
      const symptomText = (item.symptoms || []).join(", ").toLowerCase();
      if (!diseaseText.includes(kw) && !symptomText.includes(kw)) return false;
    }
    return true;
  });

  const visibleHistoryList = filteredHistoryList.slice(0, historyVisibleCount);

  const comparedPair = (() => {
    if (compareIds.length !== 2) return null;
    const found = compareIds
      .map((id) => historyList.find((h) => h.record_id === id))
      .filter(Boolean);
    if (found.length !== 2) return null;
    const sorted = [...found].sort((a, b) => {
      const ta = new Date(String(a.created_at || "").replace(" ", "T")).getTime() || 0;
      const tb = new Date(String(b.created_at || "").replace(" ", "T")).getTime() || 0;
      return ta - tb;
    });
    return { before: sorted[0], after: sorted[1] };
  })();

  const selectedConditionLabels = CONDITION_OPTIONS.filter((c) =>
    selectedConditions.includes(c.code)
  ).map((c) => c.label);

  const reportRiskLevel =
    report?.triage?.triage_level || report?.screening?.risk_level || "ROUTINE_OUTPATIENT";
  const showFallbackUrgentBanner =
    Boolean(report) &&
    !report?.triage &&
    (reportRiskLevel === "EMERGENCY_ER" ||
      reportRiskLevel === "HIGH_URGENT" ||
      reportRiskLevel === "HIGH" ||
      Number(painScore) >= 8);

  return (
    <div className={`app-shell mobile-view-${mobileTab}${largeText ? " large-text" : ""}`}>
      <style>{`
        .mg-right-col {
          width: 100%;
          min-width: 0;
        }
        .mg-zone-tabs {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.5rem;
          background: #e2e8f0;
          padding: 0.32rem;
          border-radius: 14px;
          margin-bottom: 0.95rem;
        }
        .mg-zone-btn {
          border: none;
          border-radius: 10px;
          padding: 0.68rem 0.6rem;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          color: #475569;
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          transition: background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
          word-break: keep-all;
        }
        .mg-zone-btn:hover {
          color: #0f172a;
        }
        .mg-zone-btn.active {
          background: #ffffff;
          color: #0a4296;
          box-shadow: 0 2px 8px rgba(15, 23, 42, 0.08);
        }
        .mg-zone-badge {
          font-size: 0.7rem;
          font-weight: 800;
          padding: 0.12rem 0.45rem;
          border-radius: 999px;
          background: #eff6ff;
          color: #0d6efd;
        }
        .mg-med-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
          gap: 0.75rem;
          margin-top: 0.9rem;
        }
        .mg-history-card {
          background: #ffffff;
          border: 1px solid #e2e8f0;
          border-radius: 12px;
          padding: 0.95rem 1.1rem;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 0.75rem;
          transition: border-color 0.15s ease, box-shadow 0.15s ease, transform 0.12s ease;
          word-break: keep-all;
        }
        .mg-history-card:hover {
          border-color: #93c5fd;
          box-shadow: 0 4px 14px rgba(13, 110, 253, 0.08);
        }
        .mg-history-card.selected {
          border: 1.5px solid #0d6efd;
          background: #f8fbff;
        }
        .mg-print-sheet-header {
          display: none;
        }
        @media (max-width: 640px) {
          .mg-zone-tabs {
            grid-template-columns: 1fr;
          }
        }
        @media print {
          body, .app-shell {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          .main-grid {
            display: block !important;
            max-width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          .mg-print-sheet-header {
            display: block !important;
            margin-bottom: 1rem !important;
            padding: 0.95rem 1.1rem !important;
            border: 1.5px solid #0f172a !important;
            border-radius: 12px !important;
            background: #f8fafc !important;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .mg-report-zone-panel {
            display: block !important;
            margin-bottom: 0.95rem !important;
          }
          .card, .med-item, .alert-box, .ftu-box {
            box-shadow: none !important;
            break-inside: avoid;
            page-break-inside: avoid;
          }
        }
      `}</style>

      {/* 실시간 복약·도포 알람 토스트 배너 */}
      {activeAlertBanner && (
        <div className="no-print" style={{ background: "#0d6efd", color: "#fff", padding: "0.75rem 1.25rem", display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 600 }}>
          <span>{activeAlertBanner}</span>
          <button
            type="button"
            onClick={() => setActiveAlertBanner(null)}
            style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "#fff", borderRadius: "8px", padding: "0.3rem 0.7rem", cursor: "pointer" }}
          >
            확인 · 닫기
          </button>
        </div>
      )}

      {/* 상단 내비게이션 헤더 */}
      <header className="top-nav no-print">
        {/* 모바일 전용 카테고리 탭 바 (PC에서는 숨김) */}
        <nav className="mobile-cat-bar no-print" aria-label="모바일 화면 카테고리">
          <button
            type="button"
            className={`mobile-cat-btn ${mobileTab === "form" ? "active" : ""}`}
            onClick={() => setMobileTab("form")}
          >
            🩺 문진 · 분석
          </button>
          <button
            type="button"
            className={`mobile-cat-btn ${mobileTab === "guide" ? "active" : ""}`}
            onClick={() => setMobileTab("guide")}
          >
            🚀 가이드 · 체험
          </button>
          <button
            type="button"
            className={`mobile-cat-btn ${mobileTab === "safety" ? "active" : ""}`}
            onClick={() => setMobileTab("safety")}
          >
            🛡️ 안전 · FAQ
          </button>
        </nav>

        <div className="brand-box">
          <div className="brand-logo">🩺</div>
          <div>
            <h1 className="brand-title">MediGuide AI</h1>
            <p className="brand-sub">피부 병변 스크리닝 · 식약처 DUR · FTU 맞춤형 복약 가이드</p>
          </div>
        </div>

        <div className="nav-actions">
          <button
            type="button"
            className="btn-outline"
            style={{
              whiteSpace: "nowrap",
              fontSize: "0.8rem",
              padding: "0.38rem 0.7rem",
              background: largeText ? "#eff6ff" : "rgba(255,255,255,0.14)",
              color: largeText ? "#0a4296" : "#ffffff",
              borderColor: largeText ? "#bfdbfe" : "rgba(255,255,255,0.32)",
            }}
            onClick={() => {
              setLargeText((prev) => !prev);
              triggerToast(!largeText ? "🔍 큰 글씨 모드가 켜졌습니다" : "🔍 기본 글씨 크기로 돌아왔습니다");
            }}
            title="어르신·보호자용 큰 글씨 모드 전환"
          >
            {largeText ? "🔍 기본 글씨" : "🔍 큰 글씨"}
          </button>

          <button
            type="button"
            className="header-live-widget badge-pill badge-info"
            style={{ whiteSpace: "nowrap", border: "none", cursor: "pointer" }}
            onClick={() => {
              setActiveTab("analyze");
              setShowScheduler(true);
            }}
            title="복약 · 도포 알림 스케줄러 열기"
          >
            ⏰ 복약 알림 {activeScheduleCount}건
          </button>
          <div className="tab-group">
            <button
              type="button"
              className={`tab-btn ${activeTab === "analyze" ? "active" : ""}`}
              onClick={() => setActiveTab("analyze")}
            >
              🔍 AI 스크리닝 · 가이드
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "history" ? "active" : ""}`}
              onClick={() => setActiveTab("history")}
            >
              🗂️ 내 진단 히스토리
            </button>
          </div>

          {currentUser ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <span className="badge-pill badge-info">👤 {currentUser.name || currentUser.full_name}님</span>
              <button type="button" className="btn-outline" onClick={handleLogout}>
                로그아웃
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-outline"
              onClick={() => {
                setAuthMode("login");
                setShowAuthModal(true);
              }}
            >
              🔑 로그인 / 회원가입
            </button>
          )}
        </div>
      </header>

      {/* 회원가입 / 로그인 모달 */}
      {showAuthModal && (
        <div className="modal-backdrop no-print" onClick={() => setShowAuthModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h2 style={{ margin: 0, fontSize: "1.15rem" }}>
                {authMode === "login" ? "🔑 환자 계정 로그인" : "📝 새 환자 계정 등록"}
              </h2>
              <button type="button" className="btn-outline" onClick={() => setShowAuthModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleAuthSubmit}>
              {authMode === "register" && (
                <div className="form-group">
                  <label className="form-label">성명 (닉네임)</label>
                  <input
                    className="form-control"
                    type="text"
                    placeholder="홍길동"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    required
                  />
                </div>
              )}
              <div className="form-group">
                <label className="form-label">이메일</label>
                <input
                  className="form-control"
                  type="email"
                  placeholder="patient@example.com"
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">비밀번호</label>
                <input
                  className="form-control"
                  type="password"
                  placeholder="••••••••"
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  required
                />
              </div>
              {authMode === "register" && (
                <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.85rem", marginBottom: "1rem", cursor: "pointer" }}>
                  <input
                    type="checkbox"
                    checked={authPregnant}
                    onChange={(e) => setAuthPregnant(e.target.checked)}
                  />
                  임신 중 또는 수유부입니다 (금기 약물 자동 필터링)
                </label>
              )}
              <button type="submit" className="btn-primary">
                {authMode === "login" ? "로그인하기" : "회원가입 완료"}
              </button>
            </form>
            <div style={{ marginTop: "0.85rem", textAlign: "center", fontSize: "0.82rem" }}>
              {authMode === "login" ? (
                <button
                  type="button"
                  style={{ background: "none", border: "none", color: "#0d6efd", cursor: "pointer", fontWeight: 600 }}
                  onClick={() => setAuthMode("register")}
                >
                  계정이 없으신가요? 회원가입
                </button>
              ) : (
                <button
                  type="button"
                  style={{ background: "none", border: "none", color: "#0d6efd", cursor: "pointer", fontWeight: 600 }}
                  onClick={() => setAuthMode("login")}
                >
                  이미 계정이 있으신가요? 로그인
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 보호자 공유 뷰 / 히스토리 탭 / 메인 분석 뷰 */}
      {sharedCaregiverView ? (
        <main style={{ maxWidth: "760px", margin: "1.5rem auto", padding: "0 1.25rem" }}>
          <div className="card" style={{ padding: "1.6rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem" }}>
              <h2 className="card-title" style={{ margin: 0, fontSize: "1.2rem" }}>👨‍👩‍👧 보호자·가족 안심 복약 요약</h2>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  window.history.replaceState({}, "", "/");
                  setSharedCaregiverView(null);
                }}
              >
                메인으로 돌아가기
              </button>
            </div>
            <div className="disease-highlight" style={{ marginBottom: "1rem" }}>
              <div className="form-hint">AI 1순위 스크리닝 소견</div>
              <h3 className="disease-name" style={{ fontSize: "1.3rem" }}>{sharedCaregiverView.primary_disease_name}</h3>
              <p style={{ fontSize: "0.94rem", color: "#334155", margin: 0 }}>{sharedCaregiverView.visual_finding_summary}</p>
            </div>
            {(sharedCaregiverView.dur_warnings || []).map((w, idx) => (
              <div key={idx} className="alert-box alert-danger" style={{ fontSize: "0.94rem" }}>
                <div className="alert-title">🚨 [DUR 주의 - {w.drug_name}]</div>
                <div>{w.message}</div>
              </div>
            ))}
            {sharedCaregiverView.ftu_dosage_guide?.instruction && (
              <div className="ftu-box" style={{ fontSize: "0.94rem", marginTop: "0.8rem" }}>
                <strong>📏 권장 도포량 안내</strong>
                <div style={{ marginTop: "0.3rem" }}>{sharedCaregiverView.ftu_dosage_guide.instruction}</div>
              </div>
            )}
          </div>
        </main>
      ) : activeTab === "history" ? (
        <main style={{ maxWidth: "1280px", margin: "1.5rem auto", padding: "0 1.25rem" }}>
          <div className="card" style={{ padding: "1.45rem" }}>
            {/* 상단 서브 히어로 헤더 */}
            <div className="mg-subhero">
              <div>
                <span
                  style={{
                    display: "inline-block",
                    fontSize: "0.74rem",
                    fontWeight: 700,
                    color: "#0d6efd",
                    background: "#ffffff",
                    border: "1px solid #bfdbfe",
                    padding: "0.18rem 0.6rem",
                    borderRadius: "999px",
                    marginBottom: "0.45rem",
                  }}
                >
                  피부 병변 경과 추적 · 리포트 보관함
                </span>
                <h2 style={{ margin: "0 0 0.28rem 0", fontSize: "1.22rem", color: "#0f172a" }}>
                  🗂️ 내 피부 스크리닝 · 복약 가이드 히스토리
                </h2>
                <p style={{ margin: 0, fontSize: "0.84rem", color: "#475569" }}>
                  과거 분석 리포트를 다시 열어보거나, 불필요한 기록을 정리하고 두 건의 경과를 나란히 비교해 보세요.
                </p>
              </div>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ background: "#ffffff", fontWeight: 700 }}
                  onClick={() => setActiveTab("analyze")}
                >
                  + 새 분석 시작하기
                </button>
                <button
                  type="button"
                  className="btn-outline"
                  style={{ background: "#ffffff", fontWeight: 700 }}
                  onClick={fetchHistory}
                >
                  🔄 새로고침
                </button>
              </div>
            </div>

            {/* 3단 요약 통계 카드 */}
            <div className="mg-stat-grid">
              <div className="mg-stat-card">
                <div className="mg-stat-label">완료된 분석 리포트</div>
                <div className="mg-stat-value" style={{ color: "#0d6efd" }}>
                  {completedHistoryList.length}건
                  <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "#64748b", marginLeft: "0.35rem" }}>
                    (전체 {historyList.length}건)
                  </span>
                </div>
              </div>
              <div className="mg-stat-card">
                <div className="mg-stat-label">가장 자주 확인한 부위</div>
                <div className="mg-stat-value">{mostFrequentBodyPart}</div>
              </div>
              <div className="mg-stat-card">
                <div className="mg-stat-label">2건 경과 비교 선택</div>
                <div className="mg-stat-value" style={{ color: compareIds.length === 2 ? "#15803d" : "#0f172a" }}>
                  {compareIds.length} / 2건 선택됨
                </div>
              </div>
            </div>

            {/* 최근 증상 추이 미니 차트 (완료 리포트 2건 이상일 때) */}
            {recentTrendItems.length >= 2 && (
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: "12px",
                  padding: "0.95rem 1.1rem",
                  marginBottom: "1rem",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.7rem" }}>
                  <strong style={{ fontSize: "0.88rem", color: "#0f172a" }}>
                    📈 최근 자각 증상 지수 추이 (가려움 · 통증)
                  </strong>
                  <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.75rem", fontWeight: 700 }}>
                    <span style={{ color: "#0d6efd" }}>■ 가려움 (0~10)</span>
                    <span style={{ color: "#e11d48" }}>■ 통증 (0~10)</span>
                  </div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: `repeat(${recentTrendItems.length}, minmax(72px, 1fr))`, gap: "0.55rem", alignItems: "end" }}>
                  {recentTrendItems.map((item) => {
                    const itch = Number(item.itch_score || 0);
                    const pain = Number(item.pain_score || 0);
                    const shortDate = String(item.created_at || "").slice(5, 16);
                    return (
                      <div
                        key={item.record_id}
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "10px",
                          padding: "0.55rem 0.45rem",
                          textAlign: "center",
                        }}
                      >
                        <div style={{ height: "64px", display: "flex", justifyContent: "center", alignItems: "flex-end", gap: "0.3rem", marginBottom: "0.35rem" }}>
                          <div
                            title={`가려움 ${itch}/10`}
                            style={{
                              width: "14px",
                              height: `${Math.max(8, itch * 6)}px`,
                              background: "#0d6efd",
                              borderRadius: "4px 4px 0 0",
                            }}
                          />
                          <div
                            title={`통증 ${pain}/10`}
                            style={{
                              width: "14px",
                              height: `${Math.max(8, pain * 6)}px`,
                              background: "#e11d48",
                              borderRadius: "4px 4px 0 0",
                            }}
                          />
                        </div>
                        <div style={{ fontSize: "0.72rem", fontWeight: 700, color: "#1e293b" }}>
                          {itch} / {pain}
                        </div>
                        <div style={{ fontSize: "0.68rem", color: "#64748b", marginTop: "0.1rem" }}>
                          {shortDate}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 선택된 2건 경과 비교 (Before -> After) 패널 */}
            {comparedPair && (() => {
              const itchDiff = Number(comparedPair.after.itch_score || 0) - Number(comparedPair.before.itch_score || 0);
              const painDiff = Number(comparedPair.after.pain_score || 0) - Number(comparedPair.before.pain_score || 0);
              const formatDiff = (diff) => {
                if (diff < 0) return { text: `▼ ${Math.abs(diff)}점 완화`, color: "#15803d", bg: "#dcfce7" };
                if (diff > 0) return { text: `▲ ${diff}점 증가`, color: "#b91c1c", bg: "#fee2e2" };
                return { text: "변화 없음", color: "#475569", bg: "#f1f5f9" };
              };
              const itchBadge = formatDiff(itchDiff);
              const painBadge = formatDiff(painDiff);

              return (
                <div
                  style={{
                    background: "#eff6ff",
                    border: "1.5px solid #93c5fd",
                    borderRadius: "14px",
                    padding: "1rem 1.15rem",
                    marginBottom: "1rem",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem" }}>
                    <strong style={{ fontSize: "0.94rem", color: "#0a4296" }}>
                      📊 선택 기록 경과 비교 (이전 기록 → 최근 기록)
                    </strong>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.55rem", borderRadius: "999px", background: itchBadge.bg, color: itchBadge.color }}>
                        가려움: {itchBadge.text}
                      </span>
                      <span style={{ fontSize: "0.75rem", fontWeight: 700, padding: "0.2rem 0.55rem", borderRadius: "999px", background: painBadge.bg, color: painBadge.color }}>
                        통증: {painBadge.text}
                      </span>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ fontSize: "0.75rem", padding: "0.22rem 0.55rem", background: "#ffffff" }}
                        onClick={() => setCompareIds([])}
                      >
                        선택 해제
                      </button>
                    </div>
                  </div>

                  <div className="mg-compare-grid">
                    {[
                      { label: "이전 기록 (Before)", item: comparedPair.before },
                      { label: "최근 기록 (After)", item: comparedPair.after },
                    ].map(({ label, item }) => (
                      <div key={item.record_id} className="mg-compare-box">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.35rem" }}>
                          <span style={{ fontSize: "0.73rem", fontWeight: 800, color: "#0d6efd" }}>{label}</span>
                          <span style={{ fontSize: "0.74rem", color: "#64748b" }}>{item.created_at}</span>
                        </div>
                        <div style={{ fontSize: "1rem", fontWeight: 800, color: "#0f172a", marginBottom: "0.25rem" }}>
                          {item.primary_disease_name} ({BODY_PART_LABELS[item.body_part] || item.body_part})
                        </div>
                        <div style={{ fontSize: "0.8rem", color: "#475569", marginBottom: "0.35rem" }}>
                          증상: {(item.symptoms || []).join(", ") || "기록 없음"}
                        </div>
                        <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#334155" }}>
                          가려움 {item.itch_score}/10 · 통증 {item.pain_score}/10
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* 필터 바: 부위 필터 + 검색창 + 완료 리포트 토글 */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "0.65rem",
                padding: "0.75rem 0.9rem",
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                borderRadius: "10px",
                marginBottom: "0.9rem",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", alignItems: "center" }}>
                <button
                  type="button"
                  onClick={() => {
                    setHistoryBodyFilter("ALL");
                    setHistoryVisibleCount(6);
                  }}
                  style={{
                    border: historyBodyFilter === "ALL" ? "1px solid #0d6efd" : "1px solid #cbd5e1",
                    background: historyBodyFilter === "ALL" ? "#eff6ff" : "#ffffff",
                    color: historyBodyFilter === "ALL" ? "#0d6efd" : "#475569",
                    borderRadius: "999px",
                    padding: "0.25rem 0.65rem",
                    fontSize: "0.76rem",
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  전체 부위
                </button>
                {availableBodyParts.map((bp) => (
                  <button
                    key={bp}
                    type="button"
                    onClick={() => {
                      setHistoryBodyFilter(bp);
                      setHistoryVisibleCount(6);
                    }}
                    style={{
                      border: historyBodyFilter === bp ? "1px solid #0d6efd" : "1px solid #cbd5e1",
                      background: historyBodyFilter === bp ? "#eff6ff" : "#ffffff",
                      color: historyBodyFilter === bp ? "#0d6efd" : "#475569",
                      borderRadius: "999px",
                      padding: "0.25rem 0.65rem",
                      fontSize: "0.76rem",
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {BODY_PART_LABELS[bp] || bp}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.65rem" }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="질환명·증상 검색..."
                  value={historySearch}
                  onChange={(e) => {
                    setHistorySearch(e.target.value);
                    setHistoryVisibleCount(6);
                  }}
                  style={{ width: "185px", padding: "0.32rem 0.65rem", fontSize: "0.8rem" }}
                />

                <label style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.79rem", fontWeight: 700, color: "#334155", cursor: "pointer", whiteSpace: "nowrap" }}>
                  <input
                    type="checkbox"
                    checked={historyOnlyCompleted}
                    onChange={(e) => {
                      setHistoryOnlyCompleted(e.target.checked);
                      setHistoryVisibleCount(6);
                    }}
                  />
                  완료된 리포트만 보기
                </label>
              </div>
            </div>

            {loadingHistory ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                <div className="mg-skeleton" style={{ height: "74px" }} />
                <div className="mg-skeleton" style={{ height: "74px" }} />
                <div className="mg-skeleton" style={{ height: "74px" }} />
              </div>
            ) : filteredHistoryList.length === 0 ? (
              <div style={{ padding: "2.2rem 1rem", textAlign: "center", color: "#64748b", background: "#f8fafc", borderRadius: "12px", border: "1px dashed #cbd5e1" }}>
                조건에 맞는 진단 기록이 없습니다. 필터를 해제하거나 새 AI 스크리닝을 실행해 주세요.
              </div>
            ) : (
              <>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
                  {visibleHistoryList.map((item) => {
                    const completed = isCompletedHistoryItem(item);
                    const isCompared = compareIds.includes(item.record_id);
                    const isSevereScore = Number(item.itch_score || 0) >= 7 || Number(item.pain_score || 0) >= 7;

                    return (
                      <div
                        key={item.record_id}
                        className={`mg-history-card${isCompared ? " selected" : ""}`}
                      >
                        <div style={{ flex: 1, minWidth: "240px" }}>
                          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.45rem" }}>
                            <strong style={{ fontSize: "0.98rem", color: completed ? "#0f172a" : "#64748b" }}>
                              {completed ? item.primary_disease_name : "⏳ 분석 미완료 기록"}
                            </strong>
                            <span className="badge-pill badge-info">
                              {BODY_PART_LABELS[item.body_part] || item.body_part}
                            </span>
                            {item.triage_level && (
                              <span className={`badge-pill ${item.triage_level === "EMERGENCY_ER" || item.triage_level === "HIGH_URGENT" ? "badge-danger" : "badge-warn"}`}>
                                {TRIAGE_LABELS[item.triage_level] || item.triage_level}
                              </span>
                            )}
                            {isSevereScore && (
                              <span className="badge-pill badge-danger">고강도 증상</span>
                            )}
                          </div>
                          <div style={{ fontSize: "0.81rem", color: "#475569", marginTop: "0.32rem" }}>
                            증상: {(item.symptoms || []).join(", ") || "기록 없음"} ·{" "}
                            <strong style={{ color: "#0d6efd" }}>가려움 {item.itch_score}/10</strong> ·{" "}
                            <strong style={{ color: "#e11d48" }}>통증 {item.pain_score}/10</strong>
                          </div>
                        </div>

                        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.45rem" }}>
                          <span style={{ fontSize: "0.76rem", color: "#64748b", marginRight: "0.25rem" }}>
                            {item.created_at}
                          </span>

                          {completed && (
                            <button
                              type="button"
                              onClick={() => handleToggleCompare(item.record_id)}
                              style={{
                                border: isCompared ? "1px solid #0d6efd" : "1px solid #cbd5e1",
                                background: isCompared ? "#eff6ff" : "#ffffff",
                                color: isCompared ? "#0d6efd" : "#475569",
                                borderRadius: "8px",
                                padding: "0.34rem 0.62rem",
                                fontSize: "0.76rem",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              {isCompared ? "✓ 비교 선택됨" : "+ 경과 비교"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleReanalyzeFromHistory(item)}
                            style={{
                              border: "1px solid #e2e8f0",
                              background: "#f8fafc",
                              color: "#334155",
                              borderRadius: "8px",
                              padding: "0.34rem 0.62rem",
                              fontSize: "0.76rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            🔄 이 증상으로 재분석
                          </button>

                          {completed ? (
                            <button
                              type="button"
                              onClick={() => handleSelectHistoryItem(item)}
                              style={{
                                border: "none",
                                background: "#0d6efd",
                                color: "#ffffff",
                                borderRadius: "8px",
                                padding: "0.36rem 0.72rem",
                                fontSize: "0.77rem",
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              리포트 열기 →
                            </button>
                          ) : (
                            <span style={{ fontSize: "0.75rem", color: "#94a3b8", padding: "0.34rem 0.5rem" }}>
                              열람 불가
                            </span>
                          )}

                          <button
                            type="button"
                            title="진단 기록 삭제"
                            onClick={() => handleDeleteHistoryItem(item.record_id, item.primary_disease_name)}
                            style={{
                              border: "1px solid #fecaca",
                              background: "#fff",
                              color: "#dc2626",
                              borderRadius: "8px",
                              padding: "0.34rem 0.54rem",
                              fontSize: "0.77rem",
                              fontWeight: 700,
                              cursor: "pointer",
                            }}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {filteredHistoryList.length > historyVisibleCount && (
                  <div style={{ marginTop: "0.95rem", textAlign: "center" }}>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ fontWeight: 700, padding: "0.48rem 1.25rem" }}
                      onClick={() => setHistoryVisibleCount((prev) => prev + 6)}
                    >
                      기록 더보기 ({visibleHistoryList.length} / {filteredHistoryList.length}건) ▼
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      ) : (
        <main className="main-grid">
          {/* 좌측 열: 문진 폼 + 복약 알림 스케줄러 + 안전 원칙 */}
          <div className="no-print">
            <section className="card m-sec-form">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.8rem" }}>
                <h2 className="card-title" style={{ margin: 0 }}>1. 피부 병변 문진</h2>
                <button type="button" className="btn-outline" style={{ fontSize: "0.76rem", padding: "0.3rem 0.65rem" }} onClick={handleResetCase}>
                  🔄 입력 초기화
                </button>
              </div>

              <form onSubmit={handleSubmitAnalysis}>
                <div className="form-group">
                  <label className="form-label">병변 발생 부위</label>
                  <select className="form-control" value={bodyPart} onChange={(e) => setBodyPart(e.target.value)}>
                    <option value="FACE">얼굴 (FACE) - 민감 부위</option>
                    <option value="NECK">목·귀 주변 (NECK)</option>
                    <option value="TRUNK">몸통·등·가슴 (TRUNK)</option>
                    <option value="UPPER_EXTREMITY">팔·손 (UPPER_EXTREMITY)</option>
                    <option value="LOWER_EXTREMITY">다리·발 (LOWER_EXTREMITY)</option>
                    <option value="INTERTRIGINUOUS">접히는 부위·사타구니·겨드랑이 (INTERTRIGINUOUS)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">주요 자각 증상 (쉼표 구분)</label>
                  <input
                    className="form-control"
                    type="text"
                    placeholder="예: 붉은 반점, 각질, 가려움, 진물"
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                  />

                  <span className="mg-chip-hint">자주 나타나는 증상 빠른 선택 (클릭 시 추가·해제)</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                    {QUICK_SYMPTOM_CHIPS.map((sym) => {
                      const isSelected = symptoms
                        .split(",")
                        .map((s) => s.trim())
                        .includes(sym);
                      return (
                        <button
                          key={sym}
                          type="button"
                          onClick={() => handleQuickAddSymptomChip(sym)}
                          style={{
                            border: isSelected ? "1px solid #0d6efd" : "1px solid #cbd5e1",
                            background: isSelected ? "#eff6ff" : "#f8fafc",
                            color: isSelected ? "#0d6efd" : "#475569",
                            borderRadius: "999px",
                            padding: "0.2rem 0.55rem",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {isSelected ? `✓ ${sym}` : `+ ${sym}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem", marginBottom: "0.85rem" }}>
                  <div>
                    <label className="form-label">가려움 지수: {itchScore}/10</label>
                    <input type="range" min="0" max="10" value={itchScore} onChange={(e) => setItchScore(e.target.value)} style={{ width: "100%" }} />
                  </div>
                  <div>
                    <label className="form-label">통증 지수: {painScore}/10</label>
                    <input type="range" min="0" max="10" value={painScore} onChange={(e) => setPainScore(e.target.value)} style={{ width: "100%" }} />
                  </div>
                </div>

                <div className="form-group">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.3rem" }}>
                    <label className="form-label" style={{ margin: 0 }}>처방/보유 의약품</label>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ fontSize: "0.74rem", padding: "0.22rem 0.55rem", color: "#0d6efd", borderColor: "#bfdbfe", background: "#eff6ff" }}
                      onClick={() => ocrInputRef.current?.click()}
                      disabled={ocrLoading}
                    >
                      {ocrLoading ? "⏳ OCR 판독 중..." : "📷 처방전 OCR 자동입력"}
                    </button>
                    <input
                      ref={ocrInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={handleOcrFileChange}
                    />
                  </div>
                  <input
                    className="form-control"
                    type="text"
                    placeholder="예: 리도멕스크림0.15%, 에바스텔정10mg"
                    value={medications}
                    onChange={(e) => setMedications(e.target.value)}
                  />
                  <span className="mg-chip-hint">자주 쓰는 예시 의약품 (클릭 시 추가·해제)</span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem" }}>
                    {QUICK_MED_CHIPS.map((med) => {
                      const isSelected = medications
                        .split(",")
                        .map((s) => s.trim())
                        .includes(med);
                      return (
                        <button
                          key={med}
                          type="button"
                          onClick={() => handleQuickAddMedicationChip(med)}
                          style={{
                            border: isSelected ? "1px solid #0d6efd" : "1px solid #cbd5e1",
                            background: isSelected ? "#eff6ff" : "#f8fafc",
                            color: isSelected ? "#0d6efd" : "#475569",
                            borderRadius: "999px",
                            padding: "0.2rem 0.55rem",
                            fontSize: "0.72rem",
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {isSelected ? `✓ ${med}` : `+ ${med}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 선택형 알레르기·기저질환 아코디언 */}
                <div className="form-group">
                  <button
                    type="button"
                    onClick={() => setShowExtraIntake(!showExtraIntake)}
                    style={{
                      width: "100%",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.4rem",
                      background: "#f8fafc",
                      border: "1px solid #e2e8f0",
                      borderRadius: "10px",
                      padding: "0.52rem 0.75rem",
                      fontSize: "0.8rem",
                      fontWeight: 700,
                      color: "#334155",
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      🧬 알레르기 · 기저질환 · 상세 메모
                      {(selectedAllergies.length + selectedConditions.length) > 0 && (
                        <span style={{ marginLeft: "0.35rem", color: "#0d6efd" }}>
                          ({selectedAllergies.length + selectedConditions.length}개)
                        </span>
                      )}
                    </span>
                    <span style={{ whiteSpace: "nowrap", flexShrink: 0 }}>{showExtraIntake ? "▲ 접기" : "▼ 펼치기"}</span>
                  </button>

                  {showExtraIntake && (
                    <div style={{ marginTop: "0.6rem", padding: "0.75rem", background: "#f8fafc", borderRadius: "10px", border: "1px solid #e2e8f0" }}>
                      <div style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "0.35rem", color: "#475569" }}>약물 알레르기 이력</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.7rem" }}>
                        {ALLERGY_OPTIONS.map((item) => (
                          <label key={item} style={{ fontSize: "0.76rem", background: "#fff", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "0.25rem 0.5rem", cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={selectedAllergies.includes(item)}
                              onChange={() => toggleAllergy(item)}
                              style={{ marginRight: "0.3rem" }}
                            />
                            {item}
                          </label>
                        ))}
                      </div>

                      <div style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "0.35rem", color: "#475569" }}>기저질환 및 특수 상태</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.7rem" }}>
                        {CONDITION_OPTIONS.map((cond) => (
                          <label key={cond.code} style={{ fontSize: "0.76rem", background: "#fff", border: "1px solid #cbd5e1", borderRadius: "8px", padding: "0.25rem 0.5rem", cursor: "pointer" }}>
                            <input
                              type="checkbox"
                              checked={selectedConditions.includes(cond.code)}
                              onChange={() => toggleCondition(cond.code)}
                              style={{ marginRight: "0.3rem" }}
                            />
                            {cond.label}
                          </label>
                        ))}
                      </div>

                      <div style={{ fontSize: "0.78rem", fontWeight: 700, marginBottom: "0.3rem", color: "#475569" }}>추가 특이사항 메모</div>
                      <textarea
                        className="form-control"
                        rows={2}
                        placeholder="발병 시점, 악화 요인 등을 자유롭게 입력하세요."
                        value={clinicalNote}
                        onChange={(e) => setClinicalNote(e.target.value)}
                      />
                    </div>
                  )}
                </div>

                {/* 병변 사진 업로드 */}
                <div className="form-group">
                  <label className="form-label">실제 병변 사진 파일 첨부</label>
                  <label className="upload-dropzone" style={{ display: "block" }}>
                    {imagePreviewUrl ? (
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem" }}>
                        <img
                          src={imagePreviewUrl}
                          alt="병변 미리보기"
                          style={{ width: "54px", height: "54px", objectFit: "cover", borderRadius: "8px", border: "1px solid #cbd5e1" }}
                        />
                        <div style={{ textAlign: "left", flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: "#0d6efd", fontSize: "0.84rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {imageFile?.name}
                          </div>
                          <div style={{ fontSize: "0.73rem", color: "#64748b", marginTop: "0.15rem" }}>
                            다른 사진으로 바꾸려면 클릭하세요
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setImageFile(null);
                            setImagePreviewUrl(null);
                          }}
                          style={{
                            border: "1px solid #fecaca",
                            background: "#fff",
                            color: "#dc2626",
                            borderRadius: "8px",
                            padding: "0.28rem 0.55rem",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            flexShrink: 0,
                          }}
                        >
                          ✕ 삭제
                        </button>
                      </div>
                    ) : (
                      <>
                        <div style={{ fontSize: "1.2rem", marginBottom: "0.2rem" }}>📷</div>
                        <div style={{ fontWeight: 700, color: "#0d6efd", fontSize: "0.84rem" }}>
                          클릭하여 피부 병변 사진 선택 (JPG, PNG)
                        </div>
                        <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: "0.15rem" }}>
                          미첨부 시 입력된 증상·문진 데이터 기반으로 분석됩니다
                        </div>
                      </>
                    )}
                    <input type="file" accept="image/*" style={{ display: "none" }} onChange={handleImageChange} />
                  </label>
                </div>

                {sampleNotice && (
                  <div style={{ marginBottom: "0.65rem", padding: "0.55rem 0.75rem", background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: "8px", fontSize: "0.78rem", color: "#1d4ed8", fontWeight: 600 }}>
                    ✨ {sampleNotice}
                  </div>
                )}

                <button type="submit" className="btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? "⏳ AI 정밀 스크리닝 분석 중..." : "🔍 AI 스크리닝 및 복약 가이드 분석 시작"}
                </button>
              </form>
            </section>

            {/* 좌측 하단 접이식 복약·도포 알림 스케줄러 */}
            <section className="card m-sec-form">
              <div
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", cursor: "pointer" }}
                onClick={() => setShowScheduler(!showScheduler)}
              >
                <span style={{ fontWeight: 800, fontSize: "0.92rem" }}>
                  ⏰ 복약 · 도포 알림 스케줄러 ({activeScheduleCount}건)
                </span>
                <span style={{ fontSize: "0.8rem", color: "#0d6efd", fontWeight: 700 }}>
                  {showScheduler ? "▲ 접기" : "▼ 펼치기"}
                </span>
              </div>

              {showScheduler && (
                <div style={{ marginTop: "0.85rem" }}>
                  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: "0.5rem" }}>
                    <button
                      type="button"
                      className="btn-outline"
                      style={{ fontSize: "0.75rem", padding: "0.25rem 0.6rem" }}
                      onClick={() => {
                        const msg = "⏰ [테스트] 리도멕스크림0.15% 도포 시간입니다. 보습제 도포 15분 후 얇게 펴 바르세요.";
                        setActiveAlertBanner(msg);
                      }}
                    >
                      🔔 알림 테스트
                    </button>
                  </div>

                  <form onSubmit={handleAddSchedule} style={{ display: "flex", flexDirection: "column", gap: "0.45rem", marginBottom: "0.85rem" }}>
                    <div style={{ display: "grid", gridTemplateColumns: "1.4fr 1fr", gap: "0.45rem" }}>
                      <input
                        className="form-control"
                        type="text"
                        placeholder="약품명"
                        value={newAlarmDrug}
                        onChange={(e) => setNewAlarmDrug(e.target.value)}
                        required
                      />
                      <input
                        className="form-control"
                        type="time"
                        value={newAlarmTime}
                        onChange={(e) => setNewAlarmTime(e.target.value)}
                        required
                      />
                    </div>
                    <input
                      className="form-control"
                      type="text"
                      placeholder="복약·도포 메모"
                      value={newAlarmNote}
                      onChange={(e) => setNewAlarmNote(e.target.value)}
                    />
                    <button type="submit" className="btn-outline" style={{ width: "100%", fontWeight: 700 }}>
                      + 새 복약 알림 등록
                    </button>
                  </form>

                  {schedules.length === 0 ? (
                    <div className="form-hint">등록된 복약 알림이 없습니다.</div>
                  ) : (
                    schedules.map((s) => (
                      <div
                        key={s.schedule_id}
                        className="med-item"
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: "0.5rem",
                          opacity: s.is_active ? 1 : 0.6,
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <strong style={{ color: s.is_active ? "#0d6efd" : "#64748b" }}>{s.alarm_time}</strong> · <strong>{s.drug_name}</strong>
                          <div className="form-hint" style={{ margin: 0 }}>{s.dosage_note}</div>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "0.35rem", flexShrink: 0 }}>
                          <button
                            type="button"
                            onClick={() => handleToggleSchedule(s.schedule_id)}
                            style={{
                              border: "none",
                              borderRadius: "8px",
                              padding: "0.34rem 0.62rem",
                              cursor: "pointer",
                              fontWeight: 700,
                              fontSize: "0.76rem",
                              background: s.is_active ? "#dcfce7" : "#fee2e2",
                              color: s.is_active ? "#166534" : "#991b1b",
                            }}
                          >
                            {s.is_active ? "🔔 ON" : "🔕 OFF"}
                          </button>
                          <button
                            type="button"
                            title="알림 삭제"
                            onClick={() => handleDeleteSchedule(s.schedule_id)}
                            style={{
                              border: "1px solid #fecaca",
                              borderRadius: "8px",
                              padding: "0.32rem 0.5rem",
                              background: "#fff",
                              color: "#dc2626",
                              cursor: "pointer",
                              fontSize: "0.78rem",
                              fontWeight: 700,
                            }}
                          >
                            🗑️
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </section>

            {/* 좌측 최하단 신뢰 · 개인정보 안심 원칙 카드 */}
            <section className="card m-sec-safety" style={{ padding: "1.15rem 1.25rem" }}>
              <div style={{ fontSize: "0.9rem", fontWeight: 800, color: "#0f172a", marginBottom: "0.7rem" }}>
                🛡️ 안심하고 이용하세요 · 안전 원칙
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "0.7rem 0.85rem" }}>
                  <strong style={{ fontSize: "0.82rem", color: "#1e293b", display: "block", marginBottom: "0.15rem" }}>🏛️ 식약처 · 심평원 기준 검증</strong>
                  <div style={{ fontSize: "0.76rem", color: "#64748b", lineHeight: 1.45 }}>e약은요 의약품 정보와 DUR 안전 기준을 바탕으로 부위 금기 및 중복 복약을 점검합니다.</div>
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "0.7rem 0.85rem" }}>
                  <strong style={{ fontSize: "0.82rem", color: "#1e293b", display: "block", marginBottom: "0.15rem" }}>🔒 민감 사진 안심 처리</strong>
                  <div style={{ fontSize: "0.76rem", color: "#64748b", lineHeight: 1.45 }}>비로그인 체험 시 진단 기록은 계정에 영구 귀속되지 않으며, 분석 목적 외 외부에 공개되지 않습니다.</div>
                </div>
                <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "10px", padding: "0.7rem 0.85rem" }}>
                  <strong style={{ fontSize: "0.82rem", color: "#1e293b", display: "block", marginBottom: "0.15rem" }}>🩺 진료 준비용 참고 리포트</strong>
                  <div style={{ fontSize: "0.76rem", color: "#64748b", lineHeight: 1.45 }}>병원 방문 전 증상과 보유 약물을 한 장의 PDF로 정리해 의료진과 빠르게 상담할 수 있습니다.</div>
                </div>
              </div>
            </section>
          </div>

          {/* 우측 열: 진행률, 안전 배너, 진료 준비 도구, 구역별 결과 리포트 */}
          <section className="mg-right-col">
            {taskStatus && (
              <div className="card no-print">
                <div className="progress-header">
                  <strong>🔬 AI 비동기 분석 파이프라인</strong>
                  <span className="badge-pill badge-info">{taskStatus.status}</span>
                </div>
                <div className="progress-track">
                  <div className="progress-fill" style={{ width: `${taskStatus.progress_percent || 0}%` }} />
                </div>
                <div className="form-hint" style={{ marginTop: "0.4rem" }}>{taskStatus.message}</div>
              </div>
            )}

            {isSubmitting && !report && (
              <div className="card no-print">
                <div className="mg-skeleton" style={{ height: "22px", width: "42%", marginBottom: "0.75rem" }} />
                <div className="mg-skeleton" style={{ height: "130px", marginBottom: "0.75rem" }} />
                <div className="mg-skeleton" style={{ height: "64px" }} />
              </div>
            )}

            {!report && !isSubmitting && <MainWelcomePanel onApplySample={handleApplySample} />}

            {report && (
              <>
                {/* 인쇄 전용 진료 요약 헤더 + 의료진 모바일 스캔 QR 코드 */}
                <div className="mg-print-sheet-header">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "0.74rem", fontWeight: 800, color: "#0d6efd", marginBottom: "0.2rem" }}>
                        MediGuide AI · 임상 의사결정 보조(CDSS) 참고 리포트
                      </div>
                      <h2 style={{ margin: "0 0 0.45rem 0", fontSize: "1.18rem", color: "#0f172a" }}>
                        🩺 피부과 외래 진료 참고용 문진 · AI 스크리닝 요약서
                      </h2>
                      <div style={{ fontSize: "0.81rem", color: "#334155", lineHeight: 1.55 }}>
                        <div>
                          <strong>환자명:</strong> {currentUser?.name || "게스트 환자"} ·{" "}
                          <strong>출력일시:</strong> {new Date().toLocaleString("ko-KR")}
                        </div>
                        <div>
                          <strong>발생부위:</strong> {BODY_PART_LABELS[bodyPart] || bodyPart} ·{" "}
                          <strong>가려움:</strong> {itchScore}/10 · <strong>통증:</strong> {painScore}/10
                        </div>
                        <div>
                          <strong>자각 증상:</strong> {symptoms.trim() || "국소 발진"}
                        </div>
                        <div>
                          <strong>보유 의약품:</strong> {medications.trim() || "없음"}
                        </div>
                        {(selectedAllergies.length > 0 || selectedConditionLabels.length > 0) && (
                          <div>
                            <strong>알레르기 · 특수상태:</strong>{" "}
                            {[...selectedAllergies, ...selectedConditionLabels].join(", ")}
                          </div>
                        )}
                      </div>
                    </div>

                    {shareLinkInfo?.share_url && (
                      <div
                        style={{
                          flexShrink: 0,
                          width: "126px",
                          background: "#ffffff",
                          border: "1px solid #cbd5e1",
                          borderRadius: "10px",
                          padding: "0.5rem",
                          textAlign: "center",
                        }}
                      >
                        {!qrLoadFailed ? (
                          <img
                            src={buildQrImageUrl(shareLinkInfo.share_url)}
                            alt="의료진 열람용 QR 코드"
                            style={{ width: "92px", height: "92px", display: "block", margin: "0 auto" }}
                          />
                        ) : (
                          <div style={{ fontSize: "0.68rem", color: "#475569", padding: "0.4rem 0", wordBreak: "break-all" }}>
                            {shareLinkInfo.share_url}
                          </div>
                        )}
                        <div style={{ fontSize: "0.7rem", fontWeight: 800, color: "#0f172a", marginTop: "0.3rem" }}>
                          📱 의료진 열람 QR
                        </div>
                        <div style={{ fontSize: "0.62rem", color: "#64748b", lineHeight: 1.3, marginTop: "0.1rem" }}>
                          스캔 시 컬러 히트맵 확인 (24h)
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* 최상단 안전 경고 존 (항상 우선 노출) */}
                <EmergencyTriageBanner triage={report.triage} />

                {showFallbackUrgentBanner && (
                  <div className="alert-box alert-danger" style={{ wordBreak: "keep-all" }}>
                    <div className="alert-title">
                      {reportRiskLevel === "EMERGENCY_ER"
                        ? "🚨 [즉시 응급 진료 권장] 고위험 병변 및 급성 위험 징후 감지"
                        : "⚠️ [전문의 우선 진료 권장] 고강도 통증 또는 중등도 이상 소견 감지"}
                    </div>
                    <div style={{ fontSize: "0.86rem", lineHeight: 1.5 }}>
                      고열·광범위 수포·심한 통증(8점 이상) 또는 고위험 병변 소견이 확인되었습니다. 자가 연고 도포를 중단하고 가까운 피부과 전문의 또는 응급실을 방문해 진료받으세요.
                    </div>
                  </div>
                )}

                <PersonalDurBanner
                  personalAlerts={report.guide?.personal_safety_alerts}
                  duplicateAlerts={report.guide?.duplicate_therapy_alerts}
                />

                {(report.guide?.dur_warnings || []).map((warn, i) => (
                  <div key={i} className="alert-box alert-danger">
                    <div className="alert-title">🚨 [DUR 안전 경고 - {warn.drug_name}]</div>
                    <div style={{ fontSize: "0.86rem" }}>{warn.warning_message || warn.message}</div>
                  </div>
                ))}

                {/* 진료 준비 및 가족 공유 도구 모음 */}
                <div className="card no-print">
                  <div style={{ fontWeight: 800, fontSize: "0.94rem", marginBottom: "0.2rem" }}>🏥 진료 준비 및 가족 공유 도구</div>
                  <div className="form-hint" style={{ marginBottom: "0.75rem" }}>
                    병원 진료 시 PDF로 출력(QR 코드 자동 포함)해 보여주거나, 주변 피부과·약국 및 가족 공유 링크를 이용하세요.
                  </div>
                  <div className="action-toolbar">
                    <button
                      type="button"
                      className="tool-btn tool-btn-blue"
                      onClick={handlePrintReport}
                      disabled={isPreparingPrint}
                    >
                      {isPreparingPrint ? "⏳ QR · 인쇄 준비 중..." : "🖨️ 진료용 PDF / 인쇄"}
                    </button>
                    <a
                      className="tool-btn tool-btn-teal"
                      href="https://map.naver.com/p/search/피부과"
                      target="_blank"
                      rel="noreferrer"
                    >
                      🏥 주변 피부과
                    </a>
                    <a
                      className="tool-btn tool-btn-pink"
                      href="https://map.naver.com/p/search/약국"
                      target="_blank"
                      rel="noreferrer"
                    >
                      💊 주변 약국
                    </a>
                    <button type="button" className="tool-btn tool-btn-dark" onClick={handleCreateShareLink}>
                      🔗 가족 공유 링크
                    </button>
                  </div>

                  {shareLinkInfo && (
                    <div style={{ marginTop: "0.75rem", padding: "0.75rem 0.9rem", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: "10px", fontSize: "0.82rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", flexWrap: "wrap" }}>
                      <div style={{ flex: 1, minWidth: "200px" }}>
                        <strong style={{ color: "#15803d" }}>✅ 보호자 · 의료진 안심 공유 링크 및 QR 코드가 준비되었습니다!</strong>
                        <div style={{ marginTop: "0.25rem", wordBreak: "break-all", color: "#334155" }}>{shareLinkInfo.share_url}</div>
                        <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: "0.2rem" }}>
                          🖨️ 진료용 PDF / 인쇄 시 우측 상단에 이 QR 코드가 함께 출력됩니다.
                        </div>
                      </div>
                      {!qrLoadFailed && (
                        <img
                          src={buildQrImageUrl(shareLinkInfo.share_url)}
                          alt="공유 링크 QR 코드"
                          onError={() => setQrLoadFailed(true)}
                          style={{ width: "68px", height: "68px", background: "#fff", padding: "4px", borderRadius: "8px", border: "1px solid #bbf7d0" }}
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* 소비자 맞춤 3구역 전환 탭 바 */}
                <div className="mg-zone-tabs no-print" role="tablist" aria-label="분석 결과 구역 선택">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={reportZone === "screening"}
                    className={`mg-zone-btn ${reportZone === "screening" ? "active" : ""}`}
                    onClick={() => setReportZone("screening")}
                  >
                    <span>🔬 1. AI 병변 분석</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={reportZone === "medication"}
                    className={`mg-zone-btn ${reportZone === "medication" ? "active" : ""}`}
                    onClick={() => setReportZone("medication")}
                  >
                    <span>💊 2. 연고 정량 · 복약법</span>
                    {medCount > 0 && <span className="mg-zone-badge">{medCount}종</span>}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={reportZone === "lifestyle"}
                    className={`mg-zone-btn ${reportZone === "lifestyle" ? "active" : ""}`}
                    onClick={() => setReportZone("lifestyle")}
                  >
                    <span>🩺 3. 생활 관리 · 진료 질문</span>
                  </button>
                </div>

                {/* 구역 1: AI 병변 스크리닝 & Grad-CAM 히트맵 */}
                <div
                  className="mg-report-zone-panel"
                  style={{ display: reportZone === "screening" ? "block" : "none" }}
                >
                  <div className="card">
                    {(() => {
                      const rawLevel = report.triage?.triage_level || report.screening?.risk_level || "ROUTINE_OUTPATIENT";
                      const levelLabelMap = {
                        EMERGENCY_ER: "🚨 즉시 응급 진료 권장",
                        HIGH_URGENT: "⚠️ 우선 전문의 진료 권장",
                        HIGH: "⚠️ 우선 전문의 진료 권장",
                        ROUTINE_OUTPATIENT: "🩺 일반 외래 진료 권장",
                        MEDIUM: "🩺 일반 외래 진료 권장",
                        SELF_CARE: "🌿 경과 관찰 및 보습 관리",
                        LOW: "🌿 경과 관찰 및 보습 관리",
                      };
                      const isUrgent = rawLevel === "EMERGENCY_ER" || rawLevel === "HIGH_URGENT" || rawLevel === "HIGH";
                      return (
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.85rem" }}>
                          <h2 className="card-title" style={{ margin: 0 }}>AI 병변 스크리닝 & 의심 부위 시각화</h2>
                          <span className={`badge-pill ${isUrgent ? "badge-danger" : "badge-info"}`}>
                            {levelLabelMap[rawLevel] || rawLevel}
                          </span>
                        </div>
                      );
                    })()}

                    <div className="screening-grid">
                      <div>
                        <div className="gradcam-frame">
                          {(imagePreviewUrl || report.screening?.original_image_url) ? (
                            <img
                              src={imagePreviewUrl || resolveImageUrl(report.screening?.original_image_url)}
                              alt="병변 원본"
                              className="gradcam-base"
                            />
                          ) : (
                            <div className="gradcam-base" style={{ background: "radial-gradient(circle at 50% 45%, #f1b5b5 0%, #e2a4a4 55%, #d69898 100%)" }} />
                          )}
                          {(report.screening?.gradcam_image_url || report.screening?.gradcam_overlay_base64) && (
                            <img
                              src={
                                report.screening?.gradcam_image_url
                                  ? resolveImageUrl(report.screening.gradcam_image_url)
                                  : `data:image/png;base64,${report.screening.gradcam_overlay_base64}`
                              }
                              alt="Grad-CAM 히트맵"
                              className="gradcam-overlay"
                              style={{ opacity: heatmapOpacity }}
                            />
                          )}
                        </div>
                        <div className="no-print" style={{ marginTop: "0.55rem", textAlign: "center" }}>
                          <label className="form-label" style={{ fontSize: "0.78rem" }}>
                            히트맵 투명도 조절: {Math.round(heatmapOpacity * 100)}%
                          </label>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={heatmapOpacity}
                            onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                            style={{ width: "85%" }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="disease-highlight">
                          <div className="form-hint">1순위 예측 소견</div>
                          <h3 className="disease-name">
                            {(() => {
                              const rawProb =
                                typeof report.screening?.primary_confidence === "number"
                                  ? report.screening.primary_confidence
                                  : report.screening?.top3_candidates && report.screening.top3_candidates[0]
                                    ? report.screening.top3_candidates[0].probability
                                    : null;
                              const pctText =
                                typeof rawProb === "number" && !Number.isNaN(rawProb)
                                  ? `${(rawProb * 100).toFixed(1)}%`
                                  : null;
                              return `${report.screening.primary_disease_name}${pctText ? ` (${pctText})` : ""}`;
                            })()}
                          </h3>
                          <div style={{ fontSize: "0.86rem", color: "#475569", lineHeight: 1.55, wordBreak: "keep-all" }}>
                            {report.screening.visual_findings_summary || report.screening.visual_finding_summary}
                          </div>
                        </div>

                        <div className="form-label">후보 질환 확률 분포 (Top-3)</div>
                        {report.screening.top3_candidates.map((c, idx) => (
                          <div key={idx} className="top3-item">
                            <div className="top3-label">
                              <span>{c.disease_name}</span>
                              <strong>{(c.probability * 100).toFixed(1)}%</strong>
                            </div>
                            <div className="mini-track">
                              <div className="mini-fill" style={{ width: `${c.probability * 100}%` }} />
                            </div>
                          </div>
                        ))}

                        <div className="no-print" style={{ marginTop: "0.9rem", textAlign: "right" }}>
                          <button
                            type="button"
                            className="btn-outline"
                            style={{ fontSize: "0.8rem", fontWeight: 700, color: "#0d6efd", borderColor: "#bfdbfe", background: "#eff6ff" }}
                            onClick={() => setReportZone("medication")}
                          >
                            다음: 연고 적정량 · 복약법 보기 →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 구역 2: 연고 적정량(FTU) 및 보유 의약품 복약 가이드 (2열 카드 배치) */}
                <div
                  className="mg-report-zone-panel"
                  style={{ display: reportZone === "medication" ? "block" : "none" }}
                >
                  <div className="card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.85rem" }}>
                      <h2 className="card-title" style={{ margin: 0 }}>연고 적정량(FTU) 및 맞춤형 복약 가이드</h2>
                      <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#0369a1", background: "#e0f2fe", border: "1px solid #bae6fd", borderRadius: "999px", padding: "0.26rem 0.72rem" }}>
                        식약처 e약은요 · 심평원 DUR 검증
                      </span>
                    </div>

                    <div className="ftu-box" style={{ wordBreak: "keep-all" }}>
                      <strong>
                        📏 권장 도포량 ({report.guide.ftu_dosage_guide.body_part_label}): {report.guide.ftu_dosage_guide.recommended_ftu} FTU
                        {typeof (report.guide.ftu_dosage_guide.estimated_grams ?? report.guide.ftu_dosage_guide.recommended_grams) === "number"
                          ? ` (${report.guide.ftu_dosage_guide.estimated_grams ?? report.guide.ftu_dosage_guide.recommended_grams}g)`
                          : ""}
                      </strong>
                      <div style={{ marginTop: "0.25rem", lineHeight: 1.5 }}>{report.guide.ftu_dosage_guide.instruction}</div>
                    </div>

                    <div className="mg-med-grid">
                      {report.guide.medication_guide.map((m, idx) => {
                        const { gradeBadge, lines } = parseMedicationSummary(m.guidance_summary);
                        const isHighPotency = gradeBadge.includes("1등급") || gradeBadge.includes("초강력");
                        return (
                          <div key={idx} className="med-item" style={{ margin: 0, padding: "0.95rem 1.05rem", wordBreak: "keep-all" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "0.45rem", marginBottom: "0.5rem" }}>
                              <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "0.4rem" }}>
                                <strong style={{ fontSize: "0.96rem", color: "#0f172a" }}>💊 {m.drug_name}</strong>
                                {gradeBadge && (
                                  <span
                                    style={{
                                      fontSize: "0.72rem",
                                      fontWeight: 700,
                                      padding: "0.16rem 0.5rem",
                                      borderRadius: "999px",
                                      background: isHighPotency ? "#fee2e2" : "#e0f2fe",
                                      color: isHighPotency ? "#b91c1c" : "#0369a1",
                                      border: isHighPotency ? "1px solid #fecaca" : "1px solid #bae6fd",
                                    }}
                                  >
                                    {gradeBadge}
                                  </span>
                                )}
                              </div>

                              <button
                                type="button"
                                className="no-print"
                                onClick={() => handleQuickAddSchedule(m.drug_name, lines[1]?.value || lines[0]?.value)}
                                style={{
                                  border: "1px solid #bae6fd",
                                  background: "#f0f9ff",
                                  color: "#0369a1",
                                  borderRadius: "6px",
                                  padding: "0.22rem 0.55rem",
                                  fontSize: "0.74rem",
                                  fontWeight: 700,
                                  cursor: "pointer",
                                }}
                              >
                                {schedules.some((s) => s.drug_name === m.drug_name) ? "✓ 알림 등록됨" : "⏰ + 알림 등록"}
                              </button>
                            </div>

                            <div style={{ marginBottom: "0.45rem" }}>
                              <span style={{ fontSize: "0.74rem", color: "#475569", background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: "6px", padding: "0.18rem 0.5rem" }}>
                                성분: {m.ingredient}
                              </span>
                            </div>

                            <ul style={{ margin: 0, paddingLeft: "1.05rem", display: "flex", flexDirection: "column", gap: "0.26rem", fontSize: "0.82rem", color: "#334155", lineHeight: 1.5 }}>
                              {lines
                                .filter((line) => {
                                  const v = (line.value || "").trim();
                                  if (!v || v.startsWith("[")) return false;
                                  if (v === m.drug_name || v === m.ingredient) return false;
                                  return true;
                                })
                                .map((line, lIdx) => {
                                  const cleanLabel = (line.label || "").replace(/^[^\]]*\]\s*/, "");
                                  const cleanValue = (line.value || "").replace(/^[^\]]*\]\s*/, "");
                                  return (
                                    <li key={lIdx}>
                                      {cleanLabel && <strong style={{ color: "#0f172a" }}>{cleanLabel}: </strong>}
                                      <span>{cleanValue}</span>
                                    </li>
                                  );
                                })}
                            </ul>
                          </div>
                        );
                      })}
                    </div>

                    <div className="no-print" style={{ marginTop: "0.9rem", textAlign: "right" }}>
                      <button
                        type="button"
                        className="btn-outline"
                        style={{ fontSize: "0.8rem", fontWeight: 700, color: "#0d6efd", borderColor: "#bfdbfe", background: "#eff6ff" }}
                        onClick={() => setReportZone("lifestyle")}
                      >
                        다음: 생활 관리 · 진료 질문 보기 →
                      </button>
                    </div>
                  </div>
                </div>

                {/* 구역 3: 생활 관리 수칙 · 의료진 질문 가이드 */}
                <div
                  className="mg-report-zone-panel"
                  style={{ display: reportZone === "lifestyle" ? "block" : "none" }}
                >
                  <div className="card">
                    <h2 className="card-title" style={{ marginBottom: "0.75rem" }}>일상 피부 관리 및 병원 진료 질문 가이드</h2>
                    <ClinicalGuideCard
                      lifestyleAdvice={report.guide?.lifestyle_guide || report.guide?.lifestyle_advice}
                      doctorQuestions={report.guide?.doctor_questions}
                      ragReferences={report.guide?.retrieved_sources || report.guide?.rag_references}
                    />
                  </div>
                </div>

                {/* 의학적 면책 조항 배너 */}
                <div style={{ padding: "0.75rem 1rem", background: "#f1f5f9", border: "1px solid #e2e8f0", borderRadius: "10px", fontSize: "0.78rem", color: "#64748b", wordBreak: "keep-all" }}>
                  ※ 본 결과는 AI 분석에 기반한 참고용 정보이며, 의사의 전문적인 의학적 진단을 대체할 수 없습니다.
                </div>
              </>
            )}
          </section>
        </main>
      )}

      {/* 화면 우측 하단 접이식 AI 복약·생활 Q&A 상담 플로팅 위젯 */}
      <aside className="no-print floating-chat-dock">
        <details style={{ position: "relative" }}>
          <summary
            style={{
              listStyle: "none",
              display: "inline-flex",
              alignItems: "center",
              gap: "0.55rem",
              background: "linear-gradient(135deg, #0d6efd 0%, #0a4296 100%)",
              color: "#ffffff",
              borderRadius: "999px",
              padding: "0.85rem 1.35rem",
              fontSize: "0.94rem",
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 8px 24px rgba(13, 110, 253, 0.35)",
              userSelect: "none",
            }}
          >
            <span>💬 AI 복약 · 피부 상담</span>
          </summary>
          <div style={{ marginTop: "0.65rem" }}>
            <ReportChatBox report={report} bodyPart={bodyPart} />
          </div>
        </details>
      </aside>

      <AppFooter />
      {toastMsg && <div className="toast-banner">{toastMsg}</div>}
    </div>
  );
}