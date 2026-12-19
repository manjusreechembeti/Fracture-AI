"""
Production Inference Engine for FractureAI.
Runs DenseNet-169 (PyTorch + Grad-CAM) and YOLOv7 ONNX (ONNX Runtime)
directly on server CPU/GPU with single-time thread-safe initialization.
Never fabricates mock, random, or filename-based predictions.
"""

import base64
import hashlib
import io
import os
import threading
import time
from pathlib import Path
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np
import requests
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image
from torchvision import models, transforms

from config import Config

YOLOV7_CLASS_NAMES: Dict[int, str] = {
    0: "boneanomaly",
    1: "bonelesion",
    2: "foreignbody",
    3: "fracture",
    4: "metal",
    5: "periostealreaction",
    6: "pronatorsign",
    7: "softtissue",
    8: "text",
}

NON_PATHOLOGICAL_CLASSES = {"text", "metal"}

_densenet_lock = threading.Lock()
_yolo_lock = threading.Lock()

_densenet_model = None
_densenet_loaded = False
_densenet_error = ""

_yolo_session = None
_yolo_loaded = False
_yolo_error = ""

_device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
if not torch.cuda.is_available():
    try:
        cpu_count = os.cpu_count() or 2
        torch.set_num_threads(min(4, max(1, cpu_count)))
    except Exception:
        pass

densenet_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])


def _jet_colormap_rgb(cam_01: np.ndarray) -> np.ndarray:
    """Map normalized [0, 1] 2D activation array to an RGB jet heatmap."""
    r = np.clip(1.5 - np.abs(4.0 * cam_01 - 3.0), 0.0, 1.0)
    g = np.clip(1.5 - np.abs(4.0 * cam_01 - 2.0), 0.0, 1.0)
    b = np.clip(1.5 - np.abs(4.0 * cam_01 - 1.0), 0.0, 1.0)
    rgb = np.stack([r, g, b], axis=-1)
    return (rgb * 255.0).astype(np.uint8)


def _encode_png_data_uri(pil_img: Image.Image) -> str:
    buf = io.BytesIO()
    pil_img.save(buf, format="PNG")
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return f"data:image/png;base64,{b64}"


def _file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1048576), b""):
            h.update(chunk)
    return h.hexdigest()


def _download_model_if_missing(
    dest_path: str,
    url: str,
    label: str,
    expected_sha256: str = "",
) -> Tuple[bool, str]:
    """Download a verified model weight file when missing in stateless deployments."""
    target = Path(dest_path)
    if target.exists() and target.stat().st_size > 1024 * 1024:
        return True, ""

    if not url or not url.startswith(("http://", "https://")):
        return False, f"{label} weight file not found at {dest_path}."

    target.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = target.with_suffix(target.suffix + ".downloading")

    try:
        print(f"[Model Bootstrap] Downloading {label} from configured URL...")
        headers = {}
        hf_token = os.environ.get("HF_TOKEN", "").strip()
        if hf_token and "huggingface.co" in url.lower():
            headers["Authorization"] = f"Bearer {hf_token}"

        with requests.get(
            url,
            headers=headers,
            stream=True,
            timeout=180,
            allow_redirects=True,
        ) as resp:
            resp.raise_for_status()
            ctype = (resp.headers.get("Content-Type") or "").lower()
            if "text/html" in ctype:
                return False, f"{label} URL returned an HTML page instead of a binary model file."

            with open(tmp_path, "wb") as f:
                for chunk in resp.iter_content(chunk_size=1024 * 1024):
                    if chunk:
                        f.write(chunk)

        size_bytes = tmp_path.stat().st_size
        if size_bytes < 1024 * 1024:
            tmp_path.unlink(missing_ok=True)
            return False, f"Downloaded {label} file is unexpectedly small ({size_bytes} bytes)."

        actual_sha256 = _file_sha256(tmp_path)
        expected_clean = (expected_sha256 or "").strip().lower()
        if expected_clean and actual_sha256 != expected_clean:
            tmp_path.unlink(missing_ok=True)
            return False, (
                f"{label} SHA-256 verification failed "
                f"(expected {expected_clean}, got {actual_sha256})."
            )

        os.replace(tmp_path, target)
        print(
            f"[Model Bootstrap] Saved {label} ({round(size_bytes / (1024 * 1024), 2)} MB, "
            f"sha256={actual_sha256[:12]}...)"
        )
        return True, ""
    except Exception as exc:
        tmp_path.unlink(missing_ok=True)
        return False, f"Failed to download {label}: {exc}"


