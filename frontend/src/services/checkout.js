import api from './api'

export const getQuote = async (eventId, options = {}) => {
  const params = new URLSearchParams()
  if (options.quantity) params.append('quantity', options.quantity)
  if (options.ticket_type) params.append('ticket_type', options.ticket_type)

  const response = await api.get(`/events/${eventId}/quote?${params}`)
  const data = response.data

  return {
    ...data,
    subtotal_kobo: data.subtotal_kobo ?? Math.round((data.subtotal || 0) * 100),
    fees_kobo: data.fees_kobo ?? Math.round((data.fee || 0) * 100),
    discount_kobo: 0,
    total_kobo: data.total_kobo ?? Math.round((data.total || 0) * 100),
  }
}

export const createOrder = async (eventId, orderData) => {
  const isStaging = typeof window !== 'undefined' && 
    (window.location.hostname.includes('vercel.app') || 
     window.location.hostname.includes('staging') ||
     window.location.hostname === 'localhost' ||
     new URLSearchParams(window.location.search).get('provider') === 'monnify' ||
     import.meta.env.VITE_PAYMENT_PROVIDER === 'monnify');

  const payload = {
    ...orderData,
    frontend_origin: typeof window !== 'undefined' ? window.location.origin : null,
    provider: orderData.provider || (isStaging ? 'monnify' : 'paystack'),
  };

  const response = await api.post(`/events/${eventId}/orders`, payload)
  return response.data
}

export const getOrder = async (reference) => {
  const response = await api.get(`/orders/${reference}`)
  return response.data
}
