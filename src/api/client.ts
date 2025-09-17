// src/api/client.ts
import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

/**
 * CONFIG - update LOCAL_BASE_URL if you want to test locally from a physical device
 */
const PROD_BASE_URL = "https://getvybz-backend-9imn.onrender.com"; // production (Render)
const LOCAL_BASE_URL = "http://192.168.43.18:8000"; // <- REPLACE with your PC's LAN IP if testing locally from device
const USE_LOCAL = false; // set to true to use LOCAL_BASE_URL (for local testing). Keep false for Render.

/** Final base URL used by axios (no '/api' here) */
const BASE_URL = USE_LOCAL ? LOCAL_BASE_URL : PROD_BASE_URL;

/** axios instance */
const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: 30000, // 30s
  headers: {
    "Content-Type": "application/json",
  },
});

/** Utility: ensure endpoint starts with /api */
function normalizeEndpoint(endpoint: string) {
  if (!endpoint) return "/api";
  if (endpoint.startsWith("/api")) return endpoint;
  if (endpoint.startsWith("/")) return `/api${endpoint}`;
  return `/api/${endpoint}`;
}

/** Set or clear Authorization header (and persist to AsyncStorage) */
export async function setAuthToken(token: string | null) {
  try {
    if (token) {
      apiClient.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      await AsyncStorage.setItem("token", token);
    } else {
      delete apiClient.defaults.headers.common["Authorization"];
      await AsyncStorage.removeItem("token");
    }
  } catch (err) {
    console.warn("setAuthToken error:", err);
  }
}

/** Request interceptor: ensure token is attached if present */
apiClient.interceptors.request.use(
  async (config) => {
    try {
      // If Authorization not set, attempt to load from storage
      if (!config.headers?.Authorization) {
        const token = await AsyncStorage.getItem("token");
        if (token) {
          config.headers = config.headers ?? {};
          config.headers["Authorization"] = `Bearer ${token}`;
        }
      }
      // Log request for debugging (will show in Expo logs)
      console.log("🌍 API Request:", (config.method || "GET").toUpperCase(), `${config.baseURL}${config.url}`);
    } catch (err) {
      // ignore
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/** Response interceptor: normalized logging */
apiClient.interceptors.response.use(
  (res) => {
    console.log("✅ API Response:", res.status, res.config.url);
    return res;
  },
  (error) => {
    const status = error.response?.status || "NO_STATUS";
    const url = error.config?.url || "UNKNOWN_URL";
    console.log("LOG ❌ API Client Error:", status, url, error.message, error.response?.data);
    return Promise.reject(error);
  }
);

/** Wrappers that automatically normalize endpoint */
export async function apiPost(endpoint: string, data: any) {
  const ep = normalizeEndpoint(endpoint);
  const res = await apiClient.post(ep, data);
  return res.data;
}

export async function apiGet(endpoint: string) {
  const ep = normalizeEndpoint(endpoint);
  const res = await apiClient.get(ep);
  return res.data;
}

export default apiClient;
