/**
 * Verified Research Evaluation Data & Stanford MURA Benchmark Statistics
 * References:
 * - Jalal et al., Journal of Medical Artificial Intelligence, 2026 (doi: 10.21037/jmai-2026-1-0041)
 * - Rajpurkar et al., Stanford ML Group, 2017 (arXiv:1712.06957)
 */

export const MODEL_METRICS = [
  {
    id: "densenet169",
    name: "DenseNet-169",
    type: "CNN Classification",
    role: "Abnormality Triage (High Sensitivity)",
    architecture: "Densely Connected Convolutional Network (169 layers)",
    pretraining: "ImageNet-1k + Stanford MURA",
    accuracy: 76.0,
    sensitivity: 88.0,
    specificity: 64.0,
    precision: 71.0,
    f1Score: 0.786,
    aucRoc: 0.854,
    aucCi: "0.782 – 0.946",
    brierScore: 0.145,
    parameters: "14.1M",
    inferenceLatencyMs: 38.2,
    strengths: "Denser feature reuse, highest recall (minimizes missed abnormalities in triage)",
    limitations: "Lower specificity (64%), higher false alarm rate compared to localized detectors",
    confusionMatrix: {
      tp: 44,
      fp: 18,
      fn: 6,
      tn: 32,
      total: 100
    }
  },
  {
    id: "resnet50",
    name: "ResNet-50",
    type: "CNN Classification",
    role: "General Feature Extraction",
    architecture: "Residual Network (50 layers with bottleneck skip connections)",
    pretraining: "ImageNet-1k + Stanford MURA",
    accuracy: 74.2,
    sensitivity: 82.0,
    specificity: 66.4,
    precision: 71.0,
    f1Score: 0.761,
    aucRoc: 0.838,
    aucCi: "0.760 – 0.916",
    brierScore: 0.158,
    parameters: "25.6M",
    inferenceLatencyMs: 31.0,
    strengths: "Well-established gradient flow, robust baseline feature extractor",
    limitations: "Higher parameter footprint without matching DenseNet recall in medical triage",
    confusionMatrix: {
      tp: 41,
      fp: 17,
      fn: 9,
      tn: 33,
      total: 100
    }
  },
  {
    id: "efficientnet_b0",
    name: "EfficientNet-B0",
    type: "CNN Classification",
    role: "Edge & Resource-Constrained Triage",
    architecture: "Compound Scaling ConvNet (depthwise separable MBConv blocks)",
    pretraining: "ImageNet-1k + Stanford MURA",
    accuracy: 75.8,
    sensitivity: 85.0,
    specificity: 66.6,
    precision: 71.8,
    f1Score: 0.778,
    aucRoc: 0.849,
    aucCi: "0.774 – 0.924",
    brierScore: 0.151,
    parameters: "5.3M",
    inferenceLatencyMs: 22.4,
    strengths: "Lowest compute latency (22ms), small memory footprint, suitable for mobile/edge clinics",
    limitations: "Slightly lower feature capacity on complex overlapping bone structures",
    confusionMatrix: {
      tp: 42,
      fp: 17,
      fn: 8,
      tn: 33,
      total: 100
    }
  },
  {
    id: "yolov7_onnx",
    name: "YOLOv7 ONNX",
    type: "Object Detection / Localization",
    role: "Confirmatory Support (High Specificity)",
    architecture: "Extended Efficient Layer Aggregation Network (E-ELAN)",
    pretraining: "GRAZPEDWRI-DX (Pediatric Wrist Fractures)",
    accuracy: 82.0,
    sensitivity: 72.0,
    specificity: 92.0,
    precision: 90.0,
    f1Score: 0.800,
    aucRoc: 0.894,
    aucCi: "0.738 – 0.961",
    brierScore: 0.146,
    parameters: "37.2M",
    inferenceLatencyMs: 44.8,
    strengths: "Explicit bounding-box fracture localization, 92% specificity rules in fractures",
    limitations: "Lower recall (72%), may miss subtle non-displaced fissures without triage assist",
    confusionMatrix: {
      tp: 36,
      fp: 4,
      fn: 14,
      tn: 46,
      total: 100
    }
  }
];

