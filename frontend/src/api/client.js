import axios from "axios";

export const SESSION_KEY = "messmate_session";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080/api",
  timeout: 20000,
});

api.interceptors.request.use((request) => {
  try {
    const session = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
    if (session?.token) {
      request.headers.Authorization = `Bearer ${session.token}`;
    }
  } catch {
    localStorage.removeItem(SESSION_KEY);
  }
  return request;
});

export function getErrorMessage(error) {
  if (error?.code === "ERR_NETWORK") {
    return `Can’t reach the API at ${api.defaults.baseURL}. Check that the backend is running or configure VITE_API_URL.`;
  }
  return error?.response?.data?.error || error?.response?.data?.message || error?.message || "Something went wrong. Please try again.";
}
