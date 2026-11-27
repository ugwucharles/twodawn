import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getOrder } from '../services/checkout'
import { API_BASE_URL } from '../services/httpConfig'
import Header from '../components/Header'
import Footer from '../components/Footer'
import { QRCodeSVG } from 'qrcode.react'
import { saveTicketReference } from '../utils/deviceToken'

function OrderConfirmation() {
  const { reference } = useParams()
  const navigate = useNavigate()
  const [order, setOrder] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [retryKey, setRetryKey] = useState(0)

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
          // Resilient fallback: direct query to staging API backend if on staging or using Monnify
          if (String(reference).startsWith('MNF_') || window.location.hostname.includes('vercel.app')) {
            const fallbackRes = await fetch(`https://twodawn-staging-api.vercel.app/orders/${encodeURIComponent(reference)}`, {
              headers: { Accept: 'application/json' },
            })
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

        if ((ord?.status === 'paid' || ord?.status === 'confirmed') && ord?.paystack_reference) {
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

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-3 py-16">
            <div className="w-8 h-8 border-3 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm text-gray-500 font-medium">Confirming ticket order...</p>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-12 px-4 max-w-md">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4 text-xl font-bold">!</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Order Loading Issue</h2>
            <p className="text-gray-600 text-sm mb-6">{error}. Your payment may still be confirming.</p>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={() => setRetryKey((k) => k + 1)}
                className="bg-[#8b5cf6] text-white px-6 py-2.5 rounded-xl font-medium text-sm hover:bg-[#7c3aed] transition-colors"
              >
                Retry
              </button>
              <button
                onClick={() => navigate('/')}
                className="bg-gray-100 text-gray-700 px-6 py-2.5 rounded-xl font-medium text-sm hover:bg-gray-200 transition-colors"
              >
                Back to Home
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-white flex flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center py-12 text-gray-600">Order not found</div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />
      
      <main className="flex-1 pt-8 sm:pt-10 pb-16">
        <div className="max-w-4xl mx-auto px-4 md:px-6 lg:px-10">
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <div className="p-8">
              {order.status === 'paid' ? (
                <div className="text-center">
                  <div className="text-green-600 text-6xl mb-4">✓</div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-4">Payment Successful!</h1>
                  <p className="text-gray-600 mb-8">
                    Your ticket has been confirmed. Check your email for details.
                  </p>
                </div>
              ) : (
                <div className="text-center">
                  <div className="text-yellow-600 text-6xl mb-4">⏳</div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-4">Payment Pending</h1>
                  <p className="text-gray-600 mb-8">
                    Your payment is being processed. You will receive an email confirmation shortly.
                  </p>
                </div>
              )}

              <div className="bg-gray-50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Order Details</h3>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Reference:</span>
                    <span className="font-medium">{order.paystack_reference}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Ticket Code:</span>
                    <span className="font-medium">{order.ticket_code}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Quantity:</span>
                    <span className="font-medium">{order.quantity}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Amount:</span>
                    <span className="font-medium">₦{(order.amount / 100).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span className={`font-medium ${order.status === 'paid' ? 'text-green-600' : 'text-yellow-600'}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              </div>

              {order.status === 'paid' && (
                <div className="bg-gray-50 rounded-lg p-6 mt-6">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4 text-center">Your Ticket QR Code</h3>
                  <div className="flex justify-center">
                    <QRCodeSVG
                      value={order.ticket_code || order.paystack_reference}
                      size={200}
                      level="H"
                      includeMargin={true}
                    />
                  </div>
                  <p className="text-center text-sm text-gray-500 mt-4">
                    Show this QR code at the event entrance for check-in
                  </p>
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                {order.status === 'paid' && (
                  <a
                    href={`${API_BASE_URL || ''}/orders/${encodeURIComponent(order.paystack_reference)}/download`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bg-gray-900 text-white px-8 py-3 rounded-lg font-medium hover:bg-gray-800"
                  >
                    Download PDF Ticket
                  </a>
                )}
                <button
                  onClick={() => navigate('/')}
                  className="bg-[#8b5cf6] text-white px-8 py-3 rounded-lg font-medium hover:bg-[#7c3aed]"
                >
                  Back to Home
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  )
}

export default OrderConfirmation
