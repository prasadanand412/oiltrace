# 🌊 OilTrace — Marine Oil Spill Detection, Hindcast Backtracking & Vessel Attribution

[![Python](https://img.shields.io/badge/Python-3.12-blue.svg?logo=python&logoColor=white)](https://python.org)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.12%20(CUDA%2012.8)-EE4C2C.svg?logo=pytorch&logoColor=white)](https://pytorch.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.139-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-19-61DAFB.svg?logo=react&logoColor=black)](https://react.dev)
[![Docker](https://img.shields.io/badge/Docker-Compose-2496ED.svg?logo=docker&logoColor=white)](https://www.docker.com)
[![SIH 2026](https://img.shields.io/badge/SIH%202026-NTRO%20PS%20SIH26143-orange.svg)](https://sih.gov.in)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> **Autonomous End-to-End Maritime Intelligence Platform** developed for **Smart India Hackathon (SIH) 2026** under the National Technical Research Organisation (**NTRO**) Problem Statement **SIH26143**:
> *"Leveraging satellite imagery to determine oil spills at sea along with AIS data correlations to identify the vessel responsible for the spill."*

---

## 📌 Executive Overview

Oil spills in open waters inflict catastrophic environmental damage on marine ecosystems and coastal districts. Traditional response workflows suffer from critical blind spots:
1. **Manual Satellite Inspection**: Scanning thousands of square kilometers of synthetic-aperture radar (SAR) imagery by eye is slow and error-prone.
2. **Missing Causal Link**: Identifying an oil slick on satellite radar tells responders *where the oil is now*, but not *where it came from* or *who dumped it*.
3. **Accountability Gap**: Bilge dumping and deliberate vessel discharges often happen hours before satellite detection, allowing culprit vessels to steam away undetected.

**OilTrace** closes this loop with an integrated three-stage pipeline connecting **Deep Learning Computer Vision**, **Lagrangian Ocean Physics**, and **Spatio-Temporal AIS Vessel Attribution** into a unified operational console.

```mermaid
flowchart LR
    A["🛰️ Sentinel-1 SAR Imagery"] --> B["Stage 1: U-Net Deep Learning<br/>Oil Slick Segmentation"]
    B --> C["📍 Detected Slick Coordinates<br/>& Area Statistics"]
    C --> D["Stage 2: Particle Backtracking<br/>Wind & Ocean Current Advection"]
    D --> E["🎯 Estimated Origin Point<br/>& Spatio-Temporal Window"]
    E --> F["Stage 3: AIS Attribution<br/>Suspect Vessel Scoring"]
    F --> G["📋 Ranked Culprit List<br/>& Evidence Breakdown"]
    G --> H["🖥️ Executive Command Console<br/>& Incident Workflow"]
```

---

## 🔬 The Three-Stage Investigation Pipeline

### 🛰️ Stage 1 — SAR Satellite Oil Spill Detection
- **Architecture**: PyTorch U-Net with contracting and expanding convolutional paths, skip connections, and binary sigmoid output.
- **Input**: 256×256 single-channel grayscale Sentinel-1 Synthetic Aperture Radar (SAR) tiles.
- **Model Training**: Trained for 100 epochs on Sentinel-1 SAR imagery using BCELoss and Adam optimizer with best-validation-loss tracking.
- **Performance**: Achieved **0.6630 Mean Intersection over Union (IoU)** across 839 test images.
- **Output**: Binary segmentation mask, oil pixel count, slick area ratio, and slick centroid coordinates.

### 🧭 Stage 2 — Lagrangian Drift Backtracking & Hindcasting
- **Physics Engine**: Reverse transport simulation combining meteorological wind drift (conventional 3% wind leeway factor) and ocean current advection.
- **Environmental Data**: Integrated live with the free **Open-Meteo Marine & Forecast API** (no API key required), with support for OpenDrift and Copernicus NetCDF current fields.
- **Reverse Advection**: Solves the backward transport vector equation from observation time $t_{\text{obs}}$ to origin time $t_{\text{origin}}$:
$$\vec{x}_{\text{origin}} = \vec{x}_{\text{obs}} - \int_{t_{\text{origin}}}^{t_{\text{obs}}} \left( \vec{u}_{\text{current}}(t) + 0.03 \cdot \vec{u}_{\text{wind}}(t) \right) dt$$
- **Output**: Trajectory waypoints, estimated origin coordinates, uncertainty radius polygon, and GeoJSON LineString for instant map rendering.

### 🚢 Stage 3 — AIS Vessel Attribution & Suspect Ranking
- **Correlation Engine**: Scans historical Automatic Identification System (AIS) ship position feeds within the spatio-temporal origin window computed by Stage 2.
- **Scoring Formula**:
$$\text{Score} = w_{\text{prox}} \cdot S_{\text{prox}} + w_{\text{traj}} \cdot S_{\text{traj}} + w_{\text{anom}} \cdot S_{\text{anom}} + w_{\text{type}} \cdot S_{\text{type}}$$
  - **Proximity Score ($S_{\text{prox}}$)**: Exponential distance decay based on closest approach to estimated origin.
  - **Trajectory Score ($S_{\text{traj}}$)**: Course-Over-Ground (COG) alignment heading toward or through the spill zone.
  - **Anomaly Score ($S_{\text{anom}}$)**: Detection of sudden speed drops (typical during discharge) or sharp course deviations.
  - **Vessel Type Prior ($S_{\text{type}}$)**: Weighting for high-risk classes (Crude Tankers = 1.0, Cargo = 0.8, Fishing/Passenger = 0.2-0.25).
- **Benchmark Result**: In the Persian Gulf ground-truth benchmark (2,787 reports across 20 vessels), OilTrace ranked the planted culprit vessel **MT KAVERI (MMSI 251765553)** as **Rank #1** with a composite score of **0.941** (+0.294 ahead of the runner-up).

---

## 💻 Tech Stack & Architecture

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS, Lucide Icons, Framer Motion, Context API |
| **Backend API** | FastAPI, Uvicorn, Pydantic v2, SQLite3, PyJWT, HTTPX |
| **Machine Learning** | PyTorch 2.12 (CUDA 12.8), torchvision, PIL, NumPy 2.4 |
| **Ocean Physics & AIS** | OpenDrift 1.14, Open-Meteo REST API, Pandas 3.0, Shapely |
| **DevOps & Containers**| Docker, Docker Compose, GitHub Actions CI/CD |

---

## 🚀 Quickstart Guide

### Option 1: Run with Docker Compose (Recommended)

Ensure Docker and Docker Compose are installed, then run:

```bash
# Clone the repository
git clone https://github.com/your-username/oiltrace.git
cd oiltrace

# Launch backend and frontend services
docker compose up --build
```

- **Frontend Application**: [http://localhost:3000](http://localhost:3000)
- **Backend API Docs (Swagger UI)**: [http://localhost:8001/docs](http://localhost:8001/docs)

---

### Option 2: Local Development Setup

#### 1. Backend Setup
```bash
# Navigate to backend directory
cd backend

# Create and activate virtual environment
python -m venv .venv
source .venv/bin/activate  # On Windows: .venv\Scripts\activate

# Install backend dependencies
pip install -r requirements.txt

# Start FastAPI development server (port 8001)
uvicorn main:app --host 0.0.0.0 --port 8001 --reload
```

#### 2. Frontend Setup
```bash
# In repository root
npm install

# Start Vite development server
npm run dev
```

Visit [http://localhost:5173](http://localhost:5173).

#### 3. Default Demo Credentials
The SQLite database automatically initializes on startup with pre-seeded credentials:
- **Username**: `admin`
- **Password**: `admin123`

---

### Option 3: Run Standalone ML Pipeline Demo

You can execute the entire 3-stage pipeline end-to-end directly in Python without starting the web servers:

```bash
# From repository root
python ml/pipeline.py
```

Output:
```
OilTrace full pipeline - Persian Gulf demo scenario
========================================================================
SAR image     : 0.png
Detection     : 51.5 E, 26.5 N at 2026-08-27 12:00:00
AIS data      : synthetic_ais_persian_gulf.csv

Stage 1 - detection
  oil pixel count : 52713
  oil area        : 80.43%

Stage 2 - drift trace (24 h backward, real wind + currents)
  estimated origin: 51.5125 E, 26.5260 N
  origin time     : 2026-08-26 12:00:00
  origin window   : 2026-08-26 09:00:00 -> 2026-08-26 15:00:00
  stranded early  : False

Stage 3 - attribution (13 candidate vessels ranked)
   #  MMSI       vessel             type        score      km
   1  251765553  MT KAVERI          tanker      0.940    2.59
   2  210875340  MS SAGAR           passenger   0.644   10.78
   3  327121000  MS MEGHNA          passenger   0.621   12.76
   ...
Combined result saved to ml/results/pipeline_demo_result.json
```

---

## 🧪 Automated Testing

OilTrace includes automated unit and integration tests covering the backend API, authentication, database persistence, Stage 1 U-Net inference, Stage 2 backtracking, and Stage 3 attribution:

```bash
# Run all unit and integration tests
python -m unittest discover tests -v
```

Expected output:
```
test_01_root_and_health (test_backend.TestOilTraceBackend) ... ok
test_02_auth_workflow (test_backend.TestOilTraceBackend) ... ok
test_03_simulation_and_prediction (test_backend.TestOilTraceBackend) ... ok
test_04_stage2_backtracking (test_backend.TestOilTraceBackend) ... ok
test_05_stage3_attribution (test_backend.TestOilTraceBackend) ... ok
test_06_stage1_sar_analysis (test_backend.TestOilTraceBackend) ... ok
test_stage1_model_loading_and_inference (test_ml_pipeline.TestOilTraceML) ... ok
test_stage3_ais_vessel_ranking (test_ml_pipeline.TestOilTraceML) ... ok

----------------------------------------------------------------------
Ran 8 tests in 4.100s

OK
```

Frontend production build check:
```bash
npm run build
```

---

## 📁 Repository Structure

```
oiltrace/
├── .github/workflows/ci.yml       # GitHub Actions CI (Backend & Frontend)
├── backend/                       # FastAPI application & microservices
│   ├── main.py                    # API entrypoint (17 endpoints)
│   ├── auth.py                    # PBKDF2 password hashing & JWT tokens
│   ├── schemas.py                 # Pydantic v2 data models
│   ├── Dockerfile                 # Backend container definition
│   ├── requirements.txt           # Python dependencies
│   └── services/
│       ├── sar_detection.py       # Stage 1 inference adapter
│       ├── backtracking.py        # Stage 2 reverse advection engine
│       ├── attribution.py         # Stage 3 vessel ranking adapter
│       ├── simulation.py          # Forward Lagrangian spread simulation
│       ├── environment.py         # Open-Meteo weather/marine service
│       └── prediction.py          # Coastal risk polygon calculator
├── ml/                            # ML models, pipelines & research data
│   ├── pipeline.py                # End-to-end 3-stage orchestrator
│   ├── detection/
│   │   ├── model.py               # U-Net segmentation network
│   │   ├── checkpoints/
│   │   │   └── sar_unet_best.pt   # Trained model weights (118.5 MB)
│   │   ├── data/test/sentinel/    # Sample SAR test tiles & masks
│   │   └── sar_detection_pipeline.ipynb
│   ├── drift_trace/
│   │   ├── model.py               # OpenDrift Lagrangian drift model
│   │   └── drift_trace_pipeline.ipynb
│   ├── attribution/
│   │   ├── attribution.py         # AIS trajectory proximity & anomaly ranking
│   │   ├── data/
│   │   │   ├── synthetic_ais_persian_gulf.csv
│   │   │   └── synthetic_ais_persian_gulf_ground_truth.json
│   │   └── attribution_pipeline.ipynb
│   └── results/                   # Evaluation results & loss curves
├── src/                           # React 19 Frontend application
│   ├── components/
│   │   ├── Landing/               # Multi-section public landing page
│   │   ├── Authentication/        # Login and registration forms
│   │   └── Dashboard/pages/       # Investigation console & command views
│   ├── store/
│   │   ├── AuthContext.jsx        # JWT session provider
│   │   └── InvestigationContext.jsx # Multi-stage investigation workflow state
│   └── services/api.js            # Unified API client
├── tests/                         # Automated test suite
│   ├── test_backend.py            # API endpoint integration tests
│   └── test_ml_pipeline.py        # ML and AIS attribution tests
├── docker-compose.yml             # Container orchestration
├── frontend.Dockerfile            # Frontend container definition
├── package.json                   # Node.js dependencies & build scripts
└── vite.config.js                 # Vite bundler configuration
```

---

## 🏆 SIH 2026 Team & Acknowledgments

- **Prasad Anand** — ML Model Architect (Stage 1 U-Net Detection & Stage 2 Drift Trace)
- **Nishad Fulzele** — ML/Data Engineer (Stage 3 AIS Pipeline & Data Fetching)
- **Harsh Borse** — Backend Developer (FastAPI Infrastructure & Services)
- **Gaurav Patel** — UI/UX & Frontend Developer (React Interface & Visualizations)
- **Areen Bagwan** — Research, Dataset Validation & Documentation

Special thanks to the **National Technical Research Organisation (NTRO)** and the **Smart India Hackathon (SIH) 2026** organizing committee.

---

## 📄 License
This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.
