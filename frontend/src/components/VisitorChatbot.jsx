import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  MessageSquare, Send, X, Bot, Sparkles, ShieldCheck,
  ChevronDown, RefreshCw, User, HelpCircle
} from 'lucide-react'

const QUICK_PROMPTS = [
  'Which ghat currently has less crowd?',
  'How can I reach Ram Ghat?',
  'Where is the nearest parking?',
  'Where are drinking water & toilets?',
  'What events are coming up?',
  'Where can I get emergency help?'
]

export default function VisitorChatbot() {
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Namaste! 🙏 I am your Simhastha 2028 Digital Guide. How may I assist your holy pilgrimage today?',
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    if (isOpen) {
      scrollToBottom()
    }
  }, [messages, isOpen])

  const handleSend = async (textToSend) => {
    const text = (textToSend || input).trim()
    if (!text || loading) return

    const userMsg = {
      id: Date.now().toString(),
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    }

    setMessages(prev => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const res = await fetch('http://localhost:8000/visitor-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text })
      })

      const data = await res.json()

      const botMsg = {
        id: (Date.now() + 1).toString(),
        sender: 'bot',
        text: data.reply || 'This information is currently unavailable.',
        category: data.category,
        timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
      }

      setMessages(prev => [...prev, botMsg])
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'bot',
          text: 'This information is currently unavailable due to network connectivity. Please try again shortly.',
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
        }
      ])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* ── Floating Launcher Button ── */}
      <div style={{ position: 'fixed', bottom: '24px', right: '24px', zIndex: 9000 }}>
        {!isOpen && (
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsOpen(true)}
            style={{
              padding: '12px 20px', borderRadius: '999px',
              background: 'linear-gradient(135deg, #F97316 0%, #EA580C 100%)',
              color: '#FFFFFF', border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center', gap: '10px',
              boxShadow: '0 8px 24px -4px rgba(249,115,22,0.4)',
              fontWeight: 800, fontSize: '13px'
            }}
          >
            <div style={{
              width: '28px', height: '28px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Bot size={17} color="#FFF" />
            </div>
            <span>Simhastha AI Guide</span>
          </motion.button>
        )}
      </div>

      {/* ── Chat Modal Window ── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            style={{
              position: 'fixed', bottom: '24px', right: '24px', zIndex: 9999,
              width: '380px', maxWidth: 'calc(100vw - 32px)', height: '560px', maxHeight: 'calc(100vh - 48px)',
              background: '#FFFFFF', borderRadius: '24px',
              border: '1px solid #E2E8F0', boxShadow: '0 20px 40px -10px rgba(0,0,0,0.18)',
              display: 'flex', flexDirection: 'column', overflow: 'hidden'
            }}
          >
            {/* Header */}
            <div style={{
              background: 'linear-gradient(135deg, #0D3A8F 0%, #1E40AF 100%)',
              padding: '16px 20px', color: '#FFFFFF',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '34px', height: '34px', borderRadius: '10px',
                  background: 'rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <Bot size={20} color="#FDBA74" />
                </div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    Simhastha AI Assistant
                    <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10B981' }} />
                  </div>
                  <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)' }}>
                    Verified Public Information & Guidance
                  </div>
                </div>
              </div>

              <button
                onClick={() => setIsOpen(false)}
                style={{
                  background: 'rgba(255,255,255,0.15)', border: 'none',
                  borderRadius: '50%', width: '28px', height: '28px',
                  color: '#FFFFFF', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Security Notice Pill */}
            <div style={{
              background: '#F8FAFC', borderBottom: '1px solid #E2E8F0',
              padding: '8px 14px', fontSize: '10px', color: '#64748B',
              display: 'flex', alignItems: 'center', gap: '6px'
            }}>
              <ShieldCheck size={12} className="text-emerald-500" />
              <span>Strict Privacy Protected · Verified Simhastha Public Portal</span>
            </div>

            {/* Messages Area */}
            <div style={{
              flex: 1, padding: '16px', overflowY: 'auto',
              display: 'flex', flexDirection: 'column', gap: '12px',
              background: '#FAFAFA'
            }}>
              {messages.map(msg => (
                <div
                  key={msg.id}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: msg.sender === 'user' ? 'flex-end' : 'flex-start'
                  }}
                >
                  <div
                    style={{
                      maxWidth: '82%',
                      padding: '10px 14px',
                      borderRadius: msg.sender === 'user' ? '16px 16px 2px 16px' : '16px 16px 16px 2px',
                      background: msg.sender === 'user'
                        ? '#F97316'
                        : '#FFFFFF',
                      color: msg.sender === 'user' ? '#FFFFFF' : '#0F172A',
                      boxShadow: msg.sender === 'user'
                        ? '0 2px 8px rgba(249,115,22,0.25)'
                        : '0 2px 8px rgba(0,0,0,0.04)',
                      border: msg.sender === 'user' ? 'none' : '1px solid #E2E8F0',
                      fontSize: '12px',
                      lineHeight: 1.5,
                      whiteSpace: 'pre-line'
                    }}
                  >
                    {msg.text}
                  </div>
                  <span style={{ fontSize: '9px', color: '#94A3B8', marginTop: '3px', padding: '0 4px' }}>
                    {msg.timestamp}
                  </span>
                </div>
              ))}

              {loading && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#64748B', fontSize: '11px', padding: '6px 10px' }}>
                  <RefreshCw size={12} className="animate-spin text-orange-500" />
                  <span>Checking verified Simhastha information…</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Quick Action Chips */}
            <div style={{
              padding: '8px 12px', background: '#FFFFFF',
              borderTop: '1px solid #F1F5F9', overflowX: 'auto',
              whiteSpace: 'nowrap', display: 'flex', gap: '6px'
            }}>
              {QUICK_PROMPTS.map((prompt, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSend(prompt)}
                  disabled={loading}
                  style={{
                    padding: '5px 10px', borderRadius: '999px', fontSize: '11px',
                    background: '#F1F5F9', border: '1px solid #E2E8F0',
                    color: '#334155', cursor: 'pointer', flexShrink: 0,
                    fontWeight: 600
                  }}
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Input Footer */}
            <form
              onSubmit={e => {
                e.preventDefault()
                handleSend()
              }}
              style={{
                padding: '12px 14px', background: '#FFFFFF',
                borderTop: '1px solid #E2E8F0', display: 'flex', gap: '8px', alignItems: 'center'
              }}
            >
              <input
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                placeholder="Ask about ghats, routes, parking, water…"
                disabled={loading}
                style={{
                  flex: 1, padding: '9px 14px', borderRadius: '12px',
                  border: '1px solid #CBD5E1', background: '#F8FAFC',
                  fontSize: '12px', color: '#0F172A', outline: 'none'
                }}
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                style={{
                  width: '36px', height: '36px', borderRadius: '12px',
                  background: input.trim() ? '#F97316' : '#E2E8F0',
                  color: '#FFFFFF', border: 'none', cursor: input.trim() ? 'pointer' : 'default',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'background 0.2s ease'
                }}
              >
                <Send size={15} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
