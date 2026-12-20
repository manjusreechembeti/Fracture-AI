function loadImageAsDataUrl(src) {
  return new Promise((resolve) => {
    if (!src) {
      resolve(null);
      return;
    }
    if (src.startsWith("data:image/")) {
      resolve(src);
      return;
    }
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = img.naturalWidth || 500;
        canvas.height = img.naturalHeight || 500;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Generate a professional FractureAI PDF Analysis Report using jsPDF.
 * Includes only real available values; unavailable items are marked clearly.
 */
export async function generateAnalysisPdfReport(study) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  let y = 0;

  // Brand Header (#0A1828 + #178582 + #BFA181)
  doc.setFillColor(10, 24, 40);
  doc.rect(0, 0, pageW, 28, "F");
  doc.setFillColor(23, 133, 130);
  doc.rect(0, 28, pageW, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("FractureAI", 14, 14);

  doc.setTextColor(191, 161, 129);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("AI-ASSISTED MUSCULOSKELETAL RADIOGRAPH REPORT", 14, 21);

  doc.setTextColor(213, 220, 225);
  doc.text(`Study ID: ${study.id}`, pageW - 14, 14, { align: "right" });
  doc.text(new Date(study.date).toLocaleString(), pageW - 14, 21, { align: "right" });

  y = 40;

  // Metadata Box
  doc.setFillColor(245, 243, 239);
  doc.setDrawColor(226, 221, 212);
  doc.roundedRect(14, y, pageW - 28, 28, 3, 3, "FD");

  doc.setTextColor(10, 24, 40);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.text("Study & Inference Metadata", 18, y + 7);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text(`Patient Reference: ${study.patientName || "N/A"} (${study.patientId || "N/A"})`, 18, y + 14);
  doc.text(`Anatomical Region: ${study.anatomicalRegion || "N/A"}`, 18, y + 20);
  doc.text(
    `Inference Source: ${study.inferenceSource || study.inferenceProvider || "Unavailable"}`,
    110,
    y + 14
  );
  doc.text(
    `Latency: ${study.totalLatencyMs != null ? `${study.totalLatencyMs} ms` : "Unavailable"}`,
    110,
    y + 20
  );

  y += 36;

  // DenseNet-169 Section
  const densenet = study.predictions?.densenet169;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(23, 133, 130);
  doc.text("1. DenseNet-169 Classification Output", 14, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(10, 24, 40);
  if (densenet && densenet.available !== false) {
    const abnPct = Math.round((densenet.abnormalProbability || 0) * 100);
    const confPct = Math.round((densenet.confidence || 0) * 100);
    doc.text(
      `Prediction: ${densenet.predictedClass}  |  Confidence: ${confPct}%  |  Abnormal Prob: ${abnPct}%`,
      14,
      y
    );
  } else {
    doc.text(
      `Unavailable (${densenet?.error || "Model output not available for this study"})`,
      14,
      y
    );
  }
  y += 9;

  // YOLOv7 Section
  const yolov7 = study.predictions?.yolov7;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(23, 133, 130);
  doc.text("2. YOLOv7 Fracture Localization Output", 14, y);
  y += 6;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(10, 24, 40);
  if (yolov7 && yolov7.available !== false) {
    doc.text(
      `Status: ${yolov7.predictedClass}  |  Detections: ${yolov7.detectionsCount ?? 0}  |  Threshold: ${
        yolov7.confidenceThreshold != null ? `${Math.round(yolov7.confidenceThreshold * 100)}%` : "20%"
      }`,
      14,
      y
    );
    y += 5;
    if (yolov7.detections && yolov7.detections.length > 0) {
      yolov7.detections.forEach((d, idx) => {
        const boxStr = d.bbox
          ? `[${d.bbox.join(", ")}]`
          : d.box
          ? `[${d.box.join(", ")}]`
          : "N/A";
        doc.setFontSize(8.5);
        doc.text(
          `  • Detection #${idx + 1}: ${d.label || "fracture"} (${Math.round(
            (d.confidence || 0) * 100
          )}%) — Box: ${boxStr}`,
          16,
          y
        );
        y += 4.5;
      });
    } else {
      doc.setFontSize(8.5);
      doc.text("  • No bounding boxes detected above configured threshold.", 16, y);
      y += 5;
    }
  } else {
    doc.text(
      `Unavailable (${yolov7?.error || "YOLOv7 localization unavailable"})`,
      14,
      y
    );
    y += 5;
  }

  y += 4;

  // Images Section: Original X-ray + Grad-CAM when available
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(23, 133, 130);
  doc.text("3. Radiograph & Explainable AI (Grad-CAM)", 14, y);
  y += 5;

  const xrayDataUrl = await loadImageAsDataUrl(study.imageUrl);
  const gradcamUrl = study.gradcam?.available
    ? await loadImageAsDataUrl(study.gradcam.overlayDataUrl || study.gradcam.heatmapDataUrl)
    : null;

  const imgBoxW = 86;
  const imgBoxH = 72;

  doc.setDrawColor(226, 221, 212);
  doc.rect(14, y, imgBoxW, imgBoxH);
  if (xrayDataUrl) {
    doc.addImage(xrayDataUrl, "PNG", 15, y + 1, imgBoxW - 2, imgBoxH - 8, undefined, "FAST");
  } else {
    doc.setFontSize(8.5);
    doc.setTextColor(92, 111, 128);
    doc.text("Radiograph preview unavailable", 25, y + 36);
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(10, 24, 40);
  doc.text("Uploaded X-Ray Image", 16, y + imgBoxH - 2);

  doc.rect(110, y, imgBoxW, imgBoxH);
  if (gradcamUrl) {
    doc.addImage(gradcamUrl, "PNG", 111, y + 1, imgBoxW - 2, imgBoxH - 8, undefined, "FAST");
    doc.text("DenseNet-169 Grad-CAM Overlay", 112, y + imgBoxH - 2);
  } else {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(92, 111, 128);
    doc.text("Grad-CAM unavailable", 132, y + 36);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(10, 24, 40);
    doc.text("Grad-CAM Visualization", 112, y + imgBoxH - 2);
  }

  y += imgBoxH + 8;

  // Clinical Synthesis & Notes
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(23, 133, 130);
  doc.text("4. Clinical Synthesis & Physician Correlation", 14, y);
  y += 5;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(10, 24, 40);
  const summaryLines = doc.splitTextToSize(
    `AI Synthesis: ${study.findingsSummary || "N/A"}`,
    pageW - 28
  );
  doc.text(summaryLines, 14, y);
  y += summaryLines.length * 4.5 + 2;

  const notesLines = doc.splitTextToSize(
    `Physician Review (${study.reviewStatus || "Pending"}): ${
      study.doctorNotes || "No physician notes recorded yet."
    }`,
    pageW - 28
  );
  doc.text(notesLines, 14, y);

  // Footer Disclaimer
  const pageH = doc.internal.pageSize.getHeight();
  doc.setFillColor(245, 243, 239);
  doc.setDrawColor(191, 161, 129);
  doc.roundedRect(14, pageH - 26, pageW - 28, 18, 2, 2, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(10, 24, 40);
  doc.text("CLINICAL DECISION-SUPPORT DISCLAIMER", 18, pageH - 20);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.text(
    "AI predictions, bounding boxes, and Grad-CAM heatmaps are research/decision-support outputs only and do NOT constitute a confirmed medical diagnosis. Qualified physician review is required.",
    18,
    pageH - 15,
    { maxWidth: pageW - 36 }
  );

  doc.save(`FractureAI_Report_${study.id}.pdf`);
}
