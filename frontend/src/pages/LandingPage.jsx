import React from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BarChart2,
  Cpu,
  Database,
  FileText,
  Layers,
  ShieldCheck,
  Stethoscope,
  UploadCloud,
  UserCheck,
  Microscope,
  CheckCircle2,
} from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import ThreeUIBackground from "../components/ThreeUIBackground";
import {
  SplitText,
  BlurText,
  DecryptedText,
  AnimatedSectionHeading,
  CountUp,
} from "../components/ReactBitsText";
import { PulseButton, SpotlightCard, StatusBadge } from "../components/UiverseComponents";
import { MedicalDisclaimerBanner } from "../components/ui/DashboardKit";
import { useAuth, getDashboardRouteForRole } from "../context/AuthContext";
import { MODEL_METRICS, MURA_DATASET_STATS, CLINICAL_WORKFLOW_STEPS } from "../data/researchData";
import handXrayHero from "../assets/hand-xray-hero.png";

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const primaryWorkspace = isAuthenticated && user ? getDashboardRouteForRole(user.role) : "/xray-upload";

  const features = [
    {
      icon: Stethoscope,
      title: "Doctor Clinical Workstation",
      desc: "Prioritized radiograph review queue, multi-model consensus alerts, and structured impression sign-off.",
    },
    {
      icon: UserCheck,
      title: "Patient Health Portal",
      desc: "Clear, approachable study status tracking, downloadable diagnostic summaries, and plain-language AI explanations.",
    },
    {
      icon: Microscope,
      title: "Researcher Validation Suite",
      desc: "Side-by-side ROC curves, confusion matrices, calibration Brier scores, and MURA anatomical cohort metrics.",
    },
    {
      icon: Layers,
      title: "Dual-Stage AI Synthesis",
      desc: "Pairs high-recall DenseNet-169 screening (88.0% sensitivity) with high-specificity YOLOv7 localization (92.0%).",
    },
    {
      icon: UploadCloud,
      title: "Diagnostic X-Ray Studio",
      desc: "Drag-and-drop PNG/JPG/WebP ingestion, adjustable YOLOv7 confidence thresholds, and bounding-box inspection.",
    },
    {
      icon: ShieldCheck,
      title: "Production Server Inference",
      desc: "Direct PyTorch and ONNX Runtime execution on CPU or GPU with live model health telemetry.",
    },
  ];

  const stepIcons = {
    UploadCloud,
    Cpu,
    Layers,
    ShieldAlert: ShieldCheck,
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-x-hidden">
      {/* ThreeUI WebGL DotMatrix & Spatial Constellation Background */}
      <ThreeUIBackground variant="hero" density="normal" showScanLine={true} />

      <Navbar />

      <main className="relative z-10 flex-1">
        {/* ================================================================
            HERO SECTION
            ================================================================ */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-16 sm:pt-14 sm:pb-20 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[var(--bg-surface)] border border-[var(--border-gold)] shadow-sm">
                <span className="w-2 h-2 rounded-full bg-[#178582]" />
                <DecryptedText
                  text="STANFORD MURA • YOLOV7 CLINICAL RESEARCH"
                  className="text-[11px] font-semibold tracking-wider text-[#178582] dark:text-[#BFA181]"
                />
              </div>

              <SplitText
                text="From X-ray images to intelligent insights."
                highlightText="intelligent insights."
                delay={24}
                animateBy="chars"
                as="h1"
                className="text-3xl sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.12]"
              />

              <BlurText
                text="AI-assisted musculoskeletal fracture detection and comparative imaging research. Built to unite high-sensitivity screening classification with precise radiographic localization."
                delay={35}
                className="text-sm sm:text-base lg:text-lg text-[var(--text-secondary)] max-w-2xl leading-relaxed"
              />

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <Link to={isAuthenticated ? primaryWorkspace : "/login"}>
                  <PulseButton variant="primary" size="lg" className="w-full sm:w-auto">
                    <span>{isAuthenticated ? "Launch Workspace" : "Launch Clinical Studio"}</span>
                    <ArrowRight className="w-4 h-4" />
                  </PulseButton>
                </Link>
                <a href="#validation">
                  <PulseButton variant="secondary" size="lg" className="w-full sm:w-auto">
                    <BarChart2 className="w-4 h-4 text-[#178582]" />
                    <span>Explore Validation Data</span>
                  </PulseButton>
                </a>
              </div>

              {/* Real Benchmark Highlights */}
              <div className="grid grid-cols-3 gap-3 sm:gap-5 pt-4 border-t border-[var(--border-subtle)] max-w-xl">
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono text-[var(--text-primary)]">
                    <CountUp to={MURA_DATASET_STATS.totalRadiographs} />
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">
                    MURA Radiographs
                  </p>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono text-[#178582]">
                    <CountUp to={88.0} decimals={1} suffix="%" />
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">
                    DenseNet-169 Recall
                  </p>
                </div>
                <div>
                  <div className="text-xl sm:text-2xl font-extrabold font-mono text-[#BFA181]">
                    <CountUp to={92.0} decimals={1} suffix="%" />
                  </div>
                  <p className="text-[11px] text-[var(--text-muted)] font-mono mt-0.5">
                    YOLOv7 Specificity
                  </p>
                </div>
              </div>
            </div>

            {/* Right Visual: Radiograph Hero Asset */}
            <div className="lg:col-span-5">
              <div className="fracture-card rounded-3xl p-4 sm:p-5 relative overflow-hidden">
                <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border-subtle)]">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#178582]" />
                    <span className="text-xs font-mono font-semibold text-[var(--text-primary)]">
                      XR_WRIST &bull; PA PROJECTION
                    </span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#BFA181]/18 text-[#0A1828] dark:text-[#BFA181] border border-[#BFA181]/40">
                    DECISION SUPPORT
                  </span>
                </div>

                <div className="relative rounded-2xl overflow-hidden bg-[#0A1828] border border-[#BFA181]/25 aspect-square">
                  <img
                    src={handXrayHero}
                    alt="Upper-extremity hand and wrist radiograph with AI diagnostic reticle"
                    className="w-full h-full object-cover"
                  />
                  {/* Subtle radiographic scan beam */}
                  <div
                    className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-[#178582] to-transparent animate-scan-beam pointer-events-none"
                    aria-hidden="true"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-3.5 mt-3.5 border-t border-[var(--border-subtle)] text-xs">
                  <div className="p-2.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
                    <span className="text-[10px] font-mono text-[var(--text-muted)] block uppercase">
                      Triage Backbone
                    </span>
                    <span className="font-bold text-[var(--text-primary)] font-mono">
                      DenseNet-169
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
                    <span className="text-[10px] font-mono text-[var(--text-muted)] block uppercase">
                      Localization Engine
                    </span>
                    <span className="font-bold text-[#178582] font-mono">YOLOv7 ONNX</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            PRODUCT INTRODUCTION
            ================================================================ */}
        <section id="product" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18">
          <div className="fracture-card rounded-3xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <AnimatedSectionHeading
                badge="PRODUCT ARCHITECTURE"
                title="Built for clinical triage, patient clarity, and reproducible AI validation."
                subtitle="Single-model black boxes leave clinicians guessing. FractureAI pairs whole-study abnormality classifiers with localized fracture detection so every study has interpretable context."
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-[var(--text-secondary)]">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#178582] shrink-0 mt-0.5" />
                  <span>7 upper-extremity MURA regions supported (Wrist through Shoulder)</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#178582] shrink-0 mt-0.5" />
                  <span>Real PyTorch & ONNX Runtime inference via production Flask API</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#178582] shrink-0 mt-0.5" />
                  <span>Role-tailored workspaces for Doctors, Patients, and Researchers</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#178582] shrink-0 mt-0.5" />
                  <span>Full Light & Dark diagnostic viewing calibrated for contrast</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-2 gap-3.5">
              <div className="p-4 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-1">
                <span className="text-[11px] font-mono text-[#178582] font-semibold">STEP 1</span>
                <p className="text-sm font-bold text-[var(--text-primary)]">Global Triage</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  DenseNet-169 prioritizes potential abnormal radiographs rapidly.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-1">
                <span className="text-[11px] font-mono text-[#BFA181] font-semibold">STEP 2</span>
                <p className="text-sm font-bold text-[var(--text-primary)]">Region Pinpoint</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  YOLOv7 draws confidence-scored fracture bounding boxes.
                </p>
              </div>
              <div className="col-span-2 p-4 rounded-2xl bg-[#0A1828] text-white border border-[#BFA181]/35 flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-mono text-[#BFA181] uppercase">
                    Published Benchmark Alignment
                  </span>
                  <p className="text-xs sm:text-sm font-semibold mt-0.5 text-[#D5DCE1]">
                    JMAI 2026 &bull; Stanford MURA v1.1 + GRAZPEDWRI-DX
                  </p>
                </div>
                <StatusBadge status="reviewed" size="sm" />
              </div>
            </div>
          </div>
        </section>

        {/* ================================================================
            HOW IT WORKS
            ================================================================ */}
        <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-10">
          <AnimatedSectionHeading
            badge="CLINICAL PIPELINE"
            title="How FractureAI processes every radiograph"
            subtitle="From de-identified X-ray ingestion to dual-model consensus synthesis in four standardized stages."
            align="center"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {CLINICAL_WORKFLOW_STEPS.map((item) => {
              const Icon = stepIcons[item.icon] || Layers;
              return (
                <SpotlightCard key={item.step} className="flex flex-col justify-between">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono font-bold text-[#BFA181]">
                        0{item.step}
                      </span>
                      <div className="p-2 rounded-xl bg-[#178582]/14 text-[#178582] border border-[#178582]/30">
                        <Icon className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">{item.title}</h3>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      {item.desc}
                    </p>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </section>

        {/* ================================================================
            FEATURES SECTION
            ================================================================ */}
        <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-10">
          <AnimatedSectionHeading
            badge="PLATFORM CAPABILITIES"
            title="Designed for every stakeholder in musculoskeletal care"
            subtitle="Role-aware workflows keep clinicians focused, patients informed, and researchers equipped with verifiable metrics."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {features.map((feat) => {
              const Icon = feat.icon;
              return (
                <SpotlightCard key={feat.title}>
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-[#178582]/14 border border-[#BFA181]/30 flex items-center justify-center text-[#178582]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-[var(--text-primary)]">{feat.title}</h3>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                      {feat.desc}
                    </p>
                  </div>
                </SpotlightCard>
              );
            })}
          </div>
        </section>

        {/* ================================================================
            AI TECHNOLOGY SECTION
            ================================================================ */}
        <section id="technology" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-10">
          <AnimatedSectionHeading
            badge="EVALUATED ARCHITECTURES"
            title="Open-source deep learning models evaluated side-by-side"
            subtitle="Actual benchmark performance metrics reported from our Stanford MURA and GRAZPEDWRI-DX validation study."
          />

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {MODEL_METRICS.map((model) => (
              <SpotlightCard key={model.id} className="flex flex-col justify-between">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono uppercase text-[#178582] font-semibold block">
                        {model.type}
                      </span>
                      <h3 className="text-lg font-bold text-[var(--text-primary)] mt-0.5">
                        {model.name}
                      </h3>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#BFA181]/18 text-[#0A1828] dark:text-[#BFA181] border border-[#BFA181]/40">
                      AUC {model.aucRoc}
                    </span>
                  </div>

                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {model.strengths}
                  </p>

                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-[var(--border-subtle)] text-xs font-mono">
                    <div className="p-2 rounded-lg bg-[var(--bg-surface-alt)]">
                      <span className="text-[10px] text-[var(--text-muted)] block">Sensitivity</span>
                      <span className="font-bold text-[#178582]">{model.sensitivity}%</span>
                    </div>
                    <div className="p-2 rounded-lg bg-[var(--bg-surface-alt)]">
                      <span className="text-[10px] text-[var(--text-muted)] block">Specificity</span>
                      <span className="font-bold text-[var(--text-primary)]">
                        {model.specificity}%
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-[var(--bg-surface-alt)]">
                      <span className="text-[10px] text-[var(--text-muted)] block">Accuracy</span>
                      <span className="font-bold text-[var(--text-primary)]">
                        {model.accuracy}%
                      </span>
                    </div>
                    <div className="p-2 rounded-lg bg-[var(--bg-surface-alt)]">
                      <span className="text-[10px] text-[var(--text-muted)] block">Latency</span>
                      <span className="font-bold text-[#BFA181]">
                        {model.inferenceLatencyMs} ms
                      </span>
                    </div>
                  </div>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </section>

        {/* ================================================================
            RESEARCH & VALIDATION SECTION
            ================================================================ */}
        <section id="validation" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-18 space-y-8">
          <div className="fracture-card rounded-3xl p-6 sm:p-10 space-y-6">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#BFA181] font-semibold">
                  STANFORD MURA v1.1 BENCHMARK COVERAGE
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
                  Validated across {MURA_DATASET_STATS.totalStudies.toLocaleString()} radiographic
                  studies
                </h2>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  Patient-isolated partitioning across {MURA_DATASET_STATS.trainSplit.images.toLocaleString()} training
                  and {MURA_DATASET_STATS.validSplit.images.toLocaleString()} validation images
                  covering 7 upper-extremity anatomical categories.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link to="/register">
                  <PulseButton variant="primary">
                    <span>Create Research Account</span>
                    <ArrowRight className="w-4 h-4" />
                  </PulseButton>
                </Link>
                <Link to="/login">
                  <PulseButton variant="outline">
                    <FileText className="w-4 h-4" />
                    <span>Sign In to Portal</span>
                  </PulseButton>
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-4 border-t border-[var(--border-subtle)]">
              {MURA_DATASET_STATS.categories.map((cat) => (
                <div
                  key={cat.name}
                  className="p-3 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] text-center"
                >
                  <span className="text-xs font-bold text-[var(--text-primary)] block">
                    {cat.name.split(" ")[0]}
                  </span>
                  <span className="text-sm font-mono font-bold text-[#178582] block mt-1">
                    {cat.totalImages.toLocaleString()}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">images</span>
                </div>
              ))}
            </div>
          </div>

          <MedicalDisclaimerBanner />
        </section>
      </main>

      <Footer />
    </div>
  );
}
