import React, { useState, useEffect, useRef } from "react";
import "./App.css";
import EmergencyTriageBanner from "./EmergencyTriageBanner";
import ClinicalGuideCard from "./ClinicalGuideCard";
import MedicationGuideCard, { getFilteredMedicationGuide } from "./MedicationGuideCard";
import ReportChatBox from "./ReportChatBox";
import MainWelcomePanel from "./MainWelcomePanel";
import AppFooter from "./AppFooter";
import HistoryDashboard from "./HistoryDashboard";
import MedicationSchedulerCard from "./MedicationSchedulerCard";
import DrugReferencePanel from "./DrugReferencePanel";
import {
  BODY_PART_LABELS,
  ALLERGY_OPTIONS,
  CONDITION_OPTIONS,
  QUICK_MED_CHIPS,
  QUICK_SYMPTOM_CHIPS,
  ONSET_DURATION_OPTIONS,
  ITCH_STAGE_OPTIONS,
  PAIN_STAGE_OPTIONS,
  isCompletedHistoryItem,
  buildQrImageUrl,
  getSmartMedicationHints,
} from "./intakeHelpers";

const API_BASE =
  import.meta.env.VITE_API_BASE_URL && !import.meta.env.VITE_API_BASE_URL.includes("localhost")
    ? import.meta.env.VITE_API_BASE_URL
    : `https://${window.location.hostname}:8000`;

const MAX_IMAGE_SIZE_MB = 10;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const validateImageFile = (file) => {
  if (!file) return "파일이 선택되지 않았습니다.";
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "JPG, PNG, WebP 형식의 이미지 파일만 업로드할 수 있습니다.";
  }
  if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
    return `이미지 용량은 최대 ${MAX_IMAGE_SIZE_MB}MB 이하만 지원합니다.`;
  }
  return null;
};

