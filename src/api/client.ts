import axios, { AxiosError } from "axios";
import { Platform } from "react-native";

const PROD_CANDIDATES = [
  "https://getvybz-backend-9imn.onrender.com",
  "https://getvybz-backend.onrender.com",
];

const LOCAL_CANDIDATES =
  Platform.OS === "android"
    ? ["http://10.0.2.2:8000", "http://127.0.0.1:8000", "http://localhost:8000"]
    : ["http://127.0.0.1:8000", "http://localhost:8000"];

let authToken: string | null = null;
let preferredHost: string | null = null;

export const setAuthToken = (token: string | null) => {
  authToken = token;
};

const makeClient = (base: string) => {
  const client = axios.create({
    baseURL: base,
    timeout: 20000,
  });
  if (authToken) {
    client.defaults.headers.common["Authorization"] = `Bearer ${authToken}`;
  }
  return client;
};

const logRequest = (method: string, url: string, base: string) =>
  console.log(`➡️ [${base}] ${method.toUpperCase()} ${url}`);

const handleError = (err: any, url: string) => {
  if (err instanceof AxiosError) {
    console.error(
      `❌ API Error on ${url}:`,
      err.response?.status,
      err.response?.data || err.message
    );
  } else {
    console.error(`❌ Unexpected error on ${url}:`, err);
  }
};

const shouldFailover = (err: any) => {
  if (!(err instanceof AxiosError)) return false;
  const code = err.code;
  const status = err.response?.status ?? null;
  const msg = (err.message || "").toString();

  if (code === "ECONNABORTED" || msg.includes("Network Error")) return true;
  if (status === 404) return true;
  return false;
};

export const detectBestHost = async () => {
  const candidates = [...PROD_CANDIDATES, ...LOCAL_CANDIDATES];
  for (const host of candidates) {
    try {
      const client = makeClient(host);
      const res = await client.get("/api/health");
      if (res?.data?.status === "ok") {
        preferredHost = host;
        console.log(`✅ Selected preferred host: ${host}`);
        return host;
      }
    } catch {
      console.warn(`⚠️ Host not healthy: ${host}`);
    }
  }
  console.warn("❌ No healthy host found. Using fallback.");
  preferredHost = PROD_CANDIDATES[0];
  return preferredHost;
};

const normalizePath = (url: string) => {
  let path = url.startsWith("/") ? url : `/${url}`;
  if (!path.startsWith("/api")) path = `/api${path}`;
  return path;
};

const requestWithFallback = async (
  method: "get" | "post",
  url: string,
  data?: any
) => {
  const path = normalizePath(url);
  const candidates = preferredHost
    ? [
        preferredHost,
        ...PROD_CANDIDATES.filter((h) => h !== preferredHost),
        ...LOCAL_CANDIDATES,
      ]
    : [...PROD_CANDIDATES, ...LOCAL_CANDIDATES];

  let lastError: any;

  for (const base of candidates) {
    try {
      const client = makeClient(base);
      logRequest(method, path, base);
      const res = await client.request({ url: path, method, data });

      if (base !== preferredHost) {
        preferredHost = base;
        console.log(`🔄 Updated preferred host to: ${base}`);
      }

      return res.data;
    } catch (err) {
      handleError(err, path);
      lastError = err;
      if (shouldFailover(err)) continue;
      throw err;
    }
  }

  throw lastError || new Error(`All API hosts failed for ${method.toUpperCase()} ${path}`);
};

export const apiGet = async (url: string) => requestWithFallback("get", url);
export const apiPost = async (url: string, data: any) =>
  requestWithFallback("post", url, data);

export default {
  apiGet,
  apiPost,
  setAuthToken,
  detectBestHost,
};
