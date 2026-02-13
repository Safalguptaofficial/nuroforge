<p align="center">
  <img src="https://img.shields.io/badge/Status-Active-brightgreen?style=for-the-badge" alt="Status">
  <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" alt="License">
  <img src="https://img.shields.io/badge/Version-1.0.0-orange?style=for-the-badge" alt="Version">
</p>

<h1 align="center">🌾 NuroForge — CropTrace</h1>

<p align="center">
  <strong>End-to-End Food Supply Chain Traceability powered by Blockchain, IoT & AI</strong>
</p>

<p align="center">
  Track every crop batch from farm to fork. Prevent fraud. Ensure fairness. Build trust.
</p>

---

## 🧠 The Problem

> **$40 billion** is lost annually to food supply chain fraud. Farmers get underpaid. Consumers get deceived. Middlemen operate in the shadows.

**NuroForge CropTrace** solves this by creating an **immutable, real-time digital trail** for every crop batch — from the moment a seed is planted to the second a consumer scans the product on a grocery shelf.

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| 🌱 **Farm-to-Fork Tracking** | Every batch is tracked through planting, harvesting, transport, and delivery |
| 📡 **IoT Sensor Integration** | ESP32-based devices capture real-time temperature, humidity, and GPS data |
| 🔗 **Blockchain Immutability** | All events are hashed and recorded on-chain via Solidity smart contracts |
| 🤖 **AI-Powered Pricing** | Fair price engine analyzes market data, quality scores, and seasonal trends |
| 🔍 **Consumer Verification** | Anyone can scan a QR code or enter a Batch ID to verify product authenticity |
| 🚨 **Fraud Detection** | Cold chain breaks, route deviations, and data tampering are flagged instantly |
| 📊 **Role-Based Dashboards** | Dedicated views for Farmers, Buyers, and Admins with real-time analytics |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      FRONTEND                           │
│            React + Vite + Framer Motion                 │
│    Landing Page │ Dashboards │ Verify │ Login           │
└────────────────────────┬────────────────────────────────┘
                         │ REST API
┌────────────────────────┼────────────────────────────────┐
│                   BACKEND (FastAPI)                      │
│  ┌──────────┐ ┌──────────┐ ┌────────┐ ┌─────────────┐  │
│  │   Auth   │ │   Crop   │ │   AI   │ │  Ingestion  │  │
│  │ Service  │ │ Service  │ │Service │ │   Service   │  │
│  │ :8000    │ │ :8002    │ │ :8003  │ │   :8001     │  │
│  └──────────┘ └──────────┘ └────────┘ └──────┬──────┘  │
│                                              │ MQTT     │
│  ┌──────────────────┐                  ┌─────┴──────┐  │
│  │   Blockchain     │                  │  Mosquitto  │  │
│  │   Service :8004  │                  │   Broker    │  │
│  └────────┬─────────┘                  └────────────┘  │
└───────────┼─────────────────────────────────────────────┘
            │ Web3 / JSON-RPC
┌───────────┼─────────────────────────────────────────────┐
│    BLOCKCHAIN LAYER (Hardhat / Solidity)                 │
│  ┌──────────────────┐  ┌─────────────────────────┐      │
│  │ CropSupplyChain  │  │  Certification.sol      │      │
│  │     .sol         │  │  (Quality Certificates) │      │
│  └──────────────────┘  └─────────────────────────┘      │
└─────────────────────────────────────────────────────────┘
            │
