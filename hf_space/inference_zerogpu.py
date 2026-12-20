"""
Hugging Face ZeroGPU Inference Module for FractureAI.

Follows official ZeroGPU lifecycle:
- Both public model weights are downloaded and SHA-256 verified at module startup.
- DenseNet-169 is loaded with strict=True and placed onto CUDA at root module level
  (via ZeroGPU PyTorch CUDA emulation; gracefully falls back to CPU locally).
- YOLOv7 ONNX runs independently on CPUExecutionProvider outside @spaces.GPU.
- Preserves exact DenseNet-169 preprocessing, Grad-CAM (features.norm5),
  9-class GRAZPEDWRI-DX YOLOv7 parsing, and clinical synthesis without mock outputs.
"""

import base64
import gc
import hashlib
import io
import os
import re
import threading
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Any, Dict, List, Tuple

import cv2
import numpy as np
import requests
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image, ImageDraw
from torchvision import models, transforms

BASE_DIR = Path(__file__).resolve().parent
MODEL_CACHE_DIR = Path(os.environ.get("MODEL_CACHE_DIR", str(BASE_DIR / "models")))

DENSENET_PATH = Path(
    os.environ.get("DENSENET_PATH", str(MODEL_CACHE_DIR / "densenet169_epoch5.pth"))
)
YOLOV7_ONNX_PATH = Path(
    os.environ.get("YOLOV7_ONNX_PATH", str(MODEL_CACHE_DIR / "yolov7-p6-bonefracture.onnx"))
)

DENSENET_MODEL_URL = os.environ.get(
    "DENSENET_MODEL_URL",
    "https://huggingface.co/24FE1A4439/fractureai-models/resolve/main/densenet169_epoch5.pth",
).strip()
DENSENET_SHA256 = os.environ.get(
    "DENSENET_SHA256",
    "579db2d447ff384be9aa4566d0fe90f0210bc5fe13fb26941cc6e6afaec51e66",
).strip().lower()

YOLOV7_MODEL_URL = os.environ.get(
    "YOLOV7_MODEL_URL",
    "https://github.com/mdciri/YOLOv7-Bone-Fracture-Detection/releases/download/trained-models/yolov7-p6-bonefracture.onnx",
).strip()
YOLOV7_SHA256 = os.environ.get(
    "YOLOV7_SHA256",
    "bf65ea16ed4a6b7cc911e60420100aeae0eb748eb8ab8ff7e88544c7c00a9320",
).strip().lower()

MAX_UPLOAD_MB = int(os.environ.get("MAX_CONTENT_LENGTH_MB", 10))
MAX_UPLOAD_BYTES = MAX_UPLOAD_MB * 1024 * 1024
ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "bmp"}
DEFAULT_CONF_THRESHOLD = 0.20

# Model download retry & recovery settings
DOWNLOAD_MAX_ATTEMPTS = int(os.environ.get("MODEL_DOWNLOAD_MAX_ATTEMPTS", 3))
DOWNLOAD_CONNECT_TIMEOUT_S = float(os.environ.get("MODEL_DOWNLOAD_CONNECT_TIMEOUT_S", 15.0))
DOWNLOAD_READ_TIMEOUT_S = float(os.environ.get("MODEL_DOWNLOAD_READ_TIMEOUT_S", 120.0))
DOWNLOAD_BACKOFF_BASE_S = float(os.environ.get("MODEL_DOWNLOAD_BACKOFF_BASE_S", 1.5))
RECOVERY_COOLDOWN_S = float(os.environ.get("MODEL_RECOVERY_COOLDOWN_S", 30.0))

# CPU resource protection settings
CPU_MAX_CONCURRENT = max(1, int(os.environ.get("CPU_MAX_CONCURRENT", 1)))
CPU_QUEUE_TIMEOUT_S = float(os.environ.get("CPU_QUEUE_TIMEOUT_S", 25.0))
CPU_TORCH_THREADS = max(1, min(2, os.cpu_count() or 2))

TRANSIENT_HTTP_STATUSES = {408, 429, 500, 502, 503, 504}


class CpuBusyTimeoutError(RuntimeError):
    """Raised when CPU inference semaphore wait times out."""


