import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { FileText, Download, Eye, UploadCloud } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { getStoredAnalysesAsync, getPatientReportsAsync } from "../services/analysisService";
import { generateAnalysisPdfReport } from "../services/pdfReportService";
import { AnimatedSectionHeading } from "../components/ReactBitsText";
import { PulseButton, StatusBadge } from "../components/UiverseComponents";
import {
  SearchFilterBar,
  DataTable,
  Modal,
  EmptyState,
} from "../components/ui/DashboardKit";

export default function Reports() {
  const { user } = useAuth();
  const isPatient = user?.role === "Patient";

  const [allAnalyses, setAllAnalyses] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [anatomyFilter, setAnatomyFilter] = useState("all");
  const [selectedReport, setSelectedReport] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const loader = isPatient
      ? getPatientReportsAsync(user?.patientId || "PT-8821")
      : getStoredAnalysesAsync();
    loader.then((list) => {
      if (!cancelled) setAllAnalyses(list);
    });
    return () => {
      cancelled = true;
    };
  }, [isPatient, user]);

  const filteredReports = allAnalyses
    .filter((report) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        report.id.toLowerCase().includes(q) ||
        (report.patientName || "").toLowerCase().includes(q) ||
        (report.patientId || "").toLowerCase().includes(q) ||
        (report.anatomicalRegion || "").toLowerCase().includes(q);

      let matchStatus = true;
      if (statusFilter === "abnormal") matchStatus = report.studyAbnormality === "ABNORMAL";
      if (statusFilter === "normal") matchStatus = report.studyAbnormality === "NORMAL";
      if (statusFilter === "pending") matchStatus = report.reviewStatus === "Pending";
      if (statusFilter === "reviewed") matchStatus = report.reviewStatus === "Reviewed";

      let matchAnatomy = true;
      if (anatomyFilter !== "all") {
        matchAnatomy = (report.anatomicalRegion || "")
          .toLowerCase()
          .includes(anatomyFilter.toLowerCase());
      }

      return matchSearch && matchStatus && matchAnatomy;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const handleDownload = (study) => {
    setDownloadingId(study.id);
    setTimeout(() => {
      const lines = [
        "========================================================================",
        "FRACTUREAI - DIAGNOSTIC RADIOGRAPH REPORT",
        "========================================================================",
        `Study ID:            ${study.id}`,
        `Date Evaluated:      ${new Date(study.date).toUTCString()}`,
        `Patient Reference:   ${study.patientName} (${study.patientId})`,
        `Anatomical Region:   ${study.anatomicalRegion}`,
        `Inference Provider:  ${study.inferenceProvider || "FractureAI"}`,
        "------------------------------------------------------------------------",
        `AI TRIAGE STATUS:    ${study.studyAbnormality}`,
        `Consensus Summary:   ${study.consensusLabel}`,
        `DenseNet-169:        ${study.predictions?.densenet169?.predictedClass || "N/A"} (${Math.round(
          (study.predictions?.densenet169?.abnormalProbability || 0) * 100
        )}%)`,
        `YOLOv7 Localization: ${study.predictions?.yolov7?.detectionsCount || 0} candidate box(es)`,
        "------------------------------------------------------------------------",
        `PHYSICIAN REVIEW:    ${study.reviewStatus}`,
        `Reviewer:            ${study.reviewerName || "Pending Physician Review"}`,
        `Physician Notes:     ${study.doctorNotes || "None recorded."}`,
        "------------------------------------------------------------------------",
        "DISCLAIMER: Decision-support and research output only. Not a confirmed",
        "medical diagnosis. Must be reviewed by a qualified healthcare professional.",
        "========================================================================",
      ];

      const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `FractureAI_Report_${study.id}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setDownloadingId(null);
    }, 400);
  };

  const columns = [
    {
      key: "id",
      header: "Study ID",
      render: (r) => <span className="font-mono font-bold text-[#178582]">{r.id}</span>,
    },
    {
      key: "patient",
      header: "Reference / Anatomy",
      render: (r) => (
        <div>
          <span className="font-semibold text-[var(--text-primary)] block">{r.patientName}</span>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            {r.anatomicalRegion} ({r.patientId})
          </span>
        </div>
      ),
    },
    {
      key: "date",
      header: "Date",
      render: (r) => (
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {new Date(r.date).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "studyAbnormality",
      header: "AI Triage",
      render: (r) => <StatusBadge status={r.studyAbnormality} size="sm" />,
    },
    {
      key: "reviewStatus",
      header: "Review Status",
      render: (r) => <StatusBadge status={r.reviewStatus} size="sm" />,
    },
    {
      key: "actions",
      header: "Actions",
      className: "text-right",
      cellClassName: "text-right",
      render: (r) => (
        <div className="inline-flex items-center gap-2">
          <PulseButton variant="secondary" size="sm" onClick={() => setSelectedReport(r)}>
            <Eye className="w-3.5 h-3.5" />
            <span>View</span>
          </PulseButton>
          <PulseButton
            variant="outline"
            size="sm"
            onClick={() => handleDownload(r)}
            disabled={downloadingId === r.id}
          >
            <Download className="w-3.5 h-3.5" />
            <span>{downloadingId === r.id ? "..." : "TXT"}</span>
          </PulseButton>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <AnimatedSectionHeading
          badge="DIAGNOSTIC ARCHIVE"
          title={isPatient ? "My Diagnostic Reports" : "Diagnostic Reports Archive"}
          subtitle={
            isPatient
              ? "Review your radiographic study summaries and download portable TXT reports."
              : "Searchable archive of AI inference outputs, physician impressions, and exportable reports."
          }
        />

        <Link to="/xray-upload">
          <PulseButton variant="primary">
            <UploadCloud className="w-4 h-4" />
            <span>Upload New Study</span>
          </PulseButton>
        </Link>
      </div>

      <SearchFilterBar
        searchValue={searchQuery}
        onSearchChange={setSearchQuery}
        filters={[
          {
            key: "status",
            label: "Status filter",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: "all", label: "All Statuses" },
              { value: "abnormal", label: "Abnormal AI" },
              { value: "normal", label: "Normal AI" },
              { value: "pending", label: "Pending Review" },
              { value: "reviewed", label: "Reviewed" },
            ],
          },
          {
            key: "anatomy",
            label: "Anatomy filter",
            value: anatomyFilter,
            onChange: setAnatomyFilter,
            options: [
              { value: "all", label: "All Anatomies" },
              { value: "wrist", label: "Wrist" },
              { value: "elbow", label: "Elbow" },
              { value: "shoulder", label: "Shoulder" },
              { value: "forearm", label: "Forearm" },
              { value: "hand", label: "Hand" },
              { value: "humerus", label: "Humerus" },
              { value: "finger", label: "Finger" },
            ],
          },
        ]}
      />

      <DataTable
        columns={columns}
        rows={filteredReports}
        emptyState={
          <EmptyState
            icon={FileText}
            title="No reports match your filters"
            description="Try clearing the search query or uploading a new radiograph."
          />
        }
      />

      <Modal
        isOpen={Boolean(selectedReport)}
        onClose={() => setSelectedReport(null)}
        title={selectedReport ? `Study Report: ${selectedReport.id}` : ""}
        subtitle={selectedReport?.anatomicalRegion}
      >
        {selectedReport && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
              <div>
                <span className="text-[var(--text-muted)] block text-[10px]">Patient</span>
                <span className="font-bold text-[var(--text-primary)]">
                  {selectedReport.patientName} ({selectedReport.patientId})
                </span>
              </div>
              <div>
                <span className="text-[var(--text-muted)] block text-[10px]">Evaluated</span>
                <span className="font-mono text-[var(--text-primary)]">
                  {new Date(selectedReport.date).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] text-[10px] block">DenseNet-169</span>
                <span className="font-bold text-[var(--text-primary)] block mt-0.5">
                  {selectedReport.predictions?.densenet169?.predictedClass}
                </span>
                <span className="font-mono text-[#178582]">
                  {Math.round(
                    (selectedReport.predictions?.densenet169?.abnormalProbability || 0) * 100
                  )}
                  % Abnormality Prob.
                </span>
              </div>
              <div className="p-3 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)]">
                <span className="text-[var(--text-muted)] text-[10px] block">YOLOv7 Localizer</span>
                <span className="font-bold text-[var(--text-primary)] block mt-0.5">
                  {selectedReport.predictions?.yolov7?.predictedClass}
                </span>
                <span className="font-mono text-[#BFA181]">
                  {selectedReport.predictions?.yolov7?.detectionsCount || 0} candidate box(es)
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-subtle)] space-y-1">
              <span className="font-mono text-[#178582] uppercase block font-bold">
                Physician Notes
              </span>
              <p className="text-[var(--text-secondary)] leading-relaxed">
                {selectedReport.doctorNotes || "Pending physician review."}
              </p>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Link to={`/results/${selectedReport.id}`}>
                <PulseButton variant="secondary" size="sm">
                  Open Full Study View
                </PulseButton>
              </Link>
              <PulseButton
                variant="gold"
                size="sm"
                onClick={() => generateAnalysisPdfReport(selectedReport)}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </PulseButton>
              <PulseButton
                variant="primary"
                size="sm"
                onClick={() => handleDownload(selectedReport)}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download TXT</span>
              </PulseButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
