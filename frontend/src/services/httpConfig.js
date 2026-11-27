import axios from 'axios'

function resolveBaseUrl() {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'
    }
    if (host.includes('vercel.app') || host.includes('staging')) {
      return import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || 'https://twodawn-frontend-l41c6gvyi-charles-projects-32d92d05.vercel.app'
    }
  }
  return import.meta.env.VITE_API_URL || import.meta.env.VITE_BACKEND_URL || 'https://api.twodawn.com.ng'
}

export const API_BASE_URL = resolveBaseUrl()

axios.defaults.baseURL = API_BASE_URL
axios.defaults.timeout = 15000
axios.defaults.headers.common.Accept = 'application/json'
