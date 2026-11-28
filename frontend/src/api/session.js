export function hasSession() {
  const token = localStorage.getItem('token')
  if (!token) return false
  try {
    const encoded = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const payload = JSON.parse(atob(encoded))
    if (typeof payload.exp === 'number' && payload.exp * 1000 > Date.now()) return true
  } catch { /* Invalid local token is discarded; backend remains authoritative. */ }
  localStorage.removeItem('token')
  return false
}

export function expireSession() {
  localStorage.removeItem('token')
  if (!['/login', '/register'].includes(window.location.pathname)) {
    window.location.replace('/login?expired=1')
  }
}
