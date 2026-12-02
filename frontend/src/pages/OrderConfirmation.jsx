import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getOrder } from '../services/checkout'
import { API_BASE_URL } from '../services/httpConfig'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { QRCodeSVG } from 'qrcode.react'
import { saveTicketReference } from '../utils/deviceToken'
import { Check, Copy, Download, MessageCircle } from 'lucide-react'

const MICRO_BURST_DOTS = [
  { angle: 0, dist: 50, color: '#34C759', size: 6 },
  { angle: 45, dist: 56, color: '#7C3AED', size: 5 },
  { angle: 90, dist: 50, color: '#34C759', size: 6 },
  { angle: 135, dist: 54, color: '#A78BFA', size: 5 },
  { angle: 180, dist: 50, color: '#34C759', size: 6 },
  { angle: 225, dist: 56, color: '#7C3AED', size: 5 },
  { angle: 270, dist: 50, color: '#34C759', size: 6 },
  { angle: 315, dist: 54, color: '#A78BFA', size: 5 },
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

  // Subtle Apple Card 3D tilt
  const cardRef = useRef(null)
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, sheenX: 50, sheenY: 20, active: false })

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
          setError('Unable to load order')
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
    setTimeout(() => setCopiedField(null), 1800)
  }

  const handleMouseMove = (e) => {
    if (!cardRef.current) return
    const rect = cardRef.current.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const rotateY = ((x - rect.width / 2) / (rect.width / 2)) * 4.5
    const rotateX = ((rect.height / 2 - y) / (rect.height / 2)) * 4.5
    const sheenX = Math.max(0, Math.min(100, (x / rect.width) * 100))
    const sheenY = Math.max(0, Math.min(100, (y / rect.height) * 100))
    setTilt({ rotateX, rotateY, sheenX, sheenY, active: true })
  }

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0, sheenX: 50, sheenY: 20, active: false })
  }

  const isPaid = order?.status === 'paid' || order?.status === 'confirmed' || order?.status === 'used'
  const isSandbox = Boolean(
    order?.is_test ||
      String(order?.paystack_reference || reference || '').startsWith('FLW_TEST_') ||
      String(order?.paystack_reference || reference || '').startsWith('MNF_')
  )

  const amountNaira = Number(order?.amount || 0) / 100
  const formattedAmount = amountNaira <= 0
    ? 'Free'
    : `₦${amountNaira.toLocaleString('en-NG', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`

  const formattedDate = eventInfo?.starts_at
    ? new Date(eventInfo.starts_at).toLocaleDateString('en-NG', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : null

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] flex flex-col">
      <style>{`
        @keyframes appleCircleDraw {
          0% { stroke-dashoffset: 188; opacity: 0.2; }
          100% { stroke-dashoffset: 0; opacity: 1; }
        }
        @keyframes appleCheckDraw {
          0% { stroke-dashoffset: 48; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes appleIconPop {
          0% { transform: scale(0.72); opacity: 0; }
          65% { transform: scale(1.06); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes appleRise {
          0% { opacity: 0; transform: translateY(18px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes appleCardFloatIn {
          0% { opacity: 0; transform: perspective(1200px) translateY(30px) scale(0.96); }
          100% { opacity: 1; transform: perspective(1200px) translateY(0) scale(1); }
        }
        @keyframes appleMicroBurst {
          0% { transform: translate(-50%, -50%) scale(0); opacity: 0; }
          25% { opacity: 0.9; }
          100% { transform: translate(var(--bx), var(--by)) scale(0.4); opacity: 0; }
        }
        .apple-icon-pop {
          animation: appleIconPop 0.55s cubic-bezier(0.22, 1, 0.36, 1) both;
        }
        .apple-circle-stroke {
          stroke-dasharray: 188;
          stroke-dashoffset: 188;
          animation: appleCircleDraw 0.6s cubic-bezier(0.65, 0, 0.35, 1) 0.08s forwards;
        }
        .apple-check-stroke {
          stroke-dasharray: 48;
          stroke-dashoffset: 48;
          animation: appleCheckDraw 0.38s cubic-bezier(0.65, 0, 0.35, 1) 0.42s forwards;
        }
        .apple-rise-1 { animation: appleRise 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.14s both; }
        .apple-rise-2 { animation: appleRise 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.22s both; }
        .apple-card-in { animation: appleCardFloatIn 0.7s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both; }
        .apple-actions-in { animation: appleRise 0.55s cubic-bezier(0.22, 1, 0.36, 1) 0.42s both; }
      `}</style>

      <Header />

      <main className="flex-1 flex flex-col justify-center py-10 sm:py-16 px-4 sm:px-6">
        {loading ? (
          <div className="max-w-sm mx-auto py-20 text-center">
            <div className="w-9 h-9 border-[2.5px] border-[#1D1D1F]/15 border-t-[#1D1D1F] rounded-full animate-spin mx-auto mb-4" />
            <p className="text-sm font-medium text-[#6E6E73]">Confirming ticket…</p>
          </div>
        ) : error ? (
          <div className="max-w-sm mx-auto bg-white rounded-[28px] p-8 text-center shadow-[0_20px_50px_-12px_rgba(0,0,0,0.08),0_0_0_1px_rgba(0,0,0,0.04)] apple-card-in">
            <h1 className="text-xl font-semibold tracking-tight text-[#1D1D1F]">Couldn’t load order</h1>
            <p className="text-sm text-[#6E6E73] mt-2 mb-6">Your payment may still be confirming.</p>
            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="w-full py-3 rounded-full bg-[#1D1D1F] text-white text-sm font-medium hover:bg-black transition active:scale-[0.98]"
              >
                Try Again
              </button>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="w-full py-3 rounded-full bg-[#F5F5F7] text-[#1D1D1F] text-sm font-medium hover:bg-[#E8E8ED] transition"
              >
                Home
              </button>
            </div>
          </div>
        ) : !order ? (
          <div className="max-w-sm mx-auto py-20 text-center text-sm text-[#6E6E73]">
            Order not found.
          </div>
        ) : (
          <div className="max-w-[440px] w-full mx-auto">
            {/* Minimal Apple Pay Confirmation Header */}
            <div className="text-center mb-8">
              <div className="relative inline-flex items-center justify-center w-16 h-16 mb-5">
                {isPaid &&
                  MICRO_BURST_DOTS.map((dot, idx) => {
                    const rad = (dot.angle * Math.PI) / 180
                    const bx = `${Math.cos(rad) * dot.dist}px`
                    const by = `${Math.sin(rad) * dot.dist}px`
                    return (
                      <span
                        key={idx}
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          left: '50%',
                          top: '50%',
                          width: `${dot.size}px`,
                          height: `${dot.size}px`,
                          borderRadius: '9999px',
                          backgroundColor: dot.color,
                          '--bx': bx,
                          '--by': by,
                          animation: 'appleMicroBurst 0.85s cubic-bezier(0.16, 1, 0.3, 1) 0.4s forwards',
                          opacity: 0,
                        }}
                      />
                    )
                  })}

                <div className="apple-icon-pop w-16 h-16 rounded-full bg-white shadow-[0_10px_28px_-6px_rgba(0,0,0,0.10),0_0_0_1px_rgba(0,0,0,0.04)] flex items-center justify-center">
                  {isPaid ? (
                    <svg className="w-11 h-11" viewBox="0 0 68 68" fill="none">
                      <circle
                        cx="34"
                        cy="34"
                        r="30"
                        stroke="#34C759"
                        strokeWidth="3.2"
                        strokeLinecap="round"
                        transform="rotate(-90 34 34)"
                        className="apple-circle-stroke"
                      />
                      <path
                        d="M22 34.5L30 42.5L46 25.5"
                        stroke="#34C759"
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="apple-check-stroke"
                      />
                    </svg>
                  ) : (
                    <div className="w-7 h-7 border-[2.5px] border-amber-500/25 border-t-amber-500 rounded-full animate-spin" />
                  )}
                </div>
              </div>

              <h1 className="apple-rise-1 text-[32px] sm:text-[36px] font-semibold tracking-[-0.03em] leading-tight text-[#1D1D1F]">
                {isPaid ? 'You’re going.' : 'Confirming.'}
              </h1>

              <p className="apple-rise-2 text-sm text-[#6E6E73] mt-1.5">
                {isPaid
                  ? order.buyer_email
                    ? `Sent to ${order.buyer_email}`
                    : 'Your pass is ready.'
                  : 'Waiting for payment confirmation…'}
              </p>
            </div>

            {/* Apple Wallet Pass Card (Subtle 3D Elevation & Tilt) */}
            <div
              className="apple-card-in relative"
              style={{ perspective: '1200px' }}
            >
              {/* Subtle stacked card edge underneath for real physical depth */}
              <div
                aria-hidden="true"
                className="absolute inset-x-5 -bottom-2.5 h-10 rounded-b-[26px] bg-white/80 shadow-[0_12px_30px_-8px_rgba(0,0,0,0.07),0_0_0_1px_rgba(0,0,0,0.03)] pointer-events-none"
              />

              <div
                ref={cardRef}
                onMouseMove={handleMouseMove}
                onMouseLeave={handleMouseLeave}
                style={{
                  transform: `rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg)`,
                  transition: tilt.active
                    ? 'transform 0.1s ease-out, box-shadow 0.2s ease-out'
                    : 'transform 0.6s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.4s ease',
                  boxShadow: tilt.active
                    ? '0 32px 70px -16px rgba(0,0,0,0.14), 0 8px 24px -6px rgba(0,0,0,0.06), 0 0 0 1px rgba(0,0,0,0.04)'
                    : '0 22px 54px -14px rgba(0,0,0,0.09), 0 4px 14px -4px rgba(0,0,0,0.04), 0 0 0 1px rgba(0,0,0,0.04)',
                }}
                className="relative bg-white rounded-[28px] overflow-hidden"
              >
                {/* Very subtle physical light reflection on hover */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
                  style={{
                    opacity: tilt.active ? 1 : 0,
                    background: `radial-gradient(circle at ${tilt.sheenX}% ${tilt.sheenY}%, rgba(255,255,255,0.65) 0%, rgba(124,58,237,0.04) 40%, transparent 70%)`,
                  }}
                />

                {/* Top Event Header */}
                <div className="px-6 sm:px-7 pt-6 pb-5">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7C3AED]">
                      2DAWN Pass
                    </span>
                    <div className="flex items-center gap-1.5">
                      {isSandbox && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F5F5F7] text-[#6E6E73]">
                          Sandbox
                        </span>
                      )}
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#F5F5F7] text-[#1D1D1F]">
                        {order.quantity || 1} {Number(order.quantity) === 1 ? 'Ticket' : 'Tickets'}
                      </span>
                    </div>
                  </div>

                  <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[#1D1D1F] leading-snug">
                    {eventInfo?.title || order.ticket_type || 'Event Ticket'}
                  </h2>

                  {(formattedDate || eventInfo?.venue) && (
                    <p className="text-[13px] text-[#6E6E73] mt-1.5 leading-relaxed">
                      {[formattedDate, eventInfo?.venue].filter(Boolean).join(' · ')}
                    </p>
                  )}
                </div>

                {/* Perforated Wallet Cutout Divider */}
                <div className="relative flex items-center">
                  <div className="w-5 h-5 -ml-2.5 rounded-full bg-[#F5F5F7] shadow-inner shrink-0" />
                  <div className="flex-1 border-t border-dashed border-black/10 mx-2" />
                  <div className="w-5 h-5 -mr-2.5 rounded-full bg-[#F5F5F7] shadow-inner shrink-0" />
                </div>

                {/* QR Pass Centerpiece */}
                {isPaid && (
                  <div className="px-6 sm:px-7 py-6 flex flex-col items-center">
                    <div className="p-3.5 rounded-[22px] bg-white border border-black/[0.06] shadow-[0_8px_24px_-8px_rgba(0,0,0,0.08)]">
                      <QRCodeSVG
                        value={order.ticket_code || order.paystack_reference}
                        size={184}
                        level="H"
                        includeMargin={false}
                        fgColor="#1D1D1F"
                        bgColor="#FFFFFF"
                      />
                    </div>

                    {order.ticket_code && (
                      <button
                        type="button"
                        onClick={() => handleCopy(order.ticket_code, 'code')}
                        className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F5F5F7] hover:bg-[#EBEBF0] text-xs font-mono font-semibold tracking-wider text-[#1D1D1F] transition active:scale-95"
                        title="Copy ticket code"
                      >
                        <span>{order.ticket_code}</span>
                        {copiedField === 'code' ? (
                          <Check className="w-3.5 h-3.5 text-[#34C759]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5 text-[#86868B]" />
                        )}
                      </button>
                    )}
                  </div>
                )}

                {/* Minimal Receipt Rows */}
                <div className="px-6 sm:px-7 py-5 bg-[#FBFBFD] border-t border-black/[0.05] space-y-3 text-[13px]">
                  {order.buyer_name && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#86868B]">Guest</span>
                      <span className="font-medium text-[#1D1D1F] truncate">{order.buyer_name}</span>
                    </div>
                  )}

                  {order.ticket_type && (
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-[#86868B]">Tier</span>
                      <span className="font-medium text-[#1D1D1F] truncate">{order.ticket_type}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#86868B]">Total</span>
                    <span className="font-semibold text-[#1D1D1F] tabular-nums">{formattedAmount}</span>
                  </div>

                  <div className="flex items-center justify-between gap-4">
                    <span className="text-[#86868B]">Reference</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(order.paystack_reference, 'ref')}
                      className="inline-flex items-center gap-1.5 font-mono text-xs text-[#6E6E73] hover:text-[#1D1D1F] transition truncate max-w-[220px]"
                      title="Copy reference"
                    >
                      <span className="truncate">{order.paystack_reference}</span>
                      {copiedField === 'ref' ? (
                        <Check className="w-3 h-3 text-[#34C759] shrink-0" />
                      ) : (
                        <Copy className="w-3 h-3 shrink-0" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Clean Apple Pill Actions */}
            <div className="apple-actions-in mt-8 flex flex-col gap-2.5">
              {isPaid && (
                <a
                  href={`${API_BASE_URL || ''}/orders/${encodeURIComponent(order.paystack_reference)}/download`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-3.5 px-6 rounded-full bg-[#1D1D1F] hover:bg-black text-white text-sm font-medium flex items-center justify-center gap-2 shadow-[0_10px_24px_-8px_rgba(0,0,0,0.28)] active:scale-[0.985] transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Ticket</span>
                </a>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/find-tickets')}
                  className="flex-1 py-3 px-5 rounded-full bg-white hover:bg-[#FAFAFC] border border-black/[0.08] text-[#1D1D1F] text-sm font-medium active:scale-[0.985] transition"
                >
                  My Tickets
                </button>

                {isPaid && eventInfo?.whatsapp_group_url ? (
                  <a
                    href={eventInfo.whatsapp_group_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 py-3 px-5 rounded-full bg-white hover:bg-[#FAFAFC] border border-black/[0.08] text-[#1D1D1F] text-sm font-medium flex items-center justify-center gap-1.5 active:scale-[0.985] transition"
                  >
                    <MessageCircle className="w-4 h-4 text-[#34C759]" />
                    <span>Group</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/events')}
                    className="flex-1 py-3 px-5 rounded-full bg-white hover:bg-[#FAFAFC] border border-black/[0.08] text-[#1D1D1F] text-sm font-medium active:scale-[0.985] transition"
                  >
                    Events
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}

export default OrderConfirmation
