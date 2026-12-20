"""
Gradio ZeroGPU + CPU Fallback Entrypoint for FractureAI
(Hugging Face Space: 24FE1A4439/fractureai-backend).

- Primary endpoint (`analyze`): DenseNet-169 + Grad-CAM run inside @spaces.GPU(duration=20),
  falling back cleanly to CPU if an internal ZeroGPU quota error is raised.
- Dedicated CPU fallback endpoint (`analyze_cpu`): Never uses @spaces.GPU, allowing
  frontend callers to recover when ZeroGPU quota is exhausted before handler entry.
- YOLOv7-p6 ONNX always runs independently on CPUExecutionProvider.
- Exposes named Gradio API endpoints: `analyze`, `analyze_cpu`, and `status`.
"""

import inspect
import re
import time
from typing import Any, Dict, Optional, Tuple

import gradio as gr
from PIL import Image

try:
    import spaces
except ImportError:
    class _LocalSpacesFallback:
        """No-op decorator when running outside Hugging Face ZeroGPU runtime."""

        @staticmethod
        def GPU(*_args, **_kwargs):
            def _decorator(fn):
                return fn

            return _decorator

    spaces = _LocalSpacesFallback()

from inference_zerogpu import (  # noqa: E402
    CPU_MAX_CONCURRENT,
    CpuBusyTimeoutError,
    DEFAULT_CONF_THRESHOLD,
    MAX_UPLOAD_MB,
    decode_png_data_uri,
    draw_detections_on_image,
    get_model_status,
    initialize_models,
    recover_missing_models,
    run_densenet_and_gradcam,
    run_densenet_cpu_fallback,
    run_yolov7_cpu,
    synthesize_clinical_findings,
    validate_uploaded_image,
)

# Official ZeroGPU lifecycle: download, verify SHA-256, load strict=True, and place onto module CUDA/CPU at startup
initialize_models()


def _sanitize_client_error(message: str) -> str:
    """Strip server file paths, tokens, and tracebacks from user-facing Gradio errors."""
    text = str(message or "").strip()
    if not text:
        return "Unable to process radiograph request."
    text = re.sub(r"hf_[A-Za-z0-9]{10,}", "[REDACTED]", text)
    text = re.sub(r"(?:/tmp/gradio/[^\s\"']+|[A-Za-z]:\\[^\s\"']+)", "[file]", text)
    first_line = text.splitlines()[0].strip()
    return first_line[:240] if first_line else "Unable to process radiograph request."


def _is_zerogpu_quota_error(exc: Exception) -> bool:
    msg = str(exc).lower()
    return any(tok in msg for tok in ("quota", "exceeded", "zerogpu", "429", "gpu"))


@spaces.GPU(duration=20)
def run_densenet_gpu(rgb_img: Image.Image) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """ZeroGPU-allocated DenseNet-169 classification and Grad-CAM computation."""
    return run_densenet_and_gradcam(rgb_img)


def get_backend_status() -> Dict[str, Any]:
    """Return live model initialization, SHA-256, CPU fallback, and upload-limit readiness JSON."""
    return get_model_status()


def _run_pipeline(
    image_path: Optional[str],
    threshold: float,
    use_gpu: bool,
) -> Tuple[Optional[Image.Image], Optional[Image.Image], Dict[str, Any]]:
    """Shared pipeline preserving exact output schema across ZeroGPU and CPU fallback paths."""
    try:
        pil_img, image_meta = validate_uploaded_image(image_path)
    except ValueError as exc:
        raise gr.Error(_sanitize_client_error(str(exc))) from exc

    try:
        conf_threshold = max(0.01, min(0.99, float(threshold)))
    except (TypeError, ValueError):
        conf_threshold = DEFAULT_CONF_THRESHOLD

    start_total = time.time()
    rgb_img = pil_img.convert("RGB")
    try:
        pil_img.close()
    except Exception:
        pass

    # Safe recovery if initial startup download experienced a transient outage
    recover_missing_models()

    # 1. Run YOLOv7 ONNX independently on CPU (0s ZeroGPU quota cost)
    yolo_res = run_yolov7_cpu(rgb_img, threshold=conf_threshold)

    # 2. Run DenseNet-169 + Grad-CAM via ZeroGPU or CPU-only path
    fallback_used = False
    fallback_reason = None

    try:
        if use_gpu:
            try:
                densenet_res, gradcam_res = run_densenet_gpu(rgb_img)
            except Exception as exc:
                if _is_zerogpu_quota_error(exc):
                    fallback_used = True
                    fallback_reason = "ZeroGPU quota exceeded; executed DenseNet-169 and Grad-CAM on Server CPU."
                    densenet_res, gradcam_res = run_densenet_cpu_fallback(rgb_img)
                else:
                    raise
        else:
            fallback_used = True
            fallback_reason = "Executed directly on Server CPU fallback endpoint."
            densenet_res, gradcam_res = run_densenet_cpu_fallback(rgb_img)
    except CpuBusyTimeoutError as exc:
        raise gr.Error(_sanitize_client_error(str(exc))) from exc

    if not densenet_res.get("available") and not yolo_res.get("available"):
        raise gr.Error(
            "AI inference service unavailable. Neither DenseNet-169 nor YOLOv7 ONNX is initialized."
        )

    synthesis = synthesize_clinical_findings(densenet_res, yolo_res)
    total_ms = round((time.time() - start_total) * 1000, 2)

    densenet_device = densenet_res.get("device_used")
    source_parts = []
    if densenet_res.get("available"):
        if densenet_device == "cuda":
            source_parts.append("ZeroGPU CUDA")
        elif fallback_used:
            source_parts.append("Server CPU (ZeroGPU Fallback)")
        else:
            source_parts.append("Server CPU")
    if yolo_res.get("available"):
        source_parts.append("ONNX CPU")
    inference_source = " + ".join(source_parts) if source_parts else "Server CPU"

    payload: Dict[str, Any] = {
        "status": "success",
        "inference_provider": f"FractureAI Space ({inference_source})",
        "inference_source": inference_source,
        "fallback_used": fallback_used,
        "fallback_reason": fallback_reason,
        "image_meta": {
            "filename": image_meta["filename"],
            "width": image_meta["width"],
            "height": image_meta["height"],
            "format": image_meta["format"],
        },
        "densenet_169": densenet_res,
        "yolov7": yolo_res,
        "gradcam": gradcam_res,
        "clinical_synthesis": synthesis,
        "total_latency_ms": total_ms,
    }

    annotated_img = (
        draw_detections_on_image(rgb_img, yolo_res.get("detections", []))
        if yolo_res.get("available")
        else rgb_img
    )
    gradcam_img = (
        decode_png_data_uri(gradcam_res["overlay_base64"])
        if gradcam_res.get("available") and gradcam_res.get("overlay_base64")
        else None
    )

    return annotated_img, gradcam_img, payload


