import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import api from '../services/api'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { getDeviceToken, getStoredTicketReferences, saveTicketReference } from '../utils/deviceToken'
import { 
  Ticket, 
  Calendar, 
  MapPin, 
  AlertTriangle, 
  Search, 
  Camera, 
  Copy, 
  Check, 
  ExternalLink,
  ShieldCheck,
  User
} from 'lucide-react'

function FindTickets() {
  const [tickets, setTickets] = useState([])
  const [loading, setLoading] = useState(true)
  const [copiedCode, setCopiedCode] = useState(null)
  
  // Search form state
  const [searchQuery, setSearchQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState('')
  const [hasSearched, setHasSearched] = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const refParam = params.get('ref') || params.get('reference')
    if (refParam) {
      saveTicketReference(refParam)
      loadTicketByReference(refParam)
    } else {
      fetchMyTickets()
    }
  }, [])

  const loadTicketByReference = async (ref) => {
    setLoading(true)
    setSearchQuery(ref)
    try {
      const res = await api.post('/tickets/search', { reference: ref })
      if (res.data?.ok && res.data.tickets?.length > 0) {
        setTickets(res.data.tickets)
      } else {
        await fetchMyTickets()
      }
    } catch {
      await fetchMyTickets()
    } finally {
      setLoading(false)
    }
  }

  /**
   * Two-layer ticket detection:
   * 1. Primary — fetch tickets by references stored in this device's localStorage (most secure)
   * 2. Secondary — fetch by IP, but only keep results that also match this device's token
   *    (protects against two people on the same Wi-Fi seeing each other's tickets)
   */
  const fetchMyTickets = async () => {
    setLoading(true)
    const deviceToken = getDeviceToken()
    const storedRefs = getStoredTicketReferences()

    try {
      // Layer 1: device-stored references (highest confidence — only this browser knows these)
      let deviceTickets = []
      if (storedRefs.length > 0) {
        const res = await api.post('/tickets/search-refs', {
          references: storedRefs,
          device_token: deviceToken,
        })
        if (res.data?.ok) deviceTickets = res.data.tickets || []
      }

      // Layer 2: IP-based — send device_token so backend can filter cross-device collisions
      const ipRes = await api.get('/tickets/my-tickets', {
        headers: { 'x-device-token': deviceToken },
      })
      const ipTickets = ipRes.data?.ok ? (ipRes.data.tickets || []) : []

      // Merge, deduplicate by paystack_reference
      const seen = new Set()
      const merged = [...deviceTickets, ...ipTickets].filter(t => {
        const key = t.paystack_reference
        if (seen.has(key)) return false
        seen.add(key)
        return true
      })

      setTickets(merged)
    } catch (err) {
      console.error('Failed to load tickets:', err)
      setTickets([])
    } finally {
      setLoading(false)
    }
  }

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!searchQuery.trim()) return

    setSearching(true)
    setSearchError('')
    setHasSearched(true)

    try {
      const queryVal = searchQuery.trim()
      const isEmail = queryVal.includes('@')
      const payload = isEmail ? { email: queryVal } : { reference: queryVal }

      const res = await api.post('/tickets/search', payload)
      if (res.data?.ok) {
        setTickets(res.data.tickets || [])
        if (!res.data.tickets || res.data.tickets.length === 0) {
          setSearchError('No active tickets found for this query within the 7-day retention period.')
        }
      }
    } catch (err) {
      console.error('Ticket search failed:', err)
      setSearchError(err.response?.data?.message || 'Failed to search tickets. Please check your query.')
    } finally {
      setSearching(false)
    }
  }

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code)
    setCopiedCode(code)
    setTimeout(() => setCopiedCode(null), 2500)
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return 'TBA'
    try {
      const d = new Date(dateStr)
      return d.toLocaleDateString('en-GB', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return dateStr
    }
  }

  return (
    <div className="min-h-screen bg-black text-white flex flex-col relative overflow-hidden" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      <Header />

      <main className="flex-1 relative z-10 py-10 px-4 sm:px-6 lg:px-12 max-w-7xl mx-auto w-full">
        {/* Page Header */}
        <div className="mb-8 text-center sm:text-left">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-900/40 border border-purple-500/40 text-purple-300 text-xs font-mono font-bold tracking-widest uppercase mb-3">
            <Ticket className="w-3.5 h-3.5" />
            <span>Passes &amp; Door Verification</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight">
            Find My Tickets
          </h1>
          <p className="text-zinc-400 mt-2 text-sm sm:text-base max-w-2xl">
            Tickets purchased on this network are automatically detected below.
          </p>
        </div>

        {/* ⚠️ CRITICAL 7-DAY EXPIRATION & SCREENSHOT WARNING BANNER */}
        <div className="mb-10 bg-amber-950/40 border-2 border-amber-500/60 rounded-3xl p-5 sm:p-7 shadow-xl shadow-amber-950/20 backdrop-blur-md relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="p-3 bg-amber-500/20 border border-amber-400/40 rounded-2xl text-amber-300 shrink-0">
              <AlertTriangle className="w-7 h-7 animate-pulse" />
            </div>
            <div className="flex-1">
              <h3 className="text-base sm:text-lg font-black text-amber-300 tracking-wide uppercase flex items-center gap-2">
                <span>⚠️ Important Ticket Storage Warning</span>
              </h3>
              <p className="text-xs sm:text-sm text-amber-200/90 mt-1 leading-relaxed font-medium">
                Purchased tickets are temporarily retained on this device for <strong className="text-white underline underline-offset-2">7 days</strong> after checkout. After 7 days, they are automatically cleared from this discovery page. 
              </p>
              <div className="mt-2.5 inline-flex items-center gap-2 text-xs font-bold text-black bg-amber-400 px-3 py-1 rounded-full">
                <Camera className="w-3.5 h-3.5" />
                <span>Please screenshot your QR code and store it in your gallery!</span>
              </div>
            </div>
          </div>
        </div>

        {/* Search Bar / Manual Fallback */}
        <div className="mb-12 bg-zinc-900/80 border border-zinc-800 rounded-3xl p-6 sm:p-8 backdrop-blur-md">
          <h2 className="text-base font-bold uppercase tracking-wider text-zinc-300 mb-2 flex items-center gap-2 font-mono">
            <Search className="w-4 h-4 text-purple-400" />
            <span>Search Tickets by Email or Reference</span>
          </h2>
          <p className="text-xs text-zinc-400 mb-4">
            Switched networks, on mobile data, or looking for an older order within 7 days? Enter your email or payment reference.
          </p>

          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="e.g. yourname@gmail.com or 2DAWN-17882..."
              className="flex-1 bg-black/60 border border-zinc-700 rounded-2xl px-5 py-3.5 text-base text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition font-medium"
            />
            <button
              type="submit"
              disabled={searching || !searchQuery.trim()}
              className="bg-[#7c3aed] hover:bg-[#6d28d9] disabled:opacity-50 text-white font-bold px-8 py-3.5 rounded-2xl text-sm transition-all shadow-lg shadow-purple-900/30 shrink-0 flex items-center justify-center gap-2"
            >
              {searching ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <>
                  <Search className="w-4 h-4" />
                  <span>Search Tickets</span>
                </>
              )}
            </button>
            {hasSearched && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setHasSearched(false)
                  setSearchError('')
                  fetchMyTickets()
                }}
                className="border border-zinc-700 hover:border-zinc-500 text-zinc-300 font-bold px-5 py-3.5 rounded-2xl text-sm transition"
              >
                Reset
              </button>
            )}
          </form>

          {searchError && (
            <p className="mt-3 text-xs font-semibold text-rose-400">
              {searchError}
            </p>
          )}
        </div>

        {/* Tickets Grid / List */}
        <div>
          <div className="flex items-center mb-6 pb-3 border-b border-zinc-800">
            <h2 className="text-xl font-black text-white uppercase tracking-tight flex items-center gap-2.5">
              <span>Your Active Passes</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                {tickets.length} Found
              </span>
            </h2>
          </div>

          {loading ? (
            <div className="py-20 text-center">
              <div className="w-8 h-8 border-3 border-purple-500/20 border-t-purple-500 rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm font-medium text-zinc-400">Checking this device for purchased passes...</p>
            </div>
          ) : tickets.length === 0 ? (
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-3xl p-12 text-center my-6">
              <Ticket className="w-12 h-12 text-zinc-600 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-white mb-1">No Active Tickets Found on This Device</h3>
              <p className="text-sm text-zinc-400 max-w-md mx-auto mb-6">
                We couldn't find any active tickets for this device or network within the last 7 days. If you bought on a different device or network, use the email search above.

              </p>
              <Link
                to="/events"
                className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-full text-sm font-bold transition shadow-lg shadow-purple-900/40"
              >
                Browse Upcoming Events →
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {tickets.map((t) => (
                <div
                  key={t.id || t.paystack_reference}
                  className="bg-zinc-950 border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl relative flex flex-col justify-between transition-all hover:border-purple-500/50"
                >
                  {/* Event Flyer / Banner Top */}
                  {t.event_image && (
                    <div className="h-44 w-full relative overflow-hidden bg-zinc-900">
                      <img
                        src={t.event_image}
                        alt={t.event_title || 'Event flyer'}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/40 to-transparent" />
                      <div className="absolute top-4 right-4">
                        <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-emerald-500/90 text-black shadow-md flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Verified Pass</span>
                        </span>
                      </div>
                    </div>
                  )}

                  <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between">
                    {/* Event Info */}
                    <div>
                      <div className="text-xs font-mono font-bold text-purple-400 uppercase tracking-wider mb-1">
                        {t.ticket_type || 'Standard Admission'} • {t.quantity} {t.quantity > 1 ? 'Tickets' : 'Ticket'}
                      </div>
                      <h3 className="text-2xl font-black text-white tracking-tight leading-snug mb-3">
                        {t.event_title || '2DAWN Event'}
                      </h3>

                      <div className="space-y-2 text-xs sm:text-sm text-zinc-300 mb-6">
                        <div className="flex items-center gap-2.5">
                          <Calendar className="w-4 h-4 text-purple-400 shrink-0" />
                          <span>{formatDate(t.event_starts_at)}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <MapPin className="w-4 h-4 text-purple-400 shrink-0" />
                          <span>{t.event_venue || 'Venue'}{t.event_state ? `, ${t.event_state}` : ''}</span>
                        </div>
                        <div className="flex items-center gap-2.5 text-zinc-400">
                          <User className="w-4 h-4 text-zinc-500 shrink-0" />
                          <span>Purchased by <strong>{t.buyer_name}</strong> ({t.buyer_email})</span>
                        </div>
                      </div>
                    </div>

                    {/* QR Code & Code Section */}
                    <div className="pt-5 border-t border-dashed border-zinc-800 flex flex-col sm:flex-row items-center gap-6 bg-zinc-900/50 p-4 rounded-2xl">
                      {/* High Resolution QR Code */}
                      <div className="p-2.5 bg-white rounded-2xl shadow-lg shrink-0 flex items-center justify-center">
                        <QRCodeSVG
                          value={t.ticket_code || t.paystack_reference}
                          size={110}
                          level="H"
                          includeMargin={false}
                        />
                      </div>

                      {/* Ticket Code details & Actions */}
                      <div className="flex-1 text-center sm:text-left">
                        <div className="text-[11px] font-mono uppercase text-zinc-400 font-bold">Ticket Code / Pass ID</div>
                        <div className="font-mono text-lg font-black text-purple-300 tracking-wider my-0.5">
                          {t.ticket_code || t.paystack_reference}
                        </div>
                        <div className="text-[10px] text-zinc-400 mb-3">
                          Ref: {t.paystack_reference}
                        </div>

                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <button
                            type="button"
                            onClick={() => handleCopyCode(t.ticket_code || t.paystack_reference)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 transition"
                          >
                            {copiedCode === (t.ticket_code || t.paystack_reference) ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Code</span>
                              </>
                            )}
                          </button>

                          <a
                            href={`${import.meta.env.VITE_API_URL || ''}/orders/${encodeURIComponent(t.paystack_reference)}/download`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-semibold text-emerald-300 transition"
                          >
                            <span>Download PDF</span>
                          </a>

                          {t.event_slug && (
                            <Link
                              to={`/event/${t.event_slug}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-900/40 hover:bg-purple-900/60 border border-purple-500/40 text-xs font-semibold text-purple-300 transition"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Event Page</span>
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Screenshot Reminder Tag on card */}
                    <div className="mt-4 flex items-center justify-between text-[11px] text-amber-300/90 bg-amber-950/30 px-3 py-2 rounded-xl border border-amber-500/20 font-medium">
                      <span className="flex items-center gap-1.5">
                        <Camera className="w-3.5 h-3.5 text-amber-400" />
                        <span>Screenshot this card now for gate scanner</span>
                      </span>
                      <span className="font-mono text-[10px] text-zinc-400">7-day view</span>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}

export default FindTickets

