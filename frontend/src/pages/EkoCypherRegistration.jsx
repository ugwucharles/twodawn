import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Header from '../components/Header'
import Footer from '../components/Footer'
import api from '../services/api'
import {
  Mic2,
  Trophy,
  Calendar,
  MapPin,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Download,
  AlertCircle,
  User,
  Phone,
  Mail,
  Flame,
  Swords,
  Sparkles,
} from 'lucide-react'

export default function EkoCypherRegistration() {
  const [formData, setFormData] = useState({
    full_name: '',
    stage_name: '',
    age: '',
    phone: '',
    email: '',
    instagram: '',
    rep_side: 'Local', // 'IJGB' or 'Local'
    rapping_duration: '1–3 years', // 'Less than 1 year', '1–3 years', '3+ years'
    inspiration: '',
    film_consent: false,
    confirmed_accurate: false,
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successResult, setSuccessResult] = useState(null)

  useEffect(() => {
    document.title = 'EKO CYPHER: Bars & Bruises — Rapper Registration | 2DAWN'
    window.scrollTo(0, 0)
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!formData.full_name.trim()) {
      setError('Please enter your full name.')
      return
    }
    if (!formData.stage_name.trim()) {
      setError('Please enter your rap stage name.')
      return
    }
    if (!formData.email.trim() || !formData.email.includes('@')) {
      setError('Please enter a valid email address so we can deliver your Contestant Pass.')
      return
    }
    if (!formData.phone.trim()) {
      setError('Please enter your phone number.')
      return
    }
    if (!formData.film_consent) {
      setError('You must agree to be filmed and have your performance shared.')
      return
    }
    if (!formData.confirmed_accurate) {
      setError('Please confirm that your details are accurate.')
      return
    }

    setLoading(true)

    try {
      const res = await api.post('/api/v1/eko-cypher/register', {
        ...formData,
        age: formData.age ? parseInt(formData.age, 10) : null,
      })

      if (res.data && res.data.ok) {
        setSuccessResult(res.data)
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        setError(res.data?.message || 'Registration failed. Please try again.')
      }
    } catch (err) {
      console.error('Registration failed:', err)
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          'Failed to complete registration. Please check your network and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0a0714] text-white selection:bg-orange-500 selection:text-white">
      <Header />

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 md:py-14">
        {/* Top Tag & Title */}
        <div className="text-center mb-8 md:mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-gradient-to-r from-orange-600/30 via-amber-600/20 to-purple-600/30 border border-orange-500/40 text-orange-400 text-xs sm:text-sm font-black uppercase tracking-widest mb-4 animate-pulse">
            <Swords className="w-4 h-4 text-orange-400" />
            <span>Official Rap Battle Sign-Up</span>
          </div>

          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight text-white uppercase font-heading">
            EKO CYPHER: <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-yellow-500">Bars &amp; Bruises</span>
          </h1>
          <p className="mt-3 text-base sm:text-lg text-gray-400 max-w-2xl mx-auto font-medium">
            Step into the boxing ring. Prove your lyrical weight. Claim your official verified Contestant Pass for Boxing Day.
          </p>
        </div>

        {/* If Already Registered / Success State */}
        {successResult ? (
          <div className="max-w-2xl mx-auto bg-gradient-to-b from-[#18122c] to-[#0e0a1d] border-2 border-orange-500/50 rounded-3xl p-6 sm:p-10 shadow-2xl shadow-orange-500/10 text-center animate-fade-in">
            <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-orange-500 to-amber-400 mx-auto flex items-center justify-center mb-6 shadow-lg shadow-orange-500/30">
              <CheckCircle2 className="w-10 h-10 text-black stroke-[2.5]" />
            </div>

            <span className="inline-block px-3.5 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-orange-500/20 text-orange-400 border border-orange-500/30 mb-3">
              {successResult.rep_side === 'IJGB' ? '✈️ Rep: IJGB' : '🇳🇬 Rep: Local'}
            </span>

            <h2 className="text-2xl sm:text-3xl font-black text-white uppercase tracking-tight mb-2">
              You&apos;re Locked In, {successResult.stage_name || formData.stage_name}!
            </h2>

            <p className="text-gray-300 text-sm sm:text-base mb-6 leading-relaxed">
              Your official Contestant Pass has been generated and emailed to{' '}
              <strong className="text-orange-300 font-bold">{formData.email}</strong>. Bring this pass on your phone to check in at the battle ring on Boxing Day.
            </p>

            {/* Pass Code Stub */}
            <div className="bg-black/60 border border-white/10 rounded-2xl p-5 mb-8 max-w-md mx-auto">
              <p className="text-xs uppercase font-bold text-gray-500 tracking-widest mb-1">Gate Pass Code</p>
              <p className="text-2xl sm:text-3xl font-black text-orange-400 font-mono tracking-wider">
                {successResult.ticket_code}
              </p>
              <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-gray-400 font-medium">
                <span>Ref: {successResult.reference}</span>
                <span className="text-emerald-400 flex items-center gap-1 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" /> Ready for Scan
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
              <a
                href={successResult.download_url}
                download
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-orange-500 to-amber-500 text-black font-black text-base hover:from-orange-400 hover:to-amber-400 transition-all shadow-lg shadow-orange-500/25 cursor-pointer"
              >
                <Download className="w-5 h-5 stroke-[2.5]" />
                Download Contestant Pass (PDF)
              </a>

              <Link
                to="/events"
                className="w-full sm:w-auto inline-flex items-center justify-center px-6 py-4 rounded-xl bg-white/5 border border-white/10 text-white font-bold text-sm hover:bg-white/10 transition-colors"
              >
                View Other Events
              </Link>
            </div>
          </div>
        ) : (
          /* Registration Grid: Left Flyer Showcase + Right Form */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left Column: Flyer & Event Info */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              {/* Flyer Card */}
              <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#120d24] shadow-2xl shadow-orange-950/20 group">
                <img
                  src="/events/bars-and-bruises.jpg"
                  alt="EKO CYPHER: Bars & Bruises Official Flyer"
                  className="w-full h-auto object-cover rounded-3xl transform transition-transform duration-500 group-hover:scale-[1.02]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent pointer-events-none" />

                <div className="absolute bottom-4 left-4 right-4 text-center sm:text-left">
                  <span className="inline-block px-3 py-1 rounded-md bg-orange-600 text-white font-black text-xs uppercase tracking-wider mb-2">
                    Boxing Day Edition
                  </span>
                  <p className="text-white font-black text-lg sm:text-xl drop-shadow-md">
                    REPORT HERE! TIME TO SHOW FACE.
                  </p>
                </div>
              </div>

              {/* Event Metadata Pills */}
              <div className="bg-[#130e25] border border-white/10 rounded-2xl p-5 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4 text-orange-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Date</p>
                    <p className="text-sm font-bold text-white">Saturday, December 26, 2026 (Boxing Day)</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4 text-orange-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Time &amp; Pairing</p>
                    <p className="text-sm font-bold text-white">05:00 PM (Rapper Soundcheck at 04:00 PM)</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-orange-400" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Venue</p>
                    <p className="text-sm font-bold text-white">Lagos, Nigeria (Battle Ring Location Announced to Confirmed Rappers)</p>
                  </div>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-gray-400 font-medium">
                  <span>Partners: Eko Cypher &times; TBWA</span>
                  <span className="text-orange-400 font-bold">Free Contestant Pass</span>
                </div>
              </div>
            </div>

            {/* Right Column: Rapper Registration Form */}
            <div className="lg:col-span-7 bg-[#140f28] border border-white/10 rounded-3xl p-6 sm:p-10 shadow-2xl">
              <div className="mb-8 pb-5 border-b border-white/10">
                <h2 className="text-2xl font-black uppercase text-white flex items-center gap-2">
                  <Mic2 className="w-6 h-6 text-orange-400" />
                  Rapper Registration Form
                </h2>
                <p className="text-xs sm:text-sm text-gray-400 mt-1 font-medium">
                  Fill out your battle details below. You will instantly receive your verified 2DAWN Contestant QR Pass.
                </p>
              </div>

              {error && (
                <div className="mb-6 flex items-start gap-3 p-4 rounded-xl bg-red-950/60 border border-red-500/50 text-red-200 text-sm font-medium">
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                {/* 1. Stage Name & Full Name */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-orange-300 mb-1.5">
                      Stage Name <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Mic2 className="w-4 h-4 text-gray-500 absolute left-3.5 top-3.5" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Lyrical Beast"
                        value={formData.stage_name}
                        onChange={(e) => setFormData({ ...formData, stage_name: e.target.value })}
                        className="w-full bg-black/40 border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
                      Full Legal Name <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-500 absolute left-3.5 top-3.5" />
                      <input
                        type="text"
                        required
                        placeholder="e.g. Femi Adeleke"
                        value={formData.full_name}
                        onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                        className="w-full bg-black/40 border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Email & Phone */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
                      Email Address <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-500 absolute left-3.5 top-3.5" />
                      <input
                        type="email"
                        required
                        placeholder="For your PDF ticket pass"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full bg-black/40 border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
                      Phone Number <span className="text-red-400">*</span>
                    </label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-500 absolute left-3.5 top-3.5" />
                      <input
                        type="tel"
                        required
                        placeholder="e.g. 08123456789"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full bg-black/40 border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                  </div>
                </div>

                {/* 3. Instagram & Age */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
                      Instagram Handle
                    </label>
                    <div className="relative">
                      <span className="text-gray-500 text-xs font-black absolute left-3.5 top-3.5 select-none">@</span>
                      <input
                        type="text"
                        placeholder="yourhandle"
                        value={formData.instagram}
                        onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                        className="w-full bg-black/40 border border-white/15 rounded-xl pl-10 pr-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
                      Age
                    </label>
                    <input
                      type="number"
                      min={14}
                      max={70}
                      placeholder="e.g. 21"
                      value={formData.age}
                      onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                      className="w-full bg-black/40 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                    />
                  </div>
                </div>

                {/* 4. What side are you repping? */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-orange-300 mb-2">
                    What side are you repping? <span className="text-red-400">*</span>
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, rep_side: 'Local' })}
                      className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                        formData.rep_side === 'Local'
                          ? 'bg-orange-500/20 border-orange-500 text-white shadow-lg shadow-orange-500/10'
                          : 'bg-black/30 border-white/10 text-gray-400 hover:border-white/20'
                      }`}
                    >
                      <div>
                        <p className="font-black text-sm uppercase text-white">Local</p>
                        <p className="text-xs text-gray-400 mt-0.5">Homegrown / Street</p>
                      </div>
                      <span className="text-xl">🇳🇬</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, rep_side: 'IJGB' })}
                      className={`p-4 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                        formData.rep_side === 'IJGB'
                          ? 'bg-orange-500/20 border-orange-500 text-white shadow-lg shadow-orange-500/10'
                          : 'bg-black/30 border-white/10 text-gray-400 hover:border-white/20'
                      }`}
                    >
                      <div>
                        <p className="font-black text-sm uppercase text-white">IJGB</p>
                        <p className="text-xs text-gray-400 mt-0.5">I Just Got Back / Diaspora</p>
                      </div>
                      <span className="text-xl">✈️</span>
                    </button>
                  </div>
                </div>

                {/* 5. How long have you been rapping? */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-2">
                    How long have you been rapping?
                  </label>
                  <div className="grid grid-cols-3 gap-2 sm:gap-3">
                    {['Less than 1 year', '1–3 years', '3+ years'].map((dur) => (
                      <button
                        key={dur}
                        type="button"
                        onClick={() => setFormData({ ...formData, rapping_duration: dur })}
                        className={`p-3 rounded-xl border text-center transition-all cursor-pointer text-xs sm:text-sm font-bold ${
                          formData.rapping_duration === dur
                            ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-black border-transparent font-black shadow-md'
                            : 'bg-black/30 border-white/10 text-gray-400 hover:border-white/20'
                        }`}
                      >
                        {dur}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 6. Who inspires your rap style? */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-gray-300 mb-1.5">
                    Who inspires your rap style?
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Eminem, MI Abaga, Kendrick Lamar, Vector"
                    value={formData.inspiration}
                    onChange={(e) => setFormData({ ...formData, inspiration: e.target.value })}
                    className="w-full bg-black/40 border border-white/15 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                  />
                </div>

                {/* 7. Checkboxes: Filming Consent & Accurate Details */}
                <div className="space-y-3 pt-2">
                  <label className="flex items-start gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      required
                      checked={formData.film_consent}
                      onChange={(e) => setFormData({ ...formData, film_consent: e.target.checked })}
                      className="mt-1 w-4 h-4 rounded border-gray-600 text-orange-600 focus:ring-orange-500 bg-black/40 cursor-pointer"
                    />
                    <span className="text-xs sm:text-sm text-gray-300 leading-snug">
                      I agree to be filmed and have my battle performance recorded, distributed, and shared on Eko Cypher, 2DAWN, and partner media platforms.
                    </span>
                  </label>

                  <label className="flex items-start gap-3 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      required
                      checked={formData.confirmed_accurate}
                      onChange={(e) => setFormData({ ...formData, confirmed_accurate: e.target.checked })}
                      className="mt-1 w-4 h-4 rounded border-gray-600 text-orange-600 focus:ring-orange-500 bg-black/40 cursor-pointer"
                    />
                    <span className="text-xs sm:text-sm text-gray-300 leading-snug">
                      I confirm that all details provided are accurate and I am ready to step into the ring on Boxing Day.
                    </span>
                  </label>
                </div>

                {/* Submit Button */}
                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 text-black font-black text-base sm:text-lg uppercase tracking-wider shadow-xl shadow-orange-500/25 hover:from-orange-400 hover:to-yellow-400 transition-all disabled:opacity-50 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <span className="inline-block w-5 h-5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                        Generating Contestant Pass...
                      </>
                    ) : (
                      <>
                        <Flame className="w-5 h-5 fill-current" />
                        Claim Contestant Pass (Free)
                      </>
                    )}
                  </button>
                  <p className="text-center text-xs text-gray-500 mt-3 font-medium">
                    Verified 2DAWN Entry Pass with instant QR code will be generated and emailed to you.
                  </p>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      <Footer />
    </div>
  )
}
