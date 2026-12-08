/**
 * CROWD ALERTS & THRESHOLD MANAGEMENT ROUTE — /crowd-alerts
 * 
 * Implements:
 * - Deterministic, location-specific threshold configuration
 * - Formal 5-state machine per location: NORMAL | WARNING | CRITICAL | ACKNOWLEDGED | RESOLVED
 * - Duplicate alert prevention (updates active incident rather than spamming duplicate popups)
 * - Recovery confirmation timer
 * - History logging and audit trail
 */

const router = require('express').Router()
const { supabase } = require('../lib/supabase')

// ── In-Memory Thresholds with Location Overrides ──────────────────────────────
const locationThresholds = {
  'CAM-RAMGHAT': {
    location: 'Ram Ghat (Zone A)',
    camera_id: 'CAM-RAMGHAT',
    warning_threshold: 120,
    critical_threshold: 180,
    recovery_threshold: 100,
    recovery_duration_sec: 15,
    min_confidence: 0.50,
    safe_capacity: 200
  },
  'CAM-MAHAKAL': {
    location: 'Mahakal Corridor',
    camera_id: 'CAM-MAHAKAL',
    warning_threshold: 180,
    critical_threshold: 270,
    recovery_threshold: 150,
    recovery_duration_sec: 15,
    min_confidence: 0.50,
    safe_capacity: 300
  },
  'CAM-TRIVENI': {
    location: 'Triveni Sangam Ghat',
    camera_id: 'CAM-TRIVENI',
    warning_threshold: 90,
    critical_threshold: 135,
    recovery_threshold: 75,
    recovery_duration_sec: 15,
    min_confidence: 0.50,
    safe_capacity: 150
  },
  'CAM-DUTTAKHARA': {
    location: 'Dutt Akhara Ghat',
    camera_id: 'CAM-DUTTAKHARA',
    warning_threshold: 85,
    critical_threshold: 125,
    recovery_threshold: 70,
    recovery_duration_sec: 15,
    min_confidence: 0.50,
    safe_capacity: 140
  },
  'CAM-KALBHAIRAV': {
    location: 'Kal Bhairav Temple',
    camera_id: 'CAM-KALBHAIRAV',
    warning_threshold: 110,
    critical_threshold: 160,
    recovery_threshold: 90,
    recovery_duration_sec: 15,
    min_confidence: 0.50,
    safe_capacity: 180
  },
  'CAM-MANGALNATH': {
    location: 'Mangalnath Ghat',
    camera_id: 'CAM-MANGALNATH',
    warning_threshold: 80,
    critical_threshold: 115,
    recovery_threshold: 65,
    recovery_duration_sec: 15,
    min_confidence: 0.50,
    safe_capacity: 130
  }
}

// ── Active State Tracking per Location ────────────────────────────────────────
// state: 'NORMAL' | 'WARNING' | 'CRITICAL' | 'ACKNOWLEDGED' | 'RESOLVED'
const locationStates = {}

// Active live streams reported by AdminCrowd or telemetry heartbeats
const activeStreams = {}
const STREAM_TTL_MS = 12000

function getActiveStreams() {
  const now = Date.now()
  for (const [camId, stream] of Object.entries(activeStreams)) {
    if (now - stream.updated_at_ms > STREAM_TTL_MS) {
      delete activeStreams[camId]
    }
  }
  return Object.values(activeStreams)
}

function getLocationState(cameraId) {
  if (!locationStates[cameraId]) {
    locationStates[cameraId] = {
      state: 'NORMAL',
      activeAlert: null,
      lastCount: 0,
      peakCount: 0,
      belowRecoverySince: null,
      lastTelemetryTime: null
    }
  }
  return locationStates[cameraId]
}

// In-Memory Alert History Audit Trail
const alertHistory = []

