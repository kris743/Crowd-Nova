import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import toast from 'react-hot-toast'
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Fix default Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({ iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png', iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png', shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png' })

const ambulanceIcon = new L.DivIcon({
  html: '<div style="font-size:28px;line-height:1;filter:drop-shadow(0 2px 4px rgba(0,0,0,0.5))">🚑</div>',
  iconSize: [32, 32], iconAnchor: [16, 16], className: ''
})

const STATUS_COLORS = { available:'#22c55e', responding:'#3b82f6', at_scene:'#f97316', returning:'#eab308' }

export default function AmbulanceTrack() {
  const [ambulances, setAmbulances] = useState([])
  const [driverMode, setDriverMode] = useState(false)
  const [selectedVehicle, setSelectedVehicle] = useState('')
  const [tracking, setTracking] = useState(false)
  const watchId = useRef(null)

  const loadAmbulances = async () => {
    const { data } = await supabase.from('ambulances').select('*').order('vehicle_number')
    setAmbulances(data || [])
  }

  useEffect(() => { loadAmbulances(); const t = setInterval(loadAmbulances, 10000); return () => clearInterval(t) }, [])

  const startTracking = async () => {
    if (!selectedVehicle) { toast.error('Select your vehicle first'); return }
    if (!navigator.geolocation) { toast.error('GPS not supported by your browser'); return }

    setTracking(true)
    toast.success(`📡 GPS tracking started for ${selectedVehicle}`)

    watchId.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        await supabase.from('ambulances').update({
          latitude, longitude,
          last_location_update: new Date().toISOString(),
          status: 'responding'
        }).eq('vehicle_number', selectedVehicle)
        loadAmbulances()
      },
      (err) => toast.error('GPS error: ' + err.message),
      { enableHighAccuracy: true, maximumAge: 5000 }
    )
  }

  const stopTracking = () => {
    if (watchId.current) navigator.geolocation.clearWatch(watchId.current)
    setTracking(false)
    toast.success('📡 GPS tracking stopped')
    supabase.from('ambulances').update({ status:'available' }).eq('vehicle_number', selectedVehicle).then(loadAmbulances)
  }

  // Map center: Ujjain, Madhya Pradesh (Simhastha location)
  const mapCenter = [23.1765, 75.7885]
  const hasLocations = ambulances.some(a => a.latitude && a.longitude)

  return (
    <div style={{ color:'#f0f4ff' }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'20px' }}>
        <div>
          <h1 style={{ fontSize:'20px', fontWeight:800 }}>🚑 Ambulance Tracking</h1>
          <p style={{ fontSize:'12px', color:'#4a6080', marginTop:'2px' }}>Live GPS tracking · Auto-refreshes every 10s</p>
        </div>
        <button onClick={() => setDriverMode(!driverMode)} style={{ padding:'8px 16px', background: driverMode?'rgba(255,153,51,0.15)':'transparent', border:`2px solid #FF9933`, borderRadius:'8px', color:'#FF9933', fontSize:'12px', fontWeight:600, cursor:'pointer' }}>
          {driverMode ? '🗺️ Admin View' : '🚑 Driver Mode'}
        </button>
      </div>

      {/* Driver Mode */}
      {driverMode && (
        <div style={{ background:'#1a2a52', border:'2px solid #FF9933', borderRadius:'12px', padding:'20px', marginBottom:'20px' }}>
          <div style={{ fontSize:'14px', fontWeight:700, color:'#FF9933', marginBottom:'16px' }}>🚑 Driver Interface — Share Your Location</div>
          <div style={{ display:'grid', gridTemplateColumns:'1fr auto', gap:'12px', alignItems:'end', marginBottom:'12px' }}>
            <div>
              <label className="cc-label">Select Your Vehicle</label>
              <select className="cc-select" value={selectedVehicle} onChange={e=>setSelectedVehicle(e.target.value)}>
                <option value="">— Select Vehicle —</option>
                {ambulances.map(a => <option key={a.vehicle_number} value={a.vehicle_number}>{a.vehicle_number} — {a.driver_name}</option>)}
              </select>
            </div>
            <div>
              {!tracking ? (
                <button className="btn-primary" onClick={startTracking} style={{ padding:'10px 20px' }}>📡 Start GPS</button>
              ) : (
                <button onClick={stopTracking} style={{ padding:'10px 20px', background:'#ef4444', color:'white', border:'none', borderRadius:'8px', fontWeight:600, cursor:'pointer' }}>⏹ Stop GPS</button>
              )}
            </div>
          </div>
          {tracking && (
            <div style={{ background:'rgba(34,197,94,0.1)', border:'1px solid #22c55e', borderRadius:'8px', padding:'10px 14px', fontSize:'12px', color:'#22c55e', display:'flex', gap:'8px', alignItems:'center' }}>
              <div style={{ width:'8px', height:'8px', background:'#22c55e', borderRadius:'50%' }} />
              GPS active — your location is being shared with the control room
            </div>
          )}
          <div style={{ marginTop:'10px', fontSize:'11px', color:'#4a6080' }}>
            ⚠️ Browser GPS limitation: location only updates when this browser tab is open.
          </div>
        </div>
      )}

      {/* Fleet Status Cards */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill, minmax(200px,1fr))', gap:'12px', marginBottom:'20px' }}>
        {ambulances.map(a => (
          <div key={a.id} style={{ background:'#1a2a52', border:`1px solid #1e3460`, borderLeft:`4px solid ${STATUS_COLORS[a.status]||'#94a3b8'}`, borderRadius:'12px', padding:'14px 16px' }}>
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'8px' }}>
              <span style={{ fontSize:'16px', fontWeight:700, color:'#FF9933' }}>{a.vehicle_number}</span>
              <span style={{ fontSize:'10px', fontWeight:700, color: STATUS_COLORS[a.status], background:`${STATUS_COLORS[a.status]}22`, padding:'2px 8px', borderRadius:'999px', textTransform:'uppercase' }}>
                {a.status}
              </span>
            </div>
            <div style={{ fontSize:'12px', color:'#f0f4ff', marginBottom:'4px' }}>👤 {a.driver_name}</div>
            <div style={{ fontSize:'11px', color:'#4a6080' }}>📞 {a.driver_phone}</div>
            {a.last_location_update && (
              <div style={{ fontSize:'10px', color:'#4a6080', marginTop:'4px' }}>
                📡 {new Date(a.last_location_update).toLocaleTimeString('en-IN')}
              </div>
            )}
            {a.latitude && a.longitude && (
              <div style={{ fontSize:'10px', color:'#22c55e', marginTop:'2px' }}>
                📍 {a.latitude.toFixed(4)}, {a.longitude.toFixed(4)}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Live Map */}
      <div style={{ background:'#1a2a52', border:'1px solid #1e3460', borderRadius:'12px', overflow:'hidden' }}>
        <div style={{ padding:'14px 18px', borderBottom:'1px solid #1e3460', display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <div style={{ fontSize:'13px', fontWeight:700 }}>🗺️ Live Map — Ujjain Simhastha Area</div>
          <div style={{ fontSize:'11px', color: hasLocations ? '#22c55e' : '#4a6080' }}>
            {hasLocations ? '● Ambulances on map' : '○ No GPS data yet — start Driver Mode to share location'}
          </div>
        </div>
        <MapContainer center={mapCenter} zoom={13} style={{ height:'400px' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='© OpenStreetMap' />
          {ambulances.filter(a => a.latitude && a.longitude).map(a => (
            <Marker key={a.id} position={[a.latitude, a.longitude]} icon={ambulanceIcon}>
              <Popup>
                <div style={{ fontFamily:'Inter, sans-serif', minWidth:'140px' }}>
                  <div style={{ fontWeight:700, fontSize:'14px', marginBottom:'4px' }}>🚑 {a.vehicle_number}</div>
                  <div style={{ fontSize:'12px' }}>Driver: {a.driver_name}</div>
                  <div style={{ fontSize:'12px' }}>Status: <strong style={{ color: STATUS_COLORS[a.status] }}>{a.status}</strong></div>
                  <div style={{ fontSize:'11px', color:'#666', marginTop:'4px' }}>
                    Updated: {a.last_location_update ? new Date(a.last_location_update).toLocaleTimeString() : 'Never'}
                  </div>
                </div>
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>
    </div>
  )
}
