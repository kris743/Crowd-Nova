# 🏛️ SIMHASTHA SMART – Development Guide

> **Final Year Project** | AI-Powered Crowd Management & Public Safety Platform  
> **Developer:** Beginner-Friendly Step-by-Step Guide  
> **Last Updated:** 2026-11-24

---

## 📋 Table of Contents

1. [Project Overview](#project-overview)
2. [Environment Summary](#environment-summary)
3. [Project Structure](#project-structure)
4. [Technology Stack](#technology-stack)
5. [How to Run](#how-to-run)
6. [Module Development Order](#module-development-order)
7. [API Reference](#api-reference)
8. [Database Schema](#database-schema)
9. [Troubleshooting](#troubleshooting)
10. [Glossary for Beginners](#glossary-for-beginners)

---

## 🎯 Project Overview

**SIMHASTHA SMART** is a smart city command centre application built to manage large religious gatherings (like Kumbh Mela / Simhastha). It uses:

- **AI (YOLO11n)** to count people via webcam
- **QR Codes** to register and track visitors
- **Real-time dashboards** to monitor crowd
- **GPS tracking** for ambulances
- **Emergency alerts** for safety officers

---

## 💻 Environment Summary

| Component | Version | Status |
|-----------|---------|--------|
| OS | Windows 11 | ✅ |
| Python | 3.12.10 | ✅ Already installed |
| pip | 25.0.1 | ✅ Already installed |
| Node.js | 22.16.0 | ✅ Already installed |
| npm | 10.9.2 | ✅ Already installed |
| FastAPI | 0.136.0 | ✅ Already installed |
| OpenCV | 4.13.0.92 | ✅ Already installed |
| Git | 2.49.0 | ✅ Already installed |
| pnpm | — | ⚠️ Not installed (using npm) |
| Ultralytics (YOLO) | — | 🔄 To be installed in Phase 7 |

> **Note:** We will use `npm` instead of `pnpm` since pnpm is not installed.

---

## 📁 Project Structure

```
d:\Crowd Nova\
│
├── backend\                    ← Python FastAPI server
│   ├── main.py                 ← App entry point
│   ├── database.py             ← SQLite connection setup
│   ├── models.py               ← Database table definitions
│   ├── requirements.txt        ← Python packages list
│   ├── simhastha.db            ← SQLite database file (auto-created)
│   │
│   ├── routers\                ← API route handlers (one per module)
│   │   ├── visitors.py         ← Visitor registration & QR
│   │   ├── scanner.py          ← QR scan, entry/exit
│   │   ├── dashboard.py        ← Admin statistics
│   │   ├── crowd_ai.py         ← YOLO detection endpoints
│   │   ├── lost_found.py       ← Missing persons
│   │   ├── emergency.py        ← Emergency alerts
│   │   └── ambulance.py        ← Ambulance GPS tracking
│   │
│   └── uploads\                ← Uploaded images (photos, videos)
│
├── frontend\                   ← React + Vite app
│   ├── src\
│   │   ├── main.jsx            ← React entry point
│   │   ├── App.jsx             ← Router + layout
│   │   ├── index.css           ← Global styles + Tailwind
│   │   │
│   │   ├── pages\              ← Full-page views
│   │   │   ├── Dashboard.jsx
│   │   │   ├── VisitorRegistration.jsx
│   │   │   ├── QRScanner.jsx
│   │   │   ├── CrowdAI.jsx
│   │   │   ├── LostFound.jsx
│   │   │   ├── Emergency.jsx
│   │   │   └── AmbulanceTrack.jsx
│   │   │
│   │   ├── components\         ← Reusable UI pieces
│   │   │   ├── Navbar.jsx
│   │   │   ├── Sidebar.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── AlertBanner.jsx
│   │   │   └── MapView.jsx
│   │   │
│   │   └── api\                ← API call functions
│   │       └── index.js
│   │
│   ├── public\
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
├── DEVELOPMENT_GUIDE.md        ← This file
├── PROJECT_STATUS.md           ← Current build status
└── README.md                   ← Quick start guide
```

---

## 🛠️ Technology Stack

### Why these technologies? (Beginner Explanation)

| Technology | What it does | Why we use it |
|------------|--------------|---------------|
| **React** | Builds the visual website | Most popular UI framework, component-based |
| **Vite** | Runs React during development | Super fast, modern build tool |
| **Tailwind CSS** | Styles the UI | Write styles directly in HTML classes |
| **FastAPI** | Python web server | Very fast, auto-generates API docs |
| **SQLite** | Database | Zero-setup database, stored as one file |
| **YOLO11n** | AI person detection | Smallest YOLO model, runs on CPU |
| **OpenCV** | Webcam/video reading | Industry standard for computer vision |
| **Leaflet** | Interactive maps | Free, open-source map library |
| **Recharts** | Charts & graphs | Built for React, easy to use |
| **QR Library** | QR code generate/scan | Browser-based, no extra hardware needed |

---

## ▶️ How to Run (After Full Setup)

### Start the Backend (Python server)
```powershell
cd "d:\Crowd Nova\backend"
python -m uvicorn main:app --reload --port 8000
```

### Start the Frontend (React app)
```powershell
cd "d:\Crowd Nova\frontend"
npm run dev
```

### Then open your browser:
- **Frontend App:** http://localhost:5173
- **Backend API Docs:** http://localhost:8000/docs
- **Backend API (raw):** http://localhost:8000

> You need BOTH terminals running at the same time.

---

## 📦 Module Development Order

| Phase | Module | Status |
|-------|--------|--------|
| 1 | Environment & Project Setup | 🔄 In Progress |
| 2 | Frontend + Backend Scaffold | ⏳ Pending |
| 3 | Database & Authentication | ⏳ Pending |
| 4 | Visitor Registration & QR | ⏳ Pending |
| 5 | QR Scanner & Entry/Exit | ⏳ Pending |
| 6 | Admin Dashboard | ⏳ Pending |
| 7 | YOLO AI Crowd Counting | ⏳ Pending |
| 8 | Lost & Found | ⏳ Pending |
| 9 | Emergency Management | ⏳ Pending |
| 10 | Ambulance Tracking | ⏳ Pending |
| 11 | Integration & Testing | ⏳ Pending |

---

## 🗄️ Database Schema (Overview)

All data is stored in a single SQLite file: `backend/simhastha.db`

### Tables:
1. **visitors** – Name, age, phone, address, visitor_id, family_id, QR code
2. **scan_logs** – Visitor ID, checkpoint, timestamp, entry/exit
3. **crowd_counts** – Zone, timestamp, count, status
4. **missing_persons** – Name, description, photo, status, last_seen
5. **emergencies** – Type, location, priority, status, assigned_team
6. **ambulances** – Driver name, vehicle no, lat, lng, status

---

## 🔌 API Reference

All API endpoints are available at `http://localhost:8000`

Auto-generated interactive docs: `http://localhost:8000/docs`

### Visitors
- `POST /visitors/register` – Register a new visitor
- `GET /visitors/{visitor_id}` – Get visitor details
- `GET /visitors/` – List all visitors

### Scanner
- `POST /scanner/scan` – Process a QR scan (entry/exit)
- `GET /scanner/logs` – Get all scan history

### Dashboard
- `GET /dashboard/stats` – Get summary statistics

### Emergency
- `POST /emergency/report` – Report an emergency
- `GET /emergency/list` – List all emergencies

---

## 🐛 Troubleshooting

### "Module not found" error in Python
```powershell
cd "d:\Crowd Nova\backend"
pip install -r requirements.txt
```

### "npm: command not found"
Node.js is already installed (v22). Open a new PowerShell window.

### "CORS error" in browser
The backend has CORS enabled for `localhost:5173`. Make sure both servers are running.

### YOLO webcam shows black screen
Check if another app is using the webcam. Close browser tabs that might have camera access.

### SQLite database locked
Close all Python processes and restart the backend.

---

## 📖 Glossary for Beginners

| Term | Simple Explanation |
|------|--------------------|
| **API** | A messenger between frontend and backend. Frontend asks, backend answers. |
| **REST API** | A standard way to build APIs using HTTP (GET, POST, PUT, DELETE) |
| **CORS** | A browser security rule. We enable it so React (port 5173) can talk to FastAPI (port 8000) |
| **SQLite** | A database stored as a single `.db` file on your hard drive |
| **YOLO** | "You Only Look Once" – an AI model that detects objects in one pass |
| **QR Code** | A 2D barcode. We encode visitor ID into it and scan it at checkpoints |
| **Vite** | A development server for React that auto-reloads when you save files |
| **Tailwind CSS** | A CSS framework where you apply styles using class names like `bg-blue-900` |
| **Component** | A reusable piece of UI in React (like a button, card, or form) |
| **Router** | In React, navigates between pages. In FastAPI, handles specific API paths. |
| **WebSocket** | Like a phone call between browser and server – real-time, two-way communication |
| **GPS** | Browser API (`navigator.geolocation`) that gives latitude/longitude |
| **Bounding Box** | A rectangle YOLO draws around detected people in video |
| **FPS** | Frames Per Second – how many video frames are processed each second |
