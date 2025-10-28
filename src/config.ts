// FRONTEND: src/config.ts

// Localhost (works in dev on emulator, but NOT on physical devices unless you use your LAN IP)
export const LOCAL_API = "http://localhost:8000";

// Deployed Render backend (production fallback)
export const PROD_API = "https://getvybz-backend-9imn.onrender.com";

// API hosts array (tries each one in order)
export const API_HOSTS = [LOCAL_API, PROD_API];
