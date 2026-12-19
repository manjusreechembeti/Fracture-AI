import React, { useState, useRef, useEffect } from "react";
import { 
  Upload, 
  Trash2, 
  Play, 
  Download, 
  Sliders, 
  ShieldCheck, 
  AlertCircle, 
  Layers, 
  Cpu, 
  Info,
  CheckCircle2,
  AlertTriangle,
  FileText
} from "lucide-react";
import { PulseButton, SpotlightCard, StatusBadge, RadarLoader } from "../components/UiverseComponents";
import { analyzeXrayImage, checkBackendStatus } from "../services/api";
import { MURA_PRESETS } from "../data/researchData";

export default function Analyze() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState(null);
  const [selectedModel, setSelectedModel] = useState("all");
  const [threshold, setThreshold] = useState(0.20);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [activeTab, setActiveTab] = useState("preview"); // 'preview' | 'detections' | 'report'
  const [backendState, setBackendState] = useState(null);

  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    checkBackendStatus().then(setBackendState);
  }, []);

  // Redraw canvas whenever preview image or analysis results change
  useEffect(() => {
    if (!imagePreviewUrl) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");

    const img = new Image();
    img.src = imagePreviewUrl;
    img.onload = () => {
      // Maintain aspect ratio
      const maxW = 560;
      const maxH = 460;
      const scale = Math.min(maxW / img.width, maxH / img.height, 1.0);
      const drawW = img.width * scale;
      const drawH = img.height * scale;

      canvas.width = drawW;
      canvas.height = drawH;

      ctx.clearRect(0, 0, drawW, drawH);
      ctx.drawImage(img, 0, 0, drawW, drawH);

      // Render YOLOv7 Bounding Boxes if available
      const detections = analysisResult?.yolov7?.detections || [];
      if (detections.length > 0) {
        detections.forEach((det, idx) => {
          const [x1, y1, x2, y2] = det.bbox;
          const boxX = (x1 / img.width) * drawW;
          const boxY = (y1 / img.height) * drawH;
          const boxW = ((x2 - x1) / img.width) * drawW;
          const boxH = ((y2 - y1) / img.height) * drawH;

          // Glowing bounding box
          ctx.shadowColor = "#E56B6F";
          ctx.shadowBlur = 10;
          ctx.strokeStyle = "#E56B6F";
          ctx.lineWidth = 3;
          ctx.strokeRect(boxX, boxY, boxW, boxH);
          ctx.shadowBlur = 0; // reset

          ctx.fillStyle = "rgba(229, 107, 111, 0.2)";
          ctx.fillRect(boxX, boxY, boxW, boxH);

          // Header tag
          const label = `Fracture #${idx + 1} ${(det.confidence * 100).toFixed(1)}%`;
          ctx.font = "bold 11px 'JetBrains Mono', monospace";
          const textW = ctx.measureText(label).width + 12;
          const tagY = Math.max(0, boxY - 18);

          ctx.fillStyle = "#E56B6F";
          ctx.fillRect(boxX, tagY, textW, 18);

          ctx.fillStyle = "#ffffff";
          ctx.fillText(label, boxX + 6, tagY + 13);
        });
      }
    };
  }, [imagePreviewUrl, analysisResult]);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) loadFile(file);
  };

  const loadFile = (file) => {
    if (!file.type.startsWith("image/")) {
      alert("Please upload an image file (PNG, JPEG, or WEBP).");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      alert("File size exceeds 10MB limit.");
      return;
    }
    setSelectedFile(file);
    setImagePreviewUrl(URL.createObjectURL(file));
    setAnalysisResult(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) loadFile(file);
  };

  const resetAll = () => {
    setSelectedFile(null);
    setImagePreviewUrl(null);
    setAnalysisResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const loadPreset = (preset) => {
    // Generate synthetic X-ray canvas for preset
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");

    // X-ray tone
    ctx.fillStyle = "#0c111c";
    ctx.fillRect(0, 0, 512, 512);

    // Anatomical bone shapes
    const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 220);
    grad.addColorStop(0, "rgba(220, 228, 238, 0.85)");
    grad.addColorStop(0.5, "rgba(160, 175, 195, 0.6)");
    grad.addColorStop(1, "rgba(20, 30, 45, 0.1)");
    ctx.fillStyle = grad;

    ctx.beginPath();
    ctx.ellipse(220, 260, 45, 180, 0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(300, 270, 30, 170, -0.05, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(250, 120, 95, 50, 0, 0, Math.PI * 2);
    ctx.fill();

    if (preset.isAbnormal) {
      // Disrupted cortical line
      ctx.strokeStyle = "#080c14";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(175, 210);
      ctx.lineTo(265, 228);
      ctx.stroke();

      ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
      ctx.beginPath();
      ctx.moveTo(250, 205);
      ctx.lineTo(268, 225);
      ctx.lineTo(240, 220);
      ctx.fill();
    }

    canvas.toBlob((blob) => {
      const file = new File([blob], `${preset.id}_radiograph.png`, { type: "image/png" });
      loadFile(file);
    });
  };

  const runAnalysis = async () => {
    if (!selectedFile) return;
    setIsAnalyzing(true);
    setAnalysisResult(null);

    const res = await analyzeXrayImage(selectedFile, threshold, selectedModel);
    setIsAnalyzing(false);

    if (res.success) {
      setAnalysisResult(res.data);
    }
  };

  const downloadReport = () => {
    if (!analysisResult) return;
    const reportData = {
      timestamp: new Date().toISOString(),
      file: selectedFile?.name,
      modelSelection: selectedModel,
      threshold,
      results: analysisResult,
      clinicalNotice: "Stanford MURA Abnormality Screening Prototype - Non-Clinical Diagnostic"
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `MURA_AI_Report_${Date.now()}.json`;
    a.click();
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10 space-y-8">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#8DE4C7]/10 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6F3]">
              X-Ray Analysis Workspace
            </h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#19B8A5]/15 text-[#8DE4C7] border border-[#19B8A5]/30">
              DUAL PIPELINE
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#A4B2AD] mt-1">
            Evaluate upper-extremity radiographs with DenseNet-169 classification & YOLOv7 fracture localization.
          </p>
        </div>

        {/* Runtime Mode Badge */}
        <div className="flex items-center gap-3">
          <div className="px-3.5 py-1.5 rounded-xl bg-[#172824] border border-[#8DE4C7]/20 flex items-center gap-2 text-xs font-mono">
            <span className="w-2 h-2 rounded-full bg-[#19B8A5] animate-pulse" />
            <span className="text-[#8DE4C7]">
              {backendState?.server_online
                ? "Direct Inference Server"
                : "Backend Offline"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid: Upload & Controls | Visualizer & Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Column: Upload & Options (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">

          {/* Upload Dropzone */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-[#8DE4C7]/20 hover:border-[#19B8A5]/50 bg-[#172824]/40 hover:bg-[#172824]/70 rounded-2xl p-6 text-center cursor-pointer transition-all duration-300 shadow-[0_4px_20px_rgba(0,0,0,0.3)] group"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png, image/jpeg, image/jpg, image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#19B8A5]/15 text-[#8DE4C7] flex items-center justify-center group-hover:scale-110 transition-transform mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-semibold text-[#F4F6F3]">Click or drag & drop radiograph</h3>
            <p className="text-xs text-[#A4B2AD] mt-1">PNG, JPEG, DICOM-converted up to 10MB</p>
            {selectedFile && (
              <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#19B8A5]/20 text-[#8DE4C7] text-xs font-mono">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB)</span>
              </div>
            )}
          </div>

          {/* Clinical Presets */}
          <div className="space-y-2">
            <label className="text-xs font-mono uppercase text-[#A4B2AD] font-semibold block">
              Or Select Verified Clinical Presets:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {MURA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => loadPreset(p)}
                  className="p-3 text-left rounded-xl bg-[#172824]/60 hover:bg-[#172824] border border-[#8DE4C7]/15 hover:border-[#19B8A5]/40 transition-all text-xs space-y-0.5 cursor-pointer"
                >
                  <span className="font-semibold text-[#F4F6F3] block truncate">{p.title}</span>
                  <span className="text-[10px] text-[#A4B2AD] block truncate">{p.subtitle}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Model Selector & Threshold Controls */}
          <SpotlightCard className="space-y-4">
            <div>
              <label className="text-xs font-mono uppercase text-[#A4B2AD] font-semibold block mb-2">
                Deep Learning Model Selection:
              </label>
              <select
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
                className="w-full bg-[#101716] border border-[#8DE4C7]/20 rounded-xl px-3.5 py-2.5 text-xs text-[#F4F6F3] font-mono focus:outline-none focus:border-[#19B8A5]"
              >
                <option value="all">Dual Pipeline (DenseNet-169 + YOLOv7 ONNX)</option>
                <option value="densenet169">DenseNet-169 (Triage Classifier - Se: 88%)</option>
                <option value="resnet50">ResNet-50 (Residual Baseline)</option>
                <option value="efficientnet_b0">EfficientNet-B0 (Edge Classifier)</option>
                <option value="yolov7">YOLOv7 ONNX (Fracture Localization - Sp: 92%)</option>
              </select>
            </div>

            {/* Threshold Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[#A4B2AD] font-semibold">YOLOv7 Detection Threshold:</span>
                <span className="font-mono text-[#8DE4C7] font-bold">{threshold.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.85"
                step="0.05"
                value={threshold}
                onChange={(e) => setThreshold(parseFloat(e.target.value))}
                className="w-full accent-[#19B8A5] cursor-pointer"
              />
              <span className="text-[10px] text-[#A4B2AD] block mt-1">
                Paper calibrated at 0.20 for optimal 92% confirmatory specificity.
              </span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-3 pt-2">
              <PulseButton
                onClick={runAnalysis}
                disabled={!selectedFile || isAnalyzing}
                className="flex-1"
                variant="primary"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Run AI Analysis</span>
              </PulseButton>

              {selectedFile && (
                <button
                  onClick={resetAll}
                  className="p-3 rounded-xl bg-[#172824] hover:bg-[#E56B6F]/20 text-[#A4B2AD] hover:text-[#E56B6F] border border-[#8DE4C7]/15 transition-colors cursor-pointer"
                  title="Remove image"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </SpotlightCard>

          {/* Academic Medical Notice */}
          <div className="p-4 rounded-xl bg-[#172824]/40 border border-[#8DE4C7]/10 flex items-start gap-3 text-xs text-[#A4B2AD]">
            <Info className="w-4 h-4 text-[#E8B45A] shrink-0 mt-0.5" />
            <p>
              <strong>Study-Level Abnormality Note:</strong> Stanford MURA provides binary abnormality labels. An abnormal result does not guarantee a fracture; it indicates abnormal findings such as implants, degenerative wear, or dislocations.
            </p>
          </div>

        </div>

        {/* Right Column: Visualizer & Results (7 Cols) */}
        <div className="lg:col-span-7 space-y-6">

          {/* Canvas Radiograph Viewer */}
          <div className="relative rounded-2xl bg-[#0a0f0e] border border-[#8DE4C7]/15 overflow-hidden shadow-[0_8px_30px_rgba(0,0,0,0.5)] min-h-[440px] flex items-center justify-center">

            {imagePreviewUrl ? (
              <canvas
                ref={canvasRef}
                className="max-h-[460px] max-w-full object-contain block mx-auto"
              />
            ) : (
              <div className="text-center p-8 space-y-3 text-[#A4B2AD]">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-[#172824]/50 border border-[#8DE4C7]/10 flex items-center justify-center text-[#8DE4C7]">
                  <Layers className="w-8 h-8 opacity-60" />
                </div>
                <h3 className="text-sm font-semibold text-[#F4F6F3]">Awaiting Radiograph Input</h3>
                <p className="text-xs max-w-xs mx-auto">
                  Upload an X-ray or pick a clinical preset on the left to inspect DenseNet-169 classification and YOLOv7 bounding boxes.
                </p>
              </div>
            )}

            {/* Radar Loader Overlay */}
            {isAnalyzing && (
              <div className="absolute inset-0 bg-[#0a0f0e]/85 backdrop-blur-md flex items-center justify-center z-20">
                <RadarLoader message="Executing Neural Inference Pipeline..." />
              </div>
            )}

          </div>

          {/* Results Display */}
          {analysisResult && (
            <div className="space-y-6 animate-fadeIn">

              {/* Clinical Consensus Alert Card */}
              {analysisResult.clinical_synthesis && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-[#172824] to-[#121f1c] border border-[#19B8A5]/40 shadow-[0_0_30px_rgba(25,184,165,0.15)] flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#19B8A5]/20 text-[#8DE4C7] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <h4 className="text-sm font-bold text-[#F4F6F3]">
                        {analysisResult.clinical_synthesis.recommendation.split(":")[0]}
                      </h4>
                      <StatusBadge status={analysisResult.clinical_synthesis.urgency} size="sm" />
                    </div>
                    <p className="text-xs text-[#A4B2AD] leading-relaxed">
                      {analysisResult.clinical_synthesis.recommendation.includes(":")
                        ? analysisResult.clinical_synthesis.recommendation.split(":").slice(1).join(":")
                        : analysisResult.clinical_synthesis.recommendation}
                    </p>
                  </div>
                </div>
              )}

              {/* Side-by-Side Model Outputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* Model 1: DenseNet-169 */}
                <SpotlightCard className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#8DE4C7]/10 pb-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#19B8A5]">Triage Classifier</span>
                      <h4 className="text-base font-bold text-[#F4F6F3]">DenseNet-169</h4>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#19B8A5]/15 text-[#8DE4C7]">
                      {analysisResult.densenet_169?.latency_ms}ms
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#A4B2AD]">Prediction:</span>
                      <span className={`font-mono font-bold ${
                        analysisResult.densenet_169?.is_abnormal ? "text-[#E56B6F]" : "text-[#8DE4C7]"
                      }`}>
                        {analysisResult.densenet_169?.prediction}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-[#A4B2AD]">Abnormality Probability:</span>
                      <span className="font-mono font-semibold text-[#F4F6F3]">
                        {(analysisResult.densenet_169?.abnormality_probability * 100).toFixed(1)}%
                      </span>
                    </div>

                    {/* Probability Progress Bar */}
                    <div className="h-2 rounded-full bg-[#101716] overflow-hidden border border-[#8DE4C7]/10">
                      <div
                        className="h-full bg-gradient-to-r from-[#19B8A5] via-[#E8B45A] to-[#E56B6F] transition-all duration-700"
                        style={{ width: `${analysisResult.densenet_169?.abnormality_probability * 100}%` }}
                      />
                    </div>
                  </div>
                </SpotlightCard>

                {/* Model 2: YOLOv7 ONNX */}
                <SpotlightCard className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[#8DE4C7]/10 pb-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#22d3bd]">Confirmatory Detector</span>
                      <h4 className="text-base font-bold text-[#F4F6F3]">YOLOv7 ONNX</h4>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#22d3bd]/15 text-[#22d3bd]">
                      {analysisResult.yolov7?.latency_ms}ms
                    </span>
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-[#A4B2AD]">Localization:</span>
                      <span className={`font-mono font-bold ${
                        analysisResult.yolov7?.fracture_detected ? "text-[#E56B6F]" : "text-[#8DE4C7]"
                      }`}>
                        {analysisResult.yolov7?.prediction}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-[#A4B2AD]">Detected Fracture Regions:</span>
                      <span className="font-mono font-semibold text-[#F4F6F3]">
                        {analysisResult.yolov7?.detections_count} bounding box(es)
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-[#A4B2AD]">Peak Detection Confidence:</span>
                      <span className="font-mono font-semibold text-[#8DE4C7]">
                        {analysisResult.yolov7?.max_confidence}%
                      </span>
                    </div>
                  </div>
                </SpotlightCard>

              </div>

              {/* Export Report Action */}
              <div className="flex justify-end">
                <button
                  onClick={downloadReport}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#172824] hover:bg-[#203833] border border-[#8DE4C7]/20 text-[#8DE4C7] text-xs font-mono transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Analysis Report (JSON)</span>
                </button>
              </div>

            </div>
          )}

        </div>

      </div>

    </div>
  );
}
