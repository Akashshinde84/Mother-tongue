import api from "./api";

export async function getProfile() {
  const response = await api.get("/users/me");
  return response.data;
}

export async function updateProfile(payload) {
  const response = await api.put("/users/me", payload);
  return response.data;
}

export async function changePassword(payload) {
  const response = await api.post("/users/me/password", payload);
  return response.data;
}