def _sanitize_status_error(msg: str) -> str:
    text = str(msg or "").strip()
    text = re.sub(r"hf_[A-Za-z0-9]{10,}", "[REDACTED]", text)
    text = re.sub(r"(?:/tmp/[^\s\"']+|[A-Za-z]:\\[^\s\"']+)", "[path]", text)
    return text[:260]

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

# Root module-level PyTorch device (ZeroGPU enables CUDA emulation here at startup)
_densenet_device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

_init_lock = threading.RLock()
_cpu_init_lock = threading.Lock()
_cpu_inference_semaphore = threading.BoundedSemaphore(CPU_MAX_CONCURRENT)
_init_in_progress = False
_last_recovery_attempt_ts = 0.0
_densenet_model = None
_densenet_loaded = False
_densenet_error = ""

_densenet_cpu_model = None
_densenet_cpu_loaded = False
_densenet_cpu_error = ""

_yolo_session = None
_yolo_loaded = False
_yolo_error = ""

densenet_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])


def _configure_cpu_threads() -> None:
    """Cap PyTorch CPU threads conservatively to avoid container thread thrashing."""
    try:
        torch.set_num_threads(CPU_TORCH_THREADS)
    except Exception:
        pass


@contextmanager
def cpu_inference_slot(timeout_seconds: float = CPU_QUEUE_TIMEOUT_S):
    """Acquire bounded CPU inference slot and always release on completion or error."""
    acquired = _cpu_inference_semaphore.acquire(timeout=timeout_seconds)
    if not acquired:
        raise CpuBusyTimeoutError(
            "Server CPU inference queue is currently busy processing another radiograph. Please wait a few seconds and try again."
        )
    try:
        yield
    finally:
        _cpu_inference_semaphore.release()


def _file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for chunk in iter(lambda: f.read(1048576), b""):
            h.update(chunk)
    return h.hexdigest()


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


def decode_png_data_uri(data_uri: str) -> Image.Image:
    """Decode a PNG data URI back to an RGB PIL Image for Gradio UI display."""
    raw = base64.b64decode(data_uri.split(",", 1)[1])
    return Image.open(io.BytesIO(raw)).convert("RGB")


