import React, { useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LineChart,
  Line,
} from "recharts";
import { ShieldAlert } from "lucide-react";
import { useTheme } from "../context/ThemeContext";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { SpotlightCard } from "../components/UiverseComponents";
import { ChartCard } from "../components/ui/DashboardKit";
import { MODEL_METRICS, MURA_DATASET_STATS } from "../data/researchData";

export default function Analytics() {
  const { isDark } = useTheme();
  const [selectedEvaluationLevel, setSelectedEvaluationLevel] = useState("study");
  const [selectedRegion, setSelectedRegion] = useState("All");
  const [activeConfusionModel, setActiveConfusionModel] = useState("densenet169");

  const barChartData = [
    {
      metric: "Accuracy",
      "DenseNet-169": 76.0,
      "ResNet-50": 74.2,
      "EfficientNet-B0": 75.8,
      "YOLOv7 (GRAZPED)": 82.0,
    },
    {
      metric: "Sensitivity",
      "DenseNet-169": 88.0,
      "ResNet-50": 82.0,
      "EfficientNet-B0": 85.0,
      "YOLOv7 (GRAZPED)": 72.0,
    },
    {
      metric: "Specificity",
      "DenseNet-169": 64.0,
      "ResNet-50": 66.4,
      "EfficientNet-B0": 66.6,
      "YOLOv7 (GRAZPED)": 92.0,
    },
    {
      metric: "Precision",
      "DenseNet-169": 71.0,
      "ResNet-50": 71.0,
      "EfficientNet-B0": 71.8,
      "YOLOv7 (GRAZPED)": 90.0,
    },
    {
      metric: "F1-Score",
      "DenseNet-169": 78.6,
      "ResNet-50": 76.1,
      "EfficientNet-B0": 77.8,
      "YOLOv7 (GRAZPED)": 80.0,
    },
  ];

  const rocCurveData = [
    { fpr: 0.0, densenet: 0.0, resnet: 0.0, efficientnet: 0.0, yolov7: 0.0 },
    { fpr: 0.05, densenet: 0.38, resnet: 0.32, efficientnet: 0.34, yolov7: 0.45 },
    { fpr: 0.1, densenet: 0.58, resnet: 0.52, efficientnet: 0.55, yolov7: 0.68 },
    { fpr: 0.2, densenet: 0.74, resnet: 0.69, efficientnet: 0.72, yolov7: 0.84 },
    { fpr: 0.3, densenet: 0.83, resnet: 0.78, efficientnet: 0.81, yolov7: 0.9 },
    { fpr: 0.4, densenet: 0.89, resnet: 0.84, efficientnet: 0.87, yolov7: 0.94 },
    { fpr: 0.5, densenet: 0.93, resnet: 0.89, efficientnet: 0.91, yolov7: 0.96 },
    { fpr: 0.7, densenet: 0.97, resnet: 0.95, efficientnet: 0.96, yolov7: 0.98 },
    { fpr: 1.0, densenet: 1.0, resnet: 1.0, efficientnet: 1.0, yolov7: 1.0 },
  ];

  const currentModelForMatrix =
    MODEL_METRICS.find((m) => m.id === activeConfusionModel) || MODEL_METRICS[0];
  const { confusionMatrix: cm } = currentModelForMatrix;

  const axisColor = isDark ? "#D5DCE1" : "#33485C";
  const gridColor = isDark ? "rgba(213, 220, 225, 0.12)" : "rgba(10, 24, 40, 0.10)";
  const tooltipStyle = {
    backgroundColor: isDark ? "#15283A" : "#FFFFFF",
    borderColor: isDark ? "rgba(191,161,129,0.35)" : "#E2DDD4",
    borderRadius: "12px",
    color: isDark ? "#FFFFFF" : "#0A1828",
    fontSize: "12px",
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <AnimatedSectionHeading
          badge="EMPIRICAL VALIDATION"
          title="Model Performance Benchmark Analytics"
          subtitle="Published evaluation metrics across DenseNet-169, ResNet-50, EfficientNet-B0, and YOLOv7 ONNX."
        />

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex p-1 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs">
            <button
              type="button"
              onClick={() => setSelectedEvaluationLevel("study")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedEvaluationLevel === "study"
                  ? "bg-[#178582] text-white font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Study-Level
            </button>
            <button
              type="button"
              onClick={() => setSelectedEvaluationLevel("image")}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedEvaluationLevel === "image"
                  ? "bg-[#178582] text-white font-semibold"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Image-Level
            </button>
          </div>

          <select
            value={selectedRegion}
            onChange={(e) => setSelectedRegion(e.target.value)}
            aria-label="Filter anatomical region"
            className="px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] outline-none cursor-pointer"
          >
            <option value="All">All Regions (40,005 Radiographs)</option>
            {MURA_DATASET_STATS.categories.map((c) => (
              <option key={c.name} value={c.name}>
                {c.name} ({c.totalImages.toLocaleString()} images)
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Model Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {MODEL_METRICS.map((model) => (
          <SpotlightCard key={model.id} className="p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-mono font-bold text-[var(--text-primary)]">
                {model.name}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#BFA181]/18 text-[#0A1828] dark:text-[#BFA181] border border-[#BFA181]/40">
                AUC {model.aucRoc}
              </span>
            </div>
            <p className="text-[11px] text-[#178582] font-mono mt-1">{model.role}</p>

            <div className="grid grid-cols-2 gap-2 mt-4 pt-3 border-t border-[var(--border-subtle)]">
              <div className="p-2 rounded-xl bg-[var(--bg-surface-alt)]">
                <span className="text-[10px] text-[var(--text-muted)] block font-mono">
                  Sensitivity
                </span>
                <span className="text-base font-bold font-mono text-[var(--text-primary)]">
                  {model.sensitivity}%
                </span>
              </div>
              <div className="p-2 rounded-xl bg-[var(--bg-surface-alt)]">
                <span className="text-[10px] text-[var(--text-muted)] block font-mono">
                  Specificity
                </span>
                <span className="text-base font-bold font-mono text-[var(--text-primary)]">
                  {model.specificity}%
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mt-3 font-mono">
              <span>Latency: {model.inferenceLatencyMs} ms</span>
              <span>Params: {model.parameters}</span>
            </div>
          </SpotlightCard>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7">
          <ChartCard
            title="Comparative Metrics Grouped Bar Chart"
            subtitle="Percentage comparison across core evaluation dimensions"
            badge={selectedEvaluationLevel.toUpperCase()}
          >
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barChartData} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="metric" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis domain={[50, 100]} tick={{ fill: axisColor, fontSize: 11 }} unit="%" />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                  <Bar dataKey="DenseNet-169" fill="#178582" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="ResNet-50" fill="#BFA181" radius={[4, 4, 0, 0]} />
                  <Bar
                    dataKey="EfficientNet-B0"
                    fill={isDark ? "#D5DCE1" : "#33485C"}
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="YOLOv7 (GRAZPED)"
                    fill={isDark ? "#23A6A2" : "#0A1828"}
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-5">
          <ChartCard
            title="ROC Curve Benchmark"
            subtitle="True Positive Rate vs. False Positive Rate"
            badge="TPR / FPR"
          >
            <div className="h-[320px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={rocCurveData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="fpr" tick={{ fill: axisColor, fontSize: 11 }} />
                  <YAxis domain={[0, 1]} tick={{ fill: axisColor, fontSize: 11 }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }} />
                  <Line
                    type="monotone"
                    dataKey="densenet"
                    name="DenseNet-169 (0.854)"
                    stroke="#178582"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="resnet"
                    name="ResNet-50 (0.838)"
                    stroke={isDark ? "#D5DCE1" : "#33485C"}
                    strokeWidth={2}
                    dot={{ r: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="efficientnet"
                    name="EfficientNet (0.849)"
                    stroke="#0A1828"
                    strokeWidth={2}
                    dot={{ r: 2 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="yolov7"
                    name="YOLOv7 (0.894)"
                    stroke="#BFA181"
                    strokeWidth={2.5}
                    strokeDasharray="4 4"
                    dot={{ r: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>
      </div>

      {/* Interactive Confusion Matrix */}
      <div className="fracture-card rounded-3xl p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Interactive Confusion Matrix (N={cm.total} Paired Validation Set)
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Select a model to inspect TP, FP, FN, and TN counts along with diagnostic trade-offs.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
            {MODEL_METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setActiveConfusionModel(m.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  activeConfusionModel === m.id
                    ? "bg-[#178582] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-6 grid grid-cols-2 gap-3">
            <div className="p-5 rounded-2xl bg-[#178582]/12 border border-[#178582]/35 text-center space-y-1">
              <span className="text-[10px] font-mono text-[#178582] uppercase block font-bold">
                True Positive (TP)
              </span>
              <span className="text-3xl font-extrabold font-mono text-[var(--text-primary)]">
                {cm.tp}
              </span>
              <span className="text-[10px] text-[var(--text-muted)] block">
                Abnormal identified
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[#DC2626]/10 border border-[#DC2626]/30 text-center space-y-1">
              <span className="text-[10px] font-mono text-[#DC2626] uppercase block font-bold">
                False Positive (FP)
              </span>
              <span className="text-3xl font-extrabold font-mono text-[#DC2626]">{cm.fp}</span>
              <span className="text-[10px] text-[var(--text-muted)] block">
                Normal flagged abnormal
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[#DC2626]/10 border border-[#DC2626]/30 text-center space-y-1">
              <span className="text-[10px] font-mono text-[#DC2626] uppercase block font-bold">
                False Negative (FN)
              </span>
              <span className="text-3xl font-extrabold font-mono text-[#DC2626]">{cm.fn}</span>
              <span className="text-[10px] text-[var(--text-muted)] block">
                Abnormal missed
              </span>
            </div>

            <div className="p-5 rounded-2xl bg-[#178582]/12 border border-[#178582]/35 text-center space-y-1">
              <span className="text-[10px] font-mono text-[#178582] uppercase block font-bold">
                True Negative (TN)
              </span>
              <span className="text-3xl font-extrabold font-mono text-[var(--text-primary)]">
                {cm.tn}
              </span>
              <span className="text-[10px] text-[var(--text-muted)] block">Normal ruled out</span>
            </div>
          </div>

          <div className="md:col-span-6 p-5 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-bold text-[var(--text-primary)]">
                {currentModelForMatrix.name} Trade-Off Analysis
              </h4>
              <span className="text-xs font-mono text-[#BFA181]">
                {currentModelForMatrix.type}
              </span>
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong className="text-[#178582]">Strengths:</strong>{" "}
              {currentModelForMatrix.strengths}
            </p>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong className="text-[#DC2626]">Limitations:</strong>{" "}
              {currentModelForMatrix.limitations}
            </p>
            <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--border-subtle)] text-xs font-mono">
              <div>
                <span className="text-[10px] text-[var(--text-muted)] block">Precision</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {currentModelForMatrix.precision}%
                </span>
              </div>
              <div>
                <span className="text-[10px] text-[var(--text-muted)] block">F1-Score</span>
                <span className="font-bold text-[#178582]">{currentModelForMatrix.f1Score}</span>
              </div>
              <div>
                <span className="text-[10px] text-[var(--text-muted)] block">Brier Score</span>
                <span className="font-bold text-[#BFA181]">{currentModelForMatrix.brierScore}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Methodological Separation Notice */}
      <div className="fracture-card rounded-2xl p-4 sm:p-5 border border-[#BFA181]/40 flex items-start gap-3 text-xs">
        <ShieldAlert className="w-5 h-5 text-[#BFA181] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <span className="font-bold text-[var(--text-primary)]">
            Methodological Separation
          </span>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            DenseNet-169, ResNet-50, and EfficientNet-B0 were evaluated on Stanford MURA for binary
            study-level abnormality triage, whereas YOLOv7 ONNX was evaluated on GRAZPEDWRI-DX for
            pediatric wrist fracture localization.
          </p>
        </div>
      </div>
    </div>
  );
}
