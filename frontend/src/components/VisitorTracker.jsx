import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { API_BASE_URL } from '../services/httpConfig'

export default function VisitorTracker() {
  const location = useLocation()

  useEffect(() => {
    // Don't track owner's admin dashboard visits
    if (location.pathname.startsWith('/ucc') || location.pathname === '/debug') {
      return
    }

    const sessionKey = '2dawn_visit_alerted'
    const lastAlert = sessionStorage.getItem(sessionKey)

    // Alert once per browser session
    if (lastAlert) {
      return
    }

    sessionStorage.setItem(sessionKey, String(Date.now()))

    const endpoint = `${String(API_BASE_URL).replace(/\/$/, '')}/api/v1/track-visit`
    const payload = JSON.stringify({
      path: location.pathname + location.search,
      referrer: document.referrer || '',
    })

    try {
      if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: 'application/json' })
        navigator.sendBeacon(endpoint, blob)
      } else {
        fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {})
      }
    } catch (_) {}
  }, [location.pathname, location.search])

  return null
}
