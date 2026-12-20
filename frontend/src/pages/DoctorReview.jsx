import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Eye, Save } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getStoredAnalysesAsync, updateDoctorReviewAsync } from "../services/analysisService";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { PulseButton, StatusBadge, Toast } from "../components/UiverseComponents";

export default function DoctorReview() {
  const { user } = useAuth();
  const [analyses, setAnalyses] = useState([]);
  const [selectedStudyId, setSelectedStudyId] = useState(null);
  const [reviewStatus, setReviewStatus] = useState("Pending");
  const [doctorNotes, setDoctorNotes] = useState("");
  const [toastMessage, setToastMessage] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getStoredAnalysesAsync().then((list) => {
      if (cancelled) return;
      setAnalyses(list);
      if (list.length > 0) {
        const pending = list.find((a) => a.reviewStatus === "Pending") || list[0];
        setSelectedStudyId(pending.id);
        setReviewStatus(pending.reviewStatus || "Pending");
        setDoctorNotes(pending.doctorNotes || "");
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedStudy = analyses.find((a) => a.id === selectedStudyId) || analyses[0];

  const handleSelectStudy = (study) => {
    setSelectedStudyId(study.id);
    setReviewStatus(study.reviewStatus || "Pending");
    setDoctorNotes(study.doctorNotes || "");
  };

  const handleSaveReview = async () => {
    if (!selectedStudy) return;
    setIsSaving(true);
    try {
      const updated = await updateDoctorReviewAsync(selectedStudy.id, {
        reviewStatus,
        doctorNotes,
        reviewerName: user?.name || "Attending Clinician",
      });

      setAnalyses((prev) =>
        prev.map((a) => (a.id === selectedStudy.id ? { ...a, ...updated } : a))
      );
      setToastMessage({
        title: "Clinical Review Saved",
        message: `Study ${selectedStudy.id} updated to ${reviewStatus}.`,
        type: "success",
      });
    } catch (err) {
      setToastMessage({
        title: "Review Save Failed",
        message: err?.message || "Could not persist clinical review to IndexedDB.",
        type: "error",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {toastMessage && (
        <Toast
          title={toastMessage.title}
          message={toastMessage.message}
          type={toastMessage.type}
          onClose={() => setToastMessage(null)}
        />
      )}

      <div className="pb-5 border-b border-[var(--border-subtle)]">
        <AnimatedSectionHeading
          badge="PHYSICIAN VERIFICATION"
          title="Doctor Clinical Review Queue"
          subtitle="Correlate AI screening outputs with radiographic imaging and record signed clinical impressions."
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Queue List */}
        <div className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-[var(--text-primary)] uppercase font-semibold">
              Queue ({analyses.length} Studies)
            </span>
            <span className="text-[#D97706]">
              {analyses.filter((a) => a.reviewStatus === "Pending").length} Pending
            </span>
          </div>

          <div className="space-y-2.5 max-h-[680px] overflow-y-auto pr-1">
            {analyses.map((study) => {
              const active = selectedStudy?.id === study.id;
              return (
                <button
                  key={study.id}
                  type="button"
                  onClick={() => handleSelectStudy(study)}
                  className={`fracture-card w-full p-4 rounded-2xl text-left transition-all cursor-pointer ${
                    active ? "border-[#178582] ring-2 ring-[#178582]/25" : ""
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-mono font-bold text-[#178582]">
                      {study.id}
                    </span>
                    <StatusBadge status={study.reviewStatus} size="sm" />
                  </div>
                  <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {study.patientName} &bull; {study.anatomicalRegion}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mt-2 pt-2 border-t border-[var(--border-subtle)] font-mono">
                    <span>AI: {study.studyAbnormality}</span>
                    <span>{new Date(study.date).toLocaleDateString()}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Review Editor */}
        {selectedStudy && (
          <div className="lg:col-span-8 space-y-6">
            <div className="fracture-card rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-lg font-bold text-[var(--text-primary)]">
                    {selectedStudy.id}
                  </h3>
                  <StatusBadge status={selectedStudy.studyAbnormality} size="sm" />
                </div>
                <p className="text-xs text-[var(--text-secondary)]">
                  Patient: <strong className="text-[var(--text-primary)]">{selectedStudy.patientName}</strong> ({selectedStudy.patientId}) &bull;{" "}
                  {selectedStudy.anatomicalRegion}
                </p>
              </div>
              <Link to={`/results/${selectedStudy.id}`}>
                <PulseButton variant="secondary" size="sm">
                  <Eye className="w-4 h-4" />
                  <span>Full Results View</span>
                </PulseButton>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="fracture-card rounded-3xl p-4 space-y-2">
                <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase block">
                  Radiograph Preview
                </span>
                <div className="relative rounded-2xl overflow-hidden bg-[#0A1828] flex items-center justify-center max-h-[280px]">
                  <img
                    src={selectedStudy.imageUrl}
                    alt={selectedStudy.anatomicalRegion}
                    className="w-full object-contain max-h-[280px]"
                  />
                  {selectedStudy.predictions?.yolov7?.detections?.length > 0 && (
                    <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-[#DC2626] text-white text-[10px] font-mono font-bold">
                      {selectedStudy.predictions.yolov7.detections.length} Candidate Fracture Box
                    </div>
                  )}
                </div>
              </div>

              <div className="fracture-card rounded-3xl p-4 space-y-3">
                <span className="text-[11px] font-mono text-[var(--text-muted)] uppercase block">
                  AI Model Outputs
                </span>
                <div className="space-y-2 text-xs">
                  {selectedStudy.predictions?.densenet169 && (
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] flex items-center justify-between">
                      <span className="font-bold text-[var(--text-primary)]">DenseNet-169</span>
                      <span className="font-mono text-[#178582]">
                        {selectedStudy.predictions.densenet169.predictedClass} (
                        {Math.round(
                          (selectedStudy.predictions.densenet169.abnormalProbability || 0) * 100
                        )}
                        %)
                      </span>
                    </div>
                  )}
                  {selectedStudy.predictions?.yolov7 && (
                    <div className="p-2.5 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] flex items-center justify-between">
                      <span className="font-bold text-[var(--text-primary)]">YOLOv7 ONNX</span>
                      <span className="font-mono text-[#BFA181]">
                        {selectedStudy.predictions.yolov7.detectionsCount || 0} Box(es)
                      </span>
                    </div>
                  )}
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-1">
                  <strong className="text-[var(--text-primary)]">Summary:</strong>{" "}
                  {selectedStudy.findingsSummary}
                </p>
              </div>
            </div>

            <div className="fracture-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-bold text-[var(--text-primary)]">
                    Physician Diagnostic Correlation
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Record final radiological assessment and clinical recommendations.
                  </p>
                </div>
                <span className="text-[11px] font-mono text-[#178582]">
                  Reviewer: {user?.name || "Attending Clinician"}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {["Pending", "Reviewed", "Follow-up Recommended"].map((statusOption) => {
                  const selected = reviewStatus === statusOption;
                  return (
                    <button
                      key={statusOption}
                      type="button"
                      onClick={() => setReviewStatus(statusOption)}
                      className={`p-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                        selected
                          ? "bg-[#178582] text-white border-[#178582]"
                          : "bg-[var(--bg-surface-alt)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[#BFA181]/60"
                      }`}
                    >
                      {statusOption}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-mono text-[var(--text-primary)] uppercase mb-2">
                  Physician Impression &amp; Notes
                </label>
                <textarea
                  rows={4}
                  value={doctorNotes}
                  onChange={(e) => setDoctorNotes(e.target.value)}
                  placeholder="Enter clinical correlation, cortical alignment findings, and recommended follow-up..."
                  className="w-full p-3.5 rounded-2xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none focus:border-[#178582] focus:ring-2 focus:ring-[#178582]/20"
                />
              </div>

              <div className="flex items-center justify-end">
                <PulseButton
                  onClick={handleSaveReview}
                  disabled={isSaving}
                  variant="primary"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? "Saving..." : "Save Clinical Review"}</span>
                </PulseButton>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