def download_and_verify_model(
    dest_path: Path,
    url: str,
    expected_sha256: str,
    label: str,
) -> Tuple[bool, str]:
    """
    Ensure model exists locally and matches expected SHA-256 checksum.
    Retries transient network/HTTP errors up to DOWNLOAD_MAX_ATTEMPTS with exponential backoff.
    Never overwrites a valid existing checkpoint with an incomplete download.
    """
    expected_clean = (expected_sha256 or "").strip().lower()

    if dest_path.exists() and dest_path.stat().st_size > 1024 * 1024:
        if not expected_clean:
            return True, ""
        existing_sha = _file_sha256(dest_path)
        if existing_sha == expected_clean:
            return True, ""
        print(
            f"[Model Bootstrap] Cached {label} SHA-256 mismatch "
            f"({existing_sha[:12]} != {expected_clean[:12]}); re-downloading..."
        )

    if not url or not url.startswith(("http://", "https://")):
        return False, f"{label} URL is invalid or missing."

    dest_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = dest_path.with_suffix(dest_path.suffix + ".downloading")
    headers = {}
    hf_token = os.environ.get("HF_TOKEN", "").strip()
    if hf_token and "huggingface.co" in url.lower():
        headers["Authorization"] = f"Bearer {hf_token}"

    last_error = f"Failed to download {label}."
    max_attempts = max(1, DOWNLOAD_MAX_ATTEMPTS)

    for attempt in range(1, max_attempts + 1):
        try:
            tmp_path.unlink(missing_ok=True)
            print(f"[Model Bootstrap] Downloading {label} (attempt {attempt}/{max_attempts})...")
            with requests.get(
                url,
                headers=headers,
                stream=True,
                timeout=(DOWNLOAD_CONNECT_TIMEOUT_S, DOWNLOAD_READ_TIMEOUT_S),
                allow_redirects=True,
            ) as resp:
                if resp.status_code in TRANSIENT_HTTP_STATUSES:
                    raise requests.exceptions.HTTPError(
                        f"Transient HTTP {resp.status_code} while downloading {label}",
                        response=resp,
                    )
                resp.raise_for_status()

                ctype = (resp.headers.get("Content-Type") or "").lower()
                if "text/html" in ctype:
                    return False, f"{label} URL returned an HTML page instead of a binary model file."

                with open(tmp_path, "wb") as f:
                    for chunk in resp.iter_content(chunk_size=1048576):
                        if chunk:
                            f.write(chunk)

            size_bytes = tmp_path.stat().st_size if tmp_path.exists() else 0
            if size_bytes < 1024 * 1024:
                tmp_path.unlink(missing_ok=True)
                last_error = f"Downloaded {label} file is unexpectedly small ({size_bytes} bytes)."
                # Small payload may be a truncated transient response; retry if attempts remain
                if attempt < max_attempts:
                    time.sleep(DOWNLOAD_BACKOFF_BASE_S * (2 ** (attempt - 1)))
                    continue
                return False, last_error

            actual_sha256 = _file_sha256(tmp_path)
            if expected_clean and actual_sha256 != expected_clean:
                tmp_path.unlink(missing_ok=True)
                return False, (
                    f"{label} SHA-256 verification failed "
                    f"(expected {expected_clean[:16]}..., got {actual_sha256[:16]}...)."
                )

            # Double-check we never overwrite a valid existing checkpoint unnecessarily
            if dest_path.exists() and expected_clean and _file_sha256(dest_path) == expected_clean:
                tmp_path.unlink(missing_ok=True)
                return True, ""

            os.replace(tmp_path, dest_path)
            print(
                f"[Model Bootstrap] Verified {label} "
                f"({round(size_bytes / (1024 * 1024), 2)} MB, sha256={actual_sha256[:12]}...)"
            )
            return True, ""

        except (
            requests.exceptions.Timeout,
            requests.exceptions.ConnectionError,
            requests.exceptions.ChunkedEncodingError,
        ) as exc:
            tmp_path.unlink(missing_ok=True)
            last_error = _sanitize_status_error(f"Transient network error downloading {label}: {exc}")
        except requests.exceptions.HTTPError as exc:
            tmp_path.unlink(missing_ok=True)
            status = getattr(getattr(exc, "response", None), "status_code", None)
            last_error = _sanitize_status_error(f"HTTP error downloading {label}: {exc}")
            if status not in TRANSIENT_HTTP_STATUSES:
                return False, last_error
        except Exception as exc:
            tmp_path.unlink(missing_ok=True)
            return False, _sanitize_status_error(f"Failed to download {label}: {exc}")

        if attempt < max_attempts:
            backoff_s = DOWNLOAD_BACKOFF_BASE_S * (2 ** (attempt - 1))
            print(f"[Model Bootstrap] Retrying {label} in {backoff_s:.1f}s...")
            time.sleep(backoff_s)

    return False, last_error


def _load_densenet_checkpoint(target_device: torch.device) -> nn.Module:
    """Construct DenseNet-169, strictly load verified weights, and move to target_device."""
    model = models.densenet169(weights=None)
    model.classifier = nn.Linear(model.classifier.in_features, 2)
    checkpoint = torch.load(DENSENET_PATH, map_location="cpu")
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
    del checkpoint, state_dict, clean_dict
    model.to(target_device)
    model.eval()
    return model


def init_densenet() -> bool:
    """Download, verify SHA-256, strictly load, and place DenseNet-169 on module CUDA/CPU device."""
    global _densenet_model, _densenet_loaded, _densenet_error

    with _init_lock:
        if _densenet_loaded and _densenet_model is not None:
            return True

        ok, err = download_and_verify_model(
            DENSENET_PATH,
            DENSENET_MODEL_URL,
            DENSENET_SHA256,
            "DenseNet-169 checkpoint",
        )
        if not ok:
            _densenet_error = err
            return False

        try:
            if _densenet_device.type == "cpu":
                _configure_cpu_threads()
            model = _load_densenet_checkpoint(_densenet_device)
            _densenet_model = model
            _densenet_loaded = True
            _densenet_error = ""
            print(f"[DenseNet-169] Loaded strict=True onto {_densenet_device}")
            return True
        except Exception as exc:
            _densenet_model = None
            _densenet_loaded = False
            _densenet_error = _sanitize_status_error(f"Failed to load DenseNet-169 checkpoint: {exc}")
            print(f"[DenseNet-169 Error]: {exc}")
            return False


