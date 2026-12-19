import React from "react";
import { Link } from "react-router-dom";
import { 
  ArrowRight, 
  Layers, 
  BarChart2, 
  Database, 
  ShieldCheck, 
  Cpu, 
  Zap, 
  Eye, 
  CheckCircle2, 
  AlertTriangle,
  Activity,
  FileText
} from "lucide-react";
import { AnimatedHeroTitle } from "../components/ReactBitsText";
import { PulseButton, SpotlightCard, StatusBadge } from "../components/UiverseComponents";
import { MODEL_METRICS, MURA_DATASET_STATS, CLINICAL_WORKFLOW_STEPS } from "../data/researchData";

export default function Home() {
  return (
    <div className="relative min-h-screen pt-8 pb-20 overflow-hidden">

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 relative z-10">
        <div className="text-center max-w-4xl mx-auto space-y-6">

          {/* Subtitle pill badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#172824] border border-[#8DE4C7]/20 text-[#8DE4C7] text-xs font-mono tracking-wide shadow-[0_0_20px_rgba(25,184,165,0.15)]">
            <span className="w-2 h-2 rounded-full bg-[#19B8A5] animate-pulse" />
            STANFORD MURA BENCHMARK &bull; JOURNAL OF MEDICAL AI (2026)
          </div>

          {/* Animated Hero Heading */}
          <AnimatedHeroTitle 
            text="Comparative AI for Bone Fracture Detection" 
            highlightText="Fracture" 
          />

          <p className="text-base sm:text-lg text-[#A4B2AD] max-w-2xl mx-auto leading-relaxed">
            Independent evaluation of open-source deep-learning models for musculoskeletal abnormality triage and fracture localization on 40,005 radiographs across upper-extremity anatomical regions.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link to="/xray-upload">
              <PulseButton variant="primary">
                <span>Analyze an X-ray</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </PulseButton>
            </Link>

            <Link to="/analytics">
              <PulseButton variant="secondary">
                <BarChart2 className="w-4 h-4 text-[#34D399]" />
                <span>Explore Model Performance</span>
              </PulseButton>
            </Link>
          </div>

          {/* Quick Notice Pill */}
          <div className="pt-2">
            <p className="text-xs text-[#A4B2AD]/80 font-mono">
              Note: Stanford MURA provides study-level normal/abnormal annotations &bull; Non-commercial research prototype
            </p>
          </div>

        </div>
      </section>

      {/* Actual Research Statistics Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">

          <SpotlightCard>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-[#A4B2AD]">Total Radiographs</span>
                <Database className="w-4 h-4 text-[#19B8A5]" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono text-[#F4F6F3]">
                {MURA_DATASET_STATS.totalRadiographs.toLocaleString()}
              </div>
              <p className="text-[11px] text-[#8DE4C7]">40,005 expert-annotated images</p>
            </div>
          </SpotlightCard>

          <SpotlightCard>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-[#A4B2AD]">Peak Triage Recall</span>
                <Zap className="w-4 h-4 text-[#8DE4C7]" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono text-[#8DE4C7]">
                88.0%
              </div>
              <p className="text-[11px] text-[#A4B2AD]">DenseNet-169 Sensitivity</p>
            </div>
          </SpotlightCard>

          <SpotlightCard>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-[#A4B2AD]">Confirmatory Specificity</span>
                <ShieldCheck className="w-4 h-4 text-[#19B8A5]" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono text-[#19B8A5]">
                92.0%
              </div>
              <p className="text-[11px] text-[#A4B2AD]">YOLOv7 Specificity (90% Precision)</p>
            </div>
          </SpotlightCard>

          <SpotlightCard>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono uppercase text-[#A4B2AD]">Anatomical Regions</span>
                <Layers className="w-4 h-4 text-[#E8B45A]" />
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono text-[#E8B45A]">
                7 Zones
              </div>
              <p className="text-[11px] text-[#A4B2AD]">Wrist, Elbow, Shoulder, Hand, +3</p>
            </div>
          </SpotlightCard>

        </div>
      </section>

      {/* Model Architectures Showcase */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F6F3]">
            Evaluated Deep Learning Architectures
          </h2>
          <p className="text-sm text-[#A4B2AD]">
            Comparing convolutional classification networks and real-time bounding-box object detectors.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {MODEL_METRICS.map((model) => (
            <SpotlightCard key={model.id} className="flex flex-col justify-between h-full">
              <div className="space-y-4">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[11px] font-mono uppercase text-[#19B8A5] font-semibold block">
                      {model.type}
                    </span>
                    <h3 className="text-xl font-bold text-[#F4F6F3]">{model.name}</h3>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${
                    model.role.includes("Triage") 
                      ? "bg-[#19B8A5]/15 text-[#8DE4C7] border-[#19B8A5]/30"
                      : "bg-[#22d3bd]/15 text-[#22d3bd] border-[#22d3bd]/30"
                  }`}>
                    {model.role.includes("Triage") ? "Triage" : "Confirmatory"}
                  </span>
                </div>

                <p className="text-xs text-[#A4B2AD] leading-relaxed">
                  {model.architecture}
                </p>

                {/* Key Metrics Quick View */}
                <div className="space-y-2 pt-2 border-t border-[#8DE4C7]/10">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A4B2AD]">Accuracy:</span>
                    <span className="font-mono font-semibold text-[#F4F6F3]">{model.accuracy}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A4B2AD]">Sensitivity (Recall):</span>
                    <span className="font-mono font-semibold text-[#8DE4C7]">{model.sensitivity}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A4B2AD]">Specificity:</span>
                    <span className="font-mono font-semibold text-[#19B8A5]">{model.specificity}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#A4B2AD]">AUC (ROC):</span>
                    <span className="font-mono font-semibold text-[#F4F6F3]">{model.aucRoc}</span>
                  </div>
                </div>
              </div>

              <div className="pt-6 mt-4 border-t border-[#8DE4C7]/10">
                <Link
                  to="/comparison"
                  className="text-xs font-semibold text-[#8DE4C7] hover:text-[#19B8A5] inline-flex items-center gap-1.5 transition-colors"
                >
                  View Full Metrics & Matrices <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </section>

      {/* Dual Clinical Workflow Pipeline */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 relative z-10 border-t border-[#8DE4C7]/10">
        <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
          <span className="text-xs font-mono uppercase text-[#19B8A5] tracking-widest font-semibold">
            METHODOLOGY & INFERENCE PIPELINE
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F4F6F3]">
            How the Dual AI Pipeline Works
          </h2>
          <p className="text-sm text-[#A4B2AD]">
            Bridging high-sensitivity triage screening with high-specificity confirmatory localization.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {CLINICAL_WORKFLOW_STEPS.map((item) => (
            <div 
              key={item.step}
              className="relative p-6 rounded-2xl bg-[#172824]/40 border border-[#8DE4C7]/10 backdrop-blur-sm space-y-3"
            >
              <div className="w-10 h-10 rounded-xl bg-[#19B8A5]/15 border border-[#19B8A5]/30 flex items-center justify-center text-[#8DE4C7] font-mono font-bold text-sm">
                0{item.step}
              </div>
              <h3 className="text-base font-bold text-[#F4F6F3]">{item.title}</h3>
              <p className="text-xs text-[#A4B2AD] leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        {/* CTA Bar */}
        <div className="mt-14 p-8 rounded-2xl bg-gradient-to-r from-[#172824] to-[#131f1c] border border-[#19B8A5]/30 flex flex-col md:flex-row items-center justify-between gap-6 shadow-[0_0_40px_rgba(25,184,165,0.1)]">
          <div className="space-y-1 text-center md:text-left">
            <h3 className="text-xl font-bold text-[#F4F6F3]">Ready to evaluate an upper-extremity radiograph?</h3>
            <p className="text-xs text-[#A4B2AD]">Upload a DICOM-converted PNG/JPEG or test with curated MURA clinical presets.</p>
          </div>
          <Link to="/xray-upload">
            <PulseButton variant="primary">
              <Eye className="w-4 h-4" />
              <span>Launch Analysis Workspace</span>
            </PulseButton>
          </Link>
        </div>
      </section>

    </div>
  );
}
