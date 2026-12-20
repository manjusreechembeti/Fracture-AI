---
title: Fractureai Backend
emoji: 🐨
colorFrom: green
colorTo: blue
sdk: gradio
sdk_version: 6.34.0
python_version: '3.12'
app_file: app.py
pinned: false
license: mit
short_description: 'AI-powered X-ray fracture classification using DenseNet-169 '
---

# FractureAI — Dual-Model Inference Backend (Hugging Face ZeroGPU + ONNX CPU)

ZeroGPU-compatible Gradio backend for **FractureAI**, exposing real **DenseNet-169** (`Stanford MURA`) classification + **Grad-CAM** explainability (`@spaces.GPU`) alongside **YOLOv7-p6 ONNX** 9-class radiograph localization (`CPUExecutionProvider`).

## Models & Integrity Verification
- **DenseNet-169 (`densenet169_epoch5.pth`)**: Downloaded automatically from [24FE1A4439/fractureai-models](https://huggingface.co/24FE1A4439/fractureai-models) and verified against SHA-256 `579db2d447ff384be9aa4566d0fe90f0210bc5fe13fb26941cc6e6afaec51e66` before `strict=True` PyTorch loading.
- **YOLOv7-p6 ONNX (`yolov7-p6-bonefracture.onnx`)**: Downloaded automatically from the official `mdciri/YOLOv7-Bone-Fracture-Detection` release and verified against SHA-256 `bf65ea16ed4a6b7cc911e60420100aeae0eb748eb8ab8ff7e88544c7c00a9320`.
- **Supported YOLOv7 Classes (GRAZPEDWRI-DX)**: `boneanomaly`, `bonelesion`, `foreignbody`, `fracture`, `metal`, `periostealreaction`, `pronatorsign`, `softtissue`, `text`.

## Exposed Gradio API Endpoints
- `analyze`: Validates uploaded X-ray (`<= 10 MB`, `PNG/JPG/JPEG/WebP/BMP`), runs YOLOv7 ONNX on CPU and DenseNet-169 + Grad-CAM via `@spaces.GPU(duration=20)` (with automatic CPU fallback if an internal GPU quota error occurs), and returns annotated radiograph, Grad-CAM overlay, and structured JSON output.
- `analyze_cpu`: Dedicated CPU-only inference fallback without `@spaces.GPU` (lazy-loads DenseNet-169 onto CPU only when invoked) returning the exact same output schema when ZeroGPU quota is exhausted.
- `status`: Reports model readiness, CPU fallback availability, hardware source, Grad-CAM support, and upload limits.

> **Research & Decision Support Only**: AI outputs do not constitute a confirmed medical diagnosis and require qualified clinical review.