def init_densenet_cpu() -> bool:
    """
    Lazy-load verified DenseNet-169 onto CPU only when CPU fallback is invoked.
    Reuses the startup model with zero duplicate memory if already placed on CPU.
    """
    global _densenet_cpu_model, _densenet_cpu_loaded, _densenet_cpu_error

    if _densenet_loaded and _densenet_model is not None and _densenet_device.type == "cpu":
        _densenet_cpu_model = _densenet_model
        _densenet_cpu_loaded = True
        _densenet_cpu_error = ""
        return True

    if _densenet_cpu_loaded and _densenet_cpu_model is not None:
        return True

    with _cpu_init_lock:
        if _densenet_loaded and _densenet_model is not None and _densenet_device.type == "cpu":
            _densenet_cpu_model = _densenet_model
            _densenet_cpu_loaded = True
            _densenet_cpu_error = ""
            return True

        if _densenet_cpu_loaded and _densenet_cpu_model is not None:
            return True

        ok, err = download_and_verify_model(
            DENSENET_PATH,
            DENSENET_MODEL_URL,
            DENSENET_SHA256,
            "DenseNet-169 checkpoint",
        )
        if not ok:
            _densenet_cpu_error = err
            return False

        try:
            _configure_cpu_threads()
            cpu_device = torch.device("cpu")
            model = _load_densenet_checkpoint(cpu_device)
            _densenet_cpu_model = model
            _densenet_cpu_loaded = True
            _densenet_cpu_error = ""
            print("[DenseNet-169 CPU Fallback] Lazy-loaded strict=True onto cpu")
            return True
        except Exception as exc:
            _densenet_cpu_model = None
            _densenet_cpu_loaded = False
            _densenet_cpu_error = _sanitize_status_error(f"Failed to load CPU DenseNet-169 fallback: {exc}")
            print(f"[DenseNet-169 CPU Fallback Error]: {exc}")
            return False


def init_yolov7() -> bool:
    """Download, verify SHA-256, and load YOLOv7 ONNX Runtime CPU session."""
    global _yolo_session, _yolo_loaded, _yolo_error

    with _init_lock:
        if _yolo_loaded and _yolo_session is not None:
            return True

        try:
            import onnxruntime as ort
        except ImportError:
            _yolo_error = "onnxruntime package is not installed."
            return False

        ok, err = download_and_verify_model(
            YOLOV7_ONNX_PATH,
            YOLOV7_MODEL_URL,
            YOLOV7_SHA256,
            "YOLOv7-p6 ONNX model",
        )
        if not ok:
            _yolo_error = err
            return False

        try:
            sess_opts = ort.SessionOptions()
            sess_opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
            cpu_count = os.cpu_count() or 2
            sess_opts.intra_op_num_threads = min(2, max(1, cpu_count))
            sess_opts.inter_op_num_threads = 1

            _yolo_session = ort.InferenceSession(
                str(YOLOV7_ONNX_PATH),
                sess_options=sess_opts,
                providers=["CPUExecutionProvider"],
            )
            _yolo_loaded = True
            _yolo_error = ""
            print("[YOLOv7 ONNX] Loaded onto CPUExecutionProvider")
            return True
        except Exception as exc:
            _yolo_session = None
            _yolo_loaded = False
            _yolo_error = _sanitize_status_error(f"Failed to load YOLOv7 ONNX Runtime session: {exc}")
            print(f"[YOLOv7 ONNX Error]: {exc}")
            return False


