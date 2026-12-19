# FractureAI Production Inference Container (Hugging Face Spaces / Docker)
# Supports DenseNet-169 (PyTorch + Grad-CAM) + YOLOv7-p6 ONNX (ONNX Runtime) on 16GB RAM Free CPU Tier.
FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=7860 \
    HOST=0.0.0.0 \
    DEBUG=false \
    PRELOAD_MODELS=true \
    AUTO_DOWNLOAD_MODELS=true \
    DENSENET_MODEL_URL="https://huggingface.co/24FE1A4439/fractureai-models/resolve/main/densenet169_epoch5.pth" \
    DENSENET_SHA256="579db2d447ff384be9aa4566d0fe90f0210bc5fe13fb26941cc6e6afaec51e66" \
    YOLOV7_MODEL_URL="https://github.com/mdciri/YOLOv7-Bone-Fracture-Detection/releases/download/trained-models/yolov7-p6-bonefracture.onnx" \
    MAX_CONTENT_LENGTH_MB=10 \
    CORS_ALLOWED_ORIGINS="*"

RUN apt-get update && \
    apt-get install -y --no-install-recommends libglib2.0-0 libgomp1 && \
    rm -rf /var/lib/apt/lists/*

RUN useradd -m -u 1000 user
WORKDIR /app

# Install CPU-optimized PyTorch first to minimize container size, then runtime dependencies
RUN pip install --no-cache-dir --upgrade pip && \
    pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu

COPY backend/requirements.txt /app/backend/requirements.txt
RUN grep -viE "^(torch|torchvision)" /app/backend/requirements.txt > /tmp/req-rest.txt && \
    pip install --no-cache-dir -r /tmp/req-rest.txt && \
    rm -f /tmp/req-rest.txt

COPY backend /app/backend
RUN mkdir -p /app/backend/models && \
    python -c "import urllib.request; urllib.request.urlretrieve('https://github.com/mdciri/YOLOv7-Bone-Fracture-Detection/releases/download/trained-models/yolov7-p6-bonefracture.onnx', '/app/backend/models/yolov7-p6-bonefracture.onnx')" && \
    chown -R user:user /app

USER user
EXPOSE 7860

CMD ["sh", "-c", "gunicorn --chdir /app/backend --bind 0.0.0.0:${PORT:-7860} --workers 1 --threads 4 --timeout 180 wsgi:application"]
