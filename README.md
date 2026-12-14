# 🦴 FractureAI — Complete AI Fracture Analysis & Model Comparison Platform

### Comparative Validation of Open-Source Artificial Intelligence Models for Fracture Detection Using the MURA Dataset
*Academic Mini Project combining Medical X-Ray Image Analysis, Comparative AI Model Evaluation, Interactive Dashboards, and Report Management.*

[![React](https://img.shields.io/badge/React-19.x-10B981.svg)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.x-34D399.svg)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-073B3A.svg)](https://tailwindcss.com/)
[![ThreeUI](https://img.shields.io/badge/ThreeUI-3D_Effects-10B981.svg)](https://threeui.com/)
[![React Bits](https://img.shields.io/badge/React_Bits-Animations-34D399.svg)](https://reactbits.dev/)
[![Uiverse.io](https://img.shields.io/badge/Uiverse.io-Components-073B3A.svg)](https://uiverse.io/)
[![Flask](https://img.shields.io/badge/Flask-Backend-061F20.svg)](https://flask.palletsprojects.com/)

---

## 📋 Project Summary

**FractureAI** is a multi-page React application engineered for comparative evaluation and clinical validation of open-source artificial intelligence models on the **Stanford MURA (Musculoskeletal Radiographs)** benchmark dataset (40,005 upper-extremity radiographs across 7 anatomical regions: Shoulder, Humerus, Elbow, Forearm, Wrist, Hand, and Finger).

The platform addresses two complementary medical AI objectives:
1. **Screening & Triage Classification**: Evaluated on DenseNet-169, ResNet-50, and EfficientNet-B0 to flag global study abnormality with high sensitivity (88.0% recall).
2. **Spatial Fracture Localization**: Evaluated on YOLOv7 ONNX (trained on GRAZPEDWRI-DX) providing candidate bounding-box localization with high specificity (92.0%).

---

## 🔐 Verified Demo Authentication Credentials

The application provides prototype role-based access for both **Doctor/Researcher** and **Patient** workflows at **`http://127.0.0.1:3000/`**:

| Role | Institutional Email | Username | Password | Purpose / Permissions |
| :--- | :--- | :--- | :--- | :--- |
| **Doctor / Lead Researcher** | `researcher@mura-ai.org` | `researcher` | `mura2026` | Full clinical workstation, upload, comparative analytics, review queue |
| **Radiology Fellow** | `doctor@hospital.org` | `doctor` | `medical2026` | Study verification, clinical impression signing |
| **Patient Portal** | `patient@hospital.org` | `patient` | `patient2026` | Patient self-service, view personal studies (`PT-8821`), report download |
| **Platform Administrator** | `admin@xray.ai` | `admin` | `password123` | Server mode configuration, Colab GPU tunnel |

*New doctor and patient accounts can also be created dynamically via the `/register` route and persist in browser storage.*

---

## 🎨 Strict Medical Color Palette

In accordance with strict clinical design requirements, all components, backgrounds, borders, and animations follow this approved palette:

- **Primary Dark Teal**: `#073B3A` (Sidebar, Header, Main Cards)
- **Deep Background**: `#061F20` (Canvas and viewport backdrop)
- **Emerald Green**: `#10B981` (Active states, primary CTAs, radar pulses)
- **Light Emerald**: `#34D399` (Badges, accents, metric values)
- **Main Light Background**: `#F5F9F8` (Crisp clinical daylight theme)
- **Card Light Background**: `#FFFFFF` (Light mode cards)
- **Primary Text**: `#183B3A` (Light mode) / `#F5F9F8` (Dark mode)
- **Secondary Text**: `#64748B` (Labels, captions, units)
- **Border Tones**: `#134E4A` (Dark) / `#DCE8E5` (Light)
- **Warning Amber**: `#F59E0B` (Triage alerts, pending status)
- **Error / Abnormality Red**: `#DC2626` (Abnormal studies, fracture bounding boxes)
- **Strictly Prohibited**: Zero purple, violet, indigo, blue-violet, or harsh neons.

---

## 🏛️ Application Routes & Page Architecture

| Route | Component | Purpose |
| :--- | :--- | :--- |
| `/login` | `Login.jsx` | Split-screen login with ThreeUI 3D lattice, React Bits text reveal, and Uiverse inputs. |
| `/register` | `Register.jsx` | Full registration with Doctor / Patient role switch, validation, and terms acceptance. |
| `/forgot-password`| `ForgotPassword.jsx` | Institutional password recovery dispatch interface. |
| `/doctor/dashboard`| `DoctorDashboard.jsx`| Clinical workstation with summary stats, study tables, and model benchmark cards. |
| `/patient/dashboard`| `PatientDashboard.jsx`| Simplified patient portal showing personal studies, status, and download actions. |
| `/xray-upload` | `XrayUpload.jsx` | Drag-and-drop X-ray upload, 7 anatomical regions, presets, and validation. |
| `/analysis/:id` | `AnalysisProgress.jsx`| Step-by-step progress tracker, Uiverse radar loader, and 4 model execution cards. |
| `/results/:id` | `Results.jsx` | Multi-model side-by-side comparison, bounding-box toggle, and key findings. |
| `/analytics` | `Analytics.jsx` | Recharts grouped bar charts, ROC curves, interactive confusion matrix, and filters. |
| `/reports` | `Reports.jsx` | Searchable, filterable diagnostic archive with modal view and TXT/structured download. |
| `/doctor/review` | `DoctorReview.jsx` | Queue for clinical verification, image viewing, and doctor impressions. |
| `/profile` | `Profile.jsx` | User details, institutional affiliation, and quick role switcher. |
| `/settings` | `Settings.jsx` | Theme switcher, Python API connection test, threshold slider, and storage reset. |

---

## 🛠️ Mandatory UI Resource Integration

See [`docs/ui-components.md`](docs/ui-components.md) for full mapping.

- **Three UI ([https://threeui.com/](https://threeui.com/))**:
  - `ThreeUIBackground.jsx`: Ambient 3D particle mesh with mouse parallax and clinical scanning wave.
  - `ThreeUIHeroVisual.jsx`: Interactive 3D bone/radiograph wireframe rotating with mouse pitch & yaw.
- **React Bits ([https://reactbits.dev/](https://reactbits.dev/))**:
  - `AnimatedHeroTitle`: Letter-staggered title reveal with emerald gradient glow.
  - `DecryptedBadge`: Decrypting text effect for study identifiers and status tags.
  - `AnimatedSectionHeading`: Smooth slide-up reveal with subtitle fade.
  - `CounterNumber`: Count-up animation for numeric summary statistics.
- **Uiverse.io ([https://uiverse.io/](https://uiverse.io/))**:
  - `PulseButton`: Custom emerald gradient buttons with light-sweep hover effect.
  - `RadarLoader`: Sweeping radar scanner for radiograph analysis.
  - `SpotlightCard`: Mouse-tracking radial spotlight cards.
  - `UiverseThemeToggle`: Sliding dark teal / light emerald mode toggle.
  - `UiverseInput`: Floating typography inputs with emerald glow focus.
  - `UiverseRoleSwitch`: Segmented pill switch for Doctor / Patient selection.

---

## 🚀 Running the Application

### 1. Frontend Development Server (Port 3000)

```bash
cd frontend
npm install
npm run dev
```
The application will launch on: **`http://127.0.0.1:3000/`**

To build production bundle:
```bash
npm run build
```

### 2. Python Inference Backend (Optional / Port 5000)

The backend provides dual inference modes:
- **Mode A (Local)**: Runs PyTorch DenseNet-169 and ONNX Runtime YOLOv7 in `backend/models/`.
- **Mode B (Google Colab GPU)**: Tunnels inference to a remote Colab T4 GPU notebook.

To start the Flask backend:
```bash
cd backend
python -m venv venv
venv\Scripts\activate   # Windows
pip install -r requirements.txt
python app.py
```

*Note: If the Python backend is offline, FractureAI automatically switches to Standalone Research Prototype Mode, using verified Stanford MURA benchmark simulation so that all interactions, uploads, and comparisons remain 100% functional without breaking.*

---

## ⚠️ Mandatory Medical Research Disclaimer

> **FOR RESEARCH AND EDUCATIONAL USE ONLY.**  
> AI predictions generated by DenseNet-169, ResNet-50, EfficientNet-B0, or YOLOv7 do not constitute a medical diagnosis. MURA classification predicts study-level abnormality, not confirmed fracture. YOLOv7 was evaluated on pediatric radiographs and cannot be assumed clinically validated across all adult anatomical regions. All findings must be reviewed and confirmed by a qualified, licensed radiologist or healthcare provider.
