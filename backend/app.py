"""
Production Flask Backend for FractureAI.
Serves direct PyTorch DenseNet-169 (+ Grad-CAM) and YOLOv7 ONNX inference,
strict upload validation, health endpoints, CORS, and optional React SPA static bundle.
"""

import io
import os
import sys
from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory
from PIL import Image
from werkzeug.exceptions import RequestEntityTooLarge

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from config import Config  # noqa: E402
from inference import InferenceEngine  # noqa: E402

frontend_dist = Path(__file__).resolve().parent.parent / "frontend" / "dist"
has_frontend_dist = (frontend_dist / "index.html").is_file()
static_dir = str(frontend_dist) if has_frontend_dist else None

app = Flask(__name__, static_folder=static_dir)
app.config["MAX_CONTENT_LENGTH"] = Config.MAX_CONTENT_LENGTH

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "webp", "bmp"}
_allowed_origins = {
    origin.strip()
    for origin in Config.CORS_ALLOWED_ORIGINS.split(",")
    if origin.strip()
}

if Config.PRELOAD_MODELS:
    InferenceEngine.init_models()


def _cors_origin_for_request() -> str:
    if "*" in _allowed_origins:
        return "*"
    req_origin = request.headers.get("Origin", "").strip()
    if req_origin and req_origin in _allowed_origins:
        return req_origin
    return next(iter(_allowed_origins), "*")


@app.after_request
def add_cors_headers(response):
    response.headers["Access-Control-Allow-Origin"] = _cors_origin_for_request()
    response.headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS"
    response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
    response.headers["Vary"] = "Origin"
    return response


@app.route("/api/<path:_subpath>", methods=["OPTIONS"])
def handle_api_options(_subpath):
    return ("", 204)


@app.errorhandler(413)
@app.errorhandler(RequestEntityTooLarge)
def handle_file_too_large(_err):
    return jsonify({
        "error": "File Too Large",
        "message": f"Uploaded image exceeds the maximum allowed size of {Config.MAX_CONTENT_LENGTH_MB} MB.",
    }), 413


@app.errorhandler(500)
def handle_internal_error(_err):
    return jsonify({
        "error": "Internal Server Error",
        "message": "An unexpected server error occurred while processing your request.",
    }), 500


@app.route("/api/health", methods=["GET"])
@app.route("/api/status", methods=["GET"])
def api_status():
    """Report real server health, loaded models, Grad-CAM availability, and limits."""
    status_info = InferenceEngine.get_status()
    densenet_ready = bool(status_info["densenet"]["loaded"])
    yolo_ready = bool(status_info["yolov7_onnx"]["loaded"])
    ready = bool(densenet_ready or yolo_ready)

    return jsonify({
        "status": "online" if ready else "unavailable",
        "server_online": True,
        "inference_ready": ready,
        "all_models_ready": bool(densenet_ready and yolo_ready),
        "active_mode": "direct",
        "inference_source": status_info["inference_source"],
        "mode_label": f"Direct Server Inference ({status_info['inference_source']})",
        "densenet": status_info["densenet"],
        "yolov7_onnx": status_info["yolov7_onnx"],
        "gradcam_supported": densenet_ready,
        "supported_classes": status_info["supported_classes"],
        "onnxruntime_installed": status_info["onnxruntime_installed"],
        "upload_limit_mb": Config.MAX_CONTENT_LENGTH_MB,
    }), 200


DEMO_USERS = {
    "researcher@mura-ai.org": {
        "password": "mura2026",
        "name": "Dr. Sarah Jenkins",
        "role": "Researcher",
        "institution": "Stanford ML Group Collaboration",
    },
    "admin@xray.ai": {
        "password": "password123",
        "name": "System Administrator",
        "role": "Researcher",
        "institution": "Radiology Department",
    },
    "doctor@hospital.org": {
        "password": "medical2026",
        "name": "Dr. V. Tarankanti",
        "role": "Doctor",
        "institution": "University Hospital",
    },
}