def initialize_models() -> Dict[str, bool]:
    """Thread-safe startup initializer called at module load."""
    global _init_in_progress, _last_recovery_attempt_ts
    with _init_lock:
        _init_in_progress = True
        _last_recovery_attempt_ts = time.time()
        try:
            d_ok = init_densenet()
            y_ok = init_yolov7()
            return {"densenet_loaded": d_ok, "yolov7_loaded": y_ok}
        finally:
            _init_in_progress = False


def recover_missing_models(force: bool = False) -> Dict[str, bool]:
    """
    Safely recover models if initial startup download failed.
    Respects cooldown and prevents concurrent duplicate downloads.
    """
    global _init_in_progress, _last_recovery_attempt_ts

    if _densenet_loaded and _yolo_loaded:
        return {"densenet_loaded": True, "yolov7_loaded": True}

    now = time.time()
    if not force and (now - _last_recovery_attempt_ts) < RECOVERY_COOLDOWN_S:
        return {"densenet_loaded": _densenet_loaded, "yolov7_loaded": _yolo_loaded}

    with _init_lock:
        if _densenet_loaded and _yolo_loaded:
            return {"densenet_loaded": True, "yolov7_loaded": True}
        now = time.time()
        if not force and (now - _last_recovery_attempt_ts) < RECOVERY_COOLDOWN_S:
            return {"densenet_loaded": _densenet_loaded, "yolov7_loaded": _yolo_loaded}

        _init_in_progress = True
        _last_recovery_attempt_ts = now
        try:
            d_ok = init_densenet() if not _densenet_loaded else True
            y_ok = init_yolov7() if not _yolo_loaded else True
            return {"densenet_loaded": d_ok, "yolov7_loaded": y_ok}
        finally:
            _init_in_progress = False


def get_model_status() -> Dict[str, Any]:
    """Return actual runtime readiness, hardware state, and checksum metadata."""
    try:
        import onnxruntime  # noqa: F401
        ort_ok = True
    except ImportError:
        ort_ok = False

    d_exists = DENSENET_PATH.exists()
    y_exists = YOLOV7_ONNX_PATH.exists()
    ready = bool(_densenet_loaded or _yolo_loaded)
    all_ready = bool(_densenet_loaded and _yolo_loaded)

    if _init_in_progress:
        health_state = "loading"
    elif all_ready:
        health_state = "ready"
    elif ready:
        health_state = "degraded"
    else:
        health_state = "unavailable"

    source_parts = []
    if _densenet_loaded:
        source_parts.append("ZeroGPU CUDA" if _densenet_device.type == "cuda" else "Server CPU")
    if _yolo_loaded:
        source_parts.append("ONNX CPU")

    return {
        "status": "online" if ready else ("loading" if _init_in_progress else "unavailable"),
        "health_state": health_state,
        "initializing": _init_in_progress,
        "server_online": True,
        "inference_ready": ready,
        "all_models_ready": all_ready,
        "active_mode": "hf_zerogpu",
        "inference_source": " + ".join(source_parts) if source_parts else "Unavailable",
        "onnxruntime_installed": ort_ok,
        "gradcam_supported": _densenet_loaded,
        "cpu_fallback_supported": bool(d_exists or _densenet_loaded),
        "cpu_max_concurrent": CPU_MAX_CONCURRENT,
        "supported_classes": list(YOLOV7_CLASS_NAMES.values()),
        "upload_limit_mb": MAX_UPLOAD_MB,
        "densenet": {
            "path": str(DENSENET_PATH.name),
            "file_exists": d_exists,
            "loaded": _densenet_loaded,
            "device": str(_densenet_device),
            "gradcam_supported": _densenet_loaded,
            "sha256": DENSENET_SHA256,
            "size_mb": round(DENSENET_PATH.stat().st_size / (1024 * 1024), 2) if d_exists else 0,
            "error": _densenet_error or None,
        },
        "densenet_cpu_fallback": {
            "supported": bool(d_exists or _densenet_loaded),
            "loaded": bool(_densenet_cpu_loaded or (_densenet_loaded and _densenet_device.type == "cpu")),
            "reuses_primary_model": bool(_densenet_device.type == "cpu"),
            "device": "cpu",
            "error": _densenet_cpu_error or None,
        },
        "yolov7_onnx": {
            "path": str(YOLOV7_ONNX_PATH.name),
            "file_exists": y_exists,
            "loaded": _yolo_loaded,
            "provider": "CPUExecutionProvider" if _yolo_loaded else None,
            "onnxruntime_installed": ort_ok,
            "sha256": YOLOV7_SHA256,
            "size_mb": round(YOLOV7_ONNX_PATH.stat().st_size / (1024 * 1024), 2) if y_exists else 0,
            "error": _yolo_error or None,
        },
    }