def generate_densenet_gradcam(
    model: nn.Module,
    input_tensor: torch.Tensor,
    orig_rgb: Image.Image,
    target_class_idx: int,
) -> Dict[str, Any]:
    """
    Compute Grad-CAM using DenseNet-169 final convolutional features (features.norm5)
    and class logit gradients.
    """
    try:
        model.eval()
        tensor = input_tensor.clone().detach().requires_grad_(True)

        with torch.enable_grad():
            features = model.features(tensor)
            relu_features = F.relu(features, inplace=False)
            pooled = F.adaptive_avg_pool2d(relu_features, (1, 1))
            flat = torch.flatten(pooled, 1)
            logits = model.classifier(flat)
            target_score = logits[0, target_class_idx]
            grads = torch.autograd.grad(target_score, features, retain_graph=False)[0]

        weights = grads.mean(dim=(2, 3), keepdim=True)
        cam = torch.relu((weights * features).sum(dim=1, keepdim=True))
        cam_upsampled = F.interpolate(
            cam,
            size=(orig_rgb.height, orig_rgb.width),
            mode="bilinear",
            align_corners=False,
        )
        cam_np = cam_upsampled.squeeze().detach().cpu().numpy()
        cam_min, cam_max = float(cam_np.min()), float(cam_np.max())
        if cam_max - cam_min > 1e-8:
            cam_norm = (cam_np - cam_min) / (cam_max - cam_min)
        else:
            cam_norm = np.zeros_like(cam_np, dtype=np.float32)

        heatmap_rgb = _jet_colormap_rgb(cam_norm)
        heatmap_pil = Image.fromarray(heatmap_rgb, mode="RGB")

        orig_arr = np.asarray(orig_rgb, dtype=np.float32)
        heat_arr = heatmap_rgb.astype(np.float32)
        alpha = np.expand_dims(0.18 + 0.52 * cam_norm, axis=-1)
        blended = np.clip((1.0 - alpha) * orig_arr + alpha * heat_arr, 0, 255).astype(np.uint8)
        overlay_pil = Image.fromarray(blended, mode="RGB")

        return {
            "available": True,
            "method": "Grad-CAM",
            "target_layer": "features.norm5",
            "target_class": "ABNORMAL" if target_class_idx == 1 else "NORMAL",
            "heatmap_base64": _encode_png_data_uri(heatmap_pil),
            "overlay_base64": _encode_png_data_uri(overlay_pil),
            "explanation": "This visualization highlights image regions that influenced the model's prediction.",
        }
    except Exception as exc:
        return {
            "available": False,
            "error": f"Grad-CAM generation failed: {exc}",
        }


def letterbox(im: np.ndarray, new_shape=(640, 640), color=(114, 114, 114)):
    """Resize and pad image while meeting stride constraints."""
    shape = im.shape[:2]
    if isinstance(new_shape, int):
        new_shape = (new_shape, new_shape)

    r = min(new_shape[0] / shape[0], new_shape[1] / shape[1])
    ratio = r, r
    new_unpad = int(round(shape[1] * r)), int(round(shape[0] * r))
    dw, dh = new_shape[1] - new_unpad[0], new_shape[0] - new_unpad[1]
    dw /= 2
    dh /= 2

    if shape[::-1] != new_unpad:
        im = cv2.resize(im, new_unpad, interpolation=cv2.INTER_LINEAR)
    top, bottom = int(round(dh - 0.1)), int(round(dh + 0.1))
    left, right = int(round(dw - 0.1)), int(round(dw + 0.1))
    im = cv2.copyMakeBorder(im, top, bottom, left, right, cv2.BORDER_CONSTANT, value=color)
    return im, ratio, (dw, dh)


