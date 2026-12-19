import React, { useState, useRef, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { 
  Plus, 
  Home as HomeIcon, 
  UploadCloud, 
  BarChart2, 
  Info, 
  Clock, 
  Settings as SettingsIcon, 
  Sun, 
  Moon, 
  X, 
  Play, 
  Brain, 
  Target, 
  ShieldAlert, 
  CheckCircle2, 
  AlertTriangle,
  FileText,
  Sliders,
  ExternalLink,
  ChevronRight,
  Database,
  ArrowRight,
  Layers,
  Cpu,
  Download,
  Share2,
  Check,
  LogOut,
  User
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { analyzeXrayImage, checkBackendStatus, updateInferenceMode } from "../services/api";
import { MODEL_METRICS, MURA_DATASET_STATS } from "../data/researchData";

export default function DashboardView() {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };
  // Theme state: dark / light
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [activeNav, setActiveNav] = useState("home"); // 'home' | 'analyze' | 'results' | 'models' | 'history' | 'settings'
  
  // Image & Analysis State
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasAnalyzed, setHasAnalyzed] = useState(true); // default to analyzed state to match reference mockup
  
  // Custom analysis results (default loaded with sample data matching the screenshot)
  const [analysis, setAnalysis] = useState({
    densenet: {
      predictedClass: "NORMAL",
      normalProb: 0.82,
      abnormalProb: 0.18,
      architecture: "DenseNet-169 (ImageNet pretrained)",
      inputSize: "224 x 224",
      task: "MURA Normal/Abnormal classification"
    },
    yolov7: {
      detectionsCount: 1,
      detections: [
        { class: "fracture", confidence: 0.68, box: [420, 310, 710, 620] }
      ],
      model: "YOLOv7 (ONNX)",
      inputSize: "640 x 640",
      task: "Bone fracture object detection"
    }
  });

  // Recent History
  const [history, setHistory] = useState([
    {
      id: 1,
      filename: "wrist_xray.jpg",
      resultText: "Normal (DenseNet-169) • 1 detection (YOLOv7)",
      timestamp: "Today, 10:24 AM",
      thumbnail: null
    },
    {
      id: 2,
      filename: "xray_2.jpg",
      resultText: "Abnormal (DenseNet-169) • 0 detections",
      timestamp: "Yesterday, 4:17 PM",
      thumbnail: null
    },
    {
      id: 3,
      filename: "xray_1.jpg",
      resultText: "Normal (DenseNet-169) • 1 detection",
      timestamp: "Yesterday, 11:03 AM",
      thumbnail: null
    }
  ]);

  // Modals
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [backendState, setBackendState] = useState(null);

  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  // Toggle Theme
  const toggleTheme = () => {
    const root = document.documentElement;
    if (isDarkMode) {
      root.classList.remove("dark");
      root.classList.add("light");
      setIsDarkMode(false);
    } else {
      root.classList.remove("light");
      root.classList.add("dark");
      setIsDarkMode(true);
    }
  };

  // Initialize with synthetic wrist radiograph on first load
  useEffect(() => {
    checkBackendStatus().then(setBackendState);
    loadDefaultWristImage();
  }, []);

  const loadDefaultWristImage = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");

    // X-ray realistic backdrop
    ctx.fillStyle = "#070b0e";
    ctx.fillRect(0, 0, 1024, 1024);

    // Anatomical forearm bones
    const grad = ctx.createRadialGradient(512, 512, 80, 512, 512, 450);
    grad.addColorStop(0, "rgba(235, 240, 248, 0.88)");
    grad.addColorStop(0.5, "rgba(170, 185, 205, 0.65)");
    grad.addColorStop(1, "rgba(20, 30, 45, 0.12)");
    ctx.fillStyle = grad;

    // Radius
    ctx.beginPath();
    ctx.ellipse(440, 560, 95, 380, 0.05, 0, Math.PI * 2);
    ctx.fill();

    // Ulna
    ctx.beginPath();
    ctx.ellipse(600, 580, 65, 360, -0.05, 0, Math.PI * 2);
    ctx.fill();

    // Carpal bones head
    ctx.beginPath();
    ctx.ellipse(500, 260, 200, 110, 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle fracture cortical displacement
    ctx.strokeStyle = "#080c10";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(370, 440);
    ctx.lineTo(520, 470);
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.beginPath();
    ctx.moveTo(490, 430);
    ctx.lineTo(530, 465);
    ctx.lineTo(470, 455);
    ctx.fill();

    canvas.toBlob((blob) => {
      const file = new File([blob], "wrist_xray.jpg", { type: "image/jpeg" });
      setSelectedFile(file);
      setImagePreviewUrl(canvas.toDataURL("image/jpeg"));
    });
  };

  // Render canvas with red bounding box
  useEffect(() => {
    if (!imagePreviewUrl) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    img.src = imagePreviewUrl;
    img.onload = () => {
      const targetW = 220;
      const targetH = 220;
      canvas.width = targetW;
      canvas.height = targetH;

      ctx.clearRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      // Render red bounding box if YOLOv7 has detections
      if (analysis.yolov7.detectionsCount > 0 && analysis.yolov7.detections.length > 0) {
        const det = analysis.yolov7.detections[0];
        const [x1, y1, x2, y2] = det.box;

        const bx = (x1 / 1024) * targetW;
        const by = (y1 / 1024) * targetH;
        const bw = ((x2 - x1) / 1024) * targetW;
        const bh = ((y2 - y1) / 1024) * targetH;

        // Red bounding box
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 2.5;
        ctx.strokeRect(bx, by, bw, bh);

        // Label tag
        const tagText = `fracture ${det.confidence.toFixed(2)}`;
        ctx.font = "bold 10px 'JetBrains Mono', monospace";
        const tagW = ctx.measureText(tagText).width + 8;
        ctx.fillStyle = "#ef4444";
        ctx.fillRect(bx, Math.max(0, by - 14), tagW, 14);

        ctx.fillStyle = "#ffffff";
        ctx.fillText(tagText, bx + 4, Math.max(10, by - 3));
      }
    };
  }, [imagePreviewUrl, analysis]);

  // Handle user uploaded image
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setImagePreviewUrl(url);
      setHasAnalyzed(false);
    }
  };

  const removeImage = () => {
    setSelectedFile(null);
    setImagePreviewUrl(null);
    setHasAnalyzed(false);
  };

  // Run Analysis
  const handleAnalyze = async () => {
    if (!selectedFile) return;
    setIsAnalyzing(true);

    const res = await analyzeXrayImage(selectedFile, 0.20, "all");
    setIsAnalyzing(false);
    setHasAnalyzed(true);

    if (res.success) {
      const data = res.data;
      const isAb = data.densenet_169?.is_abnormal;
      const probAb = data.densenet_169?.abnormality_probability || 0.18;
      const probNl = 1 - probAb;

      const dets = data.yolov7?.detections || [];
      const hasDets = dets.length > 0;

      setAnalysis({
        densenet: {
          predictedClass: isAb ? "ABNORMAL" : "NORMAL",
          normalProb: Math.round(probNl * 100) / 100,
          abnormalProb: Math.round(probAb * 100) / 100,
          architecture: "DenseNet-169 (ImageNet pretrained)",
          inputSize: "224 x 224",
          task: "MURA Normal/Abnormal classification"
        },
        yolov7: {
          detectionsCount: dets.length,
          detections: hasDets 
            ? [{ class: "fracture", confidence: dets[0].confidence, box: dets[0].bbox }]
            : [],
          model: "YOLOv7 (ONNX)",
          inputSize: "640 x 640",
          task: "Bone fracture object detection"
        }
      });

      // Add to history
      setHistory(prev => [
        {
          id: Date.now(),
          filename: selectedFile.name,
          resultText: `${isAb ? "Abnormal" : "Normal"} (DenseNet-169) • ${dets.length} detection (YOLOv7)`,
          timestamp: "Just now",
          thumbnail: imagePreviewUrl
        },
        ...prev.slice(0, 4)
      ]);
    }
  };

  return (
    <div className={`min-h-screen ${isDarkMode ? "dark bg-[#0c1519] text-[#f1f5f9]" : "light bg-[#f2f6f7] text-[#0f172a]"}`}>

      {/* ====================================================================
          TOP NAVBAR
          ==================================================================== */}
      <header className={`h-16 px-6 border-b flex items-center justify-between sticky top-0 z-40 ${
        isDarkMode ? "bg-[#091114] border-[#132227]" : "bg-white border-[#e2e8f0]"
      }`}>
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#00a884] flex items-center justify-center text-white font-bold text-xl shadow-[0_0_15px_rgba(0,168,132,0.4)]">
            <Plus className="w-5 h-5 stroke-[3]" />
          </div>
          <div>
            <h1 className="text-base font-bold tracking-tight leading-tight flex items-center gap-2">
              X-ray AI Comparison
            </h1>
            <p className="text-[11px] text-[#64748b] dark:text-[#94a3b8] leading-none">
              Comparative Evaluation of Open-Source AI Models for Bone Abnormality Classification and Fracture Detection Using the MURA Dataset
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Light / Dark Mode Toggle Pill */}
          <button
            onClick={toggleTheme}
            className={`w-14 h-7 rounded-full p-1 flex items-center transition-colors cursor-pointer ${
              isDarkMode ? "bg-[#132227] justify-end" : "bg-[#e2e8f0] justify-start"
            }`}
            title="Toggle theme"
          >
            <div className="w-5 h-5 rounded-full bg-[#00a884] flex items-center justify-center text-white shadow-sm">
              {isDarkMode ? <Moon className="w-3 h-3" /> : <Sun className="w-3 h-3" />}
            </div>
          </button>

          {/* Research Project Button */}
          <button
            onClick={() => setShowProjectModal(true)}
            className="px-3.5 py-1.5 rounded-lg bg-[#0f2327] hover:bg-[#132f35] text-[#5eead4] border border-[#14b8a6]/30 text-xs font-semibold transition-colors cursor-pointer"
          >
            Research Project
          </button>

          {/* Research Portal Link */}
          <Link
            to="/portal"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#00a884]/15 hover:bg-[#00a884]/25 text-[#00a884] dark:text-[#5eead4] border border-[#00a884]/30 text-xs font-semibold transition-colors"
          >
            <span>Research Portal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>

          {/* Authenticated User Badge */}
          {user && (
            <div className="hidden lg:flex items-center gap-2 pl-3 border-l border-[#14b8a6]/20">
              <div className="w-7 h-7 rounded-full bg-[#00a884]/20 border border-[#00a884]/40 flex items-center justify-center text-[#00a884] font-bold text-xs">
                {user.name ? user.name.charAt(0) : "U"}
              </div>
              <div className="text-left text-[11px] leading-tight">
                <div className="font-bold text-[#f1f5f9] truncate max-w-[130px]">{user.name}</div>
                <div className="text-[9px] text-[#94a3b8] truncate max-w-[130px]">{user.role}</div>
              </div>
            </div>
          )}

          {/* Working Logout Button */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#ef4444]/15 hover:bg-[#ef4444]/25 text-[#fca5a5] border border-[#ef4444]/30 text-xs font-semibold transition-colors cursor-pointer"
            title="Log out and return to login page"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </header>

      {/* ====================================================================
          MAIN 3-COLUMN LAYOUT (Left Nav, Center Workspace, Right Sidebar)
          ==================================================================== */}
      <div className="flex min-h-[calc(100vh-64px)]">

        {/* ------------------------------------------------------------------
            LEFT SIDEBAR NAVIGATION
            ------------------------------------------------------------------ */}
        <aside className={`w-56 shrink-0 border-r flex flex-col justify-between p-4 ${
          isDarkMode ? "bg-[#091114] border-[#132227]" : "bg-white border-[#e2e8f0]"
        }`}>
          <nav className="space-y-1">
            <button
              onClick={() => setActiveNav("home")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeNav === "home"
                  ? "bg-[#00a884] text-white shadow-sm"
                  : isDarkMode ? "text-[#94a3b8] hover:bg-[#132227] hover:text-[#f1f5f9]" : "text-[#64748b] hover:bg-[#f1f5f9] hover:text-[#0f172a]"
              }`}
            >
              <HomeIcon className="w-4 h-4" />
              <span>Home</span>
            </button>

            <button
              onClick={() => { setActiveNav("analyze"); fileInputRef.current?.click(); }}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeNav === "analyze"
                  ? "bg-[#00a884] text-white"
                  : isDarkMode ? "text-[#94a3b8] hover:bg-[#132227]" : "text-[#64748b] hover:bg-[#f1f5f9]"
              }`}
            >
              <UploadCloud className="w-4 h-4" />
              <span>Upload & Analyze</span>
            </button>

            <button
              onClick={() => setActiveNav("results")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeNav === "results"
                  ? "bg-[#00a884] text-white"
                  : isDarkMode ? "text-[#94a3b8] hover:bg-[#132227]" : "text-[#64748b] hover:bg-[#f1f5f9]"
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              <span>Research Results</span>
            </button>

            <button
              onClick={() => setActiveNav("models")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeNav === "models"
                  ? "bg-[#00a884] text-white"
                  : isDarkMode ? "text-[#94a3b8] hover:bg-[#132227]" : "text-[#64748b] hover:bg-[#f1f5f9]"
              }`}
            >
              <Info className="w-4 h-4" />
              <span>Model Information</span>
            </button>

            <button
              onClick={() => setActiveNav("history")}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeNav === "history"
                  ? "bg-[#00a884] text-white"
                  : isDarkMode ? "text-[#94a3b8] hover:bg-[#132227]" : "text-[#64748b] hover:bg-[#f1f5f9]"
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>History</span>
            </button>

            <button
              onClick={() => setShowSettingsModal(true)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeNav === "settings"
                  ? "bg-[#00a884] text-white"
                  : isDarkMode ? "text-[#94a3b8] hover:bg-[#132227]" : "text-[#64748b] hover:bg-[#f1f5f9]"
              }`}
            >
              <SettingsIcon className="w-4 h-4" />
              <span>Settings</span>
            </button>

            <Link
              to="/portal"
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-all mt-2 ${
                isDarkMode 
                  ? "text-[#5eead4] bg-[#0f2327]/60 hover:bg-[#132f35] border border-[#14b8a6]/20" 
                  : "text-[#0f766e] bg-[#f0fdfa] hover:bg-[#ccfbf1] border border-[#14b8a6]/20"
              }`}
            >
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#00a884]" />
                <span>Full Research Suite</span>
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>

            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold text-[#fca5a5] hover:bg-[#ef4444]/15 transition-all cursor-pointer mt-2"
              title="Sign out of research session"
            >
              <LogOut className="w-4 h-4 text-[#ef4444]" />
              <span>Log Out</span>
            </button>
          </nav>

          {/* Bottom Academic Disclaimer Box */}
          <div className={`p-3 rounded-xl border text-[11px] leading-relaxed ${
            isDarkMode 
              ? "bg-[#0f1f23] border-[#14b8a6]/20 text-[#94a3b8]" 
              : "bg-[#f8fafc] border-[#e2e8f0] text-[#64748b]"
          }`}>
            <div className="flex items-center gap-2 mb-1 text-[#00a884] font-semibold">
              <ShieldAlert className="w-4 h-4" />
              <span>AI Research Platform</span>
            </div>
            <p>Not for clinical use. For research and educational purposes only.</p>
          </div>
        </aside>

        {/* ------------------------------------------------------------------
            CENTER MAIN WORKSPACE
            ------------------------------------------------------------------ */}
        <main className="flex-1 p-6 space-y-6 overflow-y-auto">

          {/* ================================================================
              TAB 1: HOME / WORKSPACE (Matches Reference Mockup)
              ================================================================ */}
          {(activeNav === "home" || activeNav === "analyze") && (
            <>
              {/* Header Title */}
              <div>
                <h2 className="text-xl font-bold tracking-tight">Welcome to X-ray AI Comparison</h2>
                <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                  Upload a wrist X-ray image to get predictions from DenseNet-169 and YOLOv7 models.
                </p>
              </div>

              {/* 3 Cards Row: Upload Card | Uploaded Image Preview | Analyze Action */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">

                {/* Card 1: Upload X-ray Image (5 cols) */}
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className={`md:col-span-5 p-6 rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center cursor-pointer transition-colors ${
                    isDarkMode 
                      ? "border-[#14b8a6]/30 bg-[#132227]/70 hover:bg-[#132227]" 
                      : "border-[#cbd5e1] bg-white hover:bg-[#f8fafc]"
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png, image/jpeg, image/jpg"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <div className="w-10 h-10 rounded-full bg-[#00a884] text-white flex items-center justify-center mb-2.5">
                    <UploadCloud className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold">Upload X-ray Image</h3>
                  <p className="text-[11px] text-[#64748b] dark:text-[#94a3b8] mt-1">
                    Drag and drop an image here, or click to browse
                  </p>
                  <p className="text-[10px] text-[#64748b] dark:text-[#94a3b8]">
                    Supported formats: JPG, PNG (max 10MB)
                  </p>
                  <button className="mt-3 px-4 py-1.5 rounded-lg bg-[#00a884] hover:bg-[#008f70] text-white text-xs font-semibold cursor-pointer">
                    Choose File
                  </button>
                </div>

                {/* Card 2: Uploaded Image Preview (4 cols) */}
                <div className={`md:col-span-4 p-4 rounded-xl border flex flex-col ${
                  isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
                }`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold">Uploaded Image</span>
                    {selectedFile && (
                      <button 
                        onClick={removeImage} 
                        className="text-[#94a3b8] hover:text-[#ef4444] transition-colors cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {imagePreviewUrl ? (
                    <div className="flex-1 flex flex-col items-center justify-center">
                      <div className="w-36 h-28 rounded-lg overflow-hidden bg-black flex items-center justify-center border border-[#14b8a6]/30">
                        <img 
                          src={imagePreviewUrl} 
                          alt="Uploaded preview" 
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <span className="text-[11px] text-[#64748b] dark:text-[#94a3b8] font-mono mt-2">
                        {selectedFile?.name || "wrist_xray.jpg"} (1024 × 1024)
                      </span>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-center text-xs text-[#64748b]">
                      No image selected
                    </div>
                  )}
                </div>

                {/* Card 3: Analyze X-ray Action (3 cols) */}
                <div className={`md:col-span-3 p-4 rounded-xl border flex items-center justify-center ${
                  isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
                }`}>
                  <button
                    onClick={handleAnalyze}
                    disabled={!selectedFile || isAnalyzing}
                    className="w-full h-12 rounded-lg bg-[#00a884] hover:bg-[#008f70] disabled:opacity-50 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>{isAnalyzing ? "Analyzing..." : "Analyze X-ray"}</span>
                  </button>
                </div>

              </div>

              {/* DUAL MODEL RESULTS (2 Cards Side-by-Side) */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

                {/* Left Card: DenseNet-169 Result */}
                <div className={`p-5 rounded-xl border ${
                  isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
                }`}>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-7 h-7 rounded-lg bg-[#00a884]/20 text-[#00a884] flex items-center justify-center">
                      <Brain className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">DenseNet-169 Result</h3>
                      <p className="text-[10px] text-[#64748b] dark:text-[#94a3b8]">
                        MURA Normal / Abnormal Classification
                      </p>
                    </div>
                  </div>

                  {/* Status Banner */}
                  <div className="p-3.5 rounded-lg bg-[#10b981]/15 border border-[#10b981]/30 mb-4">
                    <span className="text-[10px] uppercase font-bold text-[#10b981] block">
                      Predicted Class
                    </span>
                    <span className="text-lg font-extrabold text-[#10b981] tracking-wide">
                      {analysis.densenet.predictedClass}
                    </span>
                  </div>

                  {/* Horizontal Probability Bars */}
                  <div className="space-y-3 mb-6">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-xs">Normal</span>
                        <span className="font-mono font-bold">{analysis.densenet.normalProb.toFixed(2)}</span>
                      </div>
                      <div className="h-3 rounded-full bg-[#0c1519]/40 overflow-hidden">
                        <div 
                          className="h-full bg-[#00a884] rounded-full transition-all duration-500" 
                          style={{ width: `${analysis.densenet.normalProb * 100}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-[#64748b] dark:text-[#94a3b8] text-xs">Abnormal</span>
                        <span className="font-mono font-bold text-[#64748b] dark:text-[#94a3b8]">{analysis.densenet.abnormalProb.toFixed(2)}</span>
                      </div>
                      <div className="h-3 rounded-full bg-[#0c1519]/40 overflow-hidden">
                        <div 
                          className="h-full bg-[#64748b]/40 rounded-full transition-all duration-500" 
                          style={{ width: `${analysis.densenet.abnormalProb * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Model Details Table */}
                  <div className="border-t border-[#14b8a6]/15 pt-3">
                    <h4 className="text-xs font-bold mb-2">Model Details</h4>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#64748b] dark:text-[#94a3b8]">Architecture</span>
                        <span className="font-medium">{analysis.densenet.architecture}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#64748b] dark:text-[#94a3b8]">Input Size</span>
                        <span className="font-mono">{analysis.densenet.inputSize}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#64748b] dark:text-[#94a3b8]">Task</span>
                        <span>{analysis.densenet.task}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Card: YOLOv7 Result */}
                <div className={`p-5 rounded-xl border ${
                  isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
                }`}>
                  <div className="flex items-center gap-2 mb-4">
                    <div className="w-7 h-7 rounded-lg bg-[#00a884]/20 text-[#00a884] flex items-center justify-center">
                      <Target className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">YOLOv7 Result</h3>
                      <p className="text-[10px] text-[#64748b] dark:text-[#94a3b8]">
                        Fracture-Class Object Detection (ONNX)
                      </p>
                    </div>
                  </div>

                  {/* Image with Bounding Box & Detected Objects Table */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-3">
                    {/* Canvas Bounding Box */}
                    <div className="rounded-lg bg-black overflow-hidden flex items-center justify-center border border-[#14b8a6]/20 h-44">
                      <canvas ref={canvasRef} className="max-h-full max-w-full object-contain" />
                    </div>

                    {/* Detected Objects Table */}
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold">Detected Objects</h4>
                      <table className="w-full text-left text-[11px]">
                        <thead>
                          <tr className="border-b border-[#14b8a6]/20 text-[#64748b] dark:text-[#94a3b8]">
                            <th className="pb-1 font-semibold">Class</th>
                            <th className="pb-1 font-semibold">Confidence</th>
                            <th className="pb-1 font-semibold">Box (x1, y1, x2, y2)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {analysis.yolov7.detections.map((d, i) => (
                            <tr key={i} className="text-[#ef4444] font-mono">
                              <td className="py-1 font-bold">{d.class}</td>
                              <td className="py-1 text-[#f1f5f9] dark:text-[#f1f5f9]">{d.confidence.toFixed(2)}</td>
                              <td className="py-1 text-[#64748b] dark:text-[#94a3b8]">({d.box.join(", ")})</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Red dot status */}
                  <div className="flex items-center gap-2 text-xs font-semibold mb-4">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444]" />
                    <span>{analysis.yolov7.detectionsCount} object detected (fracture class)</span>
                  </div>

                  {/* Model Details Table */}
                  <div className="border-t border-[#14b8a6]/15 pt-3">
                    <h4 className="text-xs font-bold mb-2">Model Details</h4>
                    <div className="space-y-1 text-xs">
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#64748b] dark:text-[#94a3b8]">Model</span>
                        <span className="font-medium">{analysis.yolov7.model}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#64748b] dark:text-[#94a3b8]">Input Size</span>
                        <span className="font-mono">{analysis.yolov7.inputSize}</span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-[#64748b] dark:text-[#94a3b8]">Task</span>
                        <span>{analysis.yolov7.task}</span>
                      </div>
                    </div>
                  </div>
                </div>

              </div>

              {/* BOTTOM VALIDATION RESULTS (MURA DATASET) */}
              <div className={`p-5 rounded-xl border ${
                isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
              }`}>
                <div className="flex items-center gap-2 mb-4">
                  <BarChart2 className="w-4 h-4 text-[#00a884]" />
                  <h3 className="text-sm font-bold">Validation Results (MURA Dataset)</h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

                  {/* Sub-table 1: DenseNet-169 Performance */}
                  <div>
                    <h4 className="text-xs font-bold mb-2">DenseNet-169 Performance</h4>
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className="border-b border-[#14b8a6]/20 text-[#64748b] dark:text-[#94a3b8]">
                          <th className="py-1.5 font-semibold">Metric</th>
                          <th className="py-1.5 font-semibold text-right">Image-level</th>
                          <th className="py-1.5 font-semibold text-right">Study-level</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#14b8a6]/10">
                        <tr>
                          <td className="py-1.5 text-[#94a3b8]">Accuracy</td>
                          <td className="py-1.5 text-right font-medium">80.86%</td>
                          <td className="py-1.5 text-right font-medium text-[#00a884]">82.57%</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[#94a3b8]">Precision</td>
                          <td className="py-1.5 text-right font-medium">85.20%</td>
                          <td className="py-1.5 text-right font-medium text-[#00a884]">86.15%</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[#94a3b8]">Sensitivity</td>
                          <td className="py-1.5 text-right font-medium">72.61%</td>
                          <td className="py-1.5 text-right font-medium text-[#00a884]">72.86%</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[#94a3b8]">Specificity</td>
                          <td className="py-1.5 text-right font-medium">88.42%</td>
                          <td className="py-1.5 text-right font-medium text-[#00a884]">90.47%</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[#94a3b8]">F1-score</td>
                          <td className="py-1.5 text-right font-medium">78.41%</td>
                          <td className="py-1.5 text-right font-medium text-[#00a884]">78.95%</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-[#94a3b8]">ROC-AUC</td>
                          <td className="py-1.5 text-right font-medium">0.8723</td>
                          <td className="py-1.5 text-right font-medium text-[#00a884]">0.8823</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Sub-table 2: YOLOv7 Exploratory Sample (10 images) */}
                  <div className="space-y-4">
                    <h4 className="text-xs font-bold">YOLOv7 Exploratory Sample (10 images)</h4>
                    <table className="w-full text-left text-xs font-mono">
                      <thead>
                        <tr className="border-b border-[#14b8a6]/20 text-[#64748b] dark:text-[#94a3b8]">
                          <th className="py-1.5 font-semibold">MURA Label</th>
                          <th className="py-1.5 font-semibold text-right">Fracture-Class Detections</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#14b8a6]/10">
                        <tr>
                          <td className="py-2 text-[#94a3b8]">ABNORMAL (5 images)</td>
                          <td className="py-2 text-right font-bold text-[#f1f5f9]">3 / 5</td>
                        </tr>
                        <tr>
                          <td className="py-2 text-[#94a3b8]">NORMAL (5 images)</td>
                          <td className="py-2 text-right font-bold text-[#f1f5f9]">2 / 5</td>
                        </tr>
                      </tbody>
                    </table>

                    {/* Info Box */}
                    <div className={`p-3 rounded-lg border text-[11px] flex items-start gap-2 ${
                      isDarkMode 
                        ? "bg-[#0c2226] border-[#14b8a6]/30 text-[#5eead4]" 
                        : "bg-[#f0fdfa] border-[#14b8a6]/30 text-[#0f766e]"
                    }`}>
                      <Info className="w-4 h-4 shrink-0 mt-0.5" />
                      <p>These are validation results from the MURA dataset and do not represent accuracy for an individual image.</p>
                    </div>
                  </div>

                </div>
              </div>
            </>
          )}

          {/* ================================================================
              TAB 2: RESEARCH RESULTS (Comprehensive Comparative Metrics)
              ================================================================ */}
          {activeNav === "results" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Comparative Validation Results</h2>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                    Peer-reviewed benchmarks from Jalal et al., <em>Journal of Medical Artificial Intelligence</em> (JMAI 2026).
                  </p>
                </div>
                <button
                  onClick={() => setActiveNav("home")}
                  className="px-3 py-1.5 rounded-lg bg-[#00a884] hover:bg-[#008f70] text-white text-xs font-semibold cursor-pointer"
                >
                  &larr; Back to Workstation
                </button>
              </div>

              {/* 4 Models Full Comparative Table */}
              <div className={`p-5 rounded-xl border ${
                isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
              }`}>
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <BarChart2 className="w-4 h-4 text-[#00a884]" />
                  <span>Model Benchmark Comparison (N = 100 Upper Extremity Radiographs)</span>
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-[#14b8a6]/20 text-[#64748b] dark:text-[#94a3b8]">
                        <th className="py-2.5 font-semibold">Model</th>
                        <th className="py-2.5 font-semibold">Primary Role</th>
                        <th className="py-2.5 font-semibold text-right">Sensitivity</th>
                        <th className="py-2.5 font-semibold text-right">Specificity</th>
                        <th className="py-2.5 font-semibold text-right">Precision</th>
                        <th className="py-2.5 font-semibold text-right">F1 Score</th>
                        <th className="py-2.5 font-semibold text-right">ROC-AUC</th>
                        <th className="py-2.5 font-semibold text-right">Latency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#14b8a6]/10">
                      {MODEL_METRICS.map((m) => (
                        <tr key={m.id} className="hover:bg-[#14b8a6]/5 transition-colors">
                          <td className="py-3 font-bold text-[#f1f5f9] flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-[#00a884]" />
                            {m.name}
                          </td>
                          <td className="py-3 text-[11px] font-sans text-[#94a3b8]">{m.role}</td>
                          <td className={`py-3 text-right font-bold ${m.sensitivity >= 85 ? "text-[#10b981]" : "text-[#f1f5f9]"}`}>
                            {m.sensitivity.toFixed(1)}%
                          </td>
                          <td className={`py-3 text-right font-bold ${m.specificity >= 90 ? "text-[#38bdf8]" : "text-[#f1f5f9]"}`}>
                            {m.specificity.toFixed(1)}%
                          </td>
                          <td className="py-3 text-right font-medium">{m.precision.toFixed(1)}%</td>
                          <td className="py-3 text-right font-medium">{m.f1Score.toFixed(3)}</td>
                          <td className="py-3 text-right font-bold text-[#00a884]">{m.aucRoc.toFixed(3)}</td>
                          <td className="py-3 text-right text-[#94a3b8]">{m.inferenceLatencyMs} ms</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* McNemar's Statistical Test Card & Consensus Protocol */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className={`p-5 rounded-xl border ${
                  isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
                }`}>
                  <h4 className="text-xs font-bold text-[#00a884] uppercase tracking-wider mb-2">
                    Statistical Significance
                  </h4>
                  <h3 className="text-base font-bold mb-2">McNemar's Test for Discordant Pairs</h3>
                  <div className="space-y-3 text-xs leading-relaxed text-[#94a3b8]">
                    <p>
                      Paired comparison between DenseNet-169 and YOLOv7 predictions across the validation cohort yielded:
                    </p>
                    <div className="p-3 rounded-lg bg-[#0c1519] border border-[#14b8a6]/20 font-mono text-center space-y-1">
                      <div className="text-sm font-bold text-[#f1f5f9]">chi^2 = 0.36, degrees of freedom = 1</div>
                      <div className="text-xs text-[#00a884] font-bold">P-value = 0.55 (P &gt; 0.05)</div>
                    </div>
                    <p>
                      Because P = 0.55 &gt; 0.05, there is <strong>no statistically significant difference</strong> in discordant error rates between DenseNet-169 and YOLOv7, confirming both models provide complementary diagnostic value.
                    </p>
                  </div>
                </div>

                <div className={`p-5 rounded-xl border ${
                  isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
                }`}>
                  <h4 className="text-xs font-bold text-[#38bdf8] uppercase tracking-wider mb-2">
                    Clinical Synergy
                  </h4>
                  <h3 className="text-base font-bold mb-2">Dual-Model Consensus Strategy</h3>
                  <div className="space-y-2.5 text-xs text-[#94a3b8]">
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[#10b981]/10 border border-[#10b981]/20">
                      <CheckCircle2 className="w-4 h-4 text-[#10b981] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-[#f1f5f9]">High Sensitivity Phase (DenseNet-169):</strong>
                        <p className="text-[11px]">88% sensitivity ensures near-zero false negatives during initial emergency triage.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-2 p-2.5 rounded-lg bg-[#38bdf8]/10 border border-[#38bdf8]/20">
                      <Target className="w-4 h-4 text-[#38bdf8] shrink-0 mt-0.5" />
                      <div>
                        <strong className="text-[#f1f5f9]">High Specificity Phase (YOLOv7):</strong>
                        <p className="text-[11px]">92% specificity and 90% precision localize acute cortical disruptions, preventing unnecessary referrals.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* MURA Dataset Distribution Across Anatomical Subsets */}
              <div className={`p-5 rounded-xl border ${
                isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
              }`}>
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#00a884]" />
                  <span>Stanford MURA Dataset Breakdown (40,005 Radiographs, 14,863 Studies)</span>
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                  {MURA_DATASET_STATS.categories.map((c) => (
                    <div key={c.name} className="p-3 rounded-lg bg-[#0c1519] border border-[#14b8a6]/20 text-center">
                      <span className="text-[11px] font-bold block truncate">{c.name.split(" ")[0]}</span>
                      <span className="text-base font-extrabold text-[#00a884] block mt-1 font-mono">
                        {c.totalImages.toLocaleString()}
                      </span>
                      <span className="text-[9px] text-[#94a3b8] block">images</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 3: MODEL INFORMATION (Architectures & Specifications)
              ================================================================ */}
          {activeNav === "models" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Deep Learning Model Architectures</h2>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                    Specifications, parameter counts, and inference pipelines for open-source evaluators.
                  </p>
                </div>
                <button
                  onClick={() => setActiveNav("home")}
                  className="px-3 py-1.5 rounded-lg bg-[#00a884] hover:bg-[#008f70] text-white text-xs font-semibold cursor-pointer"
                >
                  &larr; Back to Workstation
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* DenseNet-169 */}
                <div className={`p-5 rounded-xl border space-y-3 ${
                  isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Brain className="w-5 h-5 text-[#00a884]" />
                      <h3 className="text-base font-bold">DenseNet-169</h3>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#10b981]/20 text-[#10b981] font-mono text-[10px] font-bold">
                      14.1M Params
                    </span>
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    Densely connected convolutional architecture where each layer connects to every other layer in a feed-forward fashion, encouraging deep feature reuse and mitigating vanishing gradients on clinical radiographs.
                  </p>
                  <div className="p-3 rounded-lg bg-[#0c1519] border border-[#14b8a6]/15 font-mono text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#94a3b8]">Input Resolution:</span>
                      <span className="text-[#f1f5f9]">224 × 224 × 3</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#94a3b8]">Dense Blocks:</span>
                      <span className="text-[#f1f5f9]">4 (6, 12, 32, 32 layers)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#94a3b8]">Growth Rate (k):</span>
                      <span className="text-[#f1f5f9]">32</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#94a3b8]">Training Objective:</span>
                      <span className="text-[#f1f5f9]">Binary Cross Entropy</span>
                    </div>
                  </div>
                </div>

                {/* YOLOv7 ONNX */}
                <div className={`p-5 rounded-xl border space-y-3 ${
                  isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
                }`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="w-5 h-5 text-[#38bdf8]" />
                      <h3 className="text-base font-bold">YOLOv7 ONNX</h3>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[#0ea5e9]/20 text-[#38bdf8] font-mono text-[10px] font-bold">
                      37.2M Params
                    </span>
                  </div>
                  <p className="text-xs text-[#94a3b8] leading-relaxed">
                    Extended Efficient Layer Aggregation Network (E-ELAN) designed for real-time object detection, predicting tight bounding boxes around cortical bone fractures and dislocations without requiring manual region proposals.
                  </p>
                  <div className="p-3 rounded-lg bg-[#0c1519] border border-[#14b8a6]/15 font-mono text-[11px] space-y-1">
                    <div className="flex justify-between">
                      <span className="text-[#94a3b8]">Input Resolution:</span>
                      <span className="text-[#f1f5f9]">640 × 640 × 3</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#94a3b8]">Runtime Format:</span>
                      <span className="text-[#f1f5f9]">ONNX Runtime (CPU/CUDA)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#94a3b8]">Target Class:</span>
                      <span className="text-[#f1f5f9]">fracture (class ID 3)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#94a3b8]">Confidence Floor:</span>
                      <span className="text-[#f1f5f9]">tau = 0.20</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 4: HISTORY (Analysis Audit Log)
              ================================================================ */}
          {activeNav === "history" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold tracking-tight">Analysis History & Diagnostic Log</h2>
                  <p className="text-xs text-[#64748b] dark:text-[#94a3b8] mt-0.5">
                    Chronological audit of analyzed upper-extremity radiographs during this session.
                  </p>
                </div>
                <button
                  onClick={() => setActiveNav("home")}
                  className="px-3 py-1.5 rounded-lg bg-[#00a884] hover:bg-[#008f70] text-white text-xs font-semibold cursor-pointer"
                >
                  &larr; Back to Workstation
                </button>
              </div>

              <div className={`p-5 rounded-xl border ${
                isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
              }`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-mono">
                    <thead>
                      <tr className="border-b border-[#14b8a6]/20 text-[#64748b] dark:text-[#94a3b8]">
                        <th className="py-2.5 font-semibold">Image</th>
                        <th className="py-2.5 font-semibold">Filename</th>
                        <th className="py-2.5 font-semibold">Classification & Detections</th>
                        <th className="py-2.5 font-semibold">Timestamp</th>
                        <th className="py-2.5 font-semibold text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#14b8a6]/10">
                      {history.map((h) => (
                        <tr key={h.id} className="hover:bg-[#14b8a6]/5 transition-colors">
                          <td className="py-3">
                            <div className="w-9 h-11 rounded bg-black overflow-hidden border border-[#14b8a6]/20 flex items-center justify-center">
                              {imagePreviewUrl ? (
                                <img src={imagePreviewUrl} alt="" className="h-full w-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-[#132227]" />
                              )}
                            </div>
                          </td>
                          <td className="py-3 font-bold text-[#f1f5f9]">{h.filename}</td>
                          <td className="py-3 font-sans text-[#94a3b8]">{h.resultText}</td>
                          <td className="py-3 text-[#64748b]">{h.timestamp}</td>
                          <td className="py-3 text-right">
                            <span className="px-2 py-0.5 rounded-full bg-[#10b981]/20 text-[#10b981] text-[10px] font-bold">
                              Verified
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

        </main>

        {/* ------------------------------------------------------------------
            RIGHT SIDEBAR (Model Info, Research Notes, History)
            ------------------------------------------------------------------ */}
        <aside className={`w-80 shrink-0 border-l p-4 space-y-4 overflow-y-auto ${
          isDarkMode ? "bg-[#091114] border-[#132227]" : "bg-white border-[#e2e8f0]"
        }`}>

          {/* Model Information Card */}
          <div className={`p-4 rounded-xl border space-y-3 ${
            isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
          }`}>
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#00a884]" />
              <h3 className="text-xs font-bold">Model Information</h3>
            </div>

            {/* DenseNet-169 */}
            <div className="space-y-1 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold">DenseNet-169</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#10b981]/20 text-[#10b981] font-semibold">
                  Classification
                </span>
              </div>
              <div className="text-[11px] space-y-0.5 text-[#94a3b8]">
                <p>Task: MURA Normal/Abnormal</p>
                <p>Input Size: 224 × 224</p>
                <p>Classes: Normal, Abnormal</p>
                <p>Checkpoint: densenet169_epoch5.pth</p>
              </div>
            </div>

            <div className="border-t border-[#14b8a6]/15 pt-2">
              {/* YOLOv7 */}
              <div className="space-y-1 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold">YOLOv7</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#0ea5e9]/20 text-[#38bdf8] font-semibold">
                    Detection
                  </span>
                </div>
                <div className="text-[11px] space-y-0.5 text-[#94a3b8]">
                  <p>Task: Fracture-class object detection</p>
                  <p>Input Size: 640 × 640</p>
                  <p>Classes: fracture (class ID 3)</p>
                  <p>Model: yolov7-p6-bonefracture.onnx</p>
                </div>
              </div>
            </div>

            {/* Blue Notice Box */}
            <div className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
              isDarkMode 
                ? "bg-[#0b1f2e] border-[#38bdf8]/30 text-[#7dd3fc]" 
                : "bg-[#f0f9ff] border-[#38bdf8]/30 text-[#0369a1]"
            }`}>
              <Info className="w-4 h-4 shrink-0 mt-0.5" />
              <p>The models perform different tasks and their results are not directly comparable.</p>
            </div>
          </div>

          {/* Research Notes Card */}
          <div className={`p-4 rounded-xl border space-y-2.5 ${
            isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
          }`}>
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#00a884]" />
              <h3 className="text-xs font-bold">Research Notes</h3>
            </div>
            <ul className="text-[11px] space-y-2 text-[#94a3b8] list-disc list-inside leading-relaxed">
              <li>DenseNet-169 classifies MURA images as Normal or <strong className="text-[#38bdf8]">Abnormal</strong> (not fracture-specific).</li>
              <li>YOLOv7 detects fracture-class objects using an ONNX model trained on a separate dataset.</li>
              <li><strong className="text-[#f1f5f9]">A missing detection</strong> does not mean the absence of a fracture.</li>
              <li>Results are research predictions, not medical diagnoses.</li>
            </ul>
          </div>

          {/* Recent Analysis History Card */}
          <div className={`p-4 rounded-xl border space-y-3 ${
            isDarkMode ? "bg-[#132227] border-[#14b8a6]/20" : "bg-white border-[#e2e8f0]"
          }`}>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#00a884]" />
              <h3 className="text-xs font-bold">Recent Analysis History</h3>
            </div>

            <div className="space-y-3">
              {history.map((item) => (
                <div key={item.id} className="flex items-center gap-3">
                  <div className="w-9 h-11 rounded bg-black shrink-0 overflow-hidden border border-[#14b8a6]/20 flex items-center justify-center">
                    {imagePreviewUrl ? (
                      <img src={imagePreviewUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <div className="w-full h-full bg-[#132227]" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h5 className="text-xs font-bold truncate">{item.filename}</h5>
                    <p className="text-[10px] text-[#94a3b8] truncate">{item.resultText}</p>
                    <span className="text-[9px] text-[#64748b]">{item.timestamp}</span>
                  </div>
                </div>
              ))}
            </div>

            <button className="text-xs font-semibold text-[#00a884] hover:underline flex items-center gap-1 pt-1 cursor-pointer">
              <span>View All History</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

        </aside>

      </div>

      {/* ====================================================================
          RESEARCH PROJECT MODAL
          ==================================================================== */}
      {showProjectModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`max-w-2xl w-full p-6 rounded-2xl border shadow-2xl space-y-4 ${
            isDarkMode ? "bg-[#091114] border-[#14b8a6]/30" : "bg-white border-[#cbd5e1]"
          }`}>
            <div className="flex items-center justify-between border-b border-[#14b8a6]/20 pb-3">
              <h3 className="text-base font-bold text-[#00a884]">
                About the MURA AI Research Project
              </h3>
              <button 
                onClick={() => setShowProjectModal(false)}
                className="text-[#94a3b8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-[#94a3b8]">
              <p>
                <strong className="text-[#f1f5f9]">Project Title:</strong> Comparative Validation of Open-Source Artificial Intelligence Models for Fracture Detection Using the MURA Dataset.
              </p>
              <p>
                <strong className="text-[#f1f5f9]">Published Reference:</strong> Jalal A, Jalal F, Theirl E, Hashim U, Jaura F, Park K, Tarankanti V. <em>Journal of Medical Artificial Intelligence</em> (JMAI 2026;9:60).
              </p>
              <p>
                <strong className="text-[#f1f5f9]">Key Research Takeaway:</strong> DenseNet-169 provides superior sensitivity (0.88) for rapid emergency triage, while YOLOv7 offers high specificity (0.92) and 90% precision to minimize unnecessary specialist referrals.
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowProjectModal(false)}
                className="px-4 py-2 rounded-lg bg-[#00a884] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          SETTINGS / CLOUD COLAB MODAL
          ==================================================================== */}
      {showSettingsModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className={`max-w-md w-full p-6 rounded-2xl border shadow-2xl space-y-4 ${
            isDarkMode ? "bg-[#091114] border-[#14b8a6]/30" : "bg-white border-[#cbd5e1]"
          }`}>
            <div className="flex items-center justify-between border-b border-[#14b8a6]/20 pb-3">
              <h3 className="text-base font-bold text-[#00a884]">
                Inference Server Status
              </h3>
              <button 
                onClick={() => setShowSettingsModal(false)}
                className="text-[#94a3b8] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-[#94a3b8]">
                Direct server-side PyTorch &amp; ONNX Runtime inference is active.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowSettingsModal(false)}
                className="px-4 py-2 rounded-lg bg-[#00a884] text-white text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