┌───────────┼─────────────────────────────────────────────┐
│     INFRASTRUCTURE                                       │
│  PostgreSQL 15  │  Redis 7  │  Eclipse Mosquitto         │
└─────────────────────────────────────────────────────────┘
```

---

## 📂 Project Structure

```
nuroforge/
├── frontend/                   # React + Vite application
│   └── src/
│       ├── LandingPage.jsx     # Premium scroll-based landing experience
│       ├── LandingPage.css     # Landing page styles & design tokens
│       ├── App.jsx             # Root component with routing
│       ├── api.js              # API client for all services
│       └── components/
│           ├── Login.jsx           # Authentication page
│           ├── DashboardFarmer.jsx # Farmer: create & manage batches
│           ├── DashboardBuyer.jsx  # Buyer: search & verify batches
│           ├── DashboardAdmin.jsx  # Admin: system oversight
│           ├── VerifyPage.jsx      # Public batch verification
│           └── SensorChart.jsx     # Real-time IoT sensor charts
│
├── backend/                    # FastAPI microservices
│   ├── auth-service/           # JWT authentication & user management
│   ├── crop-service/           # Batch lifecycle & QR generation
│   ├── ai-service/             # Fair pricing engine & quality scoring
│   ├── ingestion-service/      # MQTT subscriber & sensor data processing
│   ├── blockchain-service/     # Web3 bridge to smart contracts
│   └── shared/                 # Shared models & database config
│
├── blockchain/                 # Hardhat project
│   ├── contracts/
│   │   ├── CropSupplyChain.sol     # Batch registration & event logging
│   │   └── Certification.sol       # Quality certificates on-chain
│   └── scripts/
│       └── deploy.js               # Contract deployment script
│
├── firmware/                   # ESP32 IoT device firmware (C++)
│   └── esp32/main.cpp
│
├── ops/                        # DevOps configuration
│   └── mosquitto/              # MQTT broker config
│
├── scripts/                    # Utility scripts
│   └── simulate_device.py      # IoT device simulator
│
├── docker-compose.yml          # Full-stack orchestration
├── setup_mac.sh                # macOS setup script
└── .gitignore
```

---

## 🚀 Quick Start

### Prerequisites

- **Node.js** 18+ & npm/yarn
- **Python** 3.9+
- **Docker** & Docker Compose

### 1. Clone the Repository

```bash
git clone https://github.com/Safalguptaofficial/nuroforge.git
cd nuroforge
```

### 2. Start Infrastructure & Backend

```bash
docker-compose up -d --build
```

This starts PostgreSQL, Redis, Mosquitto, and all 5 backend microservices.

### 3. Deploy Smart Contracts

```bash
cd blockchain
npm install
npx hardhat node                                    # Terminal 1
npx hardhat run scripts/deploy.js --network localhost  # Terminal 2
cd ..
```

### 4. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Access at **http://localhost:3000**

### 5. Simulate IoT Data (Optional)

```bash
pip install paho-mqtt cryptography
python scripts/simulate_device.py
```

---

## 🔑 Demo Credentials

| Role | Username | Password |
|------|----------|----------|
| 👨‍🌾 Farmer | `farmer` | `password` |
| 🛒 Buyer | `buyer` | `password` |

---

## 🛠️ Tech Stack

| Layer | Technologies |
|-------|-------------|
| **Frontend** | React 18, Vite, Framer Motion, Lucide Icons, Recharts |
| **Backend** | Python, FastAPI, SQLAlchemy, Pydantic, JWT |
| **Blockchain** | Solidity, Hardhat, Ethers.js, Web3 |
| **IoT** | ESP32, MQTT (Mosquitto), C++ |
| **AI/ML** | Scikit-learn, NumPy (Fair Pricing & Quality Scoring) |
| **Database** | PostgreSQL 15, Redis 7 |
| **DevOps** | Docker, Docker Compose |

---

## 📱 Screenshots

### Landing Page — Hero Section
The premium landing page uses scroll-based storytelling to explain the value proposition:

- **Hero**: Full-screen parallax farm imagery with gradient text
- **The Hidden Problem**: Emotional narrative about food fraud
- **Digital Witness**: IoT sensor showcase with feature highlights
- **Live Journey Timeline**: Visual tracker from farm to shelf
- **Fraud Detection**: Real-time cold chain break alerts
- **Fair Price AI**: Transparent pricing engine
- **Blockchain Trust**: Immutable record visualization
- **Consumer Verification**: QR scan experience
- **Impact Stats**: Platform metrics and outcomes

### Verification Flow
Enter any Batch ID to see the full journey — authenticity badge, batch metadata, and complete timeline of events.

### Farmer Dashboard
Create new batches, track crop lifecycle events, and monitor IoT sensor readings with real-time charts.

---

## 🔒 Security

- **JWT Authentication** with role-based access control
- **Signed MQTT Messages** — IoT devices use cryptographic signatures
- **Blockchain Immutability** — On-chain records cannot be altered
- **CORS Protection** — Configured per-service

---

## 📄 API Endpoints

| Service | Port | Key Endpoints |
|---------|------|---------------|
| **Auth** | 8000 | `POST /register`, `POST /login`, `GET /me` |
| **Crop** | 8002 | `POST /batches`, `GET /batches/{id}`, `POST /events` |
| **AI** | 8003 | `POST /predict-price`, `POST /quality-score` |
| **Ingestion** | 8001 | MQTT subscriber (automatic), `GET /sensor-data/{batch_id}` |
| **Blockchain** | 8004 | `POST /record-event`, `GET /verify/{batch_id}` |

---

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📜 License

This project is licensed under the MIT License — see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  Built with ❤️ by <strong>Safal Gupta</strong>
</p>

<p align="center">
  <a href="https://github.com/Safalguptaofficial">GitHub</a>
</p>
