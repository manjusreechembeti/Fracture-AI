import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  UploadCloud,
  CheckSquare,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Eye,
  FileText,
  BarChart2,
  ArrowRight,
  Stethoscope,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getStoredAnalyses, getStoredAnalysesAsync } from "../services/analysisService";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { PulseButton, SpotlightCard, StatusBadge } from "../components/UiverseComponents";
import {
  StatCard,
  DataTable,
  AnalysisCard,
  SearchFilterBar,
  EmptyState,
  MedicalDisclaimerBanner,
} from "../components/ui/DashboardKit";
import { MODEL_METRICS } from "../data/researchData";

export default function DoctorDashboard() {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState(() => getStoredAnalyses());

  useEffect(() => {
    let cancelled = false;
    getStoredAnalysesAsync().then((list) => {
      if (!cancelled) setAnalyses(list);
    });
    return () => {
      cancelled = true;
    };
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const totalAnalyzed = analyses.length;
  const abnormalCount = analyses.filter((a) => a.studyAbnormality === "ABNORMAL").length;
  const reviewedCount = analyses.filter((a) => a.reviewStatus === "Reviewed").length;
  const pendingReviewCount = analyses.filter((a) => a.reviewStatus === "Pending").length;

  const filteredAnalyses = analyses.filter((item) => {
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch =
      !q ||
      item.id.toLowerCase().includes(q) ||
      (item.patientName || "").toLowerCase().includes(q) ||
      (item.patientId || "").toLowerCase().includes(q) ||
      (item.anatomicalRegion || "").toLowerCase().includes(q);

    let matchesStatus = true;
    if (statusFilter === "abnormal") matchesStatus = item.studyAbnormality === "ABNORMAL";
    if (statusFilter === "pending") matchesStatus = item.reviewStatus === "Pending";
    if (statusFilter === "reviewed") matchesStatus = item.reviewStatus === "Reviewed";

    return matchesSearch && matchesStatus;
  });

  const columns = [
    {
      key: "id",
      header: "Study ID",
      render: (row) => (
        <div className="flex items-center gap-2.5">
          {row.imageUrl && (
            <img
              src={row.imageUrl}
              alt={row.anatomicalRegion}
              className="w-9 h-9 rounded-lg object-cover border border-[var(--border-subtle)] bg-[#0A1828] shrink-0"
            />
          )}
          <div>
            <span className="font-mono font-bold text-[#178582] block">{row.id}</span>
            <span className="text-[11px] text-[var(--text-muted)]">
              {new Date(row.date).toLocaleDateString()}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: "patient",
      header: "Patient",
      render: (row) => (
        <div>
          <span className="font-semibold text-[var(--text-primary)] block">
            {row.patientName}
          </span>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">{row.patientId}</span>
        </div>
      ),
    },
    {
      key: "anatomicalRegion",
      header: "Anatomy",
      render: (row) => (
        <span className="text-xs font-medium text-[var(--text-primary)]">
          {row.anatomicalRegion}
        </span>
      ),
    },
    {
      key: "triage",
      header: "AI Triage",
      render: (row) => <StatusBadge status={row.studyAbnormality} size="sm" />,
    },
    {
      key: "reviewStatus",
      header: "Physician Review",
      render: (row) => <StatusBadge status={row.reviewStatus} size="sm" />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cellClassName: "text-right",
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <Link to={`/results/${row.id}`}>
            <PulseButton variant="secondary" size="sm">
              <Eye className="w-3.5 h-3.5" />
              <span>Results</span>
            </PulseButton>
          </Link>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#178582]/14 text-[#178582] dark:text-[#BFA181] text-[11px] font-mono mb-2 border border-[#BFA181]/35">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>CLINICAL RADIOLOGY WORKSTATION</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Welcome back, {user?.name || "Clinician"}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {user?.specialty ? `${user.specialty} • ` : ""}
            {user?.institution || "Clinical Radiology Department"} — Real-time study overview.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/xray-upload">
            <PulseButton variant="primary">
              <UploadCloud className="w-4 h-4" />
              <span>Upload New X-Ray</span>
            </PulseButton>
          </Link>
          <Link to="/doctor/review">
            <PulseButton variant="secondary">
              <CheckSquare className="w-4 h-4 text-[#178582]" />
              <span>Review Queue ({pendingReviewCount})</span>
            </PulseButton>
          </Link>
        </div>
      </div>

      {/* Real Data Overview Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Recorded Studies"
          value={totalAnalyzed}
          subtitle="Available in local study store"
          icon={Layers}
          accent="turquoise"
        />
        <StatCard
          label="Abnormal Triage"
          value={abnormalCount}
          subtitle={
            totalAnalyzed > 0
              ? `${Math.round((abnormalCount / totalAnalyzed) * 100)}% of recorded studies`
              : "No studies recorded"
          }
          icon={AlertTriangle}
          accent="error"
        />
        <StatCard
          label="Pending Sign-Off"
          value={pendingReviewCount}
          subtitle="Awaiting physician verification"
          icon={Clock}
          accent="warning"
        />
        <StatCard
          label="Clinically Reviewed"
          value={reviewedCount}
          subtitle="Signed diagnostic impressions"
          icon={CheckCircle2}
          accent="gold"
        />
      </div>

      {/* Quick Navigation Shortcuts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            to: "/xray-upload",
            icon: UploadCloud,
            title: "Analyze Radiograph",
            desc: "Run DenseNet-169 & YOLOv7",
          },
          {
            to: "/doctor/review",
            icon: CheckSquare,
            title: "Clinical Review Queue",
            desc: `${pendingReviewCount} pending verification`,
          },
          {
            to: "/reports",
            icon: FileText,
            title: "Diagnostic Reports",
            desc: "Search & export study summaries",
          },
          {
            to: "/analytics",
            icon: BarChart2,
            title: "Model Benchmarks",
            desc: "ROC & confusion matrices",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="fracture-card rounded-2xl p-4 flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-[#178582]/12 text-[#178582] border border-[#178582]/25 shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {item.title}
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">{item.desc}</p>
                </div>
              </div>
              <ArrowRight className="w-4 h-4 text-[var(--text-muted)] group-hover:text-[#178582] group-hover:translate-x-0.5 transition-all shrink-0" />
            </Link>
          );
        })}
      </div>

      {/* Recent Radiograph Studies */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <AnimatedSectionHeading
            badge="STUDY WORKLIST"
            title="Recent Radiograph Analyses"
            subtitle="Inspect AI triage probabilities, YOLOv7 localization boxes, and physician verification status."
          />
          <div className="w-full lg:w-auto lg:min-w-[440px]">
            <SearchFilterBar
              searchValue={searchQuery}
              onSearchChange={setSearchQuery}
              filters={[
                {
                  key: "status",
                  label: "Filter studies",
                  value: statusFilter,
                  onChange: setStatusFilter,
                  options: [
                    { value: "all", label: "All Studies" },
                    { value: "abnormal", label: "Abnormal Only" },
                    { value: "pending", label: "Pending Review" },
                    { value: "reviewed", label: "Reviewed" },
                  ],
                },
              ]}
            />
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <DataTable
            columns={columns}
            rows={filteredAnalyses}
            emptyState={
              <EmptyState
                icon={FileText}
                title="No matching studies found"
                description="Adjust your search filter or upload a new radiograph to run AI analysis."
                action={
                  <Link to="/xray-upload">
                    <PulseButton variant="primary" size="sm">
                      Upload X-Ray
                    </PulseButton>
                  </Link>
                }
              />
            }
          />
        </div>

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
          {filteredAnalyses.length === 0 ? (
            <div className="sm:col-span-2">
              <EmptyState
                icon={FileText}
                title="No matching studies found"
                description="Try clearing the filter or uploading a new X-ray."
              />
            </div>
          ) : (
            filteredAnalyses.map((study) => (
              <AnalysisCard
                key={study.id}
                study={study}
                actionSlot={
                  <Link to={`/results/${study.id}`} className="block">
                    <PulseButton variant="secondary" size="sm" className="w-full">
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect Results</span>
                    </PulseButton>
                  </Link>
                }
              />
            ))
          )}
        </div>
      </section>

      {/* Active Pipeline Models Reference */}
      <section className="space-y-4">
        <AnimatedSectionHeading
          badge="PIPELINE REFERENCE"
          title="Active Clinical Support Models"
          subtitle="Published benchmark accuracy, sensitivity, and specificity from Stanford MURA and GRAZPEDWRI-DX."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {MODEL_METRICS.map((model) => (
            <SpotlightCard key={model.id} className="p-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-[var(--text-primary)]">{model.name}</h4>
                <span className="text-[10px] font-mono text-[#BFA181]">AUC {model.aucRoc}</span>
              </div>
              <p className="text-[11px] text-[#178582] font-mono mt-1">{model.role}</p>
              <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-[var(--border-subtle)] text-xs font-mono">
                <div>
                  <span className="text-[10px] text-[var(--text-muted)] block">Recall</span>
                  <span className="font-bold text-[var(--text-primary)]">{model.sensitivity}%</span>
                </div>
                <div>
                  <span className="text-[10px] text-[var(--text-muted)] block">Specificity</span>
                  <span className="font-bold text-[var(--text-primary)]">{model.specificity}%</span>
                </div>
              </div>
            </SpotlightCard>
          ))}
        </div>
      </section>

      <MedicalDisclaimerBanner />
    </div>
  );
}
