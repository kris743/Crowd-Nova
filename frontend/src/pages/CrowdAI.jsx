import { useEffect, useRef, useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'

// ─── Zone config ──────────────────────────────────────────────────────────────
const ZONES = [
  { id: 'main_ghat',  label: 'Main Ghat',   capacity: 500 },
  { id: 'zone_a',     label: 'Zone A',       capacity: 300 },
  { id: 'zone_b',     label: 'Zone B',       capacity: 300 },
  { id: 'zone_c',     label: 'Zone C',       capacity: 400 },
  { id: 'parking',    label: 'Parking',      capacity: 200 },
  { id: 'food_court', label: 'Food Court',   capacity: 150 },
]

export default function CrowdAI() {
  const videoRef    = useRef(null)
  const canvasRef   = useRef(null)
  const modelRef    = useRef(null)
  const rafRef      = useRef(null)
  const streamRef   = useRef(null)
  const lastFpsTime = useRef(Date.now())
  const frameCount  = useRef(0)

  const [modelLoading, setModelLoading] = useState(false)
  const [modelReady,   setModelReady]   = useState(false)
  const [running,      setRunning]      = useState(false)
  const [count,        setCount]        = useState(0)
  const [fps,          setFps]          = useState(0)
  const [selectedZone, setSelectedZone] = useState('main_ghat')
  const [alertActive,  setAlertActive]  = useState(false)
  const [history,      setHistory]      = useState([])   // last 10 counts
  const [savedAt,      setSavedAt]      = useState(null)

  const zoneConfig = ZONES.find(z => z.id === selectedZone)

  // ── Load TensorFlow + COCO-SSD model ───────────────────────────────────────
  const loadModel = useCallback(async () => {
    setModelLoading(true)
    try {
      toast('⏳ Loading AI model (first time takes ~15 seconds)…', { duration: 10000 })
      const tf    = await import('@tensorflow/tfjs')
      const cocoSsd = await import('@tensorflow-models/coco-ssd')
      await tf.ready()
      modelRef.current = await cocoSsd.load({ base: 'mobilenet_v2' })
      setModelReady(true)
      setModelLoading(false)
      toast.success('✅ AI Model loaded! Click "Start Detection"')
    } catch (err) {
      setModelLoading(false)
      toast.error('Model load failed: ' + err.message)
    }
  }, [])

  // ── Start webcam ───────────────────────────────────────────────────────────
  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: 'environment' }
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play()
      }
      return true
    } catch (err) {
      toast.error('Camera access denied. Please allow camera permission.')
      return false
    }
  }, [])

  // ── Detection loop ─────────────────────────────────────────────────────────
  const detect = useCallback(async () => {
    if (!modelRef.current || !videoRef.current || !canvasRef.current) return

    const video  = videoRef.current
    const canvas = canvasRef.current
    const ctx    = canvas.getContext('2d')

    canvas.width  = video.videoWidth  || 640
    canvas.height = video.videoHeight || 480

    // Draw video frame
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    // Run detection
    const predictions = await modelRef.current.detect(video)
    const persons = predictions.filter(p => p.class === 'person' && p.score > 0.45)

    // Draw bounding boxes
    persons.forEach(p => {
      const [x, y, w, h] = p.bbox
      const conf = Math.round(p.score * 100)

      // Box
      ctx.strokeStyle = '#FF9933'
      ctx.lineWidth   = 2
      ctx.strokeRect(x, y, w, h)

      // Label background
      ctx.fillStyle = '#FF9933'
      ctx.fillRect(x, y - 20, w < 90 ? 90 : w, 20)

      // Label text
      ctx.fillStyle = '#000'
      ctx.font      = 'bold 12px Inter, sans-serif'
      ctx.fillText(`Person ${conf}%`, x + 4, y - 5)
    })

    // Count overlay
    ctx.fillStyle = 'rgba(10,22,40,0.75)'
    ctx.fillRect(8, 8, 160, 36)
    ctx.fillStyle = '#FF9933'
    ctx.font = 'bold 14px Inter, sans-serif'
    ctx.fillText(`👥 People: ${persons.length}`, 16, 30)

    // FPS
    frameCount.current++
    const now = Date.now()
    if (now - lastFpsTime.current >= 1000) {
      setFps(frameCount.current)
      frameCount.current = 0
      lastFpsTime.current = now
    }

    // Update state
    setCount(persons.length)
    setHistory(prev => [...prev.slice(-9), persons.length])

    // Overcrowding alert
    const capacity = zoneConfig?.capacity || 500
    setAlertActive(persons.length >= Math.floor(capacity * 0.8))

    rafRef.current = requestAnimationFrame(detect)
  }, [zoneConfig])

  // ── Start / Stop ───────────────────────────────────────────────────────────
  const startDetection = async () => {
    const ok = await startCamera()
    if (!ok) return
    setRunning(true)
    rafRef.current = requestAnimationFrame(detect)
  }

  const stopDetection = () => {
    cancelAnimationFrame(rafRef.current)
    if (streamRef.current) streamRef.current.getTracks().forEach(t => t.stop())
    setRunning(false)
    setFps(0)
  }

  // ── Save count to Supabase ─────────────────────────────────────────────────
  const saveCount = async () => {
    const capacity = zoneConfig?.capacity || 500
    const pct      = (count / capacity) * 100
    const status   = pct >= 90 ? 'critical' : pct >= 70 ? 'warning' : 'normal'

    const { error } = await supabase.from('crowd_counts').insert([{
      zone:     zoneConfig?.label || selectedZone,
      count,
      capacity,
      status,
      source:   'ai',
    }])
    if (error) toast.error('Save failed: ' + error.message)
    else { toast.success(`✅ Count (${count} people) saved to dashboard!`); setSavedAt(new Date()) }
  }

  useEffect(() => () => stopDetection(), [])

  // ── Computed values ─────────────────────────────────────────────────────────
  const capacity   = zoneConfig?.capacity || 500
  const pct        = Math.min(100, Math.round((count / capacity) * 100))
  const barColor   = pct >= 90 ? '#ef4444' : pct >= 70 ? '#eab308' : '#22c55e'

  return (
    <div style={{ color: '#f0f4ff' }}>
      {/* Header */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px' }}>
        <div>
          <h1 style={{ fontSize:'20px', fontWeight:800 }}>🤖 AI Crowd Monitoring</h1>
          <p style={{ fontSize:'12px', color:'#4a6080', marginTop:'2px' }}>
            Real-time person detection · TensorFlow COCO-SSD · CPU optimised for AMD hardware
          </p>
        </div>
        {running && (
          <div style={{ display:'flex', alignItems:'center', gap:'8px', background:'rgba(34,197,94,0.1)', border:'1px solid #22c55e', borderRadius:'8px', padding:'8px 14px' }}>
            <div style={{ width:'8px', height:'8px', background:'#22c55e', borderRadius:'50%' }} />
            <span style={{ fontSize:'12px', color:'#22c55e', fontWeight:600 }}>LIVE DETECTION · {fps} FPS</span>
          </div>
        )}
      </div>

      {/* Overcrowding Alert */}
      {alertActive && (
        <div style={{ background:'rgba(239,68,68,0.15)', border:'2px solid #ef4444', borderRadius:'10px', padding:'12px 16px', marginBottom:'16px', display:'flex', alignItems:'center', gap:'10px' }}>
          <span style={{ fontSize:'20px' }}>🚨</span>
          <div>
            <span style={{ fontWeight:700, color:'#ef4444' }}>OVERCROWDING ALERT — </span>
            <span style={{ color:'#f0f4ff', fontSize:'13px' }}>{zoneConfig?.label} is at {pct}% capacity ({count}/{capacity} people)</span>
          </div>
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:'16px' }}>

        {/* ── Camera Feed ── */}
        <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', overflow:'hidden' }}>
          {/* Controls bar */}
          <div style={{ padding:'14px 16px', borderBottom:'1px solid #1e3460', display:'flex', gap:'10px', alignItems:'center', flexWrap:'wrap' }}>
            <select className="cc-select" value={selectedZone} onChange={e => setSelectedZone(e.target.value)} style={{ width:'160px' }}>
              {ZONES.map(z => <option key={z.id} value={z.id}>{z.label}</option>)}
            </select>

            {!modelReady ? (
              <button className="btn-primary" onClick={loadModel} disabled={modelLoading} style={{ fontSize:'12px' }}>
                {modelLoading ? '⏳ Loading AI Model...' : '🧠 Load AI Model'}
              </button>
            ) : !running ? (
              <button className="btn-primary" onClick={startDetection} style={{ fontSize:'12px', background:'#22c55e', color:'#000' }}>
                📷 Start Detection
              </button>
            ) : (
              <button onClick={stopDetection} style={{ padding:'8px 16px', background:'#ef4444', color:'white', border:'none', borderRadius:'8px', fontWeight:600, cursor:'pointer', fontSize:'12px' }}>
                ⏹ Stop
              </button>
            )}

            {running && (
              <button className="btn-secondary" onClick={saveCount} style={{ fontSize:'12px' }}>
                💾 Save Count to Dashboard
              </button>
            )}

            {savedAt && (
              <span style={{ fontSize:'11px', color:'#22c55e' }}>Saved at {savedAt.toLocaleTimeString('en-IN')}</span>
            )}
          </div>

          {/* Video + Canvas */}
          <div style={{ position:'relative', background:'#000', minHeight:'400px', display:'flex', alignItems:'center', justifyContent:'center' }}>
            <video ref={videoRef} style={{ display:'none' }} muted playsInline />
            {running ? (
              <canvas ref={canvasRef} style={{ width:'100%', maxHeight:'480px', display:'block' }} />
            ) : (
              <div style={{ textAlign:'center', color:'#4a6080', padding:'60px 20px' }}>
                <div style={{ fontSize:'60px', marginBottom:'16px' }}>📷</div>
                <div style={{ fontSize:'14px', fontWeight:600, color:'#94a3b8', marginBottom:'8px' }}>
                  {!modelReady ? 'Load the AI model first, then start detection' : 'Click "Start Detection" to begin'}
                </div>
                <div style={{ fontSize:'11px', color:'#4a6080' }}>
                  Camera permission required · Works best in Chrome/Edge
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Stats Panel ── */}
        <div style={{ display:'flex', flexDirection:'column', gap:'12px' }}>

          {/* Live Count */}
          <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'20px', textAlign:'center' }}>
            <div style={{ fontSize:'11px', color:'#94a3b8', textTransform:'uppercase', fontWeight:600, marginBottom:'8px' }}>Detected People</div>
            <div style={{ fontSize:'56px', fontWeight:900, color:'#FF9933', lineHeight:1 }}>{count}</div>
            <div style={{ fontSize:'12px', color:'#4a6080', marginTop:'4px' }}>{fps} FPS</div>
          </div>

          {/* Capacity Bar */}
          <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'16px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', marginBottom:'8px' }}>
              <span style={{ color:'#94a3b8' }}>{zoneConfig?.label} Capacity</span>
              <span style={{ color: barColor, fontWeight:700 }}>{pct}%</span>
            </div>
            <div style={{ background:'#0f1b35', borderRadius:'999px', height:'10px', marginBottom:'8px' }}>
              <div style={{ width:`${pct}%`, height:'100%', background: barColor, borderRadius:'999px', transition:'width 0.3s' }} />
            </div>
            <div style={{ fontSize:'11px', color:'#4a6080' }}>{count} / {capacity} people</div>
          </div>

          {/* Zone capacity */}
          <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'16px' }}>
            <div style={{ fontSize:'12px', fontWeight:700, marginBottom:'10px', color:'#f0f4ff' }}>📍 Zone Capacities</div>
            {ZONES.map(z => (
              <div key={z.id} onClick={() => setSelectedZone(z.id)}
                style={{ padding:'6px 8px', borderRadius:'6px', cursor:'pointer', marginBottom:'4px', background: selectedZone===z.id ? 'rgba(255,153,51,0.1)' : 'transparent', border: selectedZone===z.id ? '1px solid rgba(255,153,51,0.3)' : '1px solid transparent' }}>
                <div style={{ display:'flex', justifyContent:'space-between', fontSize:'11px' }}>
                  <span style={{ color: selectedZone===z.id ? '#FF9933' : '#94a3b8' }}>{z.label}</span>
                  <span style={{ color:'#4a6080' }}>max {z.capacity}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Detection history */}
          <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', padding:'16px' }}>
            <div style={{ fontSize:'12px', fontWeight:700, marginBottom:'10px' }}>📈 Count History</div>
            <div style={{ display:'flex', alignItems:'flex-end', gap:'4px', height:'50px' }}>
              {history.length === 0 ? (
                <div style={{ fontSize:'11px', color:'#4a6080' }}>Starts when detection runs</div>
              ) : (
                history.map((v, i) => {
                  const max = Math.max(...history, 1)
                  const h   = Math.max(4, (v / max) * 48)
                  return (
                    <div key={i} title={`${v} people`}
                      style={{ flex:1, height:`${h}px`, background:'#FF9933', borderRadius:'2px 2px 0 0', opacity: 0.4 + (i / history.length) * 0.6 }} />
                  )
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Info box */}
      <div style={{ background:'rgba(59,130,246,0.08)', border:'1px solid rgba(59,130,246,0.2)', borderRadius:'10px', padding:'12px 16px', marginTop:'16px', fontSize:'12px', color:'#94a3b8', lineHeight:1.6 }}>
        ℹ️ <strong style={{ color:'#f0f4ff' }}>How it works:</strong> This uses TensorFlow.js COCO-SSD model running entirely in your browser — no data sent to any server.
        Detection runs at {fps || '~10'} FPS on your AMD CPU. Click <strong style={{ color:'#FF9933' }}>"Save Count to Dashboard"</strong> to log the count to Supabase and see it on the main Dashboard.
      </div>
    </div>
  )
}
