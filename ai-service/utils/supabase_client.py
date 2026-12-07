"""
Supabase client for the AI Service.
Saves crowd analytics, alerts, and manages camera configurations.
"""
import logging
from typing import List, Dict, Optional
from datetime import datetime

logger = logging.getLogger(__name__)

_client = None

def get_client():
    global _client
    if _client is None:
        try:
            from supabase import create_client
            from config import SUPABASE_URL, SUPABASE_KEY
            _client = create_client(SUPABASE_URL, SUPABASE_KEY)
            logger.info("Supabase client connected")
        except Exception as e:
            logger.error(f"Supabase connection failed: {e}")
    return _client


def save_analytics(camera_id: str, person_count: int, density_level: str,
                   entry_count: int, exit_count: int, net_flow: int,
                   max_count: int, fps: float, method: str = "yolo"):
    """Save a crowd analytics snapshot to Supabase."""
    try:
        client = get_client()
        if client:
            client.table("crowd_analytics").insert({
                "camera_id": camera_id,
                "person_count": person_count,
                "density_level": density_level,
                "entry_count": entry_count,
                "exit_count": exit_count,
                "net_flow": net_flow,
                "max_count": max_count,
                "fps": round(fps, 1),
                "method": method,
            }).execute()
    except Exception as e:
        logger.error(f"Failed to save analytics: {e}")


def save_alert(camera_id: str, alert_type: str, severity: str,
               message: str, person_count: int, density_level: str):
    """Save a crowd alert to Supabase."""
    try:
        client = get_client()
        if client:
            client.table("crowd_alerts").insert({
                "camera_id": camera_id,
                "alert_type": alert_type,
                "severity": severity,
                "message": message,
                "person_count": person_count,
                "density_level": density_level,
            }).execute()
    except Exception as e:
        logger.error(f"Failed to save alert: {e}")


def get_cameras() -> List[Dict]:
    """Fetch all camera configurations."""
    try:
        client = get_client()
        if client:
            result = client.table("cameras").select("*").order("created_at").execute()
            return result.data or []
    except Exception as e:
        logger.error(f"Failed to fetch cameras: {e}")
    return []


def update_camera(camera_id: str, updates: Dict):
    """Update a camera configuration."""
    try:
        client = get_client()
        if client:
            client.table("cameras").update(updates).eq("camera_id", camera_id).execute()
    except Exception as e:
        logger.error(f"Failed to update camera: {e}")


def add_camera(camera_data: Dict):
    """Add a new camera."""
    try:
        client = get_client()
        if client:
            client.table("cameras").insert(camera_data).execute()
    except Exception as e:
        logger.error(f"Failed to add camera: {e}")


def get_analytics_history(camera_id: str = None, limit: int = 100) -> List[Dict]:
    """Fetch crowd analytics history."""
    try:
        client = get_client()
        if client:
            q = client.table("crowd_analytics").select("*").order("recorded_at", desc=True).limit(limit)
            if camera_id:
                q = q.eq("camera_id", camera_id)
            result = q.execute()
            return result.data or []
    except Exception as e:
        logger.error(f"Failed to fetch analytics: {e}")
    return []


def get_active_alerts(limit: int = 20) -> List[Dict]:
    """Fetch recent unacknowledged alerts."""
    try:
        client = get_client()
        if client:
            result = client.table("crowd_alerts").select("*").eq("acknowledged", False).order("created_at", desc=True).limit(limit).execute()
            return result.data or []
    except Exception as e:
        logger.error(f"Failed to fetch alerts: {e}")
    return []