def validate_uploaded_image(file_path: str) -> Tuple[Image.Image, Dict[str, Any]]:
    """Validate uploaded file extension, <= 10 MB size, and decode via Pillow."""
    if not file_path:
        raise ValueError("Please upload an X-ray radiograph image file.")

    path = Path(file_path)
    if not path.is_file():
        raise ValueError("Uploaded image file could not be read from disk.")

    ext = path.suffix.lstrip(".").lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValueError(
            f"Unsupported image format '.{ext or 'unknown'}'. Allowed formats: PNG, JPG, JPEG, WebP, BMP."
        )

    size_bytes = path.stat().st_size
    if size_bytes == 0:
        raise ValueError("Uploaded image file is empty (0 bytes).")
    if size_bytes > MAX_UPLOAD_BYTES:
        raise ValueError(
            f"Uploaded image exceeds the maximum allowed size of {MAX_UPLOAD_MB} MB."
        )

    try:
        with open(path, "rb") as f:
            raw = f.read()
        verify_img = Image.open(io.BytesIO(raw))
        verify_img.verify()
        pil_img = Image.open(io.BytesIO(raw))
        pil_img.load()
        if pil_img.width < 16 or pil_img.height < 16:
            raise ValueError(
                f"Image resolution ({pil_img.width}x{pil_img.height}) is too small for radiograph analysis."
            )
        if pil_img.width > 16384 or pil_img.height > 16384:
            raise ValueError(
                f"Image resolution ({pil_img.width}x{pil_img.height}) exceeds maximum supported dimensions."
            )
        pil_img.convert("RGB")
    except ValueError:
        raise
    except Exception as exc:
        raise ValueError("Uploaded file is corrupt or not a valid radiograph image.") from exc

    meta = {
        "filename": path.name,
        "width": pil_img.width,
        "height": pil_img.height,
        "format": pil_img.format or ext.upper(),
        "size_bytes": size_bytes,
    }
    return pil_img, meta


def generate_densenet_gradcam(
    model: nn.Module,
    input_tensor: torch.Tensor,
    orig_rgb: Image.Image,
    target_class_idx: int,
) -> Dict[str, Any]:
    """Compute Grad-CAM using DenseNet-169 features.norm5 activations and gradients."""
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


def _execute_densenet_and_gradcam(
    model: nn.Module,
    rgb_img: Image.Image,
    force_cpu: bool = False,
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """Shared DenseNet-169 classification + Grad-CAM execution on CUDA or CPU."""
    t_start = time.time()
    model_device = torch.device("cpu") if force_cpu else next(model.parameters()).device
    tensor = densenet_transform(rgb_img).unsqueeze(0).to(model_device)
    try:
        with torch.no_grad():
            logits = model(tensor)
            probs = torch.softmax(logits, dim=1).cpu().numpy()[0]

        prob_normal = float(probs[0])
        prob_abnormal = float(probs[1])
        is_abnormal = bool(prob_abnormal >= 0.5)
        target_idx = 1 if is_abnormal else 0

        gradcam_res = generate_densenet_gradcam(model, tensor, rgb_img, target_idx)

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
            "device_used": (
                "cuda"
                if (not force_cpu and torch.cuda.is_available() and model_device.type == "cuda")
                else "cpu"
            ),
        }
        return densenet_res, gradcam_res
    finally:
        del tensor
        if force_cpu:
            gc.collect()


