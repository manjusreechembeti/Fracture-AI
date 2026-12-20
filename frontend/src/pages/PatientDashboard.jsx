import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  UploadCloud,
  FileText,
  Download,
  Eye,
  CheckCircle2,
  Clock,
  User,
  Info,
  Activity,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getPatientReports, getPatientReportsAsync } from "../services/analysisService";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { PulseButton, StatusBadge } from "../components/UiverseComponents";
import {
  StatCard,
  EmptyState,
  MedicalDisclaimerBanner,
} from "../components/ui/DashboardKit";

export default function PatientDashboard() {
  const { user } = useAuth();
  const [downloadingId, setDownloadingId] = useState(null);

  const activePatientId = user?.patientId || "PT-8821";
  const isDemoProfile = activePatientId === "PT-8821";
  const [reports, setReports] = useState(() => getPatientReports(activePatientId));

  useEffect(() => {
    let cancelled = false;
    getPatientReportsAsync(activePatientId).then((list) => {
      if (!cancelled) setReports(list);
    });
    return () => {
      cancelled = true;
    };
  }, [activePatientId]);

  const latestStudy = reports[0] || null;
  const reviewedCount = reports.filter((r) => r.reviewStatus === "Reviewed").length;
  const pendingCount = reports.filter((r) => r.reviewStatus === "Pending").length;

  const handleDownload = (study) => {
    setDownloadingId(study.id);
    setTimeout(() => {
      const content = `========================================================================
FRACTUREAI - PATIENT RADIOGRAPH SUMMARY REPORT
========================================================================
Study ID:            ${study.id}
Patient ID:          ${study.patientId}
Patient Name:        ${study.patientName}
Evaluation Date:     ${new Date(study.date).toLocaleDateString()}
Anatomical Region:   ${study.anatomicalRegion}
------------------------------------------------------------------------
AI SCREENING STATUS: ${study.studyAbnormality}
CONSENSUS:           ${study.consensusLabel}
DenseNet-169 Prob:   ${Math.round((study.predictions?.densenet169?.abnormalProbability || 0) * 100)}%
YOLOv7 Localized:    ${study.predictions?.yolov7?.detectionsCount || 0} candidate site(s)
------------------------------------------------------------------------
PHYSICIAN REVIEW:    ${study.reviewStatus}
Reviewer:            ${study.reviewerName || "Pending Physician Review"}
Physician Notes:     ${study.doctorNotes || "Awaiting clinician review."}
------------------------------------------------------------------------
CLINICAL DECISION-SUPPORT DISCLAIMER:
AI outputs are research/decision-support information only and do NOT
constitute a confirmed medical diagnosis. Always consult a qualified
physician or radiologist.
========================================================================`;

      const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `FractureAI_Report_${study.id}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadingId(null);
    }, 450);
  };

  return (
    <div className="space-y-8">
      {/* Patient Welcome Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#178582]/14 text-[#178582] dark:text-[#BFA181] text-[11px] font-mono mb-2 border border-[#BFA181]/35">
            <User className="w-3.5 h-3.5" />
            <span>PATIENT HEALTH PORTAL</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Welcome, {user?.name || "Patient"}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 font-mono">
            Study Reference ID:{" "}
            <strong className="text-[#178582]">{activePatientId}</strong>
            {isDemoProfile && (
              <span className="ml-2 text-[11px] px-2 py-0.5 rounded bg-[#BFA181]/18 text-[#0A1828] dark:text-[#BFA181]">
                Sample Demo Profile
              </span>
            )}
          </p>
        </div>

        <Link to="/xray-upload">
          <PulseButton variant="primary">
            <UploadCloud className="w-4 h-4" />
            <span>Upload X-Ray Image</span>
          </PulseButton>
        </Link>
      </div>

      {/* Prominent Decision-Support Disclaimer */}
      <MedicalDisclaimerBanner />

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="My Total Studies"
          value={reports.length}
          subtitle="Radiographs linked to your ID"
          icon={FileText}
          accent="turquoise"
        />
        <StatCard
          label="Physician Reviewed"
          value={reviewedCount}
          subtitle="Verified by clinical specialist"
          icon={CheckCircle2}
          accent="gold"
        />
        <StatCard
          label="Awaiting Review"
          value={pendingCount}
          subtitle="Pending doctor evaluation"
          icon={Clock}
          accent="warning"
        />
      </div>

      {/* Latest Analysis Status + Profile Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 fracture-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                Latest Study Status
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Most recent radiographic evaluation on your profile
              </p>
            </div>
            {latestStudy && <StatusBadge status={latestStudy.reviewStatus} size="sm" />}
          </div>

          {latestStudy ? (
            <div className="flex flex-col sm:flex-row gap-5 items-start">
              {latestStudy.imageUrl && (
                <img
                  src={latestStudy.imageUrl}
                  alt={latestStudy.anatomicalRegion}
                  className="w-full sm:w-32 h-40 sm:h-32 rounded-2xl object-cover border border-[var(--border-subtle)] bg-[#0A1828] shrink-0"
                />
              )}
              <div className="flex-1 space-y-3 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold text-[#178582]">
                    {latestStudy.id}
                  </span>
                  <span className="text-xs text-[var(--text-muted)]">&bull;</span>
                  <span className="text-sm font-bold text-[var(--text-primary)]">
                    {latestStudy.anatomicalRegion}
                  </span>
                  <StatusBadge status={latestStudy.studyAbnormality} size="sm" />
                </div>

                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {latestStudy.doctorNotes ||
                    latestStudy.findingsSummary ||
                    "AI-assisted screening is complete. A qualified clinician reviews all findings before finalizing your report."}
                </p>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <Link to={`/results/${latestStudy.id}`}>
                    <PulseButton variant="primary" size="sm">
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Full Analysis</span>
                    </PulseButton>
                  </Link>
                  <PulseButton
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDownload(latestStudy)}
                    disabled={downloadingId === latestStudy.id}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {downloadingId === latestStudy.id ? "Preparing..." : "Download Summary"}
                    </span>
                  </PulseButton>
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={Activity}
              title="No radiographs uploaded yet"
              description="Upload an X-ray image to receive AI-assisted screening insights and track clinician review status."
              action={
                <Link to="/xray-upload">
                  <PulseButton variant="primary" size="sm">
                    Upload First X-Ray
                  </PulseButton>
                </Link>
              }
            />
          )}
        </div>

        {/* Profile & AI Explanation Card */}
        <div className="lg:col-span-4 space-y-4">
          <div className="fracture-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <User className="w-4 h-4 text-[#178582]" />
              <span>Patient Profile</span>
            </h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Name</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {user?.name || "James R. Miller"}
                </span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)]">Reference ID</span>
                <span className="font-mono font-bold text-[#178582]">{activePatientId}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-[var(--text-muted)]">Clinic</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {user?.institution || "Outpatient Clinic"}
                </span>
              </div>
            </div>
          </div>

          <div className="fracture-card rounded-2xl p-5 space-y-2.5">
            <h3 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
              <Info className="w-4 h-4 text-[#BFA181]" />
              <span>Understanding AI Results</span>
            </h3>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              FractureAI uses two complementary stages: a screening classifier that flags general
              bone or joint irregularities, and a localization detector that highlights candidate
              fracture regions for your doctor to inspect.
            </p>
          </div>
        </div>
      </div>

      {/* Previous Analysis History */}
      <section className="space-y-4">
        <AnimatedSectionHeading
          badge="RESULTS HISTORY"
          title="My Radiograph History"
          subtitle="Review previous AI screening results, clinician notes, and download portable text summaries."
        />

        {reports.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No study history for this ID"
            description="Studies uploaded under your Patient Reference ID will appear here."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reports.map((study) => (
              <div
                key={study.id}
                className="fracture-card rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono font-bold text-[#178582]">
                        {study.id}
                      </span>
                      <StatusBadge status={study.studyAbnormality} size="sm" />
                    </div>
                    <h4 className="text-base font-bold text-[var(--text-primary)] mt-1">
                      {study.anatomicalRegion}
                    </h4>
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                      {new Date(study.date).toLocaleDateString()}
                    </span>
                  </div>
                  <StatusBadge status={study.reviewStatus} size="sm" />
                </div>

                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {study.doctorNotes || study.findingsSummary}
                </p>

                <div className="flex items-center gap-2.5 pt-3 border-t border-[var(--border-subtle)]">
                  <Link to={`/results/${study.id}`} className="flex-1">
                    <PulseButton variant="secondary" size="sm" className="w-full">
                      <Eye className="w-3.5 h-3.5" />
                      <span>Inspect Study</span>
                    </PulseButton>
                  </Link>
                  <PulseButton
                    variant="outline"
                    size="sm"
                    onClick={() => handleDownload(study)}
                    disabled={downloadingId === study.id}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{downloadingId === study.id ? "..." : "TXT"}</span>
                  </PulseButton>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
