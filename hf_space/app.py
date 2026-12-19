"""
Gradio ZeroGPU Entrypoint for FractureAI (Hugging Face Space: 24FE1A4439/fractureai-backend).

- DenseNet-169 + Grad-CAM run inside @spaces.GPU(duration=20) with module-level CUDA placement.
- YOLOv7-p6 ONNX runs independently on CPUExecutionProvider outside @spaces.GPU.
- Exposes named Gradio API endpoints: `analyze` and `status`.
"""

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
    DEFAULT_CONF_THRESHOLD,
    decode_png_data_uri,
    draw_detections_on_image,
    get_model_status,
    initialize_models,
    run_densenet_and_gradcam,
    run_yolov7_cpu,
    synthesize_clinical_findings,
    validate_uploaded_image,
)

# Official ZeroGPU lifecycle: download, verify SHA-256, load strict=True, and place onto module CUDA/CPU at startup
initialize_models()


@spaces.GPU(duration=20)
def run_densenet_gpu(rgb_img: Image.Image) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """ZeroGPU-allocated DenseNet-169 classification and Grad-CAM computation."""
    return run_densenet_and_gradcam(rgb_img)


def get_backend_status() -> Dict[str, Any]:
    """Return live model initialization, SHA-256, hardware, and upload-limit readiness JSON."""
    return get_model_status()


def analyze_xray(
    image_path: Optional[str],
    threshold: float = DEFAULT_CONF_THRESHOLD,
) -> Tuple[Optional[Image.Image], Optional[Image.Image], Dict[str, Any]]:
    """Validate uploaded radiograph and run YOLOv7 CPU + DenseNet-169/Grad-CAM ZeroGPU."""
    try:
        pil_img, image_meta = validate_uploaded_image(image_path)
    except ValueError as exc:
        raise gr.Error(str(exc)) from exc

    try:
        conf_threshold = max(0.01, min(0.99, float(threshold)))
    except (TypeError, ValueError):
        conf_threshold = DEFAULT_CONF_THRESHOLD

    start_total = time.time()
    rgb_img = pil_img.convert("RGB")

    # 1. Run YOLOv7 ONNX independently on CPU (0s ZeroGPU quota cost)
    yolo_res = run_yolov7_cpu(rgb_img, threshold=conf_threshold)

    # 2. Run DenseNet-169 + Grad-CAM via @spaces.GPU(duration=20)
    densenet_res, gradcam_res = run_densenet_gpu(rgb_img)

    if not densenet_res.get("available") and not yolo_res.get("available"):
        raise gr.Error(
            "AI inference service unavailable. Neither DenseNet-169 nor YOLOv7 ONNX is initialized."
        )

    synthesis = synthesize_clinical_findings(densenet_res, yolo_res)
    total_ms = round((time.time() - start_total) * 1000, 2)

    densenet_device = densenet_res.get("device_used")
    source_parts = []
    if densenet_res.get("available"):
        source_parts.append("ZeroGPU CUDA" if densenet_device == "cuda" else "Server CPU")
    if yolo_res.get("available"):
        source_parts.append("ONNX CPU")
    inference_source = " + ".join(source_parts) if source_parts else "Server CPU"

    payload: Dict[str, Any] = {
        "status": "success",
        "inference_provider": f"FractureAI ZeroGPU Space ({inference_source})",
        "inference_source": inference_source,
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


with gr.Blocks(title="FractureAI — ZeroGPU X-Ray Inference Backend") as demo:
    gr.Markdown(
        "# FractureAI — Clinical Research Inference API\n"
        "DenseNet-169 (`Stanford MURA`) + Grad-CAM on **Hugging Face ZeroGPU** "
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
                analyze_btn = gr.Button("Run AI Fracture Analysis", variant="primary")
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


if __name__ == "__main__":
    demo.launch()