const resolveImageUrl = (rawUrl) => {
  if (!rawUrl) return "";
  if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://") || rawUrl.startsWith("blob:")) {
    return rawUrl;
  }
  return `${API_BASE}${rawUrl.startsWith("/") ? rawUrl : `/${rawUrl}`}`;
};

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authPregnant, setAuthPregnant] = useState(false);

  const [activeTab, setActiveTab] = useState("analyze");
  const [historyList, setHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [compareIds, setCompareIds] = useState([]);
  const [largeText, setLargeText] = useState(false);

  useEffect(() => {
    document.documentElement.style.fontSize = largeText ? "18.5px" : "";
    return () => {
      document.documentElement.style.fontSize = "";
    };
  }, [largeText]);

  const [bodyPart, setBodyPart] = useState("TRUNK");
  const [onsetDuration, setOnsetDuration] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [itchScore, setItchScore] = useState(0);
  const [painScore, setPainScore] = useState(0);
  const [medications, setMedications] = useState("");
  const [medCategory, setMedCategory] = useState("ALL");
  const [showAllMedChips, setShowAllMedChips] = useState(false);
  const [selectedAllergies, setSelectedAllergies] = useState([]);
  const [selectedConditions, setSelectedConditions] = useState([]);
  const [clinicalNote, setClinicalNote] = useState("");
  const [showExtraIntake, setShowExtraIntake] = useState(false);
  const [agreedConsent, setAgreedConsent] = useState(false);

  const [imageFile, setImageFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [heatmapOpacity, setHeatmapOpacity] = useState(0.65);

  const [ocrLoading, setOcrLoading] = useState(false);
  const ocrInputRef = useRef(null);
  const lesionInputRef = useRef(null);
  const autoSubmitLesionRef = useRef(false);
  const chatDockRef = useRef(null);
  const [queuedChatQuestion, setQueuedChatQuestion] = useState(null);

  const handleAskAiFromGuide = (questionText) => {
    if (chatDockRef.current) {
      chatDockRef.current.open = true;
    }
    setQueuedChatQuestion({ id: Date.now(), text: questionText });
  };

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentTaskId, setCurrentTaskId] = useState(null);
  const [taskStatus, setTaskStatus] = useState(null);
  const [report, setReport] = useState(null);
  const [sampleNotice, setSampleNotice] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [mobileTab, setMobileTab] = useState("form");
  const [reportZone, setReportZone] = useState("screening");
  const [openPersonalIdx, setOpenPersonalIdx] = useState(null);

  const triggerToast = (msg) => {
    setToastMsg(msg);
    window.clearTimeout(window.__mediguideToastTimer);
    window.__mediguideToastTimer = window.setTimeout(() => {
      setToastMsg("");
    }, 2600);
  };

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
      .catch((err) => triggerToast("⚠️ " + err.message));
  }, []);

  const [schedules, setSchedules] = useState([]);
  const [activeAlertBanner, setActiveAlertBanner] = useState(null);
  const [showScheduler, setShowScheduler] = useState(false);
  const triggeredMinuteRef = useRef("");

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

  useEffect(() => {
    const handleBeforePrint = () => {
      document.querySelectorAll(".mg-report-zone-panel details").forEach((el) => {
        el.setAttribute("open", "true");
      });
    };
    window.addEventListener("beforeprint", handleBeforePrint);
    return () => window.removeEventListener("beforeprint", handleBeforePrint);
  }, []);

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

  const fetchHistory = async () => {
    const token = localStorage.getItem("mediguide_token");
    if (!token) {
      setHistoryList([]);
      setCompareIds([]);
      setLoadingHistory(false);
      return;
    }

    setLoadingHistory(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/history?limit=30`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setHistoryList(data);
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

  const handleCreateSchedule = async (schedulePayload) => {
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
        body: JSON.stringify(schedulePayload),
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

  const handleApplySample = (sample) => {
    setBodyPart(sample.bodyPart === "ARM" ? "UPPER_EXTREMITY" : sample.bodyPart);
    setOnsetDuration(sample.onsetDuration || "");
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

  const handleResetCase = () => {
    setItchScore(0);
    setPainScore(0);
    setBodyPart("TRUNK");
    setOnsetDuration("");
    setReport(null);
    setTaskStatus(null);
    setCurrentTaskId(null);
    setShareLinkInfo(null);
    setQrLoadFailed(false);
    setImageFile(null);
    setImagePreviewUrl(null);
    setSymptoms("");
    setMedications("");
    setShowAllMedChips(false);
    setSelectedAllergies([]);
    setSelectedConditions([]);
    setClinicalNote("");
    setSampleNotice("");
    setReportZone("screening");
    triggerToast("🔄 입력 내용이 초기화되었습니다");
  };

  const handleOcrFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fileError = validateImageFile(file);
    if (fileError) {
      triggerToast("⚠️ " + fileError);
      e.target.value = "";
      return;
    }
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
        triggerToast(`✅ OCR 인식 완료: ${data.detected_medications.join(", ")}`);
      } else {
        triggerToast("⚠️ 처방전에서 등록된 피부과 약품명을 찾지 못했습니다.");
      }
    } catch (err) {
      triggerToast("❌ 처방전 OCR 처리 오류: " + err.message);
    } finally {
      setOcrLoading(false);
      e.target.value = "";
    }
  };

  const runAnalysisSubmission = async (overrideFile = null) => {
    const targetFile = overrideFile || imageFile;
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
      if (targetFile) {
        const imgForm = new FormData();
        imgForm.append("file", targetFile);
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
      const combinedClinicalNote = [
        onsetDuration ? `[발병 시기: ${onsetDuration}]` : "",
        clinicalNote.trim(),
      ]
        .filter(Boolean)
        .join(" ");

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
          clinical_note: combinedClinicalNote,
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

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) {
      autoSubmitLesionRef.current = false;
      return;
    }
    const fileError = validateImageFile(file);
    if (fileError) {
      triggerToast("⚠️ " + fileError);
      autoSubmitLesionRef.current = false;
      e.target.value = "";
      return;
    }
    setImageFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));

    if (autoSubmitLesionRef.current) {
      autoSubmitLesionRef.current = false;
      if (!agreedConsent) {
        triggerToast("⚠️ 사진이 첨부되었습니다. 아래 민감정보·면책 동의 후 분석을 시작해 주세요.");
        return;
      }
      runAnalysisSubmission(file);
    }
  };

  const handleSubmitAnalysis = async (e) => {
    e.preventDefault();
    if (!agreedConsent) {
      triggerToast("⚠️ 민감 건강정보 처리 및 의료 면책 안내에 동의해 주세요.");
      return;
    }
    await runAnalysisSubmission();
  };

  useEffect(() => {
    if (!report || !report.screening || !report.guide) return;

    const baseScreening = report._baseScreening || report.screening;
    const baseGuide = report._baseGuide || report.guide;
    const pScore = Number(painScore) || 0;
    const iScore = Number(itchScore) || 0;

    let liveRisk = baseScreening.risk_level;
    if (pScore >= 8) {
      liveRisk = "EMERGENCY_ER";
    } else if (pScore >= 6 || iScore >= 8) {
      if (liveRisk === "LOW" || liveRisk === "MODERATE") {
        liveRisk = "HIGH_URGENT";
      }
    }

    const baseWarnings = (baseGuide.dur_warnings || []).filter(
      (w) => w.warning_type !== "LIVE_PAIN_TRIAGE" && w.warning_type !== "LIVE_ITCH_TRIAGE"
    );
    const liveWarnings = [...baseWarnings];

    if (pScore >= 8) {
      liveWarnings.unshift({
        severity: "HIGH",
        warning_type: "LIVE_PAIN_TRIAGE",
        drug_name: `극심한 통증 (${pScore}/10점) 실시간 감지`,
        message: `통증 지수가 ${pScore}/10점으로 상향되었습니다. 극심한 통증이 동반된 병변은 화상·대상포진·2차 세균 감염 감별이 우선이므로 스테로이드 연고 자가 도포를 중단하고 즉시 전문의 진료를 받으세요.`,
        source_id: "LIVE_SYMPTOM_TRIAGE",
      });
    }

    if (iScore >= 8) {
      liveWarnings.unshift({
        severity: "MODERATE",
        warning_type: "LIVE_ITCH_TRIAGE",
        drug_name: `심한 소양증 · 가려움 (${iScore}/10점) 실시간 감지`,
        message: `가려움 지수가 ${iScore}/10점으로 매우 높습니다. 긁어서 피부 장벽이 손상되면 2차 세균 감염(농가진 등)으로 악화될 수 있으니 냉찜질과 무향료 보습제를 우선 적용하고, 항히스타민제·외용제 용법을 확인하세요.`,
        source_id: "LIVE_SYMPTOM_TRIAGE",
      });
    }

    const baseLifestyle = (baseGuide.lifestyle_guide || []).filter(
      (tip) => !String(tip).startsWith("[실시간 지수 반영]")
    );
    const liveLifestyle = [...baseLifestyle];

    if (pScore >= 8) {
      liveLifestyle.unshift(
        `[실시간 지수 반영] 통증 지수 ${pScore}/10점 단계에서는 임의 연고나 민간요법을 피하고 멸균 거즈 보호 후 빠른 전문의 진료를 권장합니다.`
      );
    }
    if (iScore >= 7) {
      liveLifestyle.unshift(
        `[실시간 지수 반영] 가려움 지수 ${iScore}/10점 단계에서는 긁음으로 인한 2차 감염 방지를 위해 10분 이내 냉찜질과 무향료 보습제 도포를 우선 시행하세요.`
      );
    }

    setReport((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        _baseScreening: baseScreening,
        _baseGuide: baseGuide,
        screening: {
          ...baseScreening,
          primary_disease_name:
            pScore >= 8
              ? "급성 외상·화상 또는 수포성 병변 의심 (전문의 감별 필요)"
              : baseScreening.primary_disease_name,
          risk_level: liveRisk,
        },
        guide: {
          ...baseGuide,
          dur_warnings: liveWarnings,
          lifestyle_guide: liveLifestyle,
        },
      };
    });
  }, [painScore, itchScore]);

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

  const smartHints = getSmartMedicationHints({
    symptoms,
    bodyPart,
    itchScore,
    painScore,
  });

  const { safeMedicationGuide, filteredRefNotices } = getFilteredMedicationGuide({
    report,
    symptoms,
    bodyPart,
    itchScore,
    painScore,
    selectedAllergies,
    selectedConditions,
  });

  const activeScheduleCount = schedules.filter((s) => s.is_active).length;
  const medCount = safeMedicationGuide.length;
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

  const currentSymptomList = symptoms
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const currentMedList = medications
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const sortedMedChips = [...QUICK_MED_CHIPS]
    .filter((item) => {
      if (medCategory === "ALL") return true;
      return typeof item === "object" && item.cat === medCategory;
    })
    .sort((a, b) => {
      const aRec = smartHints.recommendedMeds.includes(a.name) ? 1 : 0;
      const bRec = smartHints.recommendedMeds.includes(b.name) ? 1 : 0;
      return bRec - aRec;
    });

  const displayedMedChips = showAllMedChips ? sortedMedChips : sortedMedChips.slice(0, 6);

  const allDurWarnings = report?.guide?.dur_warnings || [];
  const personalCondWarnings = allDurWarnings.filter(
    (w) =>
      w.source_id === "PERSONAL_CONDITION_DUR" ||
      w.source_id === "PERSONAL_ALLERGY_DUR" ||
      String(w.warning_type || "").startsWith("PERSONAL_") ||
      String(w.warning_type || "").startsWith("ALLERGY_") ||
      [
        "PREGNANCY_STEROID_CAUTION",
        "PREGNANCY_GENERAL_NOTICE",
        "PEDIATRIC_SAFETY_CAUTION",
        "DIABETES_SKIN_CAUTION",
        "CARDIOVASCULAR_CAUTION",
        "OCULAR_STEROID_CAUTION",
      ].includes(w.warning_type)
  );
  const topUrgentWarnings = allDurWarnings.filter(
    (w) =>
      w.source_id === "CLINICAL_SAFETY_TRIAGE" ||
      w.source_id === "LIVE_SYMPTOM_TRIAGE" ||
      w.warning_type === "ACUTE_TRAUMA_OR_BURN_CONTRAINDICATION"
  );
  const medDurWarnings = allDurWarnings.filter(
    (w) => !personalCondWarnings.includes(w) && !topUrgentWarnings.includes(w)
  );
  const isMobileScreen =
    typeof window !== "undefined" &&
    (window.innerWidth <= 768 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent));


  return (
    <div className={`app-shell mobile-view-${mobileTab}${largeText ? " large-text" : ""}`}>
      <style>{`
        @media (min-width: 1024px) {
          .main-grid {
            max-width: 1380px !important;
            grid-template-columns: minmax(340px, 400px) minmax(0, 1fr) !important;
            align-items: start;
          }
        }
        .mg-right-col {
          width: 100%;
          min-width: 0;
        }
        .mg-drug-page-wrap aside {
          max-height: none !important;
        }
        html, body, #root, .app-shell {
          width: 100%;
          max-width: 100%;
          overflow-x: hidden;
          box-sizing: border-box;
        }
        .top-nav, footer {
          width: 100% !important;
          max-width: 100% !important;
          box-sizing: border-box;
        }
        .top-nav.mg-web-header {
          position: sticky;
          top: 0;
          z-index: 40;
          background: rgba(255, 255, 255, 0.95) !important;
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border-bottom: 1px solid #ccfbf1 !important;
          box-shadow: 0 4px 20px rgba(15, 23, 42, 0.04) !important;
          color: #0f172a !important;
          padding: 0.72rem 1.5rem !important;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 1rem;
        }
        .mg-web-header .brand-box {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          transition: transform 0.14s ease;
        }
        .mg-web-header .brand-box:hover {
          transform: translateY(-1px);
        }
        .mg-web-header .brand-logo {
          width: 42px;
          height: 42px;
          border-radius: 12px;
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%) !important;
          color: #ffffff !important;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 1.3rem;
          box-shadow: 0 4px 14px rgba(15, 118, 110, 0.26);
          flex-shrink: 0;
        }
        .mg-web-auth-btn {
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%) !important;
          color: #ffffff !important;
          border: none !important;
          border-radius: 10px !important;
          padding: 0.44rem 0.92rem !important;
          font-size: 0.81rem !important;
          font-weight: 700 !important;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(15, 118, 110, 0.24);
          transition: transform 0.14s ease, box-shadow 0.16s ease, filter 0.16s ease;
          white-space: nowrap;
        }
        .mg-web-auth-btn:hover {
          transform: translateY(-1px);
          filter: brightness(1.06);
          box-shadow: 0 6px 16px rgba(15, 118, 110, 0.32);
        }
        .mg-nav-util-btn {
          transition: transform 0.14s ease, border-color 0.15s ease, background-color 0.15s ease, color 0.15s ease, box-shadow 0.15s ease;
        }
        .mg-nav-util-btn:hover {
          transform: translateY(-1px);
          border-color: #5eead4 !important;
          background: #f0fdfa !important;
          color: #0f766e !important;
          box-shadow: 0 3px 10px rgba(15, 118, 110, 0.1);
        }
        .mg-chat-fab {
          list-style: none;
          display: inline-flex;
          align-items: center;
          gap: 0.55rem;
          background: linear-gradient(135deg, #0b2545 0%, #0d6efd 58%, #0f766e 100%);
          color: #ffffff;
          border: 1px solid rgba(255, 255, 255, 0.22);
          border-radius: 999px;
          padding: 0.85rem 1.38rem;
          font-size: 0.94rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 10px 26px rgba(11, 37, 69, 0.34);
          user-select: none;
          transition: transform 0.16s ease, box-shadow 0.18s ease, filter 0.16s ease;
        }
        .mg-chat-fab:hover {
          transform: translateY(-2px);
          filter: brightness(1.06);
          box-shadow: 0 14px 30px rgba(15, 118, 110, 0.38);
        }
        .mg-web-header .brand-title {
          margin: 0;
          font-size: 1.24rem !important;
          font-weight: 800 !important;
          letter-spacing: -0.02em;
          color: #0f172a !important;
          display: flex;
          align-items: center;
          gap: 0.35rem;
        }
        .mg-web-header .brand-sub {
          margin: 0.12rem 0 0 0;
          font-size: 0.76rem !important;
          font-weight: 500;
          color: #64748b !important;
        }
        .mg-web-header .tab-group {
          background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%) !important;
          border: 1px solid #ccfbf1;
          padding: 0.24rem;
          border-radius: 12px;
        }
        .mg-web-header .tab-btn {
          color: #475569 !important;
          font-weight: 700;
          border-radius: 9px;
          transition: color 0.15s ease, background-color 0.15s ease, transform 0.14s ease;
        }
        .mg-web-header .tab-btn:hover {
          color: #0f766e !important;
        }
        .mg-web-header .tab-btn.active {
          background: #ffffff !important;
          color: #0f766e !important;
          box-shadow: 0 2px 8px rgba(15, 118, 110, 0.12) !important;
        }
        .mg-nav-divider {
          width: 1px;
          height: 22px;
          background: #e2e8f0;
          margin: 0 0.15rem;
        }
        .modal-card .form-control {
          border: 1px solid #cbd5e1;
          border-radius: 9px;
          transition: border-color 0.16s ease, box-shadow 0.18s ease;
        }
        .modal-card .form-control:focus {
          outline: none !important;
          border-color: #0f766e !important;
          box-shadow: 0 0 0 3.5px rgba(15, 118, 110, 0.16) !important;
        }
        .modal-card .btn-primary {
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%) !important;
          border: none !important;
          border-radius: 10px !important;
          box-shadow: 0 5px 14px rgba(15, 118, 110, 0.24);
          transition: transform 0.14s ease, filter 0.15s ease;
        }
        .modal-card .btn-primary:hover {
          transform: translateY(-1px);
          filter: brightness(1.06);
        }
        .action-toolbar .tool-btn {
          transition: transform 0.14s ease, filter 0.15s ease, box-shadow 0.15s ease;
        }
        .action-toolbar .tool-btn:hover:not(:disabled) {
          transform: translateY(-1.5px);
          filter: brightness(1.05);
          box-shadow: 0 5px 14px rgba(15, 23, 42, 0.12);
        }
        @media (max-width: 860px) {
          .top-nav.mg-web-header {
            padding: 0.65rem 0.9rem !important;
            flex-wrap: wrap;
          }
          .mg-nav-divider {
            display: none;
          }
          .mobile-cat-bar {
            grid-template-columns: repeat(3, 1fr) !important;
          }
        }
        @media (max-width: 640px) {
          .mg-web-header .nav-actions {
            width: 100%;
            display: flex;
            flex-wrap: wrap;
            gap: 0.4rem;
          }
          .mg-web-header .tab-group {
            width: 100%;
            display: grid !important;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 0.2rem;
          }
          .mg-web-header .tab-btn {
            font-size: clamp(0.64rem, 2.9vw, 0.75rem) !important;
            padding: 0.42rem 0.12rem !important;
            white-space: nowrap;
            word-break: keep-all;
            letter-spacing: -0.04em;
            text-align: center;
            justify-content: center;
          }
          .mg-drug-page-wrap {
            padding: 0 0.65rem !important;
          }
        }
        /* 상단 헤더 우측 유틸리티 버튼 높이·모서리 통일 */
        .mg-web-header .nav-actions .header-live-widget,
        .mg-web-header .nav-actions .btn-outline,
        .mg-web-header .nav-actions .badge-pill,
        .mg-web-header .nav-actions .mg-nav-util-btn,
        .mg-web-header .mg-web-auth-btn {
          height: 34px !important;
          padding: 0 0.78rem !important;
          border-radius: 10px !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 0.28rem;
          font-size: 0.78rem !important;
          line-height: 1 !important;
          text-decoration: none !important;
          white-space: nowrap;
          box-sizing: border-box;
        }

        /* 챗봇 펼쳤을 때 상단 토글 버튼 우측 끝 정렬 */
        .floating-chat-dock details {
          text-align: right;
        }
        .floating-chat-dock details > div {
          text-align: left;
        }
        /* 3구역 전환 탭 메디컬 틸 통일 */
        .mg-zone-tabs {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 0.45rem;
          background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%);
          border: 1px solid #ccfbf1;
          padding: 0.34rem;
          border-radius: 14px;
          margin-bottom: 0.95rem;
        }
        .mg-zone-btn {
          border: 1px solid transparent;
          border-radius: 10px;
          padding: 0.64rem 0.6rem;
          font-size: 0.84rem;
          font-weight: 700;
          cursor: pointer;
          color: #475569;
          background: transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.4rem;
          transition: all 0.16s ease;
          word-break: keep-all;
        }
        .mg-zone-btn:hover {
          color: #0f766e;
          background: rgba(255, 255, 255, 0.75);
        }
        .mg-zone-btn.active {
          background: #ffffff;
          color: #0f766e;
          border-color: #5eead4;
          box-shadow: 0 3px 10px rgba(15, 118, 110, 0.12);
        }
        .mg-zone-badge {
          font-size: 0.7rem;
          font-weight: 800;
          padding: 0.12rem 0.48rem;
          border-radius: 999px;
          background: #f0fdfa;
          color: #0f766e;
          border: 1px solid #99f6e4;
        }
        /* 구역 1: AI 병변 분석 카드 메디컬 틸 통일 */
        .gradcam-frame {
          border: 2px solid #99f6e4 !important;
          border-radius: 14px !important;
          box-shadow: 0 8px 20px rgba(15, 118, 110, 0.12);
        }
        .disease-highlight {
          background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%) !important;
          border: 1px solid #99f6e4;
          border-left: 4px solid #0f766e;
          border-radius: 13px !important;
          padding: 1.05rem 1.15rem !important;
        }
        .disease-name {
          color: #0f172a !important;
          font-weight: 800;
        }
        .mini-fill {
          background: linear-gradient(90deg, #0d6efd 0%, #0f766e 100%) !important;
          border-radius: 999px;
        }
        .mg-zone1-next-btn {
          border: none;
          background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%);
          color: #ffffff;
          border-radius: 10px;
          padding: 0.52rem 1.02rem;
          font-size: 0.81rem;
          font-weight: 700;
          cursor: pointer;
          box-shadow: 0 4px 12px rgba(15, 118, 110, 0.24);
          transition: transform 0.14s ease, filter 0.15s ease, box-shadow 0.16s ease;
        }
        .mg-zone1-next-btn:hover {
          transform: translateY(-1.5px);
          filter: brightness(1.06);
          box-shadow: 0 7px 16px rgba(15, 118, 110, 0.3);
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
          border-color: #5eead4;
          box-shadow: 0 4px 14px rgba(15, 118, 110, 0.09);
        }
        .mg-history-card.selected {
          border: 1.5px solid #0f766e;
          background: #f0fdfa;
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
          @page {
            size: A4 portrait;
            margin: 12mm;
          }
          .mg-report-zone-panel details {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .mg-print-break {
            break-before: page !important;
            page-break-before: always !important;
          }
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
            margin-bottom: 0.85rem !important;
            padding: 0.95rem 1.1rem !important;
            border: 1.5px solid #0f172a !important;
            border-radius: 12px !important;
            background: #f8fafc !important;
            break-inside: avoid;
            page-break-inside: avoid;
          }
          .mg-report-zone-panel {
            display: block !important;
            margin-bottom: 0.85rem !important;
          }
          .mg-report-zone-panel > .card {
            box-shadow: none !important;
            break-inside: auto !important;
            page-break-inside: auto !important;
          }
          .med-item, .alert-box, .ftu-box,
          .mg-report-zone-panel details > div > div,
          .mg-report-zone-panel section {
            box-shadow: none !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }
          .mg-report-zone-panel a[target="_blank"] {
            display: none !important;
          }
        }
      `}</style>

      {activeAlertBanner && (
        <div
          className="no-print"
          role="alert"
          style={{
            position: "fixed",
            top: "76px",
            right: "20px",
            zIndex: 9999,
            width: "min(420px, calc(100vw - 32px))",
            background: "linear-gradient(135deg, #0b1f3a 0%, #0a3c6b 55%, #0d6b68 100%)",
            color: "#ffffff",
            padding: "0.95rem 1.05rem",
            borderRadius: "14px",
            border: "1px solid rgba(94, 234, 212, 0.45)",
            boxShadow: "0 14px 34px rgba(11, 31, 58, 0.32)",
            display: "flex",
            flexDirection: "column",
            gap: "0.55rem",
            wordBreak: "keep-all",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
            <span
              style={{
                fontSize: "0.72rem",
                fontWeight: 800,
                color: "#5eead4",
                background: "rgba(94, 234, 212, 0.16)",
                border: "1px solid rgba(94, 234, 212, 0.35)",
                padding: "0.14rem 0.55rem",
                borderRadius: "999px",
              }}
            >
              ⏰ MediGuide 복약 · 도포 알림
            </span>
            <button
              type="button"
              onClick={() => setActiveAlertBanner(null)}
              style={{
                background: "rgba(255, 255, 255, 0.16)",
                border: "1px solid rgba(255, 255, 255, 0.28)",
                color: "#ffffff",
                borderRadius: "8px",
                padding: "0.24rem 0.62rem",
                fontSize: "0.74rem",
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              확인 · 닫기
            </button>
          </div>
          <div style={{ fontSize: "0.86rem", fontWeight: 600, lineHeight: 1.5, color: "#f8fafc" }}>
            {activeAlertBanner}
          </div>
        </div>
      )}

      <header className="top-nav mg-web-header no-print">
        {activeTab === "analyze" && !sharedCaregiverView && (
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
        )}

        <div
          className="brand-box"
          onClick={() => setActiveTab("analyze")}
          style={{ cursor: "pointer" }}
          title="MediGuide AI 홈으로 이동"
        >
          <div className="brand-logo">🩺</div>
          <div>
            <h1 className="brand-title">
              <span>MediGuide</span>
              <span style={{ color: "#0f766e" }}>AI</span>
              <span
                style={{
                  fontSize: "0.66rem",
                  fontWeight: 800,
                  color: "#0f766e",
                  background: "#f0fdfa",
                  border: "1px solid #99f6e4",
                  padding: "0.1rem 0.45rem",
                  borderRadius: "999px",
                  marginLeft: "0.15rem",
                }}
              >
                CDSS
              </span>
            </h1>
            <p className="brand-sub">피부 병변 스크리닝 · 식약처 DUR · FTU 맞춤형 복약 가이드</p>
          </div>
        </div>

        <div className="nav-actions">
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
              className={`tab-btn ${activeTab === "drugs" ? "active" : ""}`}
              onClick={() => setActiveTab("drugs")}
            >
              💊 의약품 성분 사전
            </button>
            <button
              type="button"
              className={`tab-btn ${activeTab === "history" ? "active" : ""}`}
              onClick={() => setActiveTab("history")}
            >
              🗂️ 내 진단 히스토리
            </button>
          </div>

          <span className="mg-nav-divider" />

          <button
            type="button"
            className="header-live-widget badge-pill badge-info mg-nav-util-btn"
            style={{
              whiteSpace: "nowrap",
              border: "1px solid #99f6e4",
              background: "#f0fdfa",
              color: "#0f766e",
              cursor: "pointer",
            }}
            onClick={() => {
              setActiveTab("analyze");
              setShowScheduler(true);
            }}
            title="복약 · 도포 알림 스케줄러 열기"
          >
            ⏰ 복약 알림 {activeScheduleCount}건
                      <a
            href={isMobileScreen ? "https://www.e-gen.or.kr/" : "https://www.pharm114.or.kr/"}
            target="_blank"
            rel="noreferrer"
            className="mg-nav-util-btn"
            style={{
              border: "1px solid #99f6e4",
              background: "#ffffff",
              color: "#0f766e",
              fontWeight: 700,
              cursor: "pointer",
            }}
            title="전국 휴일·야간 운영 약국 찾기 (새 창)"
          >
            🏥 휴일지킴이약국
          </a>




          </button>

          <button
            type="button"
            className="btn-outline mg-nav-util-btn"
            style={{
              whiteSpace: "nowrap",
              fontSize: "0.8rem",
              padding: "0.4rem 0.72rem",
              background: largeText ? "#f0fdfa" : "#ffffff",
              color: largeText ? "#0f766e" : "#334155",
              borderColor: largeText ? "#5eead4" : "#cbd5e1",
            }}
            onClick={() => {
              setLargeText((prev) => !prev);
              triggerToast(!largeText ? "🔍 큰 글씨 모드가 켜졌습니다" : "🔍 기본 글씨 크기로 돌아왔습니다");
            }}
            title="어르신·보호자용 큰 글씨 모드 전환"
          >
            {largeText ? "🔍 기본 글씨" : "🔍 큰 글씨"}
          </button>

          {currentUser ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
              <span
                className="badge-pill badge-info"
                style={{ background: "#f0fdfa", color: "#0f766e", border: "1px solid #99f6e4" }}
              >
                👤 {currentUser.name || currentUser.full_name}님
              </span>
              <button
                type="button"
                className="btn-outline mg-nav-util-btn"
                style={{ color: "#475569", borderColor: "#cbd5e1", background: "#ffffff" }}
                onClick={handleLogout}
              >
                로그아웃
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="mg-web-auth-btn"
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

      {showAuthModal && (
        <div className="modal-backdrop no-print" onClick={() => setShowAuthModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()} style={{ border: "1px solid #ccfbf1" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", paddingBottom: "0.7rem", borderBottom: "1px solid #f1f5f9" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <span
                  style={{
                    width: "4px",
                    height: "17px",
                    borderRadius: "999px",
                    background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                    display: "inline-block",
                  }}
                />
                <h2 style={{ margin: 0, fontSize: "1.12rem", color: "#0f172a" }}>
                  {authMode === "login" ? "🔑 환자 계정 로그인" : "📝 새 환자 계정 등록"}
                </h2>
              </div>
              <button type="button" className="btn-outline mg-nav-util-btn" onClick={() => setShowAuthModal(false)}>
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
                <label style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontSize: "0.85rem", marginBottom: "1rem", cursor: "pointer", color: "#334155" }}>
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
                  style={{ background: "none", border: "none", color: "#0f766e", cursor: "pointer", fontWeight: 700 }}
                  onClick={() => setAuthMode("register")}
                >
                  계정이 없으신가요? 회원가입
                </button>
              ) : (
                <button
                  type="button"
                  style={{ background: "none", border: "none", color: "#0f766e", cursor: "pointer", fontWeight: 700 }}
                  onClick={() => setAuthMode("login")}
                >
                  이미 계정이 있으신가요? 로그인
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {sharedCaregiverView ? (
        <main style={{ maxWidth: "760px", margin: "1.5rem auto", padding: "0 1.25rem" }}>
          <div className="card" style={{ padding: "1.6rem", wordBreak: "keep-all" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1rem", paddingBottom: "0.75rem", borderBottom: "1px solid #f1f5f9" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span
                  style={{
                    width: "4px",
                    height: "18px",
                    borderRadius: "999px",
                    background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                    display: "inline-block",
                  }}
                />
                <h2 className="card-title" style={{ margin: 0, fontSize: "1.18rem" }}>👨‍👩‍👧 보호자·가족 안심 복약 요약</h2>
              </div>
              <button
                type="button"
                className="btn-outline mg-nav-util-btn"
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
              <h3 className="disease-name" style={{ fontSize: "1.28rem" }}>{sharedCaregiverView.primary_disease_name}</h3>
              <p style={{ fontSize: "0.94rem", color: "#334155", margin: 0 }}>{sharedCaregiverView.visual_finding_summary}</p>
            </div>
            {(sharedCaregiverView.dur_warnings || []).map((w, idx) => (
              <div key={idx} className="alert-box alert-danger" style={{ fontSize: "0.94rem" }}>
                <div className="alert-title">🚨 [DUR 주의 - {w.drug_name}]</div>
                <div>{w.message}</div>
              </div>
            ))}
            {sharedCaregiverView.ftu_dosage_guide?.instruction && (
              <div
                className="ftu-box"
                style={{
                  fontSize: "0.94rem",
                  marginTop: "0.8rem",
                  background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                  border: "1px solid #99f6e4",
                  borderLeft: "4px solid #0f766e",
                  color: "#115e59",
                  padding: "0.95rem 1.1rem",
                  borderRadius: "12px",
                }}
              >
                <strong>📏 권장 도포량 안내</strong>
                <div style={{ marginTop: "0.3rem" }}>{sharedCaregiverView.ftu_dosage_guide.instruction}</div>
              </div>
            )}
          </div>
        </main>
      ) : activeTab === "drugs" ? (
        <main
          className="no-print mg-drug-page-wrap"
          style={{ maxWidth: "1080px", margin: "1.4rem auto", padding: "0 1.25rem" }}
        >
          <div
            className="card"
            style={{
              padding: "1.05rem 1.25rem",
              marginBottom: "1rem",
              background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
              border: "1px solid #ccfbf1",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "0.75rem",
              wordBreak: "keep-all",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                <span
                  style={{
                    width: "4px",
                    height: "16px",
                    borderRadius: "999px",
                    background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                    display: "inline-block",
                  }}
                />
                <span style={{ fontSize: "0.94rem", fontWeight: 800, color: "#0f172a" }}>
                  💊 문진 보유 의약품 연동 사전
                </span>
              </div>
              <div style={{ fontSize: "0.8rem", color: "#475569", marginTop: "0.24rem" }}>
                현재 문진에 담긴 약품:{" "}
                <strong style={{ color: "#0f766e" }}>
                  {medications.trim() || "없음 (아래 목록에서 '+ 담기'를 누르면 문진에 자동 추가됩니다)"}
                </strong>
              </div>
            </div>
            <button
              type="button"
              className="mg-web-auth-btn"
              onClick={() => {
                setActiveTab("analyze");
                setMobileTab("form");
              }}
            >
              🔍 문진 · AI 분석 화면으로 이동 →
            </button>
          </div>

          <DrugReferencePanel
            selectedMedsText={medications}
            onToggleMed={(drugName) => {
              handleQuickAddMedicationChip(drugName);
              triggerToast(`💊 '${drugName}' 문진 약품 목록이 업데이트되었습니다`);
            }}
            bodyPart={bodyPart}
            symptoms={symptoms}
            painScore={painScore}
          />
        </main>
      ) : activeTab === "history" ? (
        !currentUser ? (
          <main style={{ maxWidth: "720px", margin: "2.2rem auto", padding: "0 1.25rem" }}>
            <div
              className="card"
              style={{
                padding: "2.1rem 1.6rem",
                textAlign: "center",
                wordBreak: "keep-all",
                background: "linear-gradient(180deg, #ffffff 0%, #f0fdfa 100%)",
                border: "1px solid #ccfbf1",
              }}
            >
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  margin: "0 auto 0.75rem",
                  borderRadius: "14px",
                  background: "#ffffff",
                  border: "1px solid #99f6e4",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.6rem",
                  boxShadow: "0 4px 12px rgba(15, 118, 110, 0.1)",
                }}
              >
                🔒
              </div>
              <h2 className="card-title" style={{ margin: "0 0 0.5rem 0", fontSize: "1.18rem", color: "#0f172a" }}>
                로그인 후 내 진단 히스토리를 확인하세요
              </h2>
              <p style={{ margin: "0 0 1.3rem 0", fontSize: "0.88rem", color: "#475569", lineHeight: 1.6 }}>
                피부 병변 분석 기록과 복약 이력은 민감한 개인 건강 정보입니다.
                <br />
                로그인하시면 본인 계정에 저장된 진단 리포트만 안전하게 열람·비교할 수 있습니다.
              </p>
              <div style={{ display: "flex", justifyContent: "center", gap: "0.6rem", flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="mg-web-auth-btn"
                  onClick={() => {
                    setAuthMode("login");
                    setShowAuthModal(true);
                  }}
                >
                  🔑 로그인 / 회원가입
                </button>
                <button
                  type="button"
                  className="btn-outline mg-nav-util-btn"
                  style={{ background: "#ffffff" }}
                  onClick={() => setActiveTab("analyze")}
                >
                  🔍 비로그인 AI 체험하기
                </button>
              </div>
            </div>
          </main>
        ) : (
          <HistoryDashboard
            historyList={historyList}
            loadingHistory={loadingHistory}
            onFetchHistory={fetchHistory}
            onStartNewAnalysis={() => setActiveTab("analyze")}
            onSelectHistoryItem={handleSelectHistoryItem}
            onDeleteHistoryItem={handleDeleteHistoryItem}
            onReanalyzeFromHistory={handleReanalyzeFromHistory}
            compareIds={compareIds}
            onToggleCompare={handleToggleCompare}
            onClearCompare={() => setCompareIds([])}
          />
        )
      ) : (
        <main className="main-grid">
          <div className="no-print">
            <section className="card m-sec-form" style={{ wordBreak: "keep-all" }}>
              <style>{`
                .m-sec-form .form-control {
                  border: 1px solid #cbd5e1;
                  border-radius: 9px;
                  background-color: #ffffff;
                  transition: border-color 0.16s ease, box-shadow 0.18s ease, background-color 0.16s ease;
                }
                .m-sec-form .form-control:hover {
                  border-color: #5eead4;
                }
                .m-sec-form .form-control:focus,
                .m-sec-form .form-control:focus-visible {
                  outline: none !important;
                  border-color: #0f766e !important;
                  background-color: #fcfffe;
                  box-shadow: 0 0 0 3.5px rgba(15, 118, 110, 0.16), 0 2px 8px rgba(15, 118, 110, 0.08) !important;
                }
                .m-sec-form button:not(:disabled) {
                  transition: transform 0.14s ease, box-shadow 0.16s ease, filter 0.15s ease, border-color 0.15s ease, background-color 0.15s ease;
                }
                .m-sec-form button:not(:disabled):hover {
                  transform: translateY(-1.5px);
                  box-shadow: 0 4px 12px rgba(15, 118, 110, 0.16), inset 0 0 0 1px rgba(15, 118, 110, 0.38);
                  filter: brightness(1.03);
                }
                .m-sec-form button:not(:disabled):active {
                  transform: translateY(0) scale(0.98);
                  box-shadow: 0 2px 6px rgba(15, 118, 110, 0.12);
                }
                .mg-intake-reset-btn {
                  border: 1px solid #cbd5e1;
                  background: #ffffff;
                  color: #475569;
                  border-radius: 8px;
                  font-size: 0.74rem;
                  font-weight: 700;
                  padding: 0.28rem 0.62rem;
                  cursor: pointer;
                  white-space: nowrap;
                }
                .mg-intake-reset-btn:hover {
                  background: #f0fdfa !important;
                  border-color: #5eead4 !important;
                  color: #0f766e !important;
                }
                .mg-intake-pill-btn {
                  border-radius: 8px;
                  font-weight: 700;
                  cursor: pointer;
                }
                .m-sec-form label {
                  transition: border-color 0.15s ease, background-color 0.15s ease, transform 0.14s ease;
                }
                .m-sec-form label:hover {
                  border-color: #5eead4 !important;
                }
                .mg-intake-dropzone {
                  display: block;
                  word-break: keep-all;
                  cursor: pointer;
                  background: linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%) !important;
                  border: 1.5px dashed #5eead4 !important;
                  border-radius: 12px !important;
                  padding: 0.9rem 0.75rem !important;
                  transition: border-color 0.16s ease, background 0.16s ease, box-shadow 0.16s ease, transform 0.14s ease;
                }
                .mg-intake-dropzone:hover {
                  border-color: #0f766e !important;
                  background: linear-gradient(135deg, #f0f9ff 0%, #ccfbf1 100%) !important;
                  box-shadow: 0 6px 16px rgba(15, 118, 110, 0.14);
                  transform: translateY(-1.5px);
                }
                .mg-intake-submit-btn {
                  width: 100%;
                  border: none;
                  border-radius: 11px;
                  padding: 0.72rem 1rem;
                  background: linear-gradient(135deg, #0d6efd 0%, #0f766e 100%) !important;
                  color: #ffffff;
                  font-size: 0.88rem;
                  font-weight: 800;
                  cursor: pointer;
                  box-shadow: 0 6px 16px rgba(15, 118, 110, 0.24);
                }
                .mg-intake-submit-btn:hover:not(:disabled) {
                  transform: translateY(-1.5px) !important;
                  filter: brightness(1.07) !important;
                  box-shadow: 0 9px 22px rgba(15, 118, 110, 0.34) !important;
                }
                .mg-intake-submit-btn:disabled {
                  opacity: 0.65;
                  cursor: not-allowed;
                  box-shadow: none;
                }
              `}</style>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem", marginBottom: "0.62rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.48rem", minWidth: 0 }}>
                  <span
                    style={{
                      width: "4px",
                      height: "17px",
                      borderRadius: "999px",
                      background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                      display: "inline-block",
                      flexShrink: 0,
                    }}
                  />
                  <h2 className="card-title" style={{ margin: 0, fontSize: "0.96rem", fontWeight: 800, color: "#0f172a" }}>
                    1. 피부 병변 문진
                  </h2>
                </div>
                <button type="button" className="mg-intake-reset-btn" onClick={handleResetCase}>
                  🔄 입력 초기화
                </button>
              </div>

              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "0.35rem",
                  marginBottom: "0.9rem",
                  padding: "0.48rem 0.6rem",
                  background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                  border: "1px solid #ccfbf1",
                  borderRadius: "10px",
                  fontSize: "0.72rem",
                  fontWeight: 700,
                }}
              >
                <span
                  style={{
                    color: currentSymptomList.length > 0 ? "#0f766e" : "#64748b",
                    background: currentSymptomList.length > 0 ? "#ffffff" : "#f8fafc",
                    border: currentSymptomList.length > 0 ? "1px solid #5eead4" : "1px solid #e2e8f0",
                    padding: "0.16rem 0.54rem",
                    borderRadius: "999px",
                  }}
                >
                  🩺 증상 {currentSymptomList.length}개
                </span>
                <span
                  style={{
                    color: currentMedList.length > 0 ? "#0f766e" : "#64748b",
                    background: currentMedList.length > 0 ? "#ffffff" : "#f8fafc",
                    border: currentMedList.length > 0 ? "1px solid #5eead4" : "1px solid #e2e8f0",
                    padding: "0.16rem 0.54rem",
                    borderRadius: "999px",
                  }}
                >
                  💊 약품 {currentMedList.length}종
                </span>
                <span
                  style={{
                    color: imageFile ? "#0f766e" : "#64748b",
                    background: imageFile ? "#ffffff" : "#f8fafc",
                    border: imageFile ? "1px solid #5eead4" : "1px solid #e2e8f0",
                    padding: "0.16rem 0.54rem",
                    borderRadius: "999px",
                  }}
                >
                  {imageFile ? "📷 사진 첨부됨" : "📷 사진 미첨부"}
                </span>
              </div>

              <form onSubmit={handleSubmitAnalysis}>
                <div className="form-group">
                  <label className="form-label" style={{ fontSize: "0.79rem", fontWeight: 700, color: "#1e293b" }}>
                    병변 발생 부위
                  </label>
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
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.38rem" }}>
                    <label className="form-label" style={{ margin: 0, fontSize: "0.79rem", fontWeight: 700, color: "#1e293b" }}>
                      발병 시기 (경과 기간)
                    </label>
                    {onsetDuration && (
                      <span
                        style={{
                          fontSize: "0.7rem",
                          fontWeight: 800,
                          color: "#0f766e",
                          background: "#f0fdfa",
                          border: "1px solid #99f6e4",
                          borderRadius: "999px",
                          padding: "0.1rem 0.48rem",
                        }}
                      >
                        {onsetDuration}
                      </span>
                    )}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.38rem" }}>
                    {ONSET_DURATION_OPTIONS.map((opt) => {
                      const isSelected = onsetDuration === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          className="mg-intake-pill-btn"
                          onClick={() => setOnsetDuration((prev) => (prev === opt.value ? "" : opt.value))}
                          style={{
                            border: isSelected ? "1.5px solid #0f766e" : "1px solid #cbd5e1",
                            background: isSelected ? "#f0fdfa" : "#ffffff",
                            color: isSelected ? "#0f766e" : "#475569",
                            padding: "0.36rem 0.48rem",
                            fontSize: "0.74rem",
                            textAlign: "center",
                            whiteSpace: "nowrap",
                            boxShadow: isSelected ? "0 2px 6px rgba(15, 118, 110, 0.12)" : "none",
                          }}
                        >
                          {isSelected ? `✓ ${opt.label}` : opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: "0.79rem", fontWeight: 700, color: "#1e293b" }}>
                    주요 자각 증상 (쉼표 구분)
                  </label>
                  <input
                    className="form-control"
                    type="text"
                    placeholder="예: 붉은 반점, 각질, 가려움, 진물"
                    value={symptoms}
                    onChange={(e) => setSymptoms(e.target.value)}
                  />

                  <span className="mg-chip-hint" style={{ marginTop: "0.42rem", display: "block" }}>
                    자주 나타나는 증상 빠른 선택 (클릭 시 추가·해제)
                  </span>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.35rem" }}>
                    {QUICK_SYMPTOM_CHIPS.map((sym) => {
                      const isSelected = currentSymptomList.includes(sym);
                      return (
                        <button
                          key={sym}
                          type="button"
                          className="mg-intake-pill-btn"
                          onClick={() => handleQuickAddSymptomChip(sym)}
                          style={{
                            border: isSelected ? "1.5px solid #0f766e" : "1px solid #cbd5e1",
                            background: isSelected ? "#f0fdfa" : "#ffffff",
                            color: isSelected ? "#0f766e" : "#475569",
                            padding: "0.32rem 0.28rem",
                            fontSize: "0.71rem",
                            fontWeight: isSelected ? 700 : 600,
                            textAlign: "center",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {isSelected ? `✓ ${sym}` : `+ ${sym}`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "0.62rem", marginBottom: "0.9rem" }}>
                  {[
                    {
                      title: "가려움 정도",
                      score: Number(itchScore) || 0,
                      setter: setItchScore,
                      options: ITCH_STAGE_OPTIONS,
                      isPain: false,
                    },
                    {
                      title: "통증 · 쓰라림",
                      score: Number(painScore) || 0,
                      setter: setPainScore,
                      options: PAIN_STAGE_OPTIONS,
                      isPain: true,
                    },
                  ].map((group) => {
                    const activeOpt =
                      group.options.find((o) => group.score >= o.min && group.score <= o.max) ||
                      group.options[0];

                    const getStageTheme = (val) => {
                      if (val === 0) {
                        return {
                          main: "#475569",
                          softBg: "#f8fafc",
                          border: "#e2e8f0",
                        };
                      }
                      if (val <= 3) {
                        return {
                          main: "#0f766e",
                          softBg: "#f0fdfa",
                          border: "#99f6e4",
                        };
                      }
                      if (val <= 5) {
                        return {
                          main: "#0284c7",
                          softBg: "#f0f9ff",
                          border: "#bae6fd",
                        };
                      }
                      if (val <= 7) {
                        return {
                          main: "#d97706",
                          softBg: "#fffbeb",
                          border: "#fde68a",
                        };
                      }
                      return group.isPain
                        ? {
                            main: "#dc2626",
                            softBg: "#fef2f2",
                            border: "#fecaca",
                          }
                        : {
                            main: "#ea580c",
                            softBg: "#fff7ed",
                            border: "#fed7aa",
                          };
                    };

                    const currentTheme = getStageTheme(group.score);

                    return (
                      <div
                        key={group.title}
                        style={{
                          background: "#ffffff",
                          border: "1px solid #e2e8f0",
                          borderRadius: "11px",
                          padding: "0.62rem 0.68rem",
                          boxShadow: "0 2px 6px rgba(15, 23, 42, 0.02)",
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.42rem" }}>
                          <span style={{ fontSize: "0.79rem", fontWeight: 700, color: "#1e293b" }}>
                            {group.title}
                          </span>
                          <span
                            style={{
                              fontSize: "0.71rem",
                              fontWeight: 800,
                              color: currentTheme.main,
                              background: currentTheme.softBg,
                              border: `1px solid ${currentTheme.border}`,
                              borderRadius: "999px",
                              padding: "0.1rem 0.5rem",
                            }}
                          >
                            {activeOpt.stage} ({group.score}/10)
                          </span>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "0.28rem", marginBottom: "0.42rem" }}>
                          {group.options.map((opt) => {
                            const isSelected = activeOpt.value === opt.value;
                            const optTheme = getStageTheme(opt.value);
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => group.setter(opt.value)}
                                style={{
                                  padding: "0.34rem 0.15rem",
                                  borderRadius: "7px",
                                  border: isSelected ? `1.5px solid ${optTheme.main}` : "1px solid #cbd5e1",
                                  background: isSelected ? optTheme.main : "#f8fafc",
                                  color: isSelected ? "#ffffff" : "#475569",
                                  fontSize: "0.73rem",
                                  fontWeight: isSelected ? 800 : 600,
                                  cursor: "pointer",
                                  whiteSpace: "nowrap",
                                  transition: "all 0.13s ease",
                                }}
                              >
                                {opt.stage}
                              </button>
                            );
                          })}
                        </div>

                        <div
                          style={{
                            fontSize: "0.73rem",
                            fontWeight: 600,
                            color: "#334155",
                            background: currentTheme.softBg,
                            border: `1px solid ${currentTheme.border}`,
                            borderRadius: "8px",
                            padding: "0.36rem 0.55rem",
                            lineHeight: 1.38,
                            wordBreak: "keep-all",
                          }}
                        >
                          💬 {activeOpt.desc}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="form-group">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.4rem" }}>
                    <label className="form-label" style={{ margin: 0, fontSize: "0.79rem", fontWeight: 700, color: "#1e293b" }}>
                      처방/보유 의약품
                    </label>
                    <div style={{ display: "flex", gap: "0.32rem" }}>
                      <button
                        type="button"
                        className="mg-intake-pill-btn"
                        style={{
                          fontSize: "0.72rem",
                          padding: "0.24rem 0.54rem",
                          background: "#ffffff",
                          color: "#475569",
                          border: "1px solid #cbd5e1",
                        }}
                        onClick={() => setActiveTab("drugs")}
                        title="27종 의약품 성분·장단점 백과사전 열기"
                      >
                        💊 성분 사전
                      </button>
                      <button
                        type="button"
                        className="mg-intake-pill-btn"
                        style={{
                          fontSize: "0.72rem",
                          padding: "0.24rem 0.56rem",
                          background: "#f0fdfa",
                          color: "#0f766e",
                          border: "1px solid #99f6e4",
                        }}
                        onClick={() => ocrInputRef.current?.click()}
                        disabled={ocrLoading}
                      >
                        {ocrLoading ? "⏳ OCR 판독 중..." : "📷 처방전 OCR"}
                      </button>
                    </div>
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
                    placeholder="예: 리도멕스크림, 프로토픽연고, 지르텍정"
                    value={medications}
                    onChange={(e) => setMedications(e.target.value)}
                  />

                  <div
                    style={{
                      marginTop: "0.45rem",
                      padding: "0.48rem 0.62rem",
                      borderRadius: "9px",
                      background: smartHints.isAcuteBlocked ? "#fef2f2" : "#f0fdfa",
                      border: smartHints.isAcuteBlocked ? "1px solid #fecaca" : "1px solid #99f6e4",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: "0.48rem",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        color: smartHints.isAcuteBlocked ? "#991b1b" : "#115e59",
                        lineHeight: 1.38,
                        wordBreak: "keep-all",
                      }}
                    >
                      {smartHints.summaryText}
                    </span>
                    {smartHints.recommendedMeds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setMedications(smartHints.recommendedMeds.join(", "))}
                        style={{
                          flexShrink: 0,
                          border: "none",
                          background: smartHints.isAcuteBlocked
                            ? "#dc2626"
                            : "linear-gradient(135deg, #0d6efd 0%, #0f766e 100%)",
                          color: "#ffffff",
                          borderRadius: "7px",
                          padding: "0.28rem 0.56rem",
                          fontSize: "0.7rem",
                          fontWeight: 700,
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                        }}
                      >
                        ✨ 맞춤 적용
                      </button>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: "0.3rem", flexWrap: "wrap", marginTop: "0.5rem", marginBottom: "0.42rem" }}>
                    {[
                      { id: "ALL", label: `전체 (${QUICK_MED_CHIPS.length})` },
                      { id: "STEROID", label: "스테로이드" },
                      { id: "NON_STEROID", label: "비스테로이드·진균" },
                      { id: "WOUND_ORAL", label: "상처·화상·내복" },
                    ].map((tab) => {
                      const active = medCategory === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            setMedCategory(tab.id);
                            setShowAllMedChips(false);
                          }}
                          style={{
                            border: active ? "1px solid #0f766e" : "1px solid #e2e8f0",
                            background: active ? "#f0fdfa" : "#f8fafc",
                            color: active ? "#0f766e" : "#64748b",
                            borderRadius: "999px",
                            padding: "0.2rem 0.52rem",
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  <div style={{ display: "flex", flexWrap: "wrap", gap: "0.34rem" }}>
                    {displayedMedChips.map((item) => {
                      const med = item.name;
                      const isSelected = currentMedList.includes(med);
                      const isRecommended = smartHints.recommendedMeds.includes(med);
                      const cautionLabel = smartHints.cautionMap[med];

                      let borderStyle = "1px solid #cbd5e1";
                      let bgStyle = "#ffffff";
                      let textStyle = "#334155";

                      if (isSelected) {
                        borderStyle = cautionLabel ? "1.5px solid #dc2626" : "1.5px solid #0f766e";
                        bgStyle = cautionLabel ? "#dc2626" : "#0f766e";
                        textStyle = "#ffffff";
                      } else if (cautionLabel) {
                        borderStyle = "1px solid #fca5a5";
                        bgStyle = "#fef2f2";
                        textStyle = "#b91c1c";
                      } else if (isRecommended) {
                        borderStyle = "1.5px solid #5eead4";
                        bgStyle = "#f0fdfa";
                        textStyle = "#0f766e";
                      }

                      return (
                        <button
                          key={med}
                          type="button"
                          className="mg-intake-pill-btn"
                          onClick={() => handleQuickAddMedicationChip(med)}
                          style={{
                            border: borderStyle,
                            background: bgStyle,
                            color: textStyle,
                            borderRadius: "999px",
                            padding: "0.24rem 0.58rem",
                            fontSize: "0.72rem",
                            fontWeight: isSelected || isRecommended ? 700 : 600,
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.24rem",
                          }}
                        >
                          <span>{isSelected ? `✓ ${med}` : `+ ${med}`}</span>
                          {!isSelected && cautionLabel && (
                            <span style={{ fontSize: "0.64rem", fontWeight: 800 }}>
                              {cautionLabel}
                            </span>
                          )}
                          {!isSelected && !cautionLabel && isRecommended && (
                            <span style={{ fontSize: "0.64rem", fontWeight: 800 }}>
                              추천
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {sortedMedChips.length > 6 && (
                    <button
                      type="button"
                      onClick={() => setShowAllMedChips((prev) => !prev)}
                      style={{
                        marginTop: "0.46rem",
                        width: "100%",
                        border: "1px dashed #99f6e4",
                        background: "#f8fafc",
                        color: "#0f766e",
                        borderRadius: "9px",
                        padding: "0.32rem 0.5rem",
                        fontSize: "0.72rem",
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {showAllMedChips
                        ? "▲ 의약품 칩 접기"
                        : `▼ 의약품 칩 더 보기 (+${sortedMedChips.length - 6}종)`}
                    </button>
                  )}
                </div>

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
                      background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                      border: "1px solid #ccfbf1",
                      borderRadius: "10px",
                      padding: "0.54rem 0.75rem",
                      fontSize: "0.79rem",
                      fontWeight: 700,
                      color: "#1e293b",
                      cursor: "pointer",
                    }}
                  >
                    <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                      🧬 알레르기 · 기저질환 · 상세 메모
                      {(selectedAllergies.length + selectedConditions.length) > 0 && (
                        <span style={{ marginLeft: "0.35rem", color: "#0f766e", fontWeight: 800 }}>
                          ({selectedAllergies.length + selectedConditions.length}개)
                        </span>
                      )}
                    </span>
                    <span
                      style={{
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                        fontSize: "0.72rem",
                        color: "#0f766e",
                        background: "#ffffff",
                        border: "1px solid #99f6e4",
                        borderRadius: "999px",
                        padding: "0.12rem 0.5rem",
                      }}
                    >
                      {showExtraIntake ? "▲ 접기" : "▼ 펼치기"}
                    </span>
                  </button>

                  {showExtraIntake && (
                    <div
                      style={{
                        marginTop: "0.55rem",
                        padding: "0.75rem",
                        background: "#f8fafc",
                        borderRadius: "10px",
                        border: "1px solid #e2e8f0",
                      }}
                    >
                      <div style={{ fontSize: "0.77rem", fontWeight: 700, marginBottom: "0.38rem", color: "#334155" }}>
                        약물 알레르기 이력
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.72rem" }}>
                        {ALLERGY_OPTIONS.map((item) => {
                          const checked = selectedAllergies.includes(item);
                          return (
                            <label
                              key={item}
                              style={{
                                fontSize: "0.75rem",
                                fontWeight: checked ? 700 : 500,
                                background: checked ? "#f0fdfa" : "#ffffff",
                                color: checked ? "#0f766e" : "#334155",
                                border: checked ? "1px solid #5eead4" : "1px solid #cbd5e1",
                                borderRadius: "8px",
                                padding: "0.26rem 0.52rem",
                                cursor: "pointer",
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleAllergy(item)}
                                style={{ marginRight: "0.3rem" }}
                              />
                              {item}
                            </label>
                          );
                        })}
                      </div>

                      <div style={{ fontSize: "0.77rem", fontWeight: 700, marginBottom: "0.38rem", color: "#334155" }}>
                        기저질환 및 특수 상태
                      </div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.35rem", marginBottom: "0.72rem" }}>
                        {CONDITION_OPTIONS.map((cond) => {
                          const checked = selectedConditions.includes(cond.code);
                          return (
                            <label
                              key={cond.code}
                              style={{
                                fontSize: "0.75rem",
                                fontWeight: checked ? 700 : 500,
                                background: checked ? "#f0fdfa" : "#ffffff",
                                color: checked ? "#0f766e" : "#334155",
                                border: checked ? "1px solid #5eead4" : "1px solid #cbd5e1",
                                borderRadius: "8px",
                                padding: "0.26rem 0.52rem",
                                cursor: "pointer",
                              }}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCondition(cond.code)}
                                style={{ marginRight: "0.3rem" }}
                              />
                              {cond.label}
                            </label>
                          );
                        })}
                      </div>

                      <div style={{ fontSize: "0.77rem", fontWeight: 700, marginBottom: "0.32rem", color: "#334155" }}>
                        추가 특이사항 메모
                      </div>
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

                <div className="form-group">
                  <label className="form-label" style={{ fontSize: "0.79rem", fontWeight: 700, color: "#1e293b" }}>
                    실제 병변 사진 파일 첨부
                  </label>
                  <label className="upload-dropzone mg-intake-dropzone">
                    {imagePreviewUrl ? (
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.75rem" }}>
                        <img
                          src={imagePreviewUrl}
                          alt="병변 미리보기"
                          style={{
                            width: "56px",
                            height: "56px",
                            objectFit: "cover",
                            borderRadius: "10px",
                            border: "1.5px solid #5eead4",
                          }}
                        />
                        <div style={{ textAlign: "left", flex: 1, minWidth: 0 }}>
                          <div style={{ fontWeight: 700, color: "#0f766e", fontSize: "0.84rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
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
                            background: "#ffffff",
                            color: "#dc2626",
                            borderRadius: "8px",
                            padding: "0.3rem 0.56rem",
                            fontSize: "0.74rem",
                            fontWeight: 700,
                            cursor: "pointer",
                            flexShrink: 0,
                          }}
                        >
                          ✕ 삭제
                        </button>
                      </div>
                    ) : (
                      <div style={{ textAlign: "center" }}>
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            margin: "0 auto 0.35rem",
                            borderRadius: "50%",
                            background: "#ffffff",
                            border: "1px solid #99f6e4",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "1.05rem",
                            boxShadow: "0 2px 6px rgba(15, 118, 110, 0.08)",
                          }}
                        >
                          📷
                        </div>
                        <div style={{ fontWeight: 700, color: "#0f766e", fontSize: "0.83rem" }}>
                          클릭하여 피부 병변 사진 선택 (JPG, PNG, WebP · 최대 10MB)
                        </div>
                        <div style={{ fontSize: "0.73rem", color: "#64748b", marginTop: "0.18rem" }}>
                          미첨부 시 입력된 증상·문진 데이터 기반으로 분석됩니다
                        </div>
                      </div>
                    )}
                    <input
                      ref={lesionInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      style={{ display: "none" }}
                      onChange={handleImageChange}
                    />
                  </label>

                  <div
                    style={{
                      marginTop: "0.48rem",
                      display: "flex",
                      alignItems: "center",
                      gap: "0.42rem",
                      background: "#f0fdfa",
                      border: "1px solid #ccfbf1",
                      borderRadius: "9px",
                      padding: "0.45rem 0.65rem",
                      fontSize: "0.73rem",
                      color: "#115e59",
                      lineHeight: 1.4,
                      wordBreak: "keep-all",
                    }}
                  >
                    <span style={{ flexShrink: 0 }}>💡</span>
                    <span>
                      <strong>촬영 팁:</strong> 밝은 실내 조명에서 초점을 맞춰 촬영하고, 처방전은 상단{" "}
                      <strong>[📷 처방전 OCR]</strong> 버튼으로 불러오세요.
                    </span>
                  </div>
                </div>

                {sampleNotice && (
                  <div
                    style={{
                      marginBottom: "0.68rem",
                      padding: "0.55rem 0.75rem",
                      background: "#f0fdfa",
                      border: "1px solid #5eead4",
                      borderRadius: "9px",
                      fontSize: "0.77rem",
                      color: "#0f766e",
                      fontWeight: 700,
                      wordBreak: "keep-all",
                    }}
                  >
                    ✨ {sampleNotice}
                  </div>
                )}

                <label
                  style={{
                    display: "flex",
                    alignItems: "flex-start",
                    gap: "0.48rem",
                    marginBottom: "0.72rem",
                    padding: "0.55rem 0.68rem",
                    background: agreedConsent ? "#f0fdfa" : "#f8fafc",
                    border: agreedConsent ? "1px solid #5eead4" : "1px solid #cbd5e1",
                    borderRadius: "9px",
                    fontSize: "0.74rem",
                    color: "#334155",
                    lineHeight: 1.42,
                    cursor: "pointer",
                    wordBreak: "keep-all",
                    transition: "all 0.14s ease",
                  }}
                >
                  <input
                    type="checkbox"
                    checked={agreedConsent}
                    onChange={(e) => setAgreedConsent(e.target.checked)}
                    style={{ marginTop: "0.18rem", flexShrink: 0 }}
                  />
                  <span>
                    <strong style={{ color: "#0f766e" }}>[필수]</strong>{" "}
                    입력한 증상·병변 사진의 AI 분석 활용 및 본 결과가 참고용(의학적 진단 대체 불가)임에 동의합니다.
                  </span>
                </label>

                <button type="submit" className="mg-intake-submit-btn" disabled={isSubmitting}>
                  {isSubmitting ? "⏳ AI 정밀 스크리닝 분석 중..." : "🔍 AI 스크리닝 및 복약 가이드 분석 시작"}
                </button>
              </form>
            </section>

            <MedicationSchedulerCard
              schedules={schedules}
              activeScheduleCount={activeScheduleCount}
              showScheduler={showScheduler}
              onToggleShow={() => setShowScheduler(!showScheduler)}
              onCreateSchedule={handleCreateSchedule}
              onToggleSchedule={handleToggleSchedule}
              onDeleteSchedule={handleDeleteSchedule}
              onTestAlert={() =>
                setActiveAlertBanner(
                  "⏰ [테스트] 리도멕스크림0.15% 도포 시간입니다. 보습제 도포 15분 후 얇게 펴 바르세요."
                )
              }
            />
          </div>

          <section className="mg-right-col">
            {taskStatus && (() => {
              const isCompleted = taskStatus.status === "COMPLETED";
              const isFailed = taskStatus.status === "FAILED";
              const isLowConf = taskStatus.status === "LOW_CONFIDENCE";
              const pct = taskStatus.progress_percent || 0;

              if (isCompleted) {
                return (
                  <div
                    className="card no-print"
                    style={{
                      padding: "0.82rem 1.12rem",
                      background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                      border: "1px solid #99f6e4",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "0.5rem",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.86rem", color: "#115e59", fontWeight: 700 }}>
                      <span>✅</span>
                      <span>{taskStatus.message || "AI 스크리닝 및 맞춤형 복약 가이드 생성이 완료되었습니다."}</span>
                    </div>
                    <span
                      className="badge-pill"
                      style={{ background: "#ccfbf1", color: "#0f766e", border: "1px solid #5eead4" }}
                    >
                      분석 완료
                    </span>
                  </div>
                );
              }

              return (
                <div
                  className="card no-print"
                  style={
                    isFailed
                      ? { background: "#fef2f2", border: "1px solid #fecaca" }
                      : isLowConf
                        ? { background: "#fffbeb", border: "1px solid #fde68a" }
                        : { background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)", border: "1px solid #ccfbf1" }
                  }
                >
                  <div className="progress-header">
                    <strong style={{ color: isFailed ? "#b91c1c" : isLowConf ? "#92400e" : "#0f172a" }}>
                      {isFailed
                        ? "❌ AI 분석 요청 오류"
                        : isLowConf
                          ? "⚠️ 병변 판독 신뢰도 주의"
                          : "🔬 AI 피부 스크리닝 · 복약 가이드 생성 중"}
                    </strong>
                    <span
                      className={`badge-pill ${isFailed ? "badge-danger" : isLowConf ? "badge-warn" : ""}`}
                      style={
                        !isFailed && !isLowConf
                          ? { background: "#ffffff", color: "#0f766e", border: "1px solid #99f6e4" }
                          : undefined
                      }
                    >
                      {isFailed ? "오류 발생" : isLowConf ? "재촬영 권장" : `진행 중 · ${pct}%`}
                    </span>
                  </div>
                  {!isFailed && !isLowConf && (
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{
                          width: `${pct}%`,
                          background: "linear-gradient(90deg, #0d6efd 0%, #0f766e 100%)",
                        }}
                      />
                    </div>
                  )}
                  <div className="form-hint" style={{ marginTop: "0.45rem", color: isFailed ? "#991b1b" : "#475569" }}>
                    {taskStatus.message}
                  </div>
                </div>
              );
            })()}

            {isSubmitting && !report && (
              <div className="card no-print" style={{ border: "1px solid #ccfbf1" }}>
                <div className="mg-skeleton" style={{ height: "22px", width: "42%", marginBottom: "0.75rem" }} />
                <div className="mg-skeleton" style={{ height: "130px", marginBottom: "0.75rem" }} />
                <div className="mg-skeleton" style={{ height: "64px" }} />
              </div>
            )}

            {!report && !isSubmitting && (
              <MainWelcomePanel
                onApplySample={handleApplySample}
                onUploadClick={() => {
                  autoSubmitLesionRef.current = true;
                  lesionInputRef.current?.click();
                }}
                onOpenDrugsTab={() => setActiveTab("drugs")}
                onOpenScheduler={() => setShowScheduler(true)}
              />
            )}

            {report && (
              <>
                <div className="mg-print-sheet-header">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "0.74rem", fontWeight: 800, color: "#0f766e", marginBottom: "0.2rem" }}>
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
                          <strong>발생부위:</strong> {BODY_PART_LABELS[bodyPart] || bodyPart}
                          {onsetDuration && (
                            <>
                              {" "}· <strong>발병시기:</strong> {onsetDuration}
                            </>
                          )}{" "}
                          · <strong>가려움:</strong> {itchScore}/10 · <strong>통증:</strong> {painScore}/10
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
                          width: "138px",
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
                        <div style={{ fontSize: "0.62rem", color: "#64748b", lineHeight: 1.35, marginTop: "0.1rem", wordBreak: "keep-all" }}>
                          스캔 시 컬러 히트맵 확인 (24h)
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <EmergencyTriageBanner
                  symptoms={symptoms}
                  userMemo={clinicalNote}
                  painScore={painScore}
                />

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

                {topUrgentWarnings.map((warn, i) => (
                  <div key={`urgent-${i}`} className="alert-box alert-danger" style={{ wordBreak: "keep-all" }}>
                    <div className="alert-title">🚨 [{warn.drug_name}]</div>
                    <div style={{ fontSize: "0.86rem" }}>{warn.warning_message || warn.message}</div>
                  </div>
                ))}

                <div className="card no-print" style={{ wordBreak: "keep-all" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.48rem", marginBottom: "0.42rem" }}>
                    <span
                      style={{
                        width: "4px",
                        height: "17px",
                        borderRadius: "999px",
                        background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                        display: "inline-block",
                      }}
                    />
                    <div style={{ fontWeight: 800, fontSize: "0.95rem", color: "#0f172a" }}>
                      🏥 진료 준비 및 가족 공유 도구
                    </div>
                  </div>

                  {personalCondWarnings.length > 0 && (
                    <div style={{ marginBottom: "0.65rem" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.38rem" }}>
                        {personalCondWarnings.map((pw, idx) => {
                          const isHigh = pw.severity === "HIGH";
                          const isOpened = openPersonalIdx === idx;
                          return (
                            <button
                              key={`pw-${idx}`}
                              type="button"
                              onClick={() => setOpenPersonalIdx(isOpened ? null : idx)}
                              style={{
                                border: isHigh ? "1px solid #fca5a5" : "1px solid #fde68a",
                                background: isHigh ? "#fef2f2" : "#fffbeb",
                                color: isHigh ? "#b91c1c" : "#92400e",
                                borderRadius: "999px",
                                padding: "0.24rem 0.65rem",
                                fontSize: "0.75rem",
                                fontWeight: 700,
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "0.3rem",
                              }}
                            >
                              <span>{isHigh ? "🚨" : "⚠️"}</span>
                              <span>{pw.drug_name}</span>
                              <span style={{ fontSize: "0.66rem", opacity: 0.8 }}>{isOpened ? "▲" : "▼"}</span>
                            </button>
                          );
                        })}
                      </div>

                      {openPersonalIdx !== null && personalCondWarnings[openPersonalIdx] && (
                        <div
                          style={{
                            marginTop: "0.45rem",
                            padding: "0.65rem 0.85rem",
                            borderRadius: "10px",
                            background: personalCondWarnings[openPersonalIdx].severity === "HIGH" ? "#fef2f2" : "#fffbeb",
                            border: personalCondWarnings[openPersonalIdx].severity === "HIGH" ? "1px solid #fecaca" : "1px solid #fde68a",
                            fontSize: "0.8rem",
                            color: personalCondWarnings[openPersonalIdx].severity === "HIGH" ? "#991b1b" : "#78350f",
                            lineHeight: 1.48,
                            wordBreak: "keep-all",
                          }}
                        >
                          {personalCondWarnings[openPersonalIdx].warning_message || personalCondWarnings[openPersonalIdx].message}
                        </div>
                      )}
                    </div>
                  )}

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
                    <div
                      style={{
                        marginTop: "0.75rem",
                        padding: "0.78rem 0.95rem",
                        background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                        border: "1px solid #99f6e4",
                        borderRadius: "11px",
                        fontSize: "0.82rem",
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "0.75rem",
                        flexWrap: "wrap",
                      }}
                    >
                      <div style={{ flex: 1, minWidth: "200px" }}>
                        <strong style={{ color: "#0f766e" }}>✅ 보호자 · 의료진 안심 공유 링크 및 QR 코드가 준비되었습니다!</strong>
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
                          style={{ width: "68px", height: "68px", background: "#fff", padding: "4px", borderRadius: "8px", border: "1px solid #99f6e4" }}
                        />
                      )}
                    </div>
                  )}
                </div>

                {/* 3구역 전환 탭 바 */}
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
                    {medDurWarnings.length > 0 && (
                      <span
                        className="mg-zone-badge"
                        style={{ background: "#fee2e2", color: "#b91c1c", borderColor: "#fecaca" }}
                      >
                        주의 {medDurWarnings.length}
                      </span>
                    )}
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

                {/* 구역 1: AI 병변 스크리닝 */}
                <div
                  className="mg-report-zone-panel"
                  style={{ display: reportZone === "screening" ? "block" : "none" }}
                >
                  <div className="card" style={{ wordBreak: "keep-all" }}>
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
                        <div
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            flexWrap: "wrap",
                            gap: "0.5rem",
                            marginBottom: "0.9rem",
                            paddingBottom: "0.7rem",
                            borderBottom: "1px solid #f1f5f9",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                            <span
                              style={{
                                width: "4px",
                                height: "18px",
                                borderRadius: "999px",
                                background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                                display: "inline-block",
                                flexShrink: 0,
                              }}
                            />
                            <h2 className="card-title" style={{ margin: 0 }}>AI 병변 스크리닝 & 의심 부위 시각화</h2>
                          </div>
                          <span
                            className={`badge-pill ${isUrgent ? "badge-danger" : ""}`}
                            style={
                              !isUrgent
                                ? { background: "#f0fdfa", color: "#0f766e", border: "1px solid #99f6e4" }
                                : undefined
                            }
                          >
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
                          <label className="form-label" style={{ fontSize: "0.78rem", color: "#475569" }}>
                            히트맵 투명도 조절: <strong style={{ color: "#0f766e" }}>{Math.round(heatmapOpacity * 100)}%</strong>
                          </label>
                          <input
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={heatmapOpacity}
                            onChange={(e) => setHeatmapOpacity(Number(e.target.value))}
                            style={{ width: "85%", accentColor: "#0f766e" }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="disease-highlight">
                          <div className="form-hint" style={{ color: "#0f766e", fontWeight: 700 }}>1순위 예측 소견</div>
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

                        <div className="form-label" style={{ marginTop: "0.8rem" }}>후보 질환 확률 분포 (Top-3)</div>
                        {report.screening.top3_candidates.map((c, idx) => (
                          <div key={idx} className="top3-item">
                            <div className="top3-label">
                              <span>{c.disease_name}</span>
                              <strong style={{ color: idx === 0 ? "#0f766e" : "#334155" }}>
                                {(c.probability * 100).toFixed(1)}%
                              </strong>
                            </div>
                            <div className="mini-track">
                              <div className="mini-fill" style={{ width: `${c.probability * 100}%` }} />
                            </div>
                          </div>
                        ))}

                        <div className="no-print" style={{ marginTop: "0.95rem", textAlign: "right" }}>
                          <button
                            type="button"
                            className="mg-zone1-next-btn"
                            onClick={() => setReportZone("medication")}
                          >
                            다음: 연고 적정량 · 복약법 보기 →
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 구역 2: 분리된 연고 적정량(FTU) 및 맞춤형 복약 가이드 컴포넌트 */}
                <div
                  className="mg-report-zone-panel"
                  style={{ display: reportZone === "medication" ? "block" : "none" }}
                >
                  <MedicationGuideCard
                    report={report}
                    symptoms={symptoms}
                    itchScore={itchScore}
                    painScore={painScore}
                    medDurWarnings={medDurWarnings}
                    safeMedicationGuide={safeMedicationGuide}
                    filteredRefNotices={filteredRefNotices}
                    schedules={schedules}
                    onQuickAddSchedule={handleQuickAddSchedule}
                    onNextZone={() => setReportZone("lifestyle")}
                  />
                </div>

                {/* 구역 3: 생활 관리 수칙 · 의료진 질문 가이드 */}
                <div
                  className="mg-report-zone-panel"
                  style={{ display: reportZone === "lifestyle" ? "block" : "none" }}
                >
                  <div className="card" style={{ wordBreak: "keep-all" }}>
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "0.5rem",
                        marginBottom: "0.85rem",
                        paddingBottom: "0.7rem",
                        borderBottom: "1px solid #f1f5f9",
                      }}
                    >
                      <span
                        style={{
                          width: "4px",
                          height: "18px",
                          borderRadius: "999px",
                          background: "linear-gradient(180deg, #0d6efd 0%, #0f766e 100%)",
                          display: "inline-block",
                          flexShrink: 0,
                        }}
                      />
                      <h2 className="card-title" style={{ margin: 0 }}>일상 피부 관리 및 병원 진료 질문 가이드</h2>
                    </div>
                    <ClinicalGuideCard
                      lifestyleAdvice={report.guide?.lifestyle_guide || report.guide?.lifestyle_advice}
                      doctorQuestions={report.guide?.doctor_questions}
                      ragReferences={report.guide?.retrieved_sources || report.guide?.rag_references}
                      primaryDiseaseName={report.screening?.primary_disease_name || ""}
                      bodyPart={bodyPart}
                      symptoms={symptoms}
                      medicationsText={medications}
                      painScore={painScore}
                      onAskAiQuestion={handleAskAiFromGuide}
                    />
                  </div>
                </div>

                <div
                  style={{
                    padding: "0.78rem 1rem",
                    background: "linear-gradient(135deg, #f8fbff 0%, #f0fdfa 100%)",
                    border: "1px solid #ccfbf1",
                    borderRadius: "11px",
                    fontSize: "0.78rem",
                    color: "#475569",
                    wordBreak: "keep-all",
                  }}
                >
                  ※ 본 결과는 AI 분석에 기반한 참고용 정보이며, 의사의 전문적인 의학적 진단을 대체할 수 없습니다.
                </div>
              </>
            )}
          </section>
        </main>
      )}

      <aside className="no-print floating-chat-dock">
        <details ref={chatDockRef} style={{ position: "relative" }}>
          <summary className="mg-chat-fab">
            <span>💬 AI 복약 · 피부 상담</span>
          </summary>
          <div style={{ marginTop: "0.65rem" }}>
            <ReportChatBox
              report={report}
              bodyPart={bodyPart}
              externalQuestion={queuedChatQuestion}
            />
          </div>
        </details>
      </aside>

      <AppFooter />
      {toastMsg && <div className="toast-banner">{toastMsg}</div>}
    </div>
  );
}
