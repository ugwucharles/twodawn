import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getOrder } from '../services/checkout'
import { API_BASE_URL } from '../services/httpConfig'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { QRCodeSVG } from 'qrcode.react'
import { saveTicketReference } from '../utils/deviceToken'
import {
  Check,
  Copy,
  Download,
  Ticket,
  Calendar,
  MapPin,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldCheck,
  RefreshCw,
  Home,
  MessageCircle,
  User,
} from 'lucide-react'

const CONFETTI_PIECES = [
  { left: '8%', delay: '0s', duration: '2.9s', color: '#a855f7', size: 10, rot: '25deg' },
  { left: '15%', delay: '0.15s', duration: '3.2s', color: '#10b981', size: 8, rot: '60deg' },
  { left: '22%', delay: '0.05s', duration: '2.7s', color: '#c084fc', size: 12, rot: '110deg' },
  { left: '30%', delay: '0.25s', duration: '3.4s', color: '#34d399', size: 9, rot: '45deg' },
  { left: '38%', delay: '0.1s', duration: '2.8s', color: '#7c3aed', size: 11, rot: '15deg' },
  { left: '46%', delay: '0.2s', duration: '3.1s', color: '#f472b6', size: 8, rot: '80deg' },
  { left: '54%', delay: '0.08s', duration: '2.6s', color: '#a855f7', size: 11, rot: '140deg' },
  { left: '62%', delay: '0.18s', duration: '3.3s', color: '#10b981', size: 9, rot: '35deg' },
  { left: '70%', delay: '0.04s', duration: '2.9s', color: '#e9d5ff', size: 10, rot: '95deg' },
  { left: '78%', delay: '0.22s', duration: '3.0s', color: '#8b5cf6', size: 12, rot: '50deg' },
  { left: '86%', delay: '0.12s', duration: '2.7s', color: '#34d399', size: 9, rot: '120deg' },
  { left: '92%', delay: '0.28s', duration: '3.2s', color: '#c084fc', size: 10, rot: '15deg' },
]

