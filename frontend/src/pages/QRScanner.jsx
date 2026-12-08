import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import { Html5QrcodeScanner } from 'html5-qrcode'
import { useTheme } from '../contexts/ThemeContext'
import toast from 'react-hot-toast'
import { LogIn, LogOut, RefreshCw, CheckCircle2, AlertTriangle, XCircle, Camera, ShieldCheck } from 'lucide-react'

const CHECKPOINTS = ['Gate 1 – Main Entrance','Gate 2 – East','Gate 3 – West','Gate 4 – VIP','Main Ghat','Ram Ghat','Triveni Ghat','Zone A','Zone B','Zone C']

export default function QRScanner() {
  const { tokens: t, isLight } = useTheme()
  const [checkpoint, setCheckpoint] = useState('Gate 1 – Main Entrance')
  const [scanMode, setScanMode] = useState('AUTO') // 'AUTO' | 'ENTRY' | 'EXIT'
  const [scanning, setScanning] = useState(false)
  const [result, setResult] = useState(null)
  const [logs, setLogs] = useState([])
  const [manualId, setManualId] = useState('')
  const [loadingAction, setLoadingAction] = useState(false)
  const scannerInstance = useRef(null)

  // Load recent logs
  const loadLogs = async () => {
    const { data } = await supabase.from('scan_logs').select('*, visitors(full_name,city,status,aadhaar_number)').order('scanned_at', { ascending: false }).limit(20)
    setLogs(data || [])
  }
  useEffect(() => { loadLogs() }, [])

  // Process a scanned visitor ID
  const processScan = async (visitorId, forcedType = null) => {
    visitorId = visitorId.trim().toUpperCase()
    if (!visitorId) return

    setLoadingAction(true)
    try {
      // 1. Find visitor
      const { data: visitors } = await supabase.from('visitors').select('*').eq('visitor_id', visitorId)
      if (!visitors || visitors.length === 0) {
        toast.error(`❌ Visitor ID "${visitorId}" not found!`)
        setResult({ error: true, message: `Visitor "${visitorId}" not found in database.` })
        return
      }
      const visitor = visitors[0]

      // 2. Fetch latest scan & block disabled/checked-out QR passes
      const { data: lastScan } = await supabase.from('scan_logs').select('scan_type').eq('visitor_id', visitorId).order('scanned_at', { ascending: false }).limit(1)
      const lastType = lastScan?.[0]?.scan_type || null

      if (visitor.status === 'CHECKED_OUT' || visitor.is_active === false || lastType === 'EXIT') {
        const msg = `QR Pass Disabled: ${visitor.full_name} (${visitorId}) has already checked out.`
        toast.error(`🚫 ${msg}`)
        setResult({ error: true, visitor, message: msg })
        return
      }

      // 3. Determine scan type (Check In vs Check Out) & prevent duplicates
      let finalScanType = forcedType || scanMode
      if (finalScanType === 'AUTO') {
        finalScanType = (lastType === 'ENTRY') ? 'EXIT' : 'ENTRY'
      }

      if (finalScanType === 'ENTRY' && (visitor.status === 'INSIDE' || lastType === 'ENTRY')) {
        const msg = `Duplicate Check-In blocked: ${visitor.full_name} (${visitorId}) is already INSIDE.`
        toast.error(`⚠️ ${msg}`)
        setResult({ warning: true, visitor, message: msg })
        return
      }

      if (finalScanType === 'EXIT' && lastType !== 'ENTRY' && visitor.status !== 'INSIDE') {
        const msg = `Check-Out blocked: ${visitor.full_name} (${visitorId}) has not checked in yet.`
        toast.error(`⚠️ ${msg}`)
        setResult({ warning: true, visitor, message: msg })
        return
      }

      // 4. Rapid duplicate check (3 min window at same checkpoint for same scan type)
      const threeMinAgo = new Date(Date.now() - 3 * 60 * 1000).toISOString()
      const { data: recent } = await supabase
        .from('scan_logs')
        .select('*')
        .eq('visitor_id', visitorId)
        .eq('checkpoint', checkpoint)
        .eq('scan_type', finalScanType)
        .gte('scanned_at', threeMinAgo)

      if (recent && recent.length > 0) {
        toast.error(`⚠️ Already recorded ${finalScanType} at ${checkpoint} within 3 minutes!`)
        setResult({ warning: true, visitor, message: `Duplicate: already logged ${finalScanType} at ${checkpoint} recently.` })
        return
      }

      if (finalScanType === 'EXIT') {
        // Delete visitor scan logs & visitor record upon Check-Out
        await supabase.from('scan_logs').delete().eq('visitor_id', visitorId)
        const { error: delErr } = await supabase.from('visitors').delete().eq('visitor_id', visitorId)
        if (delErr) throw delErr

        setResult({ success: true, visitor: { ...visitor, status: 'CHECKED_OUT' }, scan_type: 'EXIT', checkpoint })
        toast.success(`🔴 Check-Out complete! ${visitor.full_name}'s visitor data has been deleted.`)
      } else {
        // 4. Record check-in scan log & update visitor status
        await supabase.from('scan_logs').insert([{
          visitor_id: visitorId,
          scan_type: finalScanType,
          checkpoint,
          operator_note: 'Checked in at gate',
        }])
        await supabase.from('visitors').update({ status: 'INSIDE' }).eq('visitor_id', visitorId)

        setResult({ success: true, visitor: { ...visitor, status: 'INSIDE' }, scan_type: finalScanType, checkpoint })
        toast.success(`🟢 Check-In recorded for ${visitor.full_name}`)
      }
      loadLogs()
    } catch (err) {
      toast.error('Error processing scan: ' + err.message)
    } finally {
      setLoadingAction(false)
    }
  }

  // Start camera scanner
  const startScanner = () => {
    setScanning(true)
    setResult(null)
    setTimeout(() => {
      if (scannerInstance.current) { scannerInstance.current.clear(); scannerInstance.current = null }
      const scanner = new Html5QrcodeScanner('qr-reader', { fps: 10, qrbox: 220, aspectRatio: 1 }, false)
      scanner.render(
        (decoded) => { scanner.clear(); setScanning(false); processScan(decoded) },
        () => {}
      )
      scannerInstance.current = scanner
    }, 300)
  }

  const stopScanner = () => {
    if (scannerInstance.current) { scannerInstance.current.clear(); scannerInstance.current = null }
    setScanning(false)
  }

  useEffect(() => () => stopScanner(), [])

  return (
    <div style={{ maxWidth: '1500px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 900, color: t.textPrimary, display: 'flex', alignItems: 'center', gap: '10px', margin: 0, letterSpacing: '-0.02em' }}>
            📷 QR Checkpoint & Visitor Check-Out
          </h1>
          <p style={{ fontSize: '13px', color: t.textSecondary, margin: '4px 0 0' }}>
            Scan pilgrim digital passes to register Entry (Check-In) or Exit (Check-Out)
          </p>
        </div>
        <button
          onClick={loadLogs}
          style={{
            display: 'flex', alignItems: 'center', gap: '8px',
            background: t.card, border: `1px solid ${t.border}`,
            color: t.textPrimary, padding: '8px 16px', borderRadius: '12px',
            fontSize: '13px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s ease'
          }}
        >
          <RefreshCw size={14} /> Refresh Logs
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '20px' }}>

        {/* Scanner Panel */}
        <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: '20px', padding: '24px', boxShadow: t.shadow }}>
          
          {/* Mode Selector */}
          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
              Scanning Mode
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setScanMode('AUTO')}
                style={{
                  padding: '9px 10px', borderRadius: '10px', fontSize: '12px', fontWeight: 800, cursor: 'pointer',
                  border: scanMode === 'AUTO' ? '2px solid #F97316' : `1px solid ${t.border}`,
                  background: scanMode === 'AUTO' ? 'rgba(249,115,22,0.12)' : t.cardSubtle,
                  color: scanMode === 'AUTO' ? '#F97316' : t.textSecondary
                }}
              >
                ⚡ Auto Toggle
              </button>
              <button
                type="button"
                onClick={() => setScanMode('ENTRY')}
                style={{
                  padding: '9px 10px', borderRadius: '10px', fontSize: '12px', fontWeight: 800, cursor: 'pointer',
                  border: scanMode === 'ENTRY' ? '2px solid #10B981' : `1px solid ${t.border}`,
                  background: scanMode === 'ENTRY' ? 'rgba(16,185,129,0.12)' : t.cardSubtle,
                  color: scanMode === 'ENTRY' ? '#10B981' : t.textSecondary
                }}
              >
                🟢 Force Check-In
              </button>
              <button
                type="button"
                onClick={() => setScanMode('EXIT')}
                style={{
                  padding: '9px 10px', borderRadius: '10px', fontSize: '12px', fontWeight: 800, cursor: 'pointer',
                  border: scanMode === 'EXIT' ? '2px solid #EF4444' : `1px solid ${t.border}`,
                  background: scanMode === 'EXIT' ? 'rgba(239,68,68,0.12)' : t.cardSubtle,
                  color: scanMode === 'EXIT' ? '#EF4444' : t.textSecondary
                }}
              >
                🔴 Force Check-Out
              </button>
            </div>
          </div>

          {/* Checkpoint selector */}
          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
              Select Checkpoint / Gate
            </label>
            <select
              value={checkpoint}
              onChange={e => setCheckpoint(e.target.value)}
              style={{
                width: '100%', padding: '10px 14px', background: t.inputBg,
                border: `1px solid ${t.inputBorder}`, borderRadius: '12px',
                color: t.textPrimary, fontSize: '13px', fontWeight: 600, outline: 'none'
              }}
            >
              {CHECKPOINTS.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          {/* Camera scanner area */}
          <div id="qr-reader" style={{ marginBottom: '14px', borderRadius: '12px', overflow: 'hidden' }} />

          <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
            {!scanning ? (
              <button
                onClick={startScanner}
                style={{
                  flex: 1, padding: '12px', background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
                  color: '#FFFFFF', border: 'none', borderRadius: '12px', fontWeight: 800, fontSize: '13px',
                  cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  boxShadow: '0 4px 14px rgba(249,115,22,0.25)'
                }}
              >
                <Camera size={16} /> Open Camera Scanner
              </button>
            ) : (
              <button
                onClick={stopScanner}
                style={{
                  flex: 1, padding: '12px', background: isLight ? '#F1F5F9' : '#334155',
                  color: t.textPrimary, border: `1px solid ${t.border}`, borderRadius: '12px',
                  fontWeight: 800, fontSize: '13px', cursor: 'pointer'
                }}
              >
                ⏹ Stop Camera
              </button>
            )}
          </div>

          {/* Manual ID Check-In & Check-Out */}
          <div style={{ borderTop: `1px solid ${t.borderSoft}`, paddingTop: '16px' }}>
            <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
              Manual Pass Entry
            </label>
            <input
              style={{
                width: '100%', padding: '10px 14px', background: t.inputBg,
                border: `1px solid ${t.inputBorder}`, borderRadius: '12px',
                color: t.textPrimary, fontSize: '13px', outline: 'none',
                marginBottom: '10px', fontFamily: 'monospace', fontWeight: 700
              }}
              placeholder="e.g. SIMHASTHA-00001"
              value={manualId}
              onChange={e => setManualId(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && manualId) { processScan(manualId); setManualId('') } }}
            />
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                disabled={!manualId.trim() || loadingAction}
                onClick={() => { if(manualId) { processScan(manualId, 'ENTRY'); setManualId('') } }}
                style={{
                  flex: 1, padding: '10px', background: 'rgba(16,185,129,0.12)',
                  border: '1px solid rgba(16,185,129,0.3)', color: '#10B981',
                  borderRadius: '10px', fontWeight: 800, fontSize: '12px',
                  cursor: manualId.trim() ? 'pointer' : 'not-allowed',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                }}
              >
                <LogIn size={14} /> Check In (Entry)
              </button>
              <button
                type="button"
                disabled={!manualId.trim() || loadingAction}
                onClick={() => { if(manualId) { processScan(manualId, 'EXIT'); setManualId('') } }}
                style={{
                  flex: 1, padding: '10px', background: 'rgba(239,68,68,0.12)',
                  border: '1px solid rgba(239,68,68,0.3)', color: '#EF4444',
                  borderRadius: '10px', fontWeight: 800, fontSize: '12px',
                  cursor: manualId.trim() ? 'pointer' : 'not-allowed',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                }}
              >
                <LogOut size={14} /> Check Out (Exit)
              </button>
            </div>
          </div>
        </div>

        {/* Result Panel */}
        <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: '20px', padding: '24px', boxShadow: t.shadow }}>
          <div style={{ fontSize: '11px', fontWeight: 800, marginBottom: '16px', color: t.textSecondary, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            📋 Live Scan Verification Result
          </div>

          {!result ? (
            <div style={{ color: t.textMuted, textAlign: 'center', padding: '60px 0' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px' }}>📷</div>
              <div style={{ fontWeight: 700, color: t.textPrimary }}>Scan pass QR code or enter Visitor ID</div>
              <div style={{ fontSize: '12px', marginTop: '4px', color: t.textMuted }}>Supports mobile camera & instant manual gate logging</div>
            </div>
          ) : result.error ? (
            <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '16px', padding: '24px', textAlign: 'center' }}>
              <XCircle size={44} color="#EF4444" style={{ margin: '0 auto 12px' }} />
              <div style={{ color: '#EF4444', fontWeight: 800, fontSize: '16px' }}>Visitor Not Found</div>
              <div style={{ color: t.textSecondary, fontSize: '13px', marginTop: '6px' }}>{result.message}</div>
            </div>
          ) : result.warning ? (
            <div style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.3)', borderRadius: '16px', padding: '24px', textAlign: 'center' }}>
              <AlertTriangle size={44} color="#F59E0B" style={{ margin: '0 auto 12px' }} />
              <div style={{ color: '#F59E0B', fontWeight: 800, fontSize: '16px' }}>Duplicate Scan Warning</div>
              <div style={{ color: t.textSecondary, fontSize: '13px', marginTop: '6px' }}>{result.message}</div>
            </div>
          ) : (
            <div style={{
              background: result.scan_type === 'ENTRY' ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
              border: `1.5px solid ${result.scan_type === 'ENTRY' ? '#10B981' : '#EF4444'}`,
              borderRadius: '16px', padding: '22px'
            }}>
              <div style={{ textAlign: 'center', marginBottom: '18px' }}>
                <span style={{ fontSize: '48px' }}>{result.scan_type === 'ENTRY' ? '🚪' : '🏃'}</span>
                <div style={{ fontSize: '22px', fontWeight: 900, color: result.scan_type === 'ENTRY' ? '#10B981' : '#EF4444', marginTop: '6px' }}>
                  {result.scan_type === 'ENTRY' ? 'CHECKED IN (ENTRY)' : 'CHECKED OUT (EXIT)'}
                </div>
                <div style={{ fontSize: '12px', color: t.textMuted }}>Status updated live in database</div>
              </div>

              {[
                ['Visitor ID', result.visitor.visitor_id],
                ['Name', result.visitor.full_name],
                ['Current Status', result.visitor.status || '—'],
                ['Phone', result.visitor.phone],
                ['Aadhaar (e-KYC)', result.visitor.aadhaar_number ? `•••• ${result.visitor.aadhaar_number.slice(-4)} (Verified ✓)` : '—'],
                ['City', result.visitor.city || '—'],
                ['Checkpoint', result.checkpoint],
              ].map(([k,v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '8px 0', borderBottom: `1px solid ${t.borderSoft}` }}>
                  <span style={{ color: t.textSecondary }}>{k}</span>
                  <span style={{
                    color: k === 'Visitor ID' ? '#F97316' : k === 'Current Status' ? (result.visitor.status === 'INSIDE' ? '#10B981' : '#EF4444') : t.textPrimary,
                    fontWeight: 700
                  }}>
                    {v}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Scan Logs */}
      <div style={{ background: t.card, border: `1px solid ${t.border}`, borderRadius: '20px', padding: '24px', boxShadow: t.shadow }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ fontSize: '15px', fontWeight: 800, color: t.textPrimary }}>📜 Live Checkpoint Scan Logs</div>
          <div style={{ fontSize: '12px', color: t.textSecondary }}>Showing latest entries & exits</div>
        </div>

        {logs.length === 0 ? (
          <div style={{ color: t.textMuted, textAlign: 'center', padding: '30px 0' }}>No scans recorded yet.</div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: t.tableHeaderBg, borderBottom: `1px solid ${t.border}` }}>
                  {['Visitor ID', 'Name', 'Scan Action', 'Current Status', 'Checkpoint', 'Timestamp'].map(h => (
                    <th key={h} style={{ padding: '12px 14px', fontSize: '11px', color: t.textSecondary, fontWeight: 800, textTransform: 'uppercase' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody style={{ fontSize: '12px' }}>
                {logs.map(s => (
                  <tr key={s.id} style={{ borderBottom: `1px solid ${t.borderSoft}` }}>
                    <td style={{ padding: '12px 14px', color: '#F97316', fontWeight: 800, fontFamily: 'monospace' }}>{s.visitor_id}</td>
                    <td style={{ padding: '12px 14px', color: t.textPrimary, fontWeight: 700 }}>{s.visitors?.full_name || '—'}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <span style={{
                        background: s.scan_type === 'ENTRY' ? 'rgba(16,185,129,0.1)' : 'rgba(239,68,68,0.1)',
                        color: s.scan_type === 'ENTRY' ? '#10B981' : '#EF4444',
                        border: `1px solid ${s.scan_type === 'ENTRY' ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`,
                        padding: '3px 10px', borderRadius: '999px', fontSize: '11px', fontWeight: 800
                      }}>
                        {s.scan_type === 'ENTRY' ? '🟢 CHECK-IN' : '🔴 CHECK-OUT'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', fontSize: '12px' }}>
                      <span style={{ color: s.visitors?.status === 'INSIDE' ? '#10B981' : s.visitors?.status === 'CHECKED_OUT' ? t.textMuted : '#0284C7', fontWeight: 700 }}>
                        {s.visitors?.status || 'REGISTERED'}
                      </span>
                    </td>
                    <td style={{ padding: '12px 14px', color: t.textSecondary }}>{s.checkpoint}</td>
                    <td style={{ padding: '12px 14px', color: t.textMuted, fontFamily: 'monospace' }}>
                      {new Date(s.scanned_at).toLocaleString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: 'short' })}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
