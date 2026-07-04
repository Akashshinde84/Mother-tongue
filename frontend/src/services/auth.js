const API_BASE_URL = import.meta.env.VITE_API_URL || "/api/v1/auth";

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
    ...options,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const message = data?.detail || "Authentication request failed.";
    throw new Error(message);
  }

  return data;
}

export async function loginUser(payload) {
  return request("/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function registerUser(payload) {
  return request("/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function saveAuthSession(authData) {
  localStorage.setItem("access_token", authData.access_token);
  localStorage.setItem("auth_user", JSON.stringify(authData.user));
}

export function getStoredAuthSession() {
  const token = localStorage.getItem("access_token");
  const user = localStorage.getItem("auth_user");

  return {
    token,
    user: user ? JSON.parse(user) : null,
  };
}

export function clearAuthSession() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("auth_user");
}
