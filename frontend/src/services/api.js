import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "/api/v1";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message = error?.response?.data?.detail || error?.message || "Request failed.";
    const apiError = new Error(message);
    apiError.status = error?.response?.status;
    return Promise.reject(apiError);
  }
);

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

export async function loginUser(payload) {
  const response = await api.post("/auth/login", payload);
  return response.data;
}

export async function registerUser(payload) {
  const response = await api.post("/auth/register", payload);
  return response.data;
}

export async function getProfile() {
  const response = await api.get("/users/me");
  return response.data;
}

export async function translateText(text) {
  const response = await api.post("/translate", { text });
  return response.data;
}

export async function simplifyText(text) {
  const response = await api.post("/simplify", { text });
  return response.data;
}

export async function solveDoubt(question) {
  const response = await api.post("/doubt", { question });
  return response.data;
}

export async function generateSpeech(text, languageCode = "mr-IN") {
  const response = await api.post("/speech", { text, language_code: languageCode });
  return response.data;
}

export default api;
