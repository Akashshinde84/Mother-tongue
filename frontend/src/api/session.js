export function hasSession() {
  try {
    const state = JSON.parse(localStorage.getItem("ai-mother-tongue-state-v1"));
    return Array.isArray(state?.profiles) && !!state.activeProfileId &&
      state.profiles.some((profile) => profile.id === state.activeProfileId);
  } catch {
    // No local profile exists.
  }
  const token = localStorage.getItem("token");
  if (!token) return false;
  try {
    const encoded = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(encoded));
    if (typeof payload.exp === "number" && payload.exp * 1000 > Date.now()) return true;
  } catch {}
  localStorage.removeItem("token");
  return false;
}

export function expireSession() {
  localStorage.removeItem('token')
  if (!['/login', '/register'].includes(window.location.pathname)) {
    window.location.replace('/login?expired=1')
  }
}
