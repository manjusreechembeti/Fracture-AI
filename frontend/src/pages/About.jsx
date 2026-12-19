import React from "react";
import { Award, Layers, Code2, BookOpen, ExternalLink } from "lucide-react";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { SpotlightCard } from "../components/UiverseComponents";
import { MedicalDisclaimerBanner } from "../components/ui/DashboardKit";

export default function About() {
  return (
    <div className="max-w-7xl mx-auto space-y-10">
      <div className="border-b border-[var(--border-subtle)] pb-6">
        <AnimatedSectionHeading
          badge="DOCUMENTATION & ETHICS"
          title="About FractureAI"
          subtitle="Comparative validation of open-source artificial intelligence models for musculoskeletal radiograph analysis."
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SpotlightCard className="space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#178582]/14 border border-[#178582]/30 text-[#178582] flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Clinical Motivation</h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            Musculoskeletal injuries are among the most common emergency presentations worldwide.
            Transparent, open-source decision-support tools can assist clinicians in prioritizing
            urgent radiographs while keeping final interpretation firmly under physician review.
          </p>
        </SpotlightCard>

        <SpotlightCard className="space-y-3">
          <div className="w-10 h-10 rounded-xl bg-[#BFA181]/16 border border-[#BFA181]/35 text-[#BFA181] flex items-center justify-center">
            <Layers className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[var(--text-primary)]">Research Objective</h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
            FractureAI pairs whole-study abnormality classifiers (DenseNet-169, ResNet-50,
            EfficientNet-B0) evaluated on Stanford MURA with YOLOv7 ONNX localization trained on
            GRAZPEDWRI-DX to examine complementary triage and confirmatory support roles.
          </p>
        </SpotlightCard>
      </div>

      <SpotlightCard className="space-y-5">
        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] border-b border-[var(--border-subtle)] pb-3 flex items-center gap-2">
          <Code2 className="w-5 h-5 text-[#178582]" />
          <span>Technology Architecture</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs font-mono">
          {[
            { label: "Frontend UI", title: "React 19 + Vite", sub: "Tailwind CSS v4" },
            { label: "Motion & 3D", title: "ThreeUI + React Bits", sub: "Uiverse Controls" },
            { label: "Inference Backend", title: "Flask + WSGI API", sub: "PyTorch & ONNXRuntime" },
            { label: "Explainability", title: "Grad-CAM & YOLOv7", sub: "9-Class Localization" },
          ].map((item) => (
            <div
              key={item.label}
              className="p-4 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-1"
            >
              <span className="text-[#178582] font-bold block">{item.label}</span>
              <p className="text-[var(--text-primary)] font-semibold">{item.title}</p>
              <p className="text-[var(--text-muted)]">{item.sub}</p>
            </div>
          ))}
        </div>
      </SpotlightCard>

      <div className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-[#BFA181]" />
          <span>Scientific Citations</span>
        </h2>

        <div className="space-y-3">
          {[
            {
              title: "Primary Validation Study (Journal of Medical Artificial Intelligence, 2026)",
              linkLabel: "doi: 10.21037/jmai-2026-1-0041",
              url: "https://dx.doi.org/10.21037/jmai-2026-1-0041",
              citation:
                'Jalal A, Jalal F, Theirl E, Hashim U, Jaura F, Park K, Tarankanti V. "Comparative validation of open-source artificial intelligence models for fracture detection using the MURA dataset." J Med Artif Intell 2026;9:60.',
            },
            {
              title: "Stanford MURA Dataset Benchmark (2017)",
              linkLabel: "Stanford ML Group",
              url: "https://stanfordmlgroup.github.io/competitions/mura/",
              citation:
                'Rajpurkar P, Irvin J, Bagul A, et al. "MURA: Large Dataset for Abnormality Detection in Musculoskeletal Radiographs." Stanford Machine Learning Group, 2017.',
            },
            {
              title: "YOLOv7 Bone Fracture Detection (GRAZPEDWRI-DX)",
              linkLabel: "GitHub Repository",
              url: "https://github.com/mdciri/YOLOv7-Bone-Fracture-Detection",
              citation:
                "Ciriello M. YOLOv7 Bone Fracture Detection pretrained on the GRAZPEDWRI-DX pediatric wrist dataset.",
            },
          ].map((ref) => (
            <div
              key={ref.title}
              className="fracture-card rounded-2xl p-4 text-xs text-[var(--text-secondary)] space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-semibold text-[var(--text-primary)]">
                <span>{ref.title}</span>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#178582] hover:underline font-mono"
                >
                  <span>{ref.linkLabel}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="italic">{ref.citation}</p>
            </div>
          ))}
        </div>
      </div>

      <MedicalDisclaimerBanner />
    </div>
  );
}