@app.route("/api/login", methods=["POST"])
def api_login():
    """Authenticate clinical user with institutional email or username."""
    data = request.get_json(silent=True) or {}
    identifier = data.get("identifier", "").strip().lower()
    password = data.get("password", "").strip()

    if not identifier or not password:
        return jsonify({
            "error": "Validation Error",
            "message": "Email/username and password are required.",
        }), 400

    matched_email = None
    if identifier in DEMO_USERS:
        matched_email = identifier
    else:
        for email_key in DEMO_USERS:
            if email_key.split("@")[0] == identifier:
                matched_email = email_key
                break

    if matched_email and DEMO_USERS[matched_email]["password"] == password:
        u = DEMO_USERS[matched_email]
        return jsonify({
            "status": "success",
            "token": f"fractureai-session-{matched_email}",
            "user": {
                "email": matched_email,
                "name": u["name"],
                "role": u["role"],
                "institution": u["institution"],
            },
            "message": f"Authenticated successfully. Welcome back, {u['name']}.",
        }), 200

    return jsonify({
        "error": "Authentication Failed",
        "message": "Invalid institutional email/username or password.",
    }), 401


@app.route("/api/logout", methods=["POST"])
def api_logout():
    return jsonify({"status": "success", "message": "Session closed cleanly."}), 200


@app.route("/api/analyze", methods=["POST"])
def api_analyze():
    """Validate uploaded radiograph and run DenseNet-169 + Grad-CAM + YOLOv7 ONNX inference."""
    if "image" not in request.files:
        return jsonify({
            "error": "Missing Image",
            "message": "Please attach an X-ray image in multipart form field 'image'.",
        }), 400

    file = request.files["image"]
    if not file.filename:
        return jsonify({
            "error": "Empty File",
            "message": "Uploaded file has no filename.",
        }), 400

    ext = file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        return jsonify({
            "error": "Invalid Format",
            "message": f"Unsupported format .{ext}. Allowed formats: {', '.join(sorted(ALLOWED_EXTENSIONS))}.",
        }), 415

    try:
        threshold = float(request.form.get("threshold", Config.DEFAULT_CONF_THRESHOLD))
        threshold = max(0.01, min(0.99, threshold))
    except (TypeError, ValueError):
        threshold = Config.DEFAULT_CONF_THRESHOLD

    img_bytes = file.read()
    if not img_bytes:
        return jsonify({
            "error": "Empty Payload",
            "message": "Uploaded image file contains zero bytes.",
        }), 400

    if len(img_bytes) > Config.MAX_CONTENT_LENGTH:
        return jsonify({
            "error": "File Too Large",
            "message": f"Uploaded image exceeds the maximum allowed size of {Config.MAX_CONTENT_LENGTH_MB} MB.",
        }), 413

    try:
        pil_verify = Image.open(io.BytesIO(img_bytes))
        pil_verify.verify()
        pil_img = Image.open(io.BytesIO(img_bytes))
        pil_img.load()
    except Exception:
        return jsonify({
            "error": "Corrupted Image",
            "message": "Uploaded file could not be decoded as a valid radiograph image.",
        }), 422

    success, result = InferenceEngine.predict(pil_img, file.filename, threshold=threshold)
    if not success:
        return jsonify(result), 503
    return jsonify(result), 200


@app.route("/", defaults={"path": ""})
@app.route("/<path:path>")
def serve_spa(path):
    """Serve built React SPA when present, keeping /api/* responses strictly JSON."""
    if path == "api" or path.startswith("api/"):
        return jsonify({"error": "Not Found", "message": f"API endpoint /{path} not found."}), 404

    if app.static_folder and (Path(app.static_folder) / "index.html").is_file():
        static_root = Path(app.static_folder).resolve()
        if path:
            target_file = (static_root / path).resolve()
            if target_file.is_relative_to(static_root) and target_file.is_file():
                return send_from_directory(app.static_folder, path)
        return send_from_directory(app.static_folder, "index.html")

    return jsonify({
        "service": "FractureAI Inference API",
        "status": "running",
        "endpoints": ["/api/health", "/api/status", "/api/analyze", "/api/login", "/api/logout"],
    }), 200


if __name__ == "__main__":
    print("=" * 65)
    print("STARTING FRACTUREAI SERVER (DIRECT MODEL INFERENCE)")
    print(f"* Host: {Config.HOST}")
    print(f"* Port: {Config.PORT}")
    print(f"* Frontend bundle present: {has_frontend_dist}")
    print("=" * 65)
    app.run(host=Config.HOST, port=Config.PORT, debug=Config.DEBUG)
