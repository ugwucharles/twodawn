import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../services/api'
import AuthLogo from '../components/AuthLogo'
import SteppedContourBackground from '../components/SteppedContourBackground'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sentMessage, setSentMessage] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSentMessage('')
    setLoading(true)

    try {
      const response = await api.post('/forgot-password', { email: email.trim() })
      setSentMessage(
        response.data?.message ||
          'If an account exists with that email, a password reset link has been sent. Please check your inbox and spam folder.'
      )
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.errors?.email ||
          'Failed to send reset link. Please try again.'
      )
    } finally {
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
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Forgot Password</h1>
            <p className="text-gray-500 text-sm">
              Enter your email and we&apos;ll send you a link to reset your password.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6 text-sm">
              {error}
            </div>
          )}

          {sentMessage && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg mb-6 text-sm">
              {sentMessage}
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
                disabled={loading}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 bg-[#8b5cf6] hover:bg-[#7c3aed] text-white font-semibold rounded-lg shadow-md hover:shadow-lg transition duration-200 disabled:opacity-50"
            >
              {loading ? 'Sending link...' : 'Send Reset Link'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            Remembered your password?{' '}
            <Link to="/login" className="text-[#8b5cf6] hover:text-[#7c3aed] font-semibold">
              Back to Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
