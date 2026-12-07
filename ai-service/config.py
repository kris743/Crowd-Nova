"""
Simhastha Smart AI Service — Configuration
"""
import os
import tempfile
from dotenv import load_dotenv

# Ensure Ultralytics settings dir uses writable temp folder on Windows
os.environ["YOLO_CONFIG_DIR"] = os.path.join(tempfile.gettempdir(), "ultralytics_simhastha")
os.makedirs(os.environ["YOLO_CONFIG_DIR"], exist_ok=True)

load_dotenv(os.path.join(os.path.dirname(__file__), '..', '.env'))

# ─── Server ─────────────────────────────────────────────────────────────────
AI_SERVICE_HOST = "0.0.0.0"
AI_SERVICE_PORT = 8001

# ─── Supabase ────────────────────────────────────────────────────────────────
SUPABASE_URL = os.getenv("SUPABASE_URL", "https://xrcbgdndulomssfdulez.supabase.co")
SUPABASE_KEY = os.getenv("SUPABASE_ANON_KEY", "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhyY2JnZG5kdWxvbXNzZmR1bGV6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU1MDUxNTcsImV4cCI6MjExMTA4MTE1N30.q0Cy1w3dpufAGP5c6M0TH1wMRNjCz-zzxG8K8lqJ4eQ")

# ─── YOLO ────────────────────────────────────────────────────────────────────
YOLO_MODEL = os.getenv("YOLO_MODEL", os.path.join(os.path.dirname(__file__), "yolo11n.pt"))  # nano = fastest for CPU
YOLO_CONFIDENCE = float(os.getenv("YOLO_CONFIDENCE", "0.22"))
YOLO_IOU = float(os.getenv("YOLO_IOU", "0.45"))
YOLO_PERSON_CLASS = 0  # COCO class index for 'person'

# ─── Tracking ────────────────────────────────────────────────────────────────
TRACKER_TYPE = "bytetrack.yaml"  # built into ultralytics
MAX_TRACK_AGE = 30  # frames before track is lost

# ─── Processing ──────────────────────────────────────────────────────────────
PROCESS_WIDTH = 640          # resize frames for faster inference
SKIP_FRAMES = 2              # process every Nth frame (1 = all, 2 = every other)
MAX_FPS = 30                 # cap processing FPS

# ─── Density thresholds (default, configurable per camera) ───────────────────
DENSITY_THRESHOLDS = {
    "LOW":      (0, 20),      # 0–20 people
    "MODERATE": (21, 50),     # 21–50 people
    "HIGH":     (51, 100),    # 51–100 people
    "CRITICAL": (101, 99999), # 100+ people
}

# ─── Alerts ──────────────────────────────────────────────────────────────────
ALERT_COOLDOWN_SECONDS = 60   # min time between same alert type
FLOW_SPIKE_THRESHOLD = 10     # entries/min increase that triggers alert

# ─── Counting Line ──────────────────────────────────────────────────────────
DEFAULT_LINE_POSITION = 0.5   # fraction of frame height (0.5 = middle)
DEFAULT_LINE_DIRECTION = "horizontal"  # horizontal or vertical

# ─── CSRNet ──────────────────────────────────────────────────────────────────
CSRNET_WEIGHTS_PATH = os.path.join(os.path.dirname(__file__), "weights", "csrnet_shanghai.pth")
CSRNET_ENABLED = os.path.exists(CSRNET_WEIGHTS_PATH) if os.path.dirname(__file__) else False

# ─── Upload ──────────────────────────────────────────────────────────────────
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")
WEIGHTS_DIR = os.path.join(os.path.dirname(__file__), "weights")
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(WEIGHTS_DIR, exist_ok=True)

# ─── Prediction ──────────────────────────────────────────────────────────────
PREDICTION_WINDOW_MINUTES = 15   # how much history to use
PREDICTION_HORIZONS = [5, 10, 15] # predict N minutes ahead