function OrderConfirmation() {
  const { reference } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [eventInfo, setEventInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retryKey, setRetryKey] = useState(0)
  const [copiedField, setCopiedField] = useState(null)

  // Interactive 3D tilt state for the main ticket card
  const cardRef = useRef(null)
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false })

  useEffect(() => {
    let timer = null
    let pollCount = 0
    let isCancelled = false

    const load = async () => {
      try {
        let response
        try {
          response = await getOrder(reference)
        } catch (apiErr) {
          // Resilient fallback: direct query to staging API backend if on staging or using test prefix
          const refStr = String(reference || '')
          if (
            refStr.startsWith('MNF_') ||
            refStr.startsWith('FLW_TEST_') ||
            window.location.hostname.includes('vercel.app')
          ) {
            const fallbackRes = await fetch(
              `https://twodawn-staging-api.vercel.app/orders/${encodeURIComponent(reference)}`,
              { headers: { Accept: 'application/json' } }
            )
            if (fallbackRes.ok) {
              response = await fallbackRes.json()
            } else {
              throw apiErr
            }
          } else {
            throw apiErr
          }
        }

        if (isCancelled) return

        const ord = response?.order
        if (!ord) {
          if (pollCount < 4) {
            pollCount += 1
            timer = setTimeout(load, 2000)
            return
          }
          throw new Error('Order not found')
        }

        setOrder(ord)
        setError(null)
        setLoading(false)

        // Fetch event details for rich 3D pass display (non-fatal)
        if (ord.event_id) {
          fetch(`${API_BASE_URL || ''}/api/v1/events/${ord.event_id}`, {
            headers: { Accept: 'application/json' },
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (!isCancelled && data?.event) {
                setEventInfo(data.event)
              }
            })
            .catch(() => {})
        }

        if ((ord?.status === 'paid' || ord?.status === 'confirmed' || ord?.status === 'used') && ord?.paystack_reference) {
          saveTicketReference(ord.paystack_reference)
        } else if (ord?.status === 'pending' && pollCount < 5) {
          pollCount += 1
          timer = setTimeout(load, 2500)
        }
      } catch (err) {
        if (isCancelled) return
        console.error('Order load error:', err)
        if (pollCount < 3) {
          pollCount += 1
          timer = setTimeout(load, 2000)
        } else {
          setError('Failed to load order')
          setLoading(false)
        }
      }
    }

    setLoading(true)
    setError(null)
    load()

    return () => {
      isCancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [reference, retryKey])

  const handleCopy = (value, field) => {
    if (!value) return
    navigator.clipboard.writeText(String(value))
    setCopiedField(field)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleMouseMove = (e) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const rotateY = ((x - centerX) / centerX) * 7
    const rotateX = ((centerY - y) / centerY) * 7
    const glareX = Math.max(0, Math.min(100, (x / rect.width) * 100))
    const glareY = Math.max(0, Math.min(100, (y / rect.height) * 100))
    setTilt({ rotateX, rotateY, glareX, glareY, active: true })
  }

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50, active: false })
  }

  const isPaid = order?.status === 'paid' || order?.status === 'confirmed' || order?.status === 'used'
  const isSandbox = Boolean(
    order?.is_test ||
      String(order?.paystack_reference || reference || '').startsWith('FLW_TEST_') ||
      String(order?.paystack_reference || reference || '').startsWith('MNF_')
  )
  const amountNaira = Number(order?.amount || 0) / 100
  const formattedAmount = amountNaira <= 0
    ? 'FREE'
    : `₦${amountNaira.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const formattedEventDate = eventInfo?.starts_at
    ? new Date(eventInfo.starts_at).toLocaleDateString('en-NG', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  return (
    <div className="min-h-screen bg-[#050508] text-white flex flex-col relative overflow-x-hidden">
      {/* Custom 3D & Pop Keyframes */}
      <style>{`
        @keyframes popSpring {
          0% { opacity: 0; transform: translateY(28px) scale(0.88); }
          65% { opacity: 1; transform: translateY(-6px) scale(1.02); }
          100% { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes popCard3D {
          0% { opacity: 0; transform: perspective(1200px) rotateX(16deg) translateY(42px) scale(0.92); }
          68% { opacity: 1; transform: perspective(1200px) rotateX(-2deg) translateY(-6px) scale(1.01); }
          100% { opacity: 1; transform: perspective(1200px) rotateX(0deg) translateY(0) scale(1); }
        }
        @keyframes badgePop {
          0% { opacity: 0; transform: scale(0.3) rotate(-18deg); }
          60% { opacity: 1; transform: scale(1.14) rotate(5deg); }
          82% { transform: scale(0.95) rotate(-2deg); }
          100% { opacity: 1; transform: scale(1) rotate(0deg); }
        }
        @keyframes pulseRing {
          0% { transform: scale(0.85); opacity: 0.7; }
          100% { transform: scale(1.85); opacity: 0; }
        }
        @keyframes floatSlow {
          0%, 100% { transform: translateY(0px); }
          50% { transform: translateY(-7px); }
        }
        @keyframes scanLaser {
          0%, 100% { transform: translateY(0px); opacity: 0.15; }
          50% { transform: translateY(188px); opacity: 0.85; }
        }
        @keyframes confettiFall {
          0% { transform: translateY(-20px) rotate(0deg) scale(0.8); opacity: 0; }
          15% { opacity: 1; }
          85% { opacity: 0.9; }
          100% { transform: translateY(420px) rotate(520deg) scale(0.6); opacity: 0; }
        }
        @keyframes checkDraw {
          0% { stroke-dashoffset: 48; }
          100% { stroke-dashoffset: 0; }
        }
        .anim-pop-1 { animation: popSpring 0.65s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
        .anim-pop-2 { animation: popSpring 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) 0.12s both; }
        .anim-pop-3 { animation: popCard3D 0.85s cubic-bezier(0.34, 1.56, 0.64, 1) 0.2s both; }
        .anim-pop-4 { animation: popSpring 0.7s cubic-bezier(0.34, 1.56, 0.64, 1) 0.35s both; }
        .anim-badge { animation: badgePop 0.75s cubic-bezier(0.34, 1.56, 0.64, 1) both; }
        .anim-float { animation: floatSlow 4.5s ease-in-out infinite; }
        .anim-check-path {
          stroke-dasharray: 48;
          stroke-dashoffset: 48;
          animation: checkDraw 0.55s cubic-bezier(0.65, 0, 0.35, 1) 0.32s forwards;
        }
        .ticket-grid-bg {
          background-image: radial-gradient(rgba(168, 85, 247, 0.16) 1px, transparent 1px);
          background-size: 26px 26px;
        }
      `}</style>

      {/* Ambient 3D Lighting & Perspective Grid */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[680px] h-[420px] rounded-full bg-purple-600/20 blur-[130px]" />
        <div className="absolute top-1/3 -left-32 w-[380px] h-[380px] rounded-full bg-emerald-500/12 blur-[120px]" />
        <div className="absolute bottom-0 -right-24 w-[420px] h-[420px] rounded-full bg-violet-700/18 blur-[130px]" />
        <div className="absolute inset-0 ticket-grid-bg opacity-40" />
      </div>

      {/* Celebration Burst Confetti on Paid */}
      {isPaid && !loading && !error && (
        <div className="pointer-events-none fixed inset-x-0 top-16 h-[460px] overflow-hidden z-10">
          {CONFETTI_PIECES.map((p, idx) => (
            <span
              key={idx}
              style={{
                position: 'absolute',
                left: p.left,
                top: '-10px',
                width: `${p.size}px`,
                height: `${p.size * 0.55}px`,
                backgroundColor: p.color,
                borderRadius: '3px',
                boxShadow: `0 0 10px ${p.color}`,
                animation: `confettiFall ${p.duration} cubic-bezier(0.25, 0.46, 0.45, 0.94) ${p.delay} 1 forwards`,
              }}
            />
          ))}
        </div>
      )}

      <Header />

      <main className="flex-1 relative z-20 pt-8 sm:pt-12 pb-20 px-4 sm:px-6">
        {loading ? (
          <div className="max-w-md mx-auto py-24 flex flex-col items-center justify-center text-center">
            <div className="relative w-20 h-20 flex items-center justify-center mb-6">
              <div className="absolute inset-0 rounded-3xl bg-purple-600/20 border border-purple-500/40 animate-ping" />
              <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-violet-900 border border-purple-400/40 shadow-[0_12px_35px_rgba(124,58,237,0.5)] flex items-center justify-center">
                <RefreshCw className="w-7 h-7 text-white animate-spin" />
              </div>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight text-white">Confirming Your Pass</h2>
            <p className="text-xs font-mono text-zinc-400 mt-2">
              Verifying payment &amp; generating your 2DAWN QR ticket...
            </p>
          </div>
        ) : error ? (
          <div className="max-w-md mx-auto py-16 anim-pop-1">
            <div className="bg-zinc-950/90 border border-zinc-800 rounded-3xl p-8 text-center shadow-[0_25px_70px_rgba(0,0,0,0.75)]">
              <div className="w-16 h-16 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mx-auto mb-5 text-2xl font-black shadow-[0_8px_0_rgba(244,63,94,0.18)]">
                !
              </div>
              <h2 className="text-2xl font-black text-white mb-2">Order Loading Issue</h2>
              <p className="text-zinc-400 text-sm mb-7 leading-relaxed">
                {error}. Your payment may still be confirming — tap retry below.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <button
                  onClick={() => setRetryKey((k) => k + 1)}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-[#7c3aed] hover:bg-purple-600 text-white font-bold text-sm shadow-[0_6px_0_#4c1d95] active:translate-y-1 active:shadow-[0_2px_0_#4c1d95] transition-all"
                >
                  Retry Confirmation
                </button>
                <button
                  onClick={() => navigate('/')}
                  className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-zinc-600 text-zinc-200 font-bold text-sm transition"
                >
                  Back to Home
                </button>
              </div>
            </div>
          </div>
        ) : !order ? (
          <div className="max-w-md mx-auto py-24 text-center">
            <p className="text-zinc-400 font-mono text-sm">Order not found.</p>
          </div>
        ) : (
          <div className="max-w-2xl mx-auto">
            {/* 3D Animated Hero Status Medallion */}
            <div className="text-center mb-8">
              <div className="relative inline-flex items-center justify-center mb-6">
                {/* Pulsing Shockwave Rings */}
                <span
                  className={`absolute w-24 h-24 rounded-full border-2 ${
                    isPaid ? 'border-emerald-400/50' : 'border-amber-400/50'
                  }`}
                  style={{ animation: 'pulseRing 2.2s cubic-bezier(0.22, 1, 0.36, 1) infinite' }}
                />
                <span
                  className={`absolute w-24 h-24 rounded-full border ${
                    isPaid ? 'border-purple-400/40' : 'border-amber-300/30'
                  }`}
                  style={{ animation: 'pulseRing 2.2s cubic-bezier(0.22, 1, 0.36, 1) 0.7s infinite' }}
                />

                {/* 3D Extruded Glossy Orb */}
                <div
                  className={`anim-badge relative w-24 h-24 rounded-3xl flex items-center justify-center border ${
                    isPaid
                      ? 'bg-gradient-to-br from-emerald-400 via-emerald-500 to-teal-700 border-emerald-300/60 shadow-[0_14px_0_#065f46,0_25px_55px_rgba(16,185,129,0.45)]'
                      : 'bg-gradient-to-br from-amber-400 via-amber-500 to-orange-700 border-amber-300/60 shadow-[0_14px_0_#92400e,0_25px_55px_rgba(245,158,11,0.4)]'
                  }`}
                >
                  {/* Top glossy highlight */}
                  <div className="absolute inset-x-3 top-1.5 h-4 rounded-full bg-white/30 blur-[2px]" />
                  {isPaid ? (
                    <svg className="w-12 h-12 text-white drop-shadow-md" viewBox="0 0 36 36" fill="none">
                      <path
                        className="anim-check-path"
                        d="M8 19.5L14.5 26L28 11.5"
                        stroke="currentColor"
                        strokeWidth="4.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    <Clock className="w-11 h-11 text-white animate-pulse" />
                  )}
                </div>
              </div>

              {/* Popping Status Pill */}
              <div className="anim-pop-1 flex flex-wrap items-center justify-center gap-2 mb-3">
                <span
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-widest border ${
                    isPaid
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.2)]'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isPaid ? 'Pass Confirmed • Sent to Email' : 'Awaiting Confirmation'}
                </span>
                {isSandbox && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase tracking-widest bg-purple-500/20 text-purple-200 border border-purple-400/40">
                    Sandbox Test Pass
                  </span>
                )}
              </div>

              <h1 className="anim-pop-2 text-4xl sm:text-5xl font-black tracking-tight bg-gradient-to-b from-white via-white to-purple-200 bg-clip-text text-transparent">
                {isPaid ? 'Payment Successful!' : 'Payment Pending'}
              </h1>
              <p className="anim-pop-2 text-zinc-400 text-sm sm:text-base mt-2.5 max-w-md mx-auto">
                {isPaid
                  ? 'Your 2DAWN digital pass is locked in. Present your 3D QR pass below at the gate.'
                  : 'We are verifying your transfer. This page refreshes automatically once confirmed.'}
              </p>
            </div>

            {/* Interactive 3D Floating Holographic Ticket Pass */}
            <div
              className="anim-pop-3 relative mx-auto"
              style={{ perspective: '1300px' }}
            >
              {/* Layered 3D Back Cards (Stacked Physical Depth) */}
              <div
                aria-hidden="true"
                className="absolute inset-x-6 -bottom-4 h-full rounded-[28px] bg-purple-950/50 border border-purple-500/20 transform translate-y-2 scale-[0.96] pointer-events-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-x-3 -bottom-2 h-full rounded-[28px] bg-zinc-900/80 border border-purple-500/25 transform translate-y-1 scale-[0.985] pointer-events-none"
              />

              {/* Main Tiltable 3D Pass Card */}
              <div
                ref={cardRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                style={{
                  transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
                  transition: tilt.active
                    ? 'transform 0.08s ease-out'
                    : 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                  transformStyle: 'preserve-3d',
                }}
                className="relative rounded-[28px] bg-gradient-to-b from-zinc-900 via-zinc-950 to-black border border-purple-500/35 shadow-[0_30px_90px_rgba(0,0,0,0.85),0_0_50px_rgba(124,58,237,0.2)] overflow-hidden"
              >
                {/* Dynamic Holographic Glare Overlay */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
                  style={{
                    opacity: tilt.active ? 0.24 : 0.08,
                    background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(192,132,252,0.75) 0%, rgba(16,185,129,0.2) 32%, transparent 65%)`,
                  }}
                />

                {/* Top Electric Violet Strip */}
                <div className="relative bg-gradient-to-r from-[#5b21b6] via-[#7c3aed] to-[#6d28d9] px-6 sm:px-8 py-5 flex items-center justify-between gap-4 border-b border-purple-400/30">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-2xl bg-black/35 border border-white/20 flex items-center justify-center shrink-0 shadow-inner">
                      <Ticket className="w-5 h-5 text-white" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-purple-200 font-bold">
                        2DAWN Official Pass
                      </p>
                      <h2 className="text-base sm:text-lg font-black text-white truncate">
                        {eventInfo?.title || order.ticket_type || 'Confirmed Event Pass'}
                      </h2>
                    </div>
                  </div>

                  <div className="shrink-0 px-3.5 py-1.5 rounded-xl bg-black/35 border border-white/20 backdrop-blur-md text-right">
                    <p className="text-[9px] font-mono uppercase tracking-widest text-purple-200">Admit</p>
                    <p className="text-sm font-black font-mono text-white">
                      {order.quantity || 1} {Number(order.quantity) === 1 ? 'Guest' : 'Guests'}
                    </p>
                  </div>
                </div>

                {/* Event & Attendee Popping Chips Section */}
                <div className="px-6 sm:px-8 pt-6 pb-7 space-y-5 relative z-10">
                  {/* Event Meta (Date & Venue if available) */}
                  {(formattedEventDate || eventInfo?.venue) && (
                    <div className="flex flex-wrap items-center gap-2.5">
                      {formattedEventDate && (
                        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-xs text-zinc-200 font-medium shadow-[0_4px_0_rgba(0,0,0,0.45)]">
                          <Calendar className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                          <span>{formattedEventDate}</span>
                        </div>
                      )}
                      {eventInfo?.venue && (
                        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-zinc-900/90 border border-zinc-800 text-xs text-zinc-200 font-medium shadow-[0_4px_0_rgba(0,0,0,0.45)]">
                          <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="truncate max-w-[240px] sm:max-w-xs">{eventInfo.venue}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Popping 3D Detail Cards Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {/* Attendee / Tier */}
                    <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-purple-500/40 hover:-translate-y-0.5 transition-all shadow-[0_5px_0_rgba(0,0,0,0.5)]">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                        <User className="w-3 h-3 text-purple-400" />
                        Holder
                      </p>
                      <p className="text-xs sm:text-sm font-bold text-white mt-1 truncate">
                        {order.buyer_name || 'Ticket Holder'}
                      </p>
                      {order.ticket_type && (
                        <p className="text-[10px] font-mono text-purple-300 mt-0.5 truncate">
                          {order.ticket_type}
                        </p>
                      )}
                    </div>

                    {/* Amount Paid */}
                    <div className="p-3.5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-emerald-500/40 hover:-translate-y-0.5 transition-all shadow-[0_5px_0_rgba(0,0,0,0.5)]">
                      <p className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                        Amount Paid
                      </p>
                      <p className="text-sm sm:text-base font-black font-mono text-emerald-400 mt-1">
                        {formattedAmount}
                      </p>
                      <p className="text-[10px] font-mono text-zinc-500 uppercase mt-0.5">
                        Status: <span className={isPaid ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>{order.status}</span>
                      </p>
                    </div>

                    {/* Ticket Passcode */}
                    <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-purple-950/40 border border-purple-500/35 hover:border-purple-400/70 hover:-translate-y-0.5 transition-all shadow-[0_5px_0_rgba(76,29,149,0.4)] flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[10px] font-mono uppercase tracking-wider text-purple-300">
                          Ticket Code
                        </p>
                        <p className="text-sm font-black font-mono text-white tracking-wider mt-1 truncate">
                          {order.ticket_code || 'PENDING'}
                        </p>
                      </div>
                      {order.ticket_code && (
                        <button
                          type="button"
                          onClick={() => handleCopy(order.ticket_code, 'code')}
                          className="p-2 rounded-xl bg-black/40 border border-purple-500/30 text-purple-200 hover:text-white hover:bg-purple-600/40 transition shrink-0"
                          title="Copy ticket code"
                        >
                          {copiedField === 'code' ? (
                            <Check className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Reference Pill Bar */}
                  <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-black/70 border border-zinc-800/90">
                    <div className="min-w-0 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span className="text-[11px] font-mono text-zinc-500 shrink-0">REF:</span>
                      <span className="text-xs font-mono font-bold text-zinc-200 truncate">
                        {order.paystack_reference}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(order.paystack_reference, 'ref')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-900 border border-zinc-700 hover:border-purple-500 text-[10px] font-mono font-bold text-zinc-300 hover:text-white transition shrink-0"
                    >
                      {copiedField === 'ref' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Physical Perforated Ticket Divider with Side Cutout Notches */}
                {isPaid && (
                  <>
                    <div className="relative flex items-center justify-between my-1">
                      <div className="w-7 h-7 -ml-3.5 rounded-full bg-[#050508] border-r border-purple-500/35 shrink-0" />
                      <div className="flex-1 border-t-2 border-dashed border-zinc-800 mx-2" />
                      <div className="w-7 h-7 -mr-3.5 rounded-full bg-[#050508] border-l border-purple-500/35 shrink-0" />
                    </div>

                    {/* Floating 3D QR Code Stub */}
                    <div className="px-6 sm:px-8 pt-6 pb-8 bg-gradient-to-b from-black/40 to-purple-950/20 text-center relative z-10">
                      <p className="text-[11px] font-mono uppercase tracking-[0.22em] text-purple-300 font-bold mb-4">
                        Gate Check-In QR Pass
                      </p>

                      {/* Floating Popping White QR Tile */}
                      <div className="anim-float relative inline-block p-4 rounded-3xl bg-white shadow-[0_14px_0_#d4d4d8,0_25px_55px_rgba(124,58,237,0.35)] border-2 border-purple-200 overflow-hidden">
                        {/* Subtle animated laser scan bar */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-3 top-3 h-1 rounded-full bg-gradient-to-r from-transparent via-purple-500 to-transparent blur-[0.5px] z-10"
                          style={{ animation: 'scanLaser 3.2s ease-in-out infinite' }}
                        />
                        <QRCodeSVG
                          value={order.ticket_code || order.paystack_reference}
                          size={196}
                          level="H"
                          includeMargin={true}
                        />
                      </div>

                      <p className="text-xs text-zinc-400 mt-6 max-w-sm mx-auto leading-relaxed">
                        Show this QR code at the event entrance for instant check-in. Take a screenshot or download the PDF below to keep offline.
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Popping 3D Tactile Action Buttons */}
            <div className="anim-pop-4 mt-10 flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center justify-center gap-3.5">
              {isPaid && (
                <a
                  href={`${API_BASE_URL || ''}/orders/${encodeURIComponent(order.paystack_reference)}/download`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-gradient-to-b from-[#8b5cf6] to-[#7c3aed] hover:from-[#9333ea] hover:to-[#6d28d9] text-white font-extrabold text-sm tracking-wide shadow-[0_6px_0_#4c1d95,0_14px_30px_rgba(124,58,237,0.45)] active:translate-y-1 active:shadow-[0_2px_0_#4c1d95] transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF Ticket</span>
                </a>
              )}

              {isPaid && eventInfo?.whatsapp_group_url && (
                <a
                  href={eventInfo.whatsapp_group_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-4 rounded-2xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 text-white font-extrabold text-sm shadow-[0_6px_0_#065f46,0_14px_30px_rgba(16,185,129,0.3)] active:translate-y-1 active:shadow-[0_2px_0_#065f46] transition-all"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Join Event WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => navigate('/find-tickets')}
                className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-white font-bold text-sm shadow-[0_6px_0_#18181b] active:translate-y-1 active:shadow-[0_2px_0_#18181b] transition-all"
              >
                <Ticket className="w-4 h-4 text-purple-400" />
                <span>My Tickets</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/')}
                className="inline-flex items-center justify-center gap-2 px-6 py-4 rounded-2xl bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-300 hover:text-white font-bold text-sm transition"
              >
                <Home className="w-4 h-4" />
                <span>Back to Home</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default OrderConfirmation
