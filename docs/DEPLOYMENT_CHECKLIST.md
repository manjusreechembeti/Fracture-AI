# FractureAI Free Deployment Checklist (No Google Colab)

## Architecture Summary (100% Free Tier, Real Dual-Model Support)
- **Frontend**: **Vercel Hobby (Free)** (`100 GB/mo` bandwidth, `1M` CDN requests/mo, custom HTTPS domain such as `fractureai.vercel.app`, SPA rewrite rules in `frontend/vercel.json`).
- **Backend**: **Hugging Face Spaces (Docker SDK, CPU Basic Free)** (`16 GB` RAM, `2 vCPUs`, `50 GB` ephemeral disk, HTTPS at `https://<hf-user>-fractureai.hf.space`, port `7860`, sleeps after 48h inactivity).
  - *Why not Render Free?* Render's free web tier only provides `512 MB` RAM and `~0.1` CPU, which cannot hold PyTorch + DenseNet-169 (`144.32 MB`) + ONNX Runtime + YOLOv7-p6 (`139.44 MB`) in memory simultaneously without OOM crashes.
- **Source Control**: GitHub (`manjusreechembeti/Fracture-AI`) — excludes `.env`, `node_modules/`, `dist/`, `*.pth`, and `*.onnx` via `.gitignore`.

---

## Pre-Deployment Verification Checklist

### 1. Codebase & Environment
- [x] Google Colab, ngrok, Cloudflare tunnel, and `X-API-Token` code removed (`app.py`, `config.py`, `inference.py`, `.env`, `.env.example`, frontend pages).
- [x] Legacy `colab_client.py` and `colab/colab_server.py` replaced with safe retirement stubs.
- [x] Frontend `AuthContext.jsx` (`/api/login`, `/api/logout`) and `analysisService.js` (`/api/status`, `/api/analyze`) both read `VITE_API_BASE_URL` for cross-origin Vercel -> HF Spaces requests.
- [x] Production WSGI configured via `backend/wsgi.py` (`gunicorn` in Docker, `waitress` on Windows).
- [x] Upload size capped at `10 MB` (`413` JSON handler), image format & PIL validation (`415` / `422`), CORS enabled (`CORS_ALLOWED_ORIGINS`).

### 2. Model Weights (`backend/models/`)
- [x] `densenet169_epoch5.pth` (`144.32 MB`, SHA-256 `579db2d447ff384be9aa4566d0fe90f0210bc5fe13fb26941cc6e6afaec51e66`) hosted publicly at `https://huggingface.co/24FE1A4439/fractureai-models/resolve/main/densenet169_epoch5.pth` and verified locally with `strict=True`.
- [x] `yolov7-p6-bonefracture.onnx` (`139.44 MB`) verified locally with `CPUExecutionProvider` and all 9 GRAZPEDWRI-DX classes (`boneanomaly`, `bonelesion`, `foreignbody`, `fracture`, `metal`, `periostealreaction`, `pronatorsign`, `softtissue`, `text`).
- [x] Auto-download & SHA-256 verification enabled (`AUTO_DOWNLOAD_MODELS=true`, `DENSENET_MODEL_URL`, `DENSENET_SHA256`, `YOLOV7_MODEL_URL`).

### 3. Hugging Face Space Setup
Required Space `README.md` YAML header in the Space repository root:
```yaml
---
title: FractureAI API
emoji: 🦴
colorFrom: blue
colorTo: teal
sdk: docker
app_port: 7860
---
```
Space Environment Variables:
- `DENSENET_MODEL_URL` = `https://huggingface.co/24FE1A4439/fractureai-models/resolve/main/densenet169_epoch5.pth`
- `DENSENET_SHA256` = `579db2d447ff384be9aa4566d0fe90f0210bc5fe13fb26941cc6e6afaec51e66`
- `AUTO_DOWNLOAD_MODELS` = `true`
- `PRELOAD_MODELS` = `true`
- `CORS_ALLOWED_ORIGINS` = `https://<your-vercel-domain>.vercel.app` (or `*` during initial testing)

### 4. Vercel Frontend Setup
- Project Root Directory: `frontend`
- Build Command: `npm run build`
- Output Directory: `dist`
- SPA Rewrite Config: `frontend/vercel.json` (`/(.*) -> /index.html`)
- Environment Variable: `VITE_API_BASE_URL` = `https://<hf-user>-<space-name>.hf.space` (no trailing slash)

### 5. GitHub Sync (`manjusreechembeti/Fracture-AI`)
- [x] `.gitignore` excludes `.env`, `frontend/node_modules`, `frontend/dist`, `backend/models/*.pth`, `backend/models/*.onnx`.
- [ ] Pull/reconcile `origin/main` initial commit (`d9ec723`) and push verified source files (requires GitHub auth).
