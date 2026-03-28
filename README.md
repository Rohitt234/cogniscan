# Cogniscan — AI-Based Early Cognitive Decline Detection

> Hackathon prototype · Multimodal cognitive load scoring using speech, facial expressions, and the Trail Making Test.

## Quick Start

### 1. Frontend
```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

### 2. Backend (optional — frontend has smart fallbacks)
```bash
cd backend
pip install -r requirements.txt
# Add your Gemini API key to backend/.env
uvicorn main:app --reload --port 8000
# → http://localhost:8000/docs
```

## Architecture
- **Frontend**: React + Vite, face-api.js (browser webcam), Web Speech API
- **Backend**: FastAPI + Google Gemini (linguistic analysis)
- **L_cog formula**: `w1·Δt_resp + w2·e_rate + w3·σ²_att` (weights: 0.4 / 0.35 / 0.25)

## Modules
| Module | Biomarkers |
|--------|-----------|
| Trail Making Test | Completion time, error count, cursor velocity variance |
| Speech Analysis | Speech rate, idea density, hesitation count, pronoun ratio |
| Face Analysis | Valence, arousal, blink rate |

## Alert Tiers
| Score | Level |
|-------|-------|
| < 0.35 | 🟢 Normal |
| 0.35–0.55 | 🟡 Informative |
| 0.55–0.75 | 🟠 Warning |
| > 0.75 | 🔴 Critical |
