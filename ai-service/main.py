"""
Simhastha Smart — AI Crowd Intelligence Service
FastAPI server with WebSocket for real-time crowd detection, tracking, and analytics.

Run: uvicorn main:app --host 0.0.0.0 --port 8001 --reload
"""
import os
import sys
import json
import time
import uuid
import asyncio
import base64
import logging
from pathlib import Path
from typing import Optional, Dict
from datetime import datetime

import cv2
import numpy as np
from fastapi import FastAPI, WebSocket, WebSocketDisconnect, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

# Add project root to path
sys.path.insert(0, os.path.dirname(__file__))
import config
from models.detector import YOLODetector
from models.tracker import LineCounter, FlowAnalyzer
from models.heatmap import HeatmapGenerator
from models.density import CSRNetEstimator
from utils.predictor import CrowdPredictor
from utils import supabase_client as db

# ─── Logging ────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(name)s] %(levelname)s: %(message)s")
logger = logging.getLogger("ai-service")

# ─── FastAPI App ─────────────────────────────────────────────────────────────
app = FastAPI(title="Simhastha Smart AI Service", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── Global Models (lazy loaded) ────────────────────────────────────────────
detector: Optional[YOLODetector] = None
csrnet: Optional[CSRNetEstimator] = None

def get_detector() -> YOLODetector:
    global detector
    if detector is None:
        detector = YOLODetector(
            model_name=config.YOLO_MODEL,
            confidence=config.YOLO_CONFIDENCE,
            iou=config.YOLO_IOU,
        )
        detector.load()
    return detector

def get_csrnet() -> CSRNetEstimator:
    global csrnet
    if csrnet is None:
        csrnet = CSRNetEstimator(config.CSRNET_WEIGHTS_PATH)
    return csrnet


def classify_density(count: int, camera_config: Dict = None) -> str:
    """Classify crowd density based on configurable thresholds."""
    if camera_config:
        low = camera_config.get("density_low", 20)
        mod = camera_config.get("density_moderate", 50)
        high = camera_config.get("density_high", 100)
    else:
        low, mod, high = 20, 50, 100

    if count <= low:
        return "LOW"
    elif count <= mod:
        return "MODERATE"
    elif count <= high:
        return "HIGH"
    else:
        return "CRITICAL"


def frame_to_base64(frame: np.ndarray, quality: int = 70) -> str:
    """Encode a frame as base64 JPEG."""
    _, buffer = cv2.imencode('.jpg', frame, [cv2.IMWRITE_JPEG_QUALITY, quality])
    return base64.b64encode(buffer).decode('utf-8')


def base64_to_frame(b64: str) -> np.ndarray:
    """Decode a base64 JPEG to a frame."""
    data = base64.b64decode(b64)
    arr = np.frombuffer(data, np.uint8)
    return cv2.imdecode(arr, cv2.IMREAD_COLOR)


# ─── Health Check ────────────────────────────────────────────────────────────
@app.get("/")
async def root():
    return {
        "service": "Simhastha Smart AI Crowd Intelligence",
        "status": "running",
        "yolo_model": config.YOLO_MODEL,
        "csrnet_available": get_csrnet().is_available,
        "endpoints": ["/ws/detect", "/api/upload", "/api/cameras", "/api/analytics", "/api/alerts"],
    }


# ─── Video Upload ────────────────────────────────────────────────────────────
@app.post("/api/upload")
async def upload_video(file: UploadFile = File(...)):
    """Upload a video file for processing."""
    video_id = str(uuid.uuid4())[:8]
    ext = Path(file.filename).suffix or ".mp4"
    save_path = os.path.join(config.UPLOAD_DIR, f"{video_id}{ext}")

    with open(save_path, "wb") as f:
        content = await file.read()
        f.write(content)

    # Verify it's a valid video
    cap = cv2.VideoCapture(save_path)
    if not cap.isOpened():
        os.remove(save_path)
        raise HTTPException(400, "Invalid video file")

    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    cap.release()

    return {
        "video_id": video_id,
        "filename": file.filename,
        "path": save_path,
        "fps": fps,
        "total_frames": frames,
        "resolution": f"{width}x{height}",
        "duration_seconds": round(frames / fps, 1) if fps > 0 else 0,
    }


# ─── Camera CRUD ─────────────────────────────────────────────────────────────
@app.get("/api/cameras")
async def list_cameras():
    return db.get_cameras()

@app.post("/api/cameras")
async def add_camera(camera: Dict):
    db.add_camera(camera)
    return {"status": "created"}

@app.put("/api/cameras/{camera_id}")
async def update_camera(camera_id: str, updates: Dict):
    db.update_camera(camera_id, updates)
    return {"status": "updated"}


# ─── Analytics ───────────────────────────────────────────────────────────────
@app.get("/api/analytics")
async def get_analytics(camera_id: Optional[str] = None, limit: int = 100):
    return db.get_analytics_history(camera_id, limit)

@app.get("/api/alerts")
async def get_alerts(limit: int = 20):
    return db.get_active_alerts(limit)


# ─── WebSocket: Real-time Detection ─────────────────────────────────────────
@app.websocket("/ws/detect")
async def websocket_detect(websocket: WebSocket):
    """
    WebSocket endpoint for real-time crowd detection.

    Client sends:
        {"type": "start_video", "video_id": "abc123", "camera_id": "CAM-GATE1", "config": {...}}
        {"type": "frame", "data": "base64...", "camera_id": "CAM-GATE1"}
        {"type": "stop"}

    Server sends:
        {"type": "result", "frame": "base64...", "heatmap": "base64...", "stats": {...}, "detections": [...], "alerts": [...]}
        {"type": "status", "message": "..."}
        {"type": "error", "message": "..."}
    """
    await websocket.accept()
    logger.info("WebSocket client connected")

    det = get_detector()
    heatmap_gen = HeatmapGenerator()
    line_counter = LineCounter()
    flow_analyzer = FlowAnalyzer()
    predictor = CrowdPredictor()
    max_count = 0
    frame_count = 0
    start_time = time.time()
    last_save_time = time.time()
    last_alert_time: Dict[str, float] = {}

    # Get camera config
    camera_config = None
    camera_id = "default"

    try:
        while True:
            raw = await websocket.receive_text()
            msg = json.loads(raw)
            msg_type = msg.get("type", "")

            if msg_type == "stop":
                await websocket.send_json({"type": "status", "message": "Detection stopped"})
                break

            elif msg_type == "start_video":
                # Process an uploaded video
                video_id = msg.get("video_id", "")
                camera_id = msg.get("camera_id", "default")
                cam_config = msg.get("config", {})

                # Find video file
                video_path = None
                for f in os.listdir(config.UPLOAD_DIR):
                    if f.startswith(video_id):
                        video_path = os.path.join(config.UPLOAD_DIR, f)
                        break

                if not video_path or not os.path.exists(video_path):
                    await websocket.send_json({"type": "error", "message": f"Video {video_id} not found"})
                    continue

                # Update line counter config
                line_y = cam_config.get("counting_line_y", config.DEFAULT_LINE_POSITION)
                line_counter = LineCounter(line_y=line_y)

                # Fetch camera config from DB
                cameras = db.get_cameras()
                camera_config = next((c for c in cameras if c["camera_id"] == camera_id), None)

                cap = cv2.VideoCapture(video_path)
                if not cap.isOpened():
                    await websocket.send_json({"type": "error", "message": "Failed to open video"})
                    continue

                await websocket.send_json({"type": "status", "message": f"Processing video {video_id}..."})

                skip = max(1, int(cam_config.get("skip_frames", config.SKIP_FRAMES)))
                video_frame_idx = 0

                while cap.isOpened():
                    ret, frame = cap.read()
                    if not ret:
                        break

                    video_frame_idx += 1
                    if video_frame_idx % skip != 0:
                        continue

                    # Resize for performance
                    h, w = frame.shape[:2]
                    scale = config.PROCESS_WIDTH / max(w, 1)
                    if scale < 1:
                        frame = cv2.resize(frame, (config.PROCESS_WIDTH, int(h * scale)))

                    # Detect + Track
                    detections = det.detect_and_track(frame, persist=True)
                    person_count = len(detections)
                    frame_count += 1

                    # Update counters
                    new_entries, new_exits = line_counter.update(detections, frame.shape[0])
                    now = time.time()
                    for _ in range(new_entries):
                        flow_analyzer.record_entry(now)
                    for _ in range(new_exits):
                        flow_analyzer.record_exit(now)

                    # Update max
                    max_count = max(max_count, person_count)

                    # Update predictor
                    predictor.record(person_count, now)

                    # Density
                    density = classify_density(person_count, camera_config)

                    # Heatmap
                    heatmap = heatmap_gen.update(detections, frame.shape[:2])

                    # Draw on frame
                    annotated = det.draw_detections(frame, detections, show_ids=True)
                    annotated = line_counter.draw_line(annotated)

                    # Create heatmap overlay
                    heatmap_frame = heatmap_gen.overlay(frame, heatmap, alpha=0.4)

                    # FPS
                    elapsed = max(now - start_time, 0.001)
                    fps = frame_count / elapsed

                    # Predictions
                    predictions = predictor.predict()

                    # Alerts
                    alerts = []
                    if density in ("HIGH", "CRITICAL"):
                        alert_key = f"{density}_{camera_id}"
                        if now - last_alert_time.get(alert_key, 0) > config.ALERT_COOLDOWN_SECONDS:
                            alert_msg = f"{'⚠️' if density == 'HIGH' else '🚨'} {density} crowd density at {camera_id}: {person_count} people detected"
                            alerts.append({"type": f"{density}_DENSITY", "severity": "warning" if density == "HIGH" else "critical", "message": alert_msg})
                            last_alert_time[alert_key] = now
                            db.save_alert(camera_id, f"{density}_DENSITY", "warning" if density == "HIGH" else "critical", alert_msg, person_count, density)

                    # Save analytics periodically (every 10 seconds)
                    if now - last_save_time > 10:
                        db.save_analytics(camera_id, person_count, density, line_counter.entry_count, line_counter.exit_count, line_counter.entry_count - line_counter.exit_count, max_count, fps)
                        last_save_time = now

                    # Send result
                    result = {
                        "type": "result",
                        "frame": frame_to_base64(annotated),
                        "heatmap": frame_to_base64(heatmap_frame),
                        "stats": {
                            "count": person_count,
                            "person_count": person_count,
                            "density": density,
                            "entries": line_counter.entry_count,
                            "entry_count": line_counter.entry_count,
                            "exits": line_counter.exit_count,
                            "exit_count": line_counter.exit_count,
                            "net_flow": line_counter.entry_count - line_counter.exit_count,
                            "max_count": max_count,
                            "fps": round(fps, 1),
                            "entry_rate": round(flow_analyzer.entries_per_minute, 1),
                            "entries_per_min": round(flow_analyzer.entries_per_minute, 1),
                            "exit_rate": round(flow_analyzer.exits_per_minute, 1),
                            "exits_per_min": round(flow_analyzer.exits_per_minute, 1),
                            "predictions": {str(k): v for k, v in predictions.items()},
                            "tracked_ids": [d["id"] for d in detections if d.get("id", -1) >= 0],
                        },
                        "detections": detections[:50],  # limit for bandwidth
                        "alerts": alerts,
                        "frame_index": video_frame_idx,
                    }
                    await websocket.send_json(result)

                    # Small delay to not overwhelm the client
                    await asyncio.sleep(0.03)

                cap.release()
                # Final save
                db.save_analytics(camera_id, person_count, density, line_counter.entry_count, line_counter.exit_count, line_counter.entry_count - line_counter.exit_count, max_count, fps)
                await websocket.send_json({"type": "status", "message": "Video processing complete"})

            elif msg_type == "frame":
                # Process a single webcam frame
                b64 = msg.get("data", "")
                camera_id = msg.get("camera_id", "default")
                cam_config = msg.get("config", {})

                if not b64:
                    continue

                frame = base64_to_frame(b64)
                if frame is None:
                    continue

                # Update line config
                line_y = cam_config.get("counting_line_y", config.DEFAULT_LINE_POSITION)
                if line_counter.line_y != line_y:
                    line_counter.line_y = line_y

                # Fetch camera config from DB (cache it)
                if camera_config is None or camera_config.get("camera_id") != camera_id:
                    cameras = db.get_cameras()
                    camera_config = next((c for c in cameras if c["camera_id"] == camera_id), None)

                # Resize
                h, w = frame.shape[:2]
                scale = config.PROCESS_WIDTH / max(w, 1)
                if scale < 1:
                    frame = cv2.resize(frame, (config.PROCESS_WIDTH, int(h * scale)))

                # Detect + Track
                detections = det.detect_and_track(frame, persist=True)
                person_count = len(detections)
                frame_count += 1

                # Counters
                new_entries, new_exits = line_counter.update(detections, frame.shape[0])
                now = time.time()
                for _ in range(new_entries):
                    flow_analyzer.record_entry(now)
                for _ in range(new_exits):
                    flow_analyzer.record_exit(now)

                max_count = max(max_count, person_count)
                predictor.record(person_count, now)
                density = classify_density(person_count, camera_config)
                heatmap = heatmap_gen.update(detections, frame.shape[:2])

                # Draw
                annotated = det.draw_detections(frame, detections, show_ids=True)
                annotated = line_counter.draw_line(annotated)
                heatmap_frame = heatmap_gen.overlay(frame, heatmap, alpha=0.4)

                elapsed = max(now - start_time, 0.001)
                fps = frame_count / elapsed
                predictions = predictor.predict()

                # Alerts
                alerts = []
                if density in ("HIGH", "CRITICAL"):
                    alert_key = f"{density}_{camera_id}"
                    if now - last_alert_time.get(alert_key, 0) > config.ALERT_COOLDOWN_SECONDS:
                        alert_msg = f"{'⚠️' if density == 'HIGH' else '🚨'} {density} density: {person_count} people"
                        alerts.append({"type": f"{density}_DENSITY", "severity": "warning" if density == "HIGH" else "critical", "message": alert_msg})
                        last_alert_time[alert_key] = now
                        db.save_alert(camera_id, f"{density}_DENSITY", "warning" if density == "HIGH" else "critical", alert_msg, person_count, density)

                # Save periodically
                if now - last_save_time > 10:
                    db.save_analytics(camera_id, person_count, density, line_counter.entry_count, line_counter.exit_count, line_counter.entry_count - line_counter.exit_count, max_count, fps)
                    last_save_time = now

                result = {
                    "type": "result",
                    "frame": frame_to_base64(annotated),
                    "heatmap": frame_to_base64(heatmap_frame),
                    "stats": {
                        "count": person_count,
                        "person_count": person_count,
                        "density": density,
                        "entries": line_counter.entry_count,
                        "entry_count": line_counter.entry_count,
                        "exits": line_counter.exit_count,
                        "exit_count": line_counter.exit_count,
                        "net_flow": line_counter.entry_count - line_counter.exit_count,
                        "max_count": max_count,
                        "fps": round(fps, 1),
                        "entry_rate": round(flow_analyzer.entries_per_minute, 1),
                        "entries_per_min": round(flow_analyzer.entries_per_minute, 1),
                        "exit_rate": round(flow_analyzer.exits_per_minute, 1),
                        "exits_per_min": round(flow_analyzer.exits_per_minute, 1),
                        "predictions": {str(k): v for k, v in predictions.items()},
                        "tracked_ids": [d["id"] for d in detections if d.get("id", -1) >= 0],
                    },
                    "detections": detections[:50],
                    "alerts": alerts,
                }
                await websocket.send_json(result)

    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    except Exception as e:
        logger.exception(f"WebSocket error: {e}")
        try:
            await websocket.send_json({"type": "error", "message": str(e)})
        except:
            pass


# ─── CSRNet endpoint ─────────────────────────────────────────────────────────
@app.post("/api/csrnet/estimate")
async def csrnet_estimate(file: UploadFile = File(...)):
    """Estimate crowd count using CSRNet on a single image."""
    estimator = get_csrnet()
    if not estimator.is_available:
        return {"error": "CSRNet not available. Download weights to ai-service/weights/csrnet_shanghai.pth"}

    content = await file.read()
    arr = np.frombuffer(content, np.uint8)
    frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    if frame is None:
        raise HTTPException(400, "Invalid image")

    density_map, count = estimator.estimate(frame)
    heatmap = estimator.generate_heatmap(density_map)

    return {
        "method": "csrnet",
        "estimated_count": count,
        "density_heatmap": frame_to_base64(heatmap) if heatmap is not None else None,
    }


# ─── Main ────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    import uvicorn
    logger.info(f"Starting AI Service on port {config.AI_SERVICE_PORT}")
    uvicorn.run(app, host=config.AI_SERVICE_HOST, port=config.AI_SERVICE_PORT)
