/**
 * Device token utility — generates and persists a unique per-browser token in localStorage.
 * Used to strengthen IP-based ticket detection so two devices on the same Wi-Fi
 * (shared public IP) don't see each other's tickets on the Find My Tickets page.
 */

const DEVICE_TOKEN_KEY = '2dawn_device_token'
const MY_TICKETS_KEY = '2dawn_my_ticket_refs'

/** Get or create a persistent device token for this browser */
export function getDeviceToken() {
  try {
    let token = localStorage.getItem(DEVICE_TOKEN_KEY)
    if (!token) {
      token = 'dt-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
      localStorage.setItem(DEVICE_TOKEN_KEY, token)
    }
    return token
  } catch {
    return 'dt-unknown'
  }
}

/** Save a ticket reference to this device after purchase */
export function saveTicketReference(reference) {
  if (!reference) return
  try {
    const existing = getStoredTicketReferences()
    if (!existing.includes(reference)) {
      existing.push(reference)
      localStorage.setItem(MY_TICKETS_KEY, JSON.stringify(existing))
    }
  } catch { /* silently ignore */ }
}

/** Get all ticket references stored on this device */
export function getStoredTicketReferences() {
  try {
    const raw = localStorage.getItem(MY_TICKETS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}