export const MURA_DATASET_STATS = {
  totalRadiographs: 40005,
  totalStudies: 14863,
  trainSplit: {
    images: 36808,
    studies: 13457,
    normalStudies: 8280,
    abnormalStudies: 5177
  },
  validSplit: {
    images: 3197,
    studies: 1199,
    normalStudies: 661,
    abnormalStudies: 538
  },
  categories: [
    { name: "Wrist (XR_WRIST)", normalStudies: 2134, abnormalStudies: 1222, totalImages: 9752 },
    { name: "Elbow (XR_ELBOW)", normalStudies: 1094, abnormalStudies: 660, totalImages: 4931 },
    { name: "Shoulder (XR_SHOULDER)", normalStudies: 1364, abnormalStudies: 1457, totalImages: 8379 },
    { name: "Forearm (XR_FOREARM)", normalStudies: 590, abnormalStudies: 287, totalImages: 2012 },
    { name: "Hand (XR_HAND)", normalStudies: 1497, abnormalStudies: 504, totalImages: 5543 },
    { name: "Humerus (XR_HUMERUS)", normalStudies: 321, abnormalStudies: 271, totalImages: 1272 },
    { name: "Finger (XR_FINGER)", normalStudies: 1280, abnormalStudies: 776, totalImages: 5116 },
  ]
};

export const CLINICAL_WORKFLOW_STEPS = [
  {
    step: 1,
    title: "Radiograph Ingestion",
    desc: "Acquisition of standard DICOM/PNG upper-extremity projections (AP, lateral, oblique) without patient identifiers.",
    icon: "UploadCloud"
  },
  {
    step: 2,
    title: "Standardized Preprocessing",
    desc: "Bilinear resizing to 224×224 (DenseNet/ResNet) and letterbox 640×640 (YOLOv7), normalized with ImageNet μ=[0.485, 0.456, 0.406], σ=[0.229, 0.224, 0.225].",
    icon: "Cpu"
  },
  {
    step: 3,
    title: "Dual Inference Pipeline",
    desc: "DenseNet-169 evaluates binary study-level abnormality (triage filter), while YOLOv7 ONNX predicts bounding boxes above τ=0.20 threshold.",
    icon: "Layers"
  },
  {
    step: 4,
    title: "Consensus Synthesis",
    desc: "Cross-checks screening sensitivity against confirmatory specificity to produce clinical urgency stratification (High, Moderate, Evaluate, Low).",
    icon: "ShieldAlert"
  }
];

export const MURA_PRESETS = [
  {
    id: "wrist_fx",
    title: "Pediatric Wrist Fracture",
    subtitle: "Distal radius cortical disruption",
    category: "Wrist",
    actualCondition: "Fracture Positive",
    simulatedDetections: [
      { bbox: [175, 205, 290, 260], confidence: 0.874, label: "fracture" }
    ],
    densenetProb: 0.924,
    isAbnormal: true
  },
  {
    id: "wrist_normal",
    title: "Normal Wrist (MURA)",
    subtitle: "Intact cortical margins, no joint effusion",
    category: "Wrist",
    actualCondition: "Normal Study",
    simulatedDetections: [],
    densenetProb: 0.112,
    isAbnormal: false
  },
  {
    id: "elbow_fx",
    title: "Elbow Abnormality",
    subtitle: "Supracondylar fracture & soft tissue displacement",
    category: "Elbow",
    actualCondition: "Abnormal Study",
    simulatedDetections: [
      { bbox: [210, 190, 310, 245], confidence: 0.789, label: "fracture" }
    ],
    densenetProb: 0.885,
    isAbnormal: true
  },
  {
    id: "hand_normal",
    title: "Normal Hand Radiograph",
    subtitle: "Aligned phalanges and metacarpal joints",
    category: "Hand",
    actualCondition: "Normal Study",
    simulatedDetections: [],
    densenetProb: 0.089,
    isAbnormal: false
  }
];
