import api from "./api";

export async function createHistoryItem(payload) {
  const response = await api.post("/history", payload);
  return response.data;
}

export async function getHistoryItems(limit = 20) {
  const response = await api.get("/history", { params: { limit } });
  return response.data;
}

export async function deleteHistoryItem(itemId) {
  const response = await api.delete(`/history/${itemId}`);
  return response.data;
}