def run_densenet_and_gradcam(rgb_img: Image.Image) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """Run DenseNet-169 classification + Grad-CAM on the model's startup-assigned device."""
    if not _densenet_loaded or _densenet_model is None:
        return (
            {
                "available": False,
                "model_name": "DenseNet-169 (Stanford MURA)",
                "error": _densenet_error or "DenseNet-169 checkpoint is unavailable.",
            },
            {
                "available": False,
                "error": "Grad-CAM unavailable because DenseNet-169 checkpoint is not loaded.",
            },
        )
    return _execute_densenet_and_gradcam(_densenet_model, rgb_img, force_cpu=False)


def run_densenet_cpu_fallback(rgb_img: Image.Image) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """Run DenseNet-169 classification + Grad-CAM purely on CPU with bounded concurrency."""
    if not init_densenet_cpu() or _densenet_cpu_model is None:
        return (
            {
                "available": False,
                "model_name": "DenseNet-169 (Stanford MURA)",
                "error": _densenet_cpu_error or "CPU DenseNet-169 fallback checkpoint is unavailable.",
            },
            {
                "available": False,
                "error": "Grad-CAM unavailable because CPU DenseNet-169 fallback failed to load.",
            },
        )
    with cpu_inference_slot():
        return _execute_densenet_and_gradcam(_densenet_cpu_model, rgb_img, force_cpu=True)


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


def _parse_yolo_rows(preds: np.ndarray) -> List[Tuple[float, float, float, float, float, int]]:
    """Normalize YOLOv7 ONNX outputs across (N, 14), (N, 6), (1, N, >=6), and (N, 7)."""
    arr = np.asarray(preds)
    if arr.size == 0:
        return []

    if arr.ndim == 3 and arr.shape[0] == 1:
        arr = arr[0]
    elif arr.ndim != 2:
        return []

    ncols = arr.shape[1]
    if ncols < 6:
        return []

    rows: List[Tuple[float, float, float, float, float, int]] = []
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


def run_yolov7_cpu(rgb_img: Image.Image, threshold: float = DEFAULT_CONF_THRESHOLD) -> Dict[str, Any]:
    """Run YOLOv7-p6 ONNX inference on CPU independently of @spaces.GPU."""
    if not _yolo_loaded or _yolo_session is None:
        return {
            "available": False,
            "model_name": "YOLOv7-p6 ONNX (GRAZPEDWRI-DX)",
            "error": _yolo_error or "YOLOv7 ONNX model is unavailable.",
        }

    t_start = time.time()
    orig_w, orig_h = rgb_img.size
    np_img = np.array(rgb_img)
    img, ratio, (dw, dh) = letterbox(np_img, new_shape=(640, 640))
    img = img.transpose((2, 0, 1))
    img = np.ascontiguousarray(img).astype(np.float32) / 255.0
    img = np.expand_dims(img, axis=0)

    try:
        input_name = _yolo_session.get_inputs()[0].name
        outputs = _yolo_session.run(None, {input_name: img})
        parsed_rows = _parse_yolo_rows(outputs[0])
    finally:
        del np_img, img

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

    return {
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


def synthesize_clinical_findings(
    densenet_res: Dict[str, Any],
    yolo_res: Dict[str, Any],
) -> Dict[str, Any]:
    """Build deterministic synthesis from loaded model outputs only."""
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

    return {
        "recommendation": rec,
        "urgency": urg,
        "triage_flag": t_flag,
        "confirmatory_flag": c_flag,
    }


def draw_detections_on_image(rgb_img: Image.Image, detections: List[Dict[str, Any]]) -> Image.Image:
    """Render YOLOv7 bounding boxes onto a copy of the radiograph for Space preview."""
    annotated = rgb_img.copy()
    draw = ImageDraw.Draw(annotated)
    for det in detections:
        x1, y1, x2, y2 = det["bbox"]
        label = det.get("label", "fracture")
        conf_pct = round(float(det.get("confidence", 0.0)) * 100)
        if label == "fracture":
            color = (220, 38, 38)
        elif label in NON_PATHOLOGICAL_CLASSES:
            color = (23, 133, 130)
        else:
            color = (217, 119, 6)
        draw.rectangle([x1, y1, x2, y2], outline=color, width=3)
        draw.text((x1 + 3, max(0, y1 - 14)), f"{label} {conf_pct}%", fill=color)
    return annotated
