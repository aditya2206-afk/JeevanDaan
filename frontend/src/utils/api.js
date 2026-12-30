import axios from "axios";
import { clearAuthSession } from "./auth";

const baseURL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, "")
  : "";

const api = axios.create({
  baseURL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const path = window.location.pathname;
      const isPublicAuth = path === "/login" || path.startsWith("/register");
      if (!isPublicAuth && localStorage.getItem("token")) {
        clearAuthSession();
        window.location.replace("/login");
      }
    }
    return Promise.reject(error);
  }
);

export default api;