def analyze_xray(
    image_path: Optional[str],
    threshold: float = DEFAULT_CONF_THRESHOLD,
) -> Tuple[Optional[Image.Image], Optional[Image.Image], Dict[str, Any]]:
    """Primary inference endpoint using ZeroGPU for DenseNet-169 + Grad-CAM."""
    return _run_pipeline(image_path, threshold, use_gpu=True)


def analyze_xray_cpu(
    image_path: Optional[str],
    threshold: float = DEFAULT_CONF_THRESHOLD,
) -> Tuple[Optional[Image.Image], Optional[Image.Image], Dict[str, Any]]:
    """CPU-only inference fallback without @spaces.GPU for ZeroGPU quota exhaustion."""
    return _run_pipeline(image_path, threshold, use_gpu=False)


with gr.Blocks(title="FractureAI — ZeroGPU + CPU Fallback Inference Backend") as demo:
    gr.Markdown(
        "# FractureAI — Clinical Research Inference API\n"
        "DenseNet-169 (`Stanford MURA`) + Grad-CAM on **Hugging Face ZeroGPU** "
        "(with automatic **Server CPU fallback** when ZeroGPU quota is exhausted) "
        "paired with **YOLOv7-p6 ONNX** 9-class localization (`GRAZPEDWRI-DX`).\n\n"
        "> **Disclaimer:** For research and decision-support use only. Not a confirmed medical diagnosis."
    )

    with gr.Row():
        with gr.Column(scale=1):
            image_input = gr.Image(
                type="filepath",
                label="Upload X-Ray Radiograph (PNG, JPG, WebP, BMP • Max 10 MB)",
            )
            threshold_slider = gr.Slider(
                minimum=0.05,
                maximum=0.80,
                value=DEFAULT_CONF_THRESHOLD,
                step=0.05,
                label="YOLOv7 Confidence Threshold (τ)",
            )
            with gr.Row():
                analyze_btn = gr.Button("Run AI Analysis (ZeroGPU)", variant="primary")
                analyze_cpu_btn = gr.Button("Run on CPU Fallback", variant="secondary")
                status_btn = gr.Button("Check Model Status", variant="secondary")

        with gr.Column(scale=1):
            with gr.Row():
                yolo_preview = gr.Image(label="YOLOv7 Annotated Radiograph", interactive=False)
                gradcam_preview = gr.Image(label="DenseNet-169 Grad-CAM Overlay", interactive=False)
            result_json = gr.JSON(label="Structured Inference Output")

    status_json = gr.JSON(label="Backend Readiness & Model SHA-256 Status")

    analyze_btn.click(
        fn=analyze_xray,
        inputs=[image_input, threshold_slider],
        outputs=[yolo_preview, gradcam_preview, result_json],
        api_name="analyze",
    )

    _cpu_click_kwargs: Dict[str, Any] = {}
    try:
        if "concurrency_limit" in inspect.signature(analyze_cpu_btn.click).parameters:
            _cpu_click_kwargs["concurrency_limit"] = CPU_MAX_CONCURRENT
    except Exception:
        pass

    analyze_cpu_btn.click(
        fn=analyze_xray_cpu,
        inputs=[image_input, threshold_slider],
        outputs=[yolo_preview, gradcam_preview, result_json],
        api_name="analyze_cpu",
        **_cpu_click_kwargs,
    )

    status_btn.click(
        fn=get_backend_status,
        inputs=[],
        outputs=[status_json],
        api_name="status",
    )

    demo.load(
        fn=get_backend_status,
        inputs=[],
        outputs=[status_json],
    )


def build_launch_kwargs() -> Dict[str, Any]:
    """Build Gradio 6-compatible launch flags safely for installed Gradio version."""
    kwargs: Dict[str, Any] = {}
    try:
        params = inspect.signature(demo.launch).parameters
        if "show_error" in params:
            kwargs["show_error"] = True
        if "max_file_size" in params:
            kwargs["max_file_size"] = f"{MAX_UPLOAD_MB}mb"
    except Exception:
        pass
    return kwargs


if __name__ == "__main__":
    demo.launch(**build_launch_kwargs())
