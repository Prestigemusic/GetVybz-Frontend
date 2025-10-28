// src/utils/authFetch.ts
export const authFetch = async (url: string, options: RequestInit = {}) => {
  const token = localStorage.getItem("token"); // or SecureStore if using Expo
  const headers = {
    ...options.headers,
    Authorization: token ? `Bearer ${token}` : "",
    "Content-Type": "application/json",
  };

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    throw new Error(`Request failed: ${res.status}`);
  }
  return res.json();
};
