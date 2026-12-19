import React, { useState } from "react";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  Radar, 
  Legend 
} from "recharts";
import { 
  BarChart2, 
  Layers, 
  CheckCircle2, 
  Sliders, 
  Award, 
  Upload, 
  Download, 
  FileText,
  Info,
  ShieldCheck,
  Zap
} from "lucide-react";
import { SpotlightCard } from "../components/UiverseComponents";
import { MODEL_METRICS } from "../data/researchData";

export default function Comparison() {
  const [selectedMetric, setSelectedMetric] = useState("sensitivity");
  const [activeModelTab, setActiveModelTab] = useState("densenet169");
  const [customData, setCustomData] = useState(null);

  const metricsList = [
    { key: "sensitivity", label: "Sensitivity / Recall (%)", desc: "Critical for medical triage (minimizes missed fractures)" },
    { key: "specificity", label: "Specificity (%)", desc: "Critical for confirmatory diagnosis (minimizes false alarms)" },
    { key: "precision", label: "Precision (PPV) (%)", desc: "Positive predictive value of detected cases" },
    { key: "f1Score", label: "F1-Score", desc: "Harmonic mean of precision and recall" },
    { key: "accuracy", label: "Overall Accuracy (%)", desc: "Raw classification correctness" },
    { key: "aucRoc", label: "ROC-AUC", desc: "Area under receiver operating characteristic curve" },
    { key: "inferenceLatencyMs", label: "Inference Latency (ms)", desc: "Processing time per radiograph" },
  ];

  const currentModels = customData || MODEL_METRICS;

  // Sorted models according to selected metric
  const sortedModels = [...currentModels].sort((a, b) => {
    if (selectedMetric === "inferenceLatencyMs") {
      return a[selectedMetric] - b[selectedMetric]; // Lower is better for latency
    }
    return b[selectedMetric] - a[selectedMetric];
  });

  const bestModel = sortedModels[0];

  // Chart data formatting
  const chartData = currentModels.map((m) => ({
    name: m.name,
    value: m[selectedMetric],
    fill: m.id === bestModel.id ? "#19B8A5" : "#172824"
  }));

  // Radar comparison data
  const radarData = [
    { metric: "Sensitivity", DenseNet: 88, ResNet: 82, EfficientNet: 85, YOLOv7: 72 },
    { metric: "Specificity", DenseNet: 64, ResNet: 66.4, EfficientNet: 66.6, YOLOv7: 92 },
    { metric: "Precision", DenseNet: 71, ResNet: 71, EfficientNet: 71.8, YOLOv7: 90 },
    { metric: "Accuracy", DenseNet: 76, ResNet: 74.2, EfficientNet: 75.8, YOLOv7: 82 },
    { metric: "AUC (x100)", DenseNet: 85.4, ResNet: 83.8, EfficientNet: 84.9, YOLOv7: 89.4 },
  ];

  const activeModelDetails = currentModels.find((m) => m.id === activeModelTab) || currentModels[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10 space-y-10">

      {/* Header */}
      <div className="border-b border-[#8DE4C7]/10 pb-6 space-y-2">
        <div className="flex items-center gap-2">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F6F3]">
            Model Comparison & Statistical Validation
          </h1>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#19B8A5]/15 text-[#8DE4C7] border border-[#19B8A5]/30">
            JMAI 2026 PEER-REVIEWED
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[#A4B2AD] max-w-3xl">
          Independent comparative evaluation of DenseNet-169, ResNet-50, EfficientNet-B0, and YOLOv7 ONNX on Stanford MURA musculoskeletal radiographs.
        </p>
      </div>

      {/* Top Banner: Best Model Winner Card based on user selection */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-[#172824] via-[#152320] to-[#111c19] border border-[#19B8A5]/40 shadow-[0_0_30px_rgba(25,184,165,0.15)] flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#19B8A5]/20 border border-[#19B8A5]/40 flex items-center justify-center text-[#8DE4C7] shrink-0">
            <Award className="w-8 h-8" />
          </div>
          <div>
            <span className="text-[10px] font-mono uppercase text-[#19B8A5] font-semibold tracking-wider">
              Optimal Model for Selected Criterion
            </span>
            <h3 className="text-xl font-bold text-[#F4F6F3]">
              {bestModel.name} &bull; Ranked #1
            </h3>
            <p className="text-xs text-[#A4B2AD] mt-0.5">
              Achieved highest score of{" "}
              <strong className="text-[#8DE4C7] font-mono">
                {bestModel[selectedMetric]}
                {selectedMetric === "inferenceLatencyMs" ? "ms" : (selectedMetric.includes("auc") || selectedMetric === "f1Score" ? "" : "%")}
              </strong>{" "}
              for <span className="text-[#F4F6F3]">{metricsList.find(m => m.key === selectedMetric)?.label}</span>.
            </p>
          </div>
        </div>

        {/* Metric Selector Pills */}
        <div className="flex flex-wrap items-center gap-2">
          {metricsList.map((m) => (
            <button
              key={m.key}
              onClick={() => setSelectedMetric(m.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition-all cursor-pointer ${
                selectedMetric === m.key
                  ? "bg-[#19B8A5] text-[#101716] font-bold shadow-[0_0_15px_rgba(25,184,165,0.4)]"
                  : "bg-[#101716] text-[#A4B2AD] border border-[#8DE4C7]/15 hover:border-[#19B8A5]/40 hover:text-[#F4F6F3]"
              }`}
            >
              {m.key.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left: Recharts Bar Chart (7 Cols) */}
        <SpotlightCard className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between border-b border-[#8DE4C7]/10 pb-3">
            <div>
              <h3 className="text-base font-bold text-[#F4F6F3]">
                {metricsList.find(m => m.key === selectedMetric)?.label}
              </h3>
              <p className="text-xs text-[#A4B2AD]">
                {metricsList.find(m => m.key === selectedMetric)?.desc}
              </p>
            </div>
            <span className="text-xs font-mono text-[#8DE4C7]">N=100 Radiographs</span>
          </div>

          <div className="h-72 w-full pt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(141, 228, 199, 0.08)" />
                <XAxis 
                  dataKey="name" 
                  stroke="#A4B2AD" 
                  fontSize={12} 
                  tickLine={false} 
                />
                <YAxis 
                  stroke="#A4B2AD" 
                  fontSize={11} 
                  domain={[0, selectedMetric.includes("auc") || selectedMetric === "f1Score" ? 1 : (selectedMetric === "inferenceLatencyMs" ? 60 : 100)]} 
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#101716",
                    borderColor: "rgba(25, 184, 165, 0.4)",
                    borderRadius: "12px",
                    color: "#F4F6F3",
                    fontSize: "12px",
                    fontFamily: "JetBrains Mono"
                  }}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.name === bestModel.name ? "#19B8A5" : "rgba(141, 228, 199, 0.3)"} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>

        {/* Right: Radar Chart Comparison (5 Cols) */}
        <SpotlightCard className="lg:col-span-5 space-y-4">
          <div className="border-b border-[#8DE4C7]/10 pb-3">
            <h3 className="text-base font-bold text-[#F4F6F3]">Multi-Metric Trade-off Radar</h3>
            <p className="text-xs text-[#A4B2AD]">Sensitivity vs Specificity balance across architectures</p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="75%">
                <PolarGrid stroke="rgba(141, 228, 199, 0.15)" />
                <PolarAngleAxis dataKey="metric" stroke="#A4B2AD" fontSize={10} />
                <PolarRadiusAxis stroke="#63736e" fontSize={9} domain={[0, 100]} />
                <Radar name="DenseNet-169" dataKey="DenseNet" stroke="#19B8A5" fill="#19B8A5" fillOpacity={0.25} />
                <Radar name="YOLOv7 ONNX" dataKey="YOLOv7" stroke="#E8B45A" fill="#E8B45A" fillOpacity={0.2} />
                <Legend wrapperStyle={{ fontSize: "11px", color: "#A4B2AD" }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </SpotlightCard>

      </div>

      {/* Model Confusion Matrices & Deep Analysis */}
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#F4F6F3]">Diagnostic Confusion Matrices</h2>
            <p className="text-xs text-[#A4B2AD]">Inspect True Positives, False Positives, True Negatives, and False Negatives.</p>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
            {currentModels.map((m) => (
              <button
                key={m.id}
                onClick={() => setActiveModelTab(m.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition-all cursor-pointer ${
                  activeModelTab === m.id
                    ? "bg-[#172824] text-[#8DE4C7] border border-[#8DE4C7]/40 shadow-[0_0_12px_rgba(25,184,165,0.2)]"
                    : "text-[#A4B2AD] hover:bg-[#172824]/50"
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>

        {/* Active Matrix View */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">

          {/* Matrix Card (5 Cols) */}
          <SpotlightCard className="md:col-span-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#8DE4C7]/10 pb-2">
              <span className="text-xs font-mono uppercase text-[#19B8A5] font-semibold">{activeModelDetails.name}</span>
              <span className="text-xs font-mono text-[#A4B2AD]">Total: {activeModelDetails.confusionMatrix.total} Samples</span>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {/* True Positive */}
              <div className="p-4 rounded-xl bg-[#19B8A5]/15 border border-[#19B8A5]/30 space-y-1">
                <span className="text-[10px] font-mono uppercase text-[#8DE4C7] block">True Positive (TP)</span>
                <span className="text-2xl font-mono font-extrabold text-[#F4F6F3]">
                  {activeModelDetails.confusionMatrix.tp}
                </span>
                <p className="text-[10px] text-[#A4B2AD]">Correctly identified abnormalities</p>
              </div>

              {/* False Positive */}
              <div className="p-4 rounded-xl bg-[#E8B45A]/15 border border-[#E8B45A]/30 space-y-1">
                <span className="text-[10px] font-mono uppercase text-[#E8B45A] block">False Positive (FP)</span>
                <span className="text-2xl font-mono font-extrabold text-[#F4F6F3]">
                  {activeModelDetails.confusionMatrix.fp}
                </span>
                <p className="text-[10px] text-[#A4B2AD]">False alarms on normal X-rays</p>
              </div>

              {/* False Negative */}
              <div className="p-4 rounded-xl bg-[#E56B6F]/15 border border-[#E56B6F]/30 space-y-1">
                <span className="text-[10px] font-mono uppercase text-[#E56B6F] block">False Negative (FN)</span>
                <span className="text-2xl font-mono font-extrabold text-[#F4F6F3]">
                  {activeModelDetails.confusionMatrix.fn}
                </span>
                <p className="text-[10px] text-[#A4B2AD]">Missed abnormal radiographs</p>
              </div>

              {/* True Negative */}
              <div className="p-4 rounded-xl bg-[#172824] border border-[#8DE4C7]/20 space-y-1">
                <span className="text-[10px] font-mono uppercase text-[#A4B2AD] block">True Negative (TN)</span>
                <span className="text-2xl font-mono font-extrabold text-[#F4F6F3]">
                  {activeModelDetails.confusionMatrix.tn}
                </span>
                <p className="text-[10px] text-[#A4B2AD]">Correctly confirmed normal</p>
              </div>
            </div>
          </SpotlightCard>

          {/* Clinical Insights for Active Model (7 Cols) */}
          <SpotlightCard className="md:col-span-7 space-y-4">
            <h3 className="text-base font-bold text-[#F4F6F3] border-b border-[#8DE4C7]/10 pb-2">
              Clinical Workflow Role & Statistical Insights
            </h3>

            <div className="space-y-3 text-xs text-[#A4B2AD] leading-relaxed">
              <div>
                <strong className="text-[#8DE4C7] font-semibold block mb-0.5">Assigned Clinical Role:</strong>
                <p>{activeModelDetails.role}</p>
              </div>

              <div>
                <strong className="text-[#19B8A5] font-semibold block mb-0.5">Key Advantage:</strong>
                <p>{activeModelDetails.strengths}</p>
              </div>

              <div>
                <strong className="text-[#E8B45A] font-semibold block mb-0.5">Observed Limitation:</strong>
                <p>{activeModelDetails.limitations}</p>
              </div>

              <div className="pt-2 border-t border-[#8DE4C7]/10 grid grid-cols-3 gap-2 font-mono">
                <div>
                  <span className="text-[#A4B2AD] block text-[10px]">Parameters:</span>
                  <span className="text-[#F4F6F3] font-bold">{activeModelDetails.parameters}</span>
                </div>
                <div>
                  <span className="text-[#A4B2AD] block text-[10px]">95% CI (AUC):</span>
                  <span className="text-[#F4F6F3] font-bold">{activeModelDetails.aucCi}</span>
                </div>
                <div>
                  <span className="text-[#A4B2AD] block text-[10px]">Brier Score:</span>
                  <span className="text-[#F4F6F3] font-bold">{activeModelDetails.brierScore}</span>
                </div>
              </div>
            </div>
          </SpotlightCard>

        </div>
      </div>

      {/* Comprehensive Metric Comparison Table */}
      <SpotlightCard className="space-y-4">
        <div className="flex items-center justify-between border-b border-[#8DE4C7]/10 pb-3">
          <div>
            <h3 className="text-base font-bold text-[#F4F6F3]">Full Benchmark Performance Matrix</h3>
            <p className="text-xs text-[#A4B2AD]">Side-by-side comparison across all clinical validation parameters</p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-[#8DE4C7]/15 text-[#8DE4C7]">
                <th className="py-3 px-3">Architecture</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3 text-right">Sensitivity</th>
                <th className="py-3 px-3 text-right">Specificity</th>
                <th className="py-3 px-3 text-right">Precision</th>
                <th className="py-3 px-3 text-right">F1-Score</th>
                <th className="py-3 px-3 text-right">Accuracy</th>
                <th className="py-3 px-3 text-right">AUC-ROC</th>
                <th className="py-3 px-3 text-right">Latency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#8DE4C7]/10 text-[#F4F6F3]">
              {currentModels.map((m) => (
                <tr key={m.id} className="hover:bg-[#172824]/50 transition-colors">
                  <td className="py-3 px-3 font-bold text-[#8DE4C7]">{m.name}</td>
                  <td className="py-3 px-3 text-[#A4B2AD]">{m.type}</td>
                  <td className="py-3 px-3 text-right font-bold text-[#8DE4C7]">{m.sensitivity}%</td>
                  <td className="py-3 px-3 text-right font-bold text-[#19B8A5]">{m.specificity}%</td>
                  <td className="py-3 px-3 text-right">{m.precision}%</td>
                  <td className="py-3 px-3 text-right">{m.f1Score}</td>
                  <td className="py-3 px-3 text-right">{m.accuracy}%</td>
                  <td className="py-3 px-3 text-right font-bold">{m.aucRoc}</td>
                  <td className="py-3 px-3 text-right text-[#A4B2AD]">{m.inferenceLatencyMs}ms</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SpotlightCard>

      {/* Statistical Discussion: McNemar's Test */}
      <div className="p-6 rounded-2xl bg-[#172824]/40 border border-[#8DE4C7]/15 space-y-3">
        <h3 className="text-base font-bold text-[#F4F6F3] flex items-center gap-2">
          <Info className="w-4 h-4 text-[#19B8A5]" />
          Statistical Significance & McNemar's Paired Test
        </h3>
        <p className="text-xs text-[#A4B2AD] leading-relaxed">
          In the published paper (JMAI 2026), McNemar's test comparing paired classification performance between YOLOv7 and DenseNet-169 revealed <strong>P = 0.55</strong> with 7 discordant pairs where YOLOv7 was correct and 4 cases where the classifier was correct. While overall raw classification accuracy showed no statistically significant difference, their <em>clinical utility differs fundamentally</em>: DenseNet-169 minimizes missed cases for high-throughput ER triage, while YOLOv7 minimizes unnecessary orthopedic referrals through localized confirmatory specificity.
        </p>
      </div>

    </div>
  );
}
