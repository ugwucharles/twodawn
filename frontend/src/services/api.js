import axios from 'axios'
import { API_BASE_URL } from './httpConfig'

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    // Allow the browser to set Content-Type with boundary for FormData
    if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
      delete config.headers['Content-Type']
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const pathname = window.location.pathname
    const isAdminRoute = pathname.startsWith('/ucc')
    const isAuthPage =
      pathname === '/login' ||
      pathname === '/register' ||
      pathname === '/organizer/login' ||
      pathname === '/ucc/login'

    if ((status === 401 || (isAdminRoute && status === 403)) && !isAuthPage) {
      // Clear token and redirect to login
      localStorage.removeItem('token')
      window.location.href = isAdminRoute ? '/ucc/login' : '/login'
    }
    return Promise.reject(error)
  }
)

export default api
