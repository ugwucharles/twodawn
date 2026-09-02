import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../../services/api'
import SteppedContourBackground from '../../components/SteppedContourBackground'
import { Lock, Shield, ArrowRight, Eye, EyeOff } from 'lucide-react'

function AdminLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setLoading(true)

    try {
      const response = await api.post('/xyz/login', { email, password })
      localStorage.setItem('token', response.data.token)
      navigate(response.data.redirect || '/ucc/dashboard')
    } catch (err) {
      setError(err.response?.data?.message || 'Admin authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4 sm:p-6 relative overflow-hidden" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      {/* Background wireframe contours and purple ambient orb */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <SteppedContourBackground />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-[#7c3aed]/15 rounded-full blur-3xl pointer-events-none" />
      </div>

      <div className="w-full max-w-md relative z-10">
        {/* Top Logo */}
        <div className="mb-8 text-center flex flex-col items-center">
          <img src="/logo-white2.svg" alt="2DAWN" className="h-10 w-auto mb-3" />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-950/50 border border-purple-500/30 text-purple-300 text-[10px] font-mono font-bold tracking-widest uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            <span>COMMAND CENTER AUTH // V2</span>
          </div>
        </div>

        {/* Glassmorphic Auth Card */}
        <div className="bg-zinc-950/80 backdrop-blur-2xl rounded-3xl border border-zinc-800/90 shadow-2xl p-8 sm:p-10 relative overflow-hidden">
          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              Sign In
            </h1>
            <p className="text-zinc-400 text-xs sm:text-sm mt-1.5 font-medium">
              Authorized personnel only. All access is logged.
            </p>
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-300 px-4 py-3 rounded-2xl mb-6 text-xs font-semibold flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="admin-email" className="block text-xs font-bold font-mono uppercase tracking-wider text-zinc-300 mb-2">
                Operator Email
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full px-5 py-3.5 bg-black/60 border border-zinc-700/80 rounded-2xl focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition text-sm text-white placeholder-zinc-500 font-medium"
                placeholder="root@twodawn.co"
                required
              />
            </div>

            <div>
              <label htmlFor="admin-password" className="block text-xs font-bold font-mono uppercase tracking-wider text-zinc-300 mb-2">
                Security Key / Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="w-full px-5 py-3.5 bg-black/60 border border-zinc-700/80 rounded-2xl focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition text-sm text-white placeholder-zinc-500 pr-12 font-medium"
                  placeholder="••••••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#7c3aed] hover:bg-[#6d28d9] text-white py-3.5 rounded-2xl font-bold uppercase tracking-wider text-xs transition-all shadow-lg shadow-purple-900/40 disabled:opacity-50 flex items-center justify-center gap-2 mt-4"
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Enter Command Center</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-zinc-800/80 text-center">
            <p className="text-[11px] font-mono text-zinc-500">
              SECURE TLS 1.3 // 2DAWN ENCRYPTED NODE
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default AdminLogin

