# 🎥 GestureCAM — AI-Powered AR Camera Web App

> Control your camera with hand gestures. Edit photos with AI. Share instantly.

[![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react)](https://react.dev)
[![Django 6](https://img.shields.io/badge/Django-6-092E20?logo=django)](https://djangoproject.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript)](https://typescriptlang.org)
[![Tailwind v4](https://img.shields.io/badge/Tailwind-4-38BDF8?logo=tailwindcss)](https://tailwindcss.com)

---

## ✨ Features

### 🖐️ Gesture Controls
| Gesture | Action |
|---------|--------|
| 👍 Thumbs Up | Take photo (3-2-1 countdown) |
| 👋 Wave | Start/stop video recording |
| 👈👉 Swipe | Navigate between screens |
| 🤏 Pinch | Zoom in/out |
| ✊ Fist | Freeze/pause frame |
| ✌️ Peace | Switch front/rear camera |
| 👉 Finger Gun | Quick screenshot |
| 🔄 Rotation | Adjust filter intensity |

### 🎨 Camera Effects
- **Beauty Mode** — Skin smoothing, eye brightening
- **Background Blur** — Adjustable bokeh effect
- **Night Vision** — Green-tinted amplified brightness
- **Cinematic Color Grading** — 6 LUT presets (Vintage, Noir, Cyberpunk, etc.)
- **Gender Swap** — StarGAN v2 powered face transform
- **AR Face Filters** — Neon Glow, Matrix Rain, Holographic HUD, Emoji Head
- **Particle Effects** — Gesture trails, capture explosions, chromatic aberration

### 🖌️ AI Photo Editor
- **AI Auto-Enhance** — One-click intelligent improvement
- **Background Removal/Replacement** — Instant transparent PNG or scene swap
- **Style Transfer** — Oil Painting, Watercolor, Anime, Pencil Sketch, Pop Art, Pixel Art
- **Object Removal** — Paint over unwanted objects → AI inpainting
- **Super Resolution** — 2×/4× AI upscale
- **Manual Adjustments** — Brightness, Contrast, Saturation, Temperature, and more
- **Layers, Undo/Redo, Text, Stickers, Drawing**

### 💾 Save & Export
- Multi-format: PNG, JPEG, WebP, AVIF, GIF, MP4, WebM
- Resolution presets: 4K, 1080p, 720p, Custom
- Share via Web Share API, clipboard, QR code
- Batch export as ZIP
- Optional watermark, EXIF metadata

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React 19)                   │
│  Vite 8 · TypeScript · Tailwind v4 · Motion 12          │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐  │
│  │ Camera   │  │ Gesture  │  │ AI Editor            │  │
│  │ Screen   │  │ Worker   │  │ (adjustments, layers,│  │
│  │          │  │(MediaPipe│  │  crop, draw, text)    │  │
│  │ VideoFeed│  │ Hands)   │  └──────────────────────┘  │
│  │ AR Overly│  └────┬─────┘                             │
│  └────┬─────┘       │                                   │
│       │ WebSocket    │ Gesture Events                    │
│       ▼             ▼                                   │
├───────────────── REST + WS ─────────────────────────────┤
│                                                         │
│                  Backend (Django 6)                      │
│  DRF 3.17 · Channels 4.3 · Celery · ONNX Runtime       │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────────┐  │
│  │ Frame    │  │ AI       │  │ Export/Share          │  │
│  │ Consumer │  │ Registry │  │ (format, watermark,   │  │
│  │ (WS)    │  │ (ONNX)   │  │  batch, QR)           │  │
│  └──────────┘  └──────────┘  └──────────────────────┘  │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  Redis 7 (Channels + Celery)  │  PostgreSQL 15 (Media) │
└─────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites
- Docker & Docker Compose
- Node.js 20+ (for local frontend dev)
- Python 3.11+ (for local backend dev)

### 1. Clone & Configure
```bash
git clone <repo-url> gesturecam
cd gesturecam
cp .env.example .env
# Edit .env with your values
```

### 2. Start All Services
```bash
docker-compose up --build
```

### 3. Run Migrations
```bash
docker-compose exec backend python manage.py migrate
```

### 4. Download MediaPipe Model
```bash
cd frontend
mkdir -p public/models
# Download hand_landmarker.task from:
# https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task
```

### 5. Open the App
Navigate to **http://localhost:5173** and allow camera access.

---

## 🤖 Model Training (Optional)

The app works without AI models (camera + gestures still function). To enable AI features:

```bash
cd model_training
pip install -r requirements_train.txt

# Train enhancement model
python enhancement/train.py --data_root ./data/fivek/ --epochs 100
python enhancement/export_onnx.py

# Export gender swap model
python gender_swap/download_weights.py
python gender_swap/export_onnx.py

# Copy models to backend
cp enhancement/enhancement_int8.onnx ../models/enhancement.onnx
cp gender_swap/stargan_v2_gen.onnx ../models/stargan_v2_gen.onnx
cp gender_swap/female_style.npy ../models/female_style.npy
```

---

## 📁 Project Structure

```
gesturecam/
├── docker-compose.yml          # All services orchestration
├── .env.example                # Environment template
├── models/                     # ONNX model files (mounted to backend)
│
├── frontend/                   # React 19 + Vite 8 + TypeScript
│   ├── src/
│   │   ├── components/         # Camera, AR, Controls, Editor, Screens
│   │   ├── hooks/              # Custom hooks (camera, gestures, WS, editor)
│   │   ├── store/              # Zustand stores
│   │   ├── lib/                # Pure logic (classifier, particles, grading)
│   │   ├── api/                # REST API clients
│   │   ├── types/              # TypeScript interfaces
│   │   └── workers/            # Web Workers (MediaPipe)
│   └── public/models/          # MediaPipe .task files
│
├── backend/                    # Django 6 + DRF + Channels
│   ├── config/                 # Settings, ASGI, routing, Celery
│   └── apps/
│       ├── camera/             # Models, views, consumers, tasks
│       └── ai_models/          # ONNX inference modules
│
└── model_training/             # PyTorch training scripts
    ├── enhancement/            # MIRNet-Lite U-Net
    └── gender_swap/            # StarGAN v2 export
```

---

## 🛠️ Tech Stack

| Component | Technology | Version |
|-----------|-----------|---------|
| Frontend | React + TypeScript | 19.x |
| Build | Vite (Rolldown) | 8.x |
| Styling | Tailwind CSS | 4.x |
| State | Zustand | 5.x |
| Routing | React Router | 7.x |
| Animation | Motion | 12.x |
| Hand Tracking | MediaPipe Tasks Vision | 0.10.x |
| Backend | Django + DRF | 6.x |
| WebSocket | Django Channels | 4.3.x |
| Tasks | Celery + Redis | 5.x |
| AI Runtime | ONNX Runtime | 1.24.x |
| Database | PostgreSQL | 15 |
| Cache | Redis | 7 |

---

## 📄 License

MIT License — see [LICENSE](LICENSE) for details.
