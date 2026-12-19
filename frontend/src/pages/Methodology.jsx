import React from "react";
import { Layers, Calculator } from "lucide-react";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { SpotlightCard } from "../components/UiverseComponents";

export default function Methodology() {
  const steps = [
    {
      num: "01",
      title: "Dataset Preparation & Partitioning",
      desc: "Stanford's MURA dataset comprises 40,005 radiographs in 14,863 studies. Patients are isolated strictly by Patient ID to prevent data leakage. For paired comparative validation, 100 radiographs (50 positive, 50 negative) were evaluated with at most one image per patient.",
      tags: ["MURA v1.1", "Patient Isolation", "N=100 Validation Subset"],
    },
    {
      num: "02",
      title: "Radiographic Preprocessing",
      desc: "DenseNet-169 and ResNet-50 resize images to 224×224 pixels with ImageNet normalization (mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]). YOLOv7 applies stride-aligned letterbox resizing to 640×640 with [0, 1] scaling.",
      tags: ["224×224 Resizing", "Letterbox 640×640", "ImageNet Norm"],
    },
    {
      num: "03",
      title: "Model Architecture Configuration",
      desc: "CNN classifiers replace the ImageNet head with a binary output layer nn.Linear(in_features, 2). YOLOv7 uses an Extended ELAN (E-ELAN) backbone outputting bounding-box coordinates and confidence scores.",
      tags: ["Transfer Learning", "Binary Classification", "E-ELAN"],
    },
    {
      num: "04",
      title: "Loss Function & Optimization",
      desc: "Classification backbones optimize CrossEntropyLoss with AdamW and CosineAnnealingLR scheduling, preserving checkpoints at minimum validation loss.",
      tags: ["CrossEntropyLoss", "AdamW", "Cosine Annealing"],
    },
    {
      num: "05",
      title: "Inference Thresholding",
      desc: "Classifiers threshold abnormal probability at 0.50. YOLOv7 marks an image positive if at least one candidate bounding box exceeds τ = 0.20.",
      tags: ["P ≥ 0.50 Triage", "YOLOv7 τ = 0.20", "Image Mapping"],
    },
    {
      num: "06",
      title: "Statistical Testing & Calibration",
      desc: "Paired differences are evaluated via McNemar's test with continuity correction, and probability calibration is quantified using the Brier score.",
      tags: ["McNemar's Test (P=0.55)", "Brier Score", "Calibration"],
    },
  ];

  const mathFormulas = [
    {
      name: "Sensitivity / Recall (Se)",
      formula: "Se = TP / (TP + FN)",
      desc: "Proportion of true abnormalities captured; essential for screening triage.",
    },
    {
      name: "Specificity (Sp)",
      formula: "Sp = TN / (TN + FP)",
      desc: "Proportion of normal studies correctly ruled out; limits false alarms.",
    },
    {
      name: "Precision / PPV",
      formula: "Precision = TP / (TP + FP)",
      desc: "Probability that a positive prediction represents a true finding.",
    },
    {
      name: "F1-Score",
      formula: "F1 = 2 × (P × R) / (P + R)",
      desc: "Harmonic mean balancing precision and recall.",
    },
    {
      name: "Brier Score",
      formula: "BS = (1/N) × Σ (p_i - y_i)²",
      desc: "Probabilistic calibration accuracy (lower is better calibrated).",
    },
    {
      name: "McNemar's Test",
      formula: "χ² = (|b - c| - 1)² / (b + c)",
      desc: "Paired discordant comparison between YOLOv7 and DenseNet-169.",
    },
  ];

  return (
    <div className="max-w-7xl mx-auto space-y-10">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <AnimatedSectionHeading
          badge="EXPERIMENTAL PROTOCOL"
          title="Research Methodology & Mathematical Formulation"
          subtitle="Data partitioning, preprocessing, model configurations, and statistical evaluation metrics."
        />
      </div>

      <div className="space-y-5">
        <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Layers className="w-5 h-5 text-[#178582]" />
          <span>End-to-End Pipeline Protocol</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {steps.map((s) => (
            <SpotlightCard key={s.num} className="space-y-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5 gap-2">
                <span className="text-xl font-mono font-extrabold text-[#178582]">{s.num}</span>
                <div className="flex items-center gap-1.5 flex-wrap justify-end">
                  {s.tags.map((tag) => (
                    <span
                      key={tag}
                      className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] border border-[var(--border-subtle)]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
              <h3 className="text-base font-bold text-[var(--text-primary)]">{s.title}</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{s.desc}</p>
            </SpotlightCard>
          ))}
        </div>
      </div>

      <div className="space-y-5">
        <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
          <Calculator className="w-5 h-5 text-[#BFA181]" />
          <span>Diagnostic Evaluation Equations</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {mathFormulas.map((f) => (
            <SpotlightCard key={f.name} className="space-y-3">
              <span className="text-xs font-mono uppercase text-[#178582] font-semibold block">
                {f.name}
              </span>
              <div className="p-3 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] font-mono text-xs sm:text-sm text-[var(--text-primary)] font-bold text-center">
                {f.formula}
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{f.desc}</p>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </div>
  );
}
