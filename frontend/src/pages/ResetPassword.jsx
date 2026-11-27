import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import api from '../services/api'
import AuthLogo from '../components/AuthLogo'
import SteppedContourBackground from '../components/SteppedContourBackground'

function ResetPassword() {
  const { token: paramToken } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const token = paramToken || searchParams.get('token') || ''
  const [email, setEmail] = useState(searchParams.get('email') || '')
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMessage('')

    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (password !== passwordConfirmation) {
      setError('Password confirmation does not match.')
      return
    }

    setLoading(true)
    try {
      const response = await api.post('/reset-password', {
        email: email.trim(),
        token,
        password,
        password_confirmation: passwordConfirmation,
      })

      setSuccessMessage(response.data?.message || 'Password updated! Redirecting to sign in...')
      setTimeout(() => {
        navigate('/login')
      }, 1800)
    } catch (err) {
      const data = err.response?.data
      const fieldError = data?.errors && Object.values(data.errors)[0]
      setError(data?.message || fieldError || 'Failed to reset password. The link may have expired.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f9fc] relative flex items-center justify-center p-4 overflow-hidden" style={{ fontFamily: 'Montserrat, sans-serif' }}>
      <SteppedContourBackground />
      <div className="absolute inset-0 bg-gradient-to-b from-black/[0.03] via-black/[0.06] to-black/[0.10] pointer-events-none z-[1]" />

      <div className="w-full max-w-md relative z-10 my-8">
        <AuthLogo />

        <div className="bg-white rounded-2xl shadow-xl border border-gray-100 p-8 md:p-10">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Reset Password</h1>
            <p className="text-gray-500 text-sm">Choose a new password for your 2DAWN account.</p>
          </div>

          {!token && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-lg mb-6 text-sm">
              Reset token is missing. Please request a new password reset link.
            </div>
          )}

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg mb-6 text-sm font-medium">
              {successMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b5cf6] focus:border-transparent transition text-gray-900 placeholder-gray-400"
                placeholder="Enter your email"
                required
                disabled={loading || Boolean(successMessage)}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-2">
                New Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b5cf6] focus:border-transparent transition text-gray-900 placeholder-gray-400 pr-16"
                  placeholder="At least 8 characters"
                  minLength={8}
                  required
                  disabled={loading || Boolean(successMessage)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-semibold text-gray-500 hover:text-gray-800"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="password_confirmation" className="block text-sm font-medium text-gray-700 mb-2">
                Confirm New Password
              </label>
              <input
                id="password_confirmation"
                type={showPassword ? 'text' : 'password'}
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                className="w-full px-4 py-3 bg-white border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8b5cf6] focus:border-transparent transition text-gray-900 placeholder-gray-400"
                placeholder="Re-enter your new password"
                minLength={8}
                required
                disabled={loading || Boolean(successMessage)}
              />
            </div>

            <button
              type="submit"
              disabled={loading || !token || Boolean(successMessage)}
              className="w-full py-3.5 px-4 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition duration-200 disabled:opacity-50"
            >
              {loading ? 'Updating password...' : 'Reset Password'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            Need a new link?{' '}
            <Link to="/forgot-password" className="text-[#8b5cf6] hover:text-[#7c3aed] font-semibold">
              Request again
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default ResetPassword