// ── 1. SUBMIT LIVE CAMERA INFERENCE TELEMETRY ─────────────────────────────────
router.post('/telemetry', async (req, res) => {
  try {
    const {
      camera_id = 'CAM-RAMGHAT',
      detected_count = 0,
      confidence = 0.85,
      source_mode = 'LIVE', // 'LIVE' | 'DEMO' | 'OFFLINE'
      timestamp = new Date().toISOString()
    } = req.body

    const config = locationThresholds[camera_id] || {
      location: camera_id,
      camera_id,
      warning_threshold: 100,
      critical_threshold: 150,
      recovery_threshold: 80,
      recovery_duration_sec: 15,
      min_confidence: 0.50,
      safe_capacity: 200
    }

    if (confidence < config.min_confidence) {
      return res.json({
        processed: false,
        reason: `Confidence (${confidence}) below required minimum (${config.min_confidence})`,
        state: getLocationState(camera_id).state
      })
    }

    const stateObj = getLocationState(camera_id)
    const count = parseInt(detected_count) || 0
    stateObj.lastCount = count
    stateObj.lastTelemetryTime = timestamp

    activeStreams[camera_id] = {
      camera_id,
      status: 'online',
      source_mode,
      engine_mode: req.body.engine_mode || activeStreams[camera_id]?.engine_mode || 'yolo11',
      detected_count: count,
      timestamp,
      updated_at_ms: Date.now()
    }

    const now = Date.now()
    let eventAction = 'NOOP'
    let shouldTriggerPopup = false

    // State Evaluation Logic
    if (count >= config.critical_threshold) {
      // Crowd is at or above CRITICAL threshold
      stateObj.belowRecoverySince = null // reset recovery timer

      if (stateObj.state === 'NORMAL' || stateObj.state === 'WARNING' || stateObj.state === 'RESOLVED') {
        // TRANSITION TO CRITICAL: Generate a NEW Alert
        stateObj.state = 'CRITICAL'
        stateObj.peakCount = count
        shouldTriggerPopup = true
        eventAction = 'NEW_CRITICAL_ALERT'

        const alertId = `ALT-${Date.now().toString(36).toUpperCase()}`
        const newAlert = {
          id: alertId,
          camera_id,
          location: config.location,
          severity: 'CRITICAL',
          initial_count: count,
          current_count: count,
          peak_count: count,
          threshold: config.critical_threshold,
          safe_capacity: config.safe_capacity,
          utilization_pct: Math.round((count / config.safe_capacity) * 100),
          triggered_at: timestamp,
          last_updated: timestamp,
          status: 'ACTIVE_CRITICAL',
          acknowledged: false,
          condition: `Crowd count (${count}) has reached/exceeded critical threshold (${config.critical_threshold}). Safe capacity: ${config.safe_capacity}.`,
          recommendation: `Restrict additional ingress at ${config.location}. Divert incoming visitors to alternative ghats and activate queue buffering.`,
          source_mode,
          sound_alert: true
        }

        stateObj.activeAlert = newAlert
        alertHistory.unshift(newAlert)
        if (alertHistory.length > 50) alertHistory.pop()

      } else if (stateObj.state === 'CRITICAL' || stateObj.state === 'ACKNOWLEDGED') {
        // DUPLICATE PREVENTION: Update existing alert, DO NOT trigger duplicate popup
        eventAction = 'UPDATE_EXISTING_ALERT'
        if (count > stateObj.peakCount) stateObj.peakCount = count
        if (stateObj.activeAlert) {
          stateObj.activeAlert.current_count = count
          stateObj.activeAlert.peak_count = stateObj.peakCount
          stateObj.activeAlert.utilization_pct = Math.round((count / config.safe_capacity) * 100)
          stateObj.activeAlert.last_updated = timestamp
        }
      }

    } else if (count >= config.warning_threshold) {
      // Moderate Crowd (WARNING range)
      stateObj.belowRecoverySince = null

      if (stateObj.state === 'NORMAL' || stateObj.state === 'RESOLVED') {
        stateObj.state = 'WARNING'
        eventAction = 'WARNING_ADVISORY'
      }

    } else if (count <= config.recovery_threshold) {
      // Count is below recovery threshold
      if (stateObj.state === 'CRITICAL' || stateObj.state === 'ACKNOWLEDGED' || stateObj.state === 'WARNING') {
        if (!stateObj.belowRecoverySince) {
          stateObj.belowRecoverySince = now
          eventAction = 'RECOVERY_TIMER_STARTED'
        } else {
          const elapsedSec = (now - stateObj.belowRecoverySince) / 1000
          if (elapsedSec >= config.recovery_duration_sec) {
            // CONFIRMED RECOVERY -> TRANSITION TO RESOLVED
            stateObj.state = 'RESOLVED'
            eventAction = 'AUTO_RESOLVED_AFTER_CONFIRMATION'
            if (stateObj.activeAlert) {
              stateObj.activeAlert.status = 'RESOLVED'
              stateObj.activeAlert.resolved_at = timestamp
              stateObj.activeAlert.resolution_note = `Crowd sustained below recovery threshold (${config.recovery_threshold}) for ${config.recovery_duration_sec}s.`
            }
            stateObj.activeAlert = null
            stateObj.belowRecoverySince = null
          } else {
            eventAction = `RECOVERY_CONFIRMING_${Math.round(elapsedSec)}s`
          }
        }
      } else {
        stateObj.state = 'NORMAL'
      }
    }

    res.json({
      success: true,
      camera_id,
      state: stateObj.state,
      eventAction,
      shouldTriggerPopup,
      activeAlert: stateObj.activeAlert,
      current_count: count,
      thresholds: config
    })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

// ── 2. GET ACTIVE ALERTS & HISTORY ───────────────────────────────────────────
router.get('/active', (req, res) => {
  const activeAlerts = Object.values(locationStates)
    .filter(s => s.activeAlert && s.activeAlert.status !== 'RESOLVED')
    .map(s => s.activeAlert)
  const streams = getActiveStreams()

  res.json({
    count: activeAlerts.length,
    alerts: activeAlerts,
    activeCount: streams.length,
    activeCameras: streams,
    history: alertHistory.slice(0, 20)
  })
})

// ── 2A. CAMERA STREAM STATUS HEARTBEAT & LIVE STATUS ─────────────────────────
router.post('/camera-status', async (req, res) => {
  try {
    const {
      camera_id = 'CAM-RAMGHAT',
      status = 'online',
      engine_mode = 'yolo11',
      detected_count
    } = req.body

    if (status === 'online') {
      const prev = activeStreams[camera_id] || {}
      activeStreams[camera_id] = {
        camera_id,
        status: 'online',
        engine_mode,
        detected_count: detected_count !== undefined ? (parseInt(detected_count) || 0) : (prev.detected_count || 0),
        timestamp: new Date().toISOString(),
        updated_at_ms: Date.now()
      }
    } else {
      delete activeStreams[camera_id]
    }

    // Best-effort sync to Supabase cameras table
    try {
      await supabase.from('cameras').update({ status }).eq('camera_id', camera_id)
    } catch {}

    const streams = getActiveStreams()
    res.json({ success: true, camera_id, status, activeCount: streams.length, activeCameras: streams })
  } catch (err) {
    res.status(500).json({ error: err.message })
  }
})

router.get('/live-status', (req, res) => {
  const streams = getActiveStreams()
  const activeAlerts = Object.values(locationStates)
    .filter(s => s.activeAlert && s.activeAlert.status !== 'RESOLVED')
    .map(s => s.activeAlert)

  res.json({
    activeCount: streams.length,
    activeCameras: streams,
    alertCount: activeAlerts.length,
    alerts: activeAlerts
  })
})

// ── 2B. GET PUBLIC-SAFE VISITOR ADVISORIES (Phase 10) ────────────────────────
router.get('/public-advisories', (req, res) => {
  const activeAlerts = Object.values(locationStates)
    .filter(s => s.activeAlert && s.activeAlert.status !== 'RESOLVED')
    .map(s => {
      const a = s.activeAlert
      return {
        id: a.id,
        location: a.location,
        severity: a.severity,
        source: a.source_mode || 'LIVE',
        timestamp: a.timestamp,
        messageEn: a.severity === 'CRITICAL'
          ? `High crowd activity reported near ${a.location}. Pedestrian diversions are active. Consider an alternative route.`
          : `Moderate crowd accumulation observed near ${a.location}. Please follow volunteer directions.`,
        messageHi: a.severity === 'CRITICAL'
          ? `${a.location} के पास अधिक भीड़ की सूचना है। श्रद्धालुओं को वैकल्पिक मार्ग पर भेजा जा रहा है।`
          : `${a.location} के पास सामान्य से अधिक भीड़ देखी गई है। कृपया स्वयंसेवकों के निर्देशों का पालन करें।`,
        isPublicSafe: true
      }
    })

  res.json({
    activeCount: activeAlerts.length,
    advisories: activeAlerts,
    advanceHistoricalNoticeEn: "Pre-Simhastha 2028: Live operational alerts are active during camera inference. Historical crowd patterns guide advance planning.",
    advanceHistoricalNoticeHi: "सिंहस्थ 2028 पूर्व-आयोजन: कैमरा सक्रिय होने पर लाइव अलर्ट प्रसारित होते हैं। अग्रिम योजना हेतु ऐतिहासिक पैटर्न मार्गदर्शक हैं।"
  })
})

// ── 3. ACKNOWLEDGE ALERT ─────────────────────────────────────────────────────
router.post('/:id/acknowledge', (req, res) => {
  const { id } = req.params
  let targetAlert = null

  Object.values(locationStates).forEach(s => {
    if (s.activeAlert && s.activeAlert.id === id) {
      s.state = 'ACKNOWLEDGED'
      s.activeAlert.acknowledged = true
      s.activeAlert.status = 'ACKNOWLEDGED'
      s.activeAlert.acknowledged_at = new Date().toISOString()
      targetAlert = s.activeAlert
    }
  })

  // Also update history item
  alertHistory.forEach(a => {
    if (a.id === id) {
      a.acknowledged = true
      a.status = 'ACKNOWLEDGED'
      a.acknowledged_at = new Date().toISOString()
    }
  })

  if (!targetAlert) {
    return res.status(404).json({ error: 'Active alert not found' })
  }

  res.json({
    success: true,
    message: 'Alert acknowledged. Incident remains tracked until crowd drops below recovery threshold.',
    alert: targetAlert
  })
})

// ── 4. RESOLVE ALERT MANUALLY ────────────────────────────────────────────────
router.post('/:id/resolve', (req, res) => {
  const { id } = req.params
  const { note = 'Resolved by Administrator' } = req.body
  let resolvedAlert = null

  Object.values(locationStates).forEach(s => {
    if (s.activeAlert && s.activeAlert.id === id) {
      s.state = 'RESOLVED'
      s.activeAlert.status = 'RESOLVED'
      s.activeAlert.resolved_at = new Date().toISOString()
      s.activeAlert.resolution_note = note
      resolvedAlert = s.activeAlert
      s.activeAlert = null
    }
  })

  alertHistory.forEach(a => {
    if (a.id === id) {
      a.status = 'RESOLVED'
      a.resolved_at = new Date().toISOString()
      a.resolution_note = note
    }
  })

  res.json({
    success: true,
    message: 'Alert resolved.',
    alert: resolvedAlert
  })
})

// ── 5. GET & UPDATE LOCATION THRESHOLDS ──────────────────────────────────────
router.get('/thresholds', (req, res) => {
  res.json(locationThresholds)
})

router.post('/thresholds', (req, res) => {
  const {
    camera_id,
    warning_threshold,
    critical_threshold,
    recovery_threshold,
    recovery_duration_sec,
    safe_capacity
  } = req.body

  if (!camera_id) {
    return res.status(400).json({ error: 'camera_id is required' })
  }

  if (!locationThresholds[camera_id]) {
    locationThresholds[camera_id] = {
      camera_id,
      location: camera_id,
      warning_threshold: 80,
      critical_threshold: 100,
      recovery_threshold: 60,
      recovery_duration_sec: 15,
      min_confidence: 0.50,
      safe_capacity: 150
    }
  }

  const current = locationThresholds[camera_id]
  if (warning_threshold !== undefined) current.warning_threshold = parseInt(warning_threshold)
  if (critical_threshold !== undefined) current.critical_threshold = parseInt(critical_threshold)
  if (recovery_threshold !== undefined) current.recovery_threshold = parseInt(recovery_threshold)
  if (recovery_duration_sec !== undefined) current.recovery_duration_sec = parseInt(recovery_duration_sec)
  if (safe_capacity !== undefined) current.safe_capacity = parseInt(safe_capacity)

  res.json({
    success: true,
    message: `Thresholds updated for ${camera_id}`,
    thresholds: current
  })
})

module.exports = router
