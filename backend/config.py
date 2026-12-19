"""
Configuration module for FractureAI Inference & Web Server.
Loads environment variables from root .env or backend/.env without hardcoded secrets.
"""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
ROOT_DIR = BASE_DIR.parent

root_env = ROOT_DIR / ".env"
backend_env = BASE_DIR / ".env"

if root_env.exists():
    load_dotenv(dotenv_path=root_env)
elif backend_env.exists():
    load_dotenv(dotenv_path=backend_env)
else:
    load_dotenv()


def _resolve_model_path(env_keys, default_rel: str) -> str:
    raw = ""
    for key in env_keys:
        val = os.environ.get(key, "").strip()
        if val:
            raw = val
            break
    candidate = Path(raw) if raw else (BASE_DIR / default_rel)
    if not candidate.is_absolute():
        candidate = (BASE_DIR / candidate).resolve()
    return str(candidate)


def _as_bool(name: str, default: bool) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


class Config:
    """Application settings loaded from environment variables."""

    BASE_DIR = BASE_DIR
    ROOT_DIR = ROOT_DIR

    # Model checkpoint paths
    DENSENET_PATH = _resolve_model_path(
        ("DENSENET_PATH", "LOCAL_DENSENET_PATH"),
        "models/densenet169_epoch5.pth",
    )
    YOLOV7_ONNX_PATH = _resolve_model_path(
        ("YOLOV7_ONNX_PATH", "LOCAL_YOLOV7_ONNX_PATH"),
        "models/yolov7-p6-bonefracture.onnx",
    )

    # Optional external model download URLs for stateless container deployments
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
    AUTO_DOWNLOAD_MODELS = _as_bool("AUTO_DOWNLOAD_MODELS", True)

    # Model lifecycle & inference runtime
    PRELOAD_MODELS = _as_bool("PRELOAD_MODELS", True)
    DEFAULT_CONF_THRESHOLD = float(os.environ.get("DEFAULT_CONF_THRESHOLD", 0.20))

    # Flask / WSGI server settings
    PORT = int(os.environ.get("PORT", 5000))
    HOST = os.environ.get("HOST", "0.0.0.0").strip() or "0.0.0.0"
    DEBUG = _as_bool("DEBUG", False)
    MAX_CONTENT_LENGTH_MB = int(os.environ.get("MAX_CONTENT_LENGTH_MB", 10))
    MAX_CONTENT_LENGTH = MAX_CONTENT_LENGTH_MB * 1024 * 1024

    # CORS configuration (comma-separated list of origins or "*")
    CORS_ALLOWED_ORIGINS = os.environ.get("CORS_ALLOWED_ORIGINS", "*").strip() or "*"