class InferenceEngine:
    """Thread-safe server-side AI inference manager (DenseNet-169 + YOLOv7 ONNX)."""

    @staticmethod
    def _onnxruntime_available() -> bool:
        try:
            import onnxruntime  # noqa: F401
            return True
        except ImportError:
            return False

    @staticmethod
    def _hardware_label() -> str:
        return "CUDA GPU" if torch.cuda.is_available() else "Server CPU"

    @staticmethod
    def init_densenet() -> bool:
        """Load DenseNet-169 checkpoint once into memory."""
        global _densenet_model, _densenet_loaded, _densenet_error

        if _densenet_loaded and _densenet_model is not None:
            return True

        with _densenet_lock:
            if _densenet_loaded and _densenet_model is not None:
                return True

            if not os.path.exists(Config.DENSENET_PATH) and Config.AUTO_DOWNLOAD_MODELS:
                ok, dl_err = _download_model_if_missing(
                    Config.DENSENET_PATH,
                    Config.DENSENET_MODEL_URL,
                    "DenseNet-169 checkpoint",
                    expected_sha256=Config.DENSENET_SHA256,
                )
                if not ok:
                    _densenet_error = dl_err
                    return False

            if not os.path.exists(Config.DENSENET_PATH):
                _densenet_error = (
                    "DenseNet-169 checkpoint (densenet169_epoch5.pth) is not present in backend/models/."
                )
                return False

            try:
                model = models.densenet169(weights=None)
                model.classifier = nn.Linear(model.classifier.in_features, 2)
                checkpoint = torch.load(Config.DENSENET_PATH, map_location=_device)
                if isinstance(checkpoint, dict):
                    state_dict = (
                        checkpoint.get("model_state_dict")
                        or checkpoint.get("state_dict")
                        or checkpoint.get("model")
                        or checkpoint
                    )
                else:
                    state_dict = checkpoint
                clean_dict = {k.replace("module.", ""): v for k, v in state_dict.items()}
                model.load_state_dict(clean_dict, strict=True)
                model.to(_device)
                model.eval()

                _densenet_model = model
                _densenet_loaded = True
                _densenet_error = ""
                print(f"[DenseNet-169] Loaded checkpoint from {Config.DENSENET_PATH} on {_device}")
                return True
            except Exception as exc:
                _densenet_model = None
                _densenet_loaded = False
                _densenet_error = f"Failed to initialize DenseNet-169 checkpoint: {exc}"
                print(f"[DenseNet-169 Error]: {exc}")
                return False

    @staticmethod
    def init_yolov7() -> bool:
        """Load YOLOv7 ONNX session once into memory."""
        global _yolo_session, _yolo_loaded, _yolo_error

        if _yolo_loaded and _yolo_session is not None:
            return True

        with _yolo_lock:
            if _yolo_loaded and _yolo_session is not None:
                return True

            if not InferenceEngine._onnxruntime_available():
                _yolo_error = "onnxruntime package is not installed on the server."
                return False

            if not os.path.exists(Config.YOLOV7_ONNX_PATH) and Config.AUTO_DOWNLOAD_MODELS:
                ok, dl_err = _download_model_if_missing(
                    Config.YOLOV7_ONNX_PATH,
                    Config.YOLOV7_MODEL_URL,
                    "YOLOv7 ONNX model",
                )
                if not ok:
                    _yolo_error = dl_err
                    return False

            if not os.path.exists(Config.YOLOV7_ONNX_PATH):
                _yolo_error = (
                    "YOLOv7 ONNX model (yolov7-p6-bonefracture.onnx) is not present in backend/models/."
                )
                return False

            try:
                import onnxruntime as ort

                sess_opts = ort.SessionOptions()
                sess_opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
                if not torch.cuda.is_available():
                    cpu_count = os.cpu_count() or 2
                    sess_opts.intra_op_num_threads = min(4, max(1, cpu_count))
                    sess_opts.inter_op_num_threads = 1

                available_providers = ort.get_available_providers()
                providers = (
                    ["CUDAExecutionProvider", "CPUExecutionProvider"]
                    if torch.cuda.is_available() and "CUDAExecutionProvider" in available_providers
                    else ["CPUExecutionProvider"]
                )

                _yolo_session = ort.InferenceSession(
                    Config.YOLOV7_ONNX_PATH,
                    sess_options=sess_opts,
                    providers=providers,
                )
                _yolo_loaded = True
                _yolo_error = ""
                print(
                    f"[YOLOv7 ONNX] Loaded {Config.YOLOV7_ONNX_PATH} "
                    f"with providers={_yolo_session.get_providers()}"
                )
                return True
            except Exception as exc:
                _yolo_session = None
                _yolo_loaded = False
                _yolo_error = f"Failed to initialize YOLOv7 ONNX Runtime session: {exc}"
                print(f"[YOLOv7 ONNX Error]: {exc}")
                return False

    @staticmethod
    def init_models() -> Dict[str, bool]:
        """Preload both models on server startup."""
        d_ok = InferenceEngine.init_densenet()
        y_ok = InferenceEngine.init_yolov7()
        return {"densenet_loaded": d_ok, "yolov7_loaded": y_ok}

    @staticmethod
    def get_status() -> Dict[str, Any]:
        """Inspect actual runtime model initialization and disk file readiness."""
        densenet_exists = os.path.exists(Config.DENSENET_PATH)
        yolo_exists = os.path.exists(Config.YOLOV7_ONNX_PATH)
        ort_ok = InferenceEngine._onnxruntime_available()

        return {
            "mode": "direct",
            "device": str(_device),
            "inference_source": InferenceEngine._hardware_label(),
            "onnxruntime_installed": ort_ok,
            "supported_classes": list(YOLOV7_CLASS_NAMES.values()),
            "densenet": {
                "path": "models/densenet169_epoch5.pth",
                "file_exists": densenet_exists,
                "loaded": _densenet_loaded,
                "error": _densenet_error or None,
                "gradcam_supported": _densenet_loaded,
                "size_mb": round(os.path.getsize(Config.DENSENET_PATH) / (1024 * 1024), 2)
                if densenet_exists
                else 0,
            },
            "yolov7_onnx": {
                "path": "models/yolov7-p6-bonefracture.onnx",
                "file_exists": yolo_exists,
                "loaded": _yolo_loaded,
                "onnxruntime_installed": ort_ok,
                "error": _yolo_error or None,
                "size_mb": round(os.path.getsize(Config.YOLOV7_ONNX_PATH) / (1024 * 1024), 2)
                if yolo_exists
                else 0,
            },
            "any_model_ready": bool(_densenet_loaded or _yolo_loaded),
            "all_models_ready": bool(_densenet_loaded and _yolo_loaded),
        }

    @staticmethod
    def _parse_yolo_rows(preds: np.ndarray) -> List[Tuple[float, float, float, float, float, int]]:
        """
        Normalize YOLOv7 ONNX predictions across supported export shapes:
        - (N, 14) or (N, 6): [x1, y1, x2, y2, score, class_id, ...]
        - (1, N, >=6): same row format inside batch axis
        - (N, 7) with leading batch_id: [batch_id, x1, y1, x2, y2, class_id, score]
        """
        arr = np.asarray(preds)
        if arr.size == 0:
            return []

        if arr.ndim == 3 and arr.shape[0] == 1:
            arr = arr[0]
        elif arr.ndim != 2:
            return []

        rows: List[Tuple[float, float, float, float, float, int]] = []
        ncols = arr.shape[1]
        if ncols < 6:
            return []

        for row in arr:
            if ncols == 7 and float(row[0]) in (0.0, 1.0) and float(row[5]).is_integer():
                x1, y1, x2, y2 = float(row[1]), float(row[2]), float(row[3]), float(row[4])
                cls_id = int(row[5])
                conf = float(row[6])
            else:
                x1, y1, x2, y2 = float(row[0]), float(row[1]), float(row[2]), float(row[3])
                conf = float(row[4])
                cls_id = int(round(float(row[5])))
            rows.append((x1, y1, x2, y2, conf, cls_id))
        return rows

    @staticmethod
    def predict(pil_img: Image.Image, filename: str, threshold: float = 0.20) -> Tuple[bool, Dict[str, Any]]:
        """Run actual DenseNet-169 + Grad-CAM and YOLOv7 ONNX inference without fake fallbacks."""
        densenet_ready = InferenceEngine.init_densenet()
        yolo_ready = InferenceEngine.init_yolov7()

        if not densenet_ready and not yolo_ready:
            return False, {
                "error": "AI Inference Service Unavailable",
                "message": (
                    "Neither DenseNet-169 nor YOLOv7 ONNX is currently initialized on the server. "
                    + " ".join(filter(None, [_densenet_error, _yolo_error]))
                ).strip(),
                "mode": "direct",
                "inference_source": InferenceEngine._hardware_label(),
            }

        start_total = time.time()
        rgb_img = pil_img.convert("RGB")
        orig_w, orig_h = pil_img.size
        source_label = InferenceEngine._hardware_label()

        # 1. DenseNet-169 + Grad-CAM
        if densenet_ready and _densenet_model is not None:
            t_start = time.time()
            tensor = densenet_transform(rgb_img).unsqueeze(0).to(_device)
            with torch.no_grad():
                logits = _densenet_model(tensor)
                probs = torch.softmax(logits, dim=1).cpu().numpy()[0]

            prob_normal = float(probs[0])
            prob_abnormal = float(probs[1])
            is_abnormal = bool(prob_abnormal >= 0.5)
            target_idx = 1 if is_abnormal else 0

            gradcam_res = generate_densenet_gradcam(_densenet_model, tensor, rgb_img, target_idx)

            densenet_res = {
                "available": True,
                "model_name": "DenseNet-169 (Stanford MURA)",
                "prediction": "ABNORMAL" if is_abnormal else "NORMAL",
                "is_abnormal": is_abnormal,
                "abnormality_probability": round(prob_abnormal, 4),
                "normal_probability": round(prob_normal, 4),
                "confidence": round(max(prob_normal, prob_abnormal) * 100, 2),
                "clinical_role": "Abnormality Triage (MURA Trained)",
                "latency_ms": round((time.time() - t_start) * 1000, 2),
            }
        else:
            densenet_res = {
                "available": False,
                "model_name": "DenseNet-169 (Stanford MURA)",
                "error": _densenet_error or "DenseNet-169 checkpoint is unavailable.",
            }
            gradcam_res = {
                "available": False,
                "error": "Grad-CAM unavailable because DenseNet-169 checkpoint is not loaded.",
            }

        # 2. YOLOv7 ONNX Fracture & Pathology Localization (9 classes)
        if yolo_ready and _yolo_session is not None:
            t_start = time.time()
            np_img = np.array(rgb_img)
            img, ratio, (dw, dh) = letterbox(np_img, new_shape=(640, 640))
            img = img.transpose((2, 0, 1))
            img = np.ascontiguousarray(img).astype(np.float32) / 255.0
            img = np.expand_dims(img, axis=0)

            input_name = _yolo_session.get_inputs()[0].name
            outputs = _yolo_session.run(None, {input_name: img})
            parsed_rows = InferenceEngine._parse_yolo_rows(outputs[0])

            detections: List[Dict[str, Any]] = []
            for x1, y1, x2, y2, conf, cls_id in parsed_rows:
                if conf < threshold:
                    continue

                sx1 = max(0.0, min(float(orig_w), (x1 - dw) / ratio[0]))
                sy1 = max(0.0, min(float(orig_h), (y1 - dh) / ratio[1]))
                sx2 = max(0.0, min(float(orig_w), (x2 - dw) / ratio[0]))
                sy2 = max(0.0, min(float(orig_h), (y2 - dh) / ratio[1]))

                if sx2 <= sx1 or sy2 <= sy1:
                    continue

                label = YOLOV7_CLASS_NAMES.get(cls_id, f"class_{cls_id}")
                detections.append({
                    "bbox": [round(sx1, 1), round(sy1, 1), round(sx2, 1), round(sy2, 1)],
                    "confidence": round(conf, 4),
                    "class_id": cls_id,
                    "label": label,
                })

            detections.sort(key=lambda d: d["confidence"], reverse=True)
            fracture_boxes = [d for d in detections if d["label"] == "fracture"]
            clinical_boxes = [d for d in detections if d["label"] not in NON_PATHOLOGICAL_CLASSES]

            has_fracture = len(fracture_boxes) > 0
            has_clinical_finding = len(clinical_boxes) > 0
            max_conf = max((d["confidence"] for d in detections), default=0.0)
            detected_classes = sorted({d["label"] for d in detections})

            if has_fracture:
                yolo_prediction = "FRACTURE DETECTED"
            elif has_clinical_finding:
                yolo_prediction = "CLINICAL FINDING DETECTED"
            else:
                yolo_prediction = "NO FRACTURE DETECTED"

            yolo_res = {
                "available": True,
                "model_name": "YOLOv7-p6 ONNX (GRAZPEDWRI-DX)",
                "prediction": yolo_prediction,
                "fracture_detected": has_fracture,
                "clinical_findings_detected": has_clinical_finding,
                "detections_count": len(detections),
                "fracture_count": len(fracture_boxes),
                "detected_classes": detected_classes,
                "detections": detections,
                "max_confidence": round(max_conf * 100, 2),
                "confidence_threshold": threshold,
                "supported_classes": list(YOLOV7_CLASS_NAMES.values()),
                "clinical_role": "Multi-Class Radiograph Localization (9 GRAZPEDWRI-DX Classes)",
                "latency_ms": round((time.time() - t_start) * 1000, 2),
            }
        else:
            yolo_res = {
                "available": False,
                "model_name": "YOLOv7-p6 ONNX (GRAZPEDWRI-DX)",
                "error": _yolo_error or "YOLOv7 ONNX model is unavailable.",
            }

        # 3. Clinical Synthesis based strictly on loaded model outputs
        t_flag = bool(densenet_res.get("available") and densenet_res.get("is_abnormal", False))
        c_flag = bool(
            yolo_res.get("available")
            and (yolo_res.get("fracture_detected", False) or yolo_res.get("clinical_findings_detected", False))
        )

        if densenet_res.get("available") and yolo_res.get("available"):
            if yolo_res.get("fracture_detected") and t_flag:
                rec = "HIGH CERTAINTY ABNORMALITY & LOCALIZED FRACTURE: Flagged by both DenseNet-169 and YOLOv7."
                urg = "HIGH"
            elif yolo_res.get("fracture_detected"):
                rec = "LOCALIZED FRACTURE DETECTED: Candidate fracture bounding box reported by YOLOv7."
                urg = "MODERATE"
            elif c_flag and t_flag:
                classes_str = ", ".join(
                    c for c in yolo_res.get("detected_classes", []) if c not in NON_PATHOLOGICAL_CLASSES
                )
                rec = f"ABNORMALITY & LOCALIZED FINDING ({classes_str}): Flagged by DenseNet-169 and YOLOv7."
                urg = "HIGH"
            elif c_flag:
                classes_str = ", ".join(
                    c for c in yolo_res.get("detected_classes", []) if c not in NON_PATHOLOGICAL_CLASSES
                )
                rec = f"LOCALIZED RADIOGRAPHIC FINDING ({classes_str}): Reported by YOLOv7."
                urg = "MODERATE"
            elif t_flag:
                rec = "TRIAGE SUSPICION: Abnormality flagged by DenseNet-169; no YOLOv7 clinical finding above threshold."
                urg = "EVALUATE"
            else:
                rec = "CONCORDANT NORMAL: No fracture or pathological finding detected by loaded models."
                urg = "LOW"
        elif densenet_res.get("available"):
            rec = (
                "DenseNet-169 flagged abnormality (YOLOv7 localizer unavailable)."
                if t_flag
                else "DenseNet-169 screening normal (YOLOv7 localizer unavailable)."
            )
            urg = "EVALUATE" if t_flag else "LOW"
        else:
            if yolo_res.get("fracture_detected"):
                rec = "YOLOv7 detected candidate fracture localization (DenseNet-169 classifier unavailable)."
                urg = "MODERATE"
            elif c_flag:
                classes_str = ", ".join(
                    c for c in yolo_res.get("detected_classes", []) if c not in NON_PATHOLOGICAL_CLASSES
                )
                rec = f"YOLOv7 detected {classes_str} (DenseNet-169 classifier unavailable)."
                urg = "EVALUATE"
            else:
                rec = "YOLOv7 localization found no fracture above threshold (DenseNet-169 classifier unavailable)."
                urg = "LOW"

        return True, {
            "status": "success",
            "inference_provider": f"FractureAI Server ({source_label})",
            "inference_source": source_label,
            "image_meta": {
                "filename": filename,
                "width": orig_w,
                "height": orig_h,
                "format": pil_img.format or "PNG",
            },
            "densenet_169": densenet_res,
            "yolov7": yolo_res,
            "gradcam": gradcam_res,
            "clinical_synthesis": {
                "recommendation": rec,
                "urgency": urg,
                "triage_flag": t_flag,
                "confirmatory_flag": c_flag,
            },
            "total_latency_ms": round((time.time() - start_total) * 1000, 2),
        }


LocalInferenceEngine = InferenceEngine
