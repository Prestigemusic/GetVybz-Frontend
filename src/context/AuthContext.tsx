// src/context/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import io, { Socket } from "socket.io-client";
import {
  setAuthToken as clientSetAuthToken,
  detectBestHost,
  apiPost,
  apiGet,
} from "../api/client";
import { resetToAppTabs, resetToWelcome } from "../navigation/RootNavigation";

type Role = "pro" | "customer" | null;

interface AuthContextType {
  user: any | null;
  token: string | null;
  role: Role;
  loading: boolean;
  isAuthReady: boolean;
  messages: any[];
  unreadMessages: number;
  login: (token: string, userData: any, role?: "pro" | "customer") => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: any | null) => Promise<void>;
  switchRole: (r: "pro" | "customer") => Promise<void>;
  markAllMessagesRead: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Helper: query backend for a user by email
 * Expects backend route GET /users/by-email?email=...
 */
async function findUserByEmail(email?: string) {
  if (!email) return null;
  try {
    const res = await apiGet(`/users/by-email?email=${encodeURIComponent(email)}`);
    // backend returns user object directly
    if (!res) return null;
    return res;
  } catch (err) {
    console.warn("⚠️ Error fetching user by email from backend:", err);
    return null;
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUserState] = useState<any | null>(null);
  const [token, setTokenState] = useState<string | null>(null);
  const [role, setRoleState] = useState<Role>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthReady, setIsAuthReady] = useState(false);

  const [messages, setMessages] = useState<any[]>([]);
  const [unreadMessages, setUnreadMessages] = useState<number>(0);

  const socketRef = useRef<Socket | null>(null);
  const fallbackTimerRef = useRef<NodeJS.Timeout | null>(null);

  /** STEP 1 — Restore from AsyncStorage first (instant hydration) */
  useEffect(() => {
    (async () => {
      try {
        detectBestHost().catch(() => {});
        const [savedToken, savedUser, savedRole] = await Promise.all([
          AsyncStorage.getItem("token"),
          AsyncStorage.getItem("user"),
          AsyncStorage.getItem("role"),
        ]);

        if (savedToken) {
          setTokenState(savedToken);
          clientSetAuthToken(savedToken);
        }

        if (savedUser) {
          try {
            const parsed = JSON.parse(savedUser);
            setUserState(parsed);
            if (!savedRole && parsed?.role) {
              setRoleState(parsed.role as Role);
            }
          } catch {
            setUserState(savedUser as any);
          }
        }

        if (savedRole) setRoleState(savedRole as Role);
      } catch (err) {
        console.warn("⚠️ Restore auth state failed:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  /** STEP 2 — Validate token with /auth/me (if token exists) */
  useEffect(() => {
    (async () => {
      try {
        if (!token) {
          setIsAuthReady(true);
          return;
        }

        try {
          // apiGet will send Authorization header (clientSetAuthToken was called previously)
          const res = await apiGet("/auth/me");
          // Expected backend shape: { user: { id, name, email, role, ... } }
          const me = res?.user ? res.user : res;
          if (me) {
            const mappedUser = {
              id: me.id || me._id,
              name: me.name,
              email: me.email,
              role: me.role,
              isPro: me.role === "pro" || !!me.isPro,
              ...me,
            };

            setUserState(mappedUser);
            setRoleState(mappedUser.role || (mappedUser.isPro ? "pro" : "customer"));

            try {
              await AsyncStorage.multiSet([
                ["token", token],
                ["user", JSON.stringify(mappedUser)],
                ["role", mappedUser.role || (mappedUser.isPro ? "pro" : "customer")],
              ]);
            } catch (e) {
              console.warn("⚠️ Failed to persist validated user:", e);
            }

            setIsAuthReady(true);
            resetToAppTabs(mappedUser.role || (mappedUser.isPro ? "pro" : "customer"));
            return;
          }
        } catch (err) {
          console.warn("ℹ️ Token validation (/auth/me) failed or not available:", err);
        }
      } finally {
        setIsAuthReady(true);
      }
    })();
  }, [token]);

  /** STEP 3 — Socket Lifecycle */
  useEffect(() => {
    let mounted = true;
    async function initSocket() {
      // use `id` (backend) not `uid`
      const userId = user?.id || user?._id;
      if (!token || !userId) return;
      try {
        const host = (await detectBestHost()) || "https://getvybz-backend-9imn.onrender.com";
        const socket = io(host, { transports: ["websocket"], auth: { token } });
        socketRef.current = socket;

        socket.on("connect", () => {
          console.log("📡 Socket connected:", socket.id);
          if (userId) socket.emit("register", userId);
        });

        socket.on("new_message", (payload) => {
          if (!mounted) return;
          setMessages((prev) => [...prev, payload]);
          setUnreadMessages((u) => u + 1);
        });

        socket.on("disconnect", (r) => console.log("📴 Socket disconnected:", r));
      } catch (err) {
        console.warn("⚠️ Socket init failed:", err);
      }
    }
    initSocket();
    return () => {
      mounted = false;
      socketRef.current?.disconnect();
      socketRef.current = null;
      if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
    };
  }, [token, user]);

  /** STEP 4 — Auth Actions (backend-driven) */
  const login = async (newToken: string, userData: any, userRole: "pro" | "customer" = "customer") => {
    try {
      const isProFlag = userRole === "pro" || !!userData?.isPro;
      const fullUser = {
        id: userData?.id || userData?._id || userData?.uid || null,
        ...userData,
        isPro: isProFlag,
        role: userRole,
      };

      // Set token globally for api client
      setTokenState(newToken);
      setUserState(fullUser);
      setRoleState(userRole);
      clientSetAuthToken(newToken);

      // Persist locally
      try {
        await AsyncStorage.multiSet([
          ["token", newToken],
          ["user", JSON.stringify(fullUser)],
          ["role", userRole],
        ]);
      } catch (err) {
        console.warn("⚠️ Failed to persist auth state in login:", err);
      }

      // Attempt to persist user to backend users collection (create or upsert)
      try {
        await apiPost("/users", fullUser); // backend should accept create or upsert
      } catch (err) {
        console.warn("⚠️ Failed to sync user to backend /users:", err);
      }

      resetToAppTabs(userRole);
    } catch (err) {
      console.error("⚠️ Login failed:", err);
    }
  };

  const logout = async () => {
    try {
      socketRef.current?.disconnect();
      socketRef.current = null;

      setUserState(null);
      setTokenState(null);
      setRoleState(null);
      clientSetAuthToken(null);

      try {
        await AsyncStorage.multiRemove(["token", "user", "role"]);
      } catch (err) {
        console.warn("⚠️ Failed to clear storage on logout:", err);
      }

      setMessages([]);
      setUnreadMessages(0);

      resetToWelcome();

      // Optional: inform backend
      try {
        await apiPost("/auth/logout", {});
      } catch (err) {
        // ignore if backend doesn't supply logout route
      }
    } catch (err) {
      console.warn("⚠️ Logout failed:", err);
    }
  };

  const setUser = async (newUser: any | null) => {
    setUserState(newUser);
    try {
      if (newUser) await AsyncStorage.setItem("user", JSON.stringify(newUser));
      else await AsyncStorage.removeItem("user");
    } catch (err) {
      console.warn("⚠️ Failed to persist setUser:", err);
    }
  };

  const switchRole = async (r: "pro" | "customer") => {
    if (r === "pro" && !(user?.isPro)) {
      Alert.alert("Not Allowed", "Customers cannot switch to Pro. Please sign up as a Pro.");
      return;
    }

    setRoleState(r);
    try {
      await AsyncStorage.setItem("role", r);
    } catch {
      /* ignore */
    }

    // Persist role to backend user record (if available)
    try {
      const userId = user?.id || user?._id;
      if (userId) {
        await apiPost(`/users/${encodeURIComponent(userId)}`, { role: r });
      }
    } catch (err) {
      console.warn("⚠️ Failed to update role in backend:", err);
    }

    resetToAppTabs(r);
  };

  const markAllMessagesRead = () => setUnreadMessages(0);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role,
        loading,
        isAuthReady,
        login,
        logout,
        setUser,
        switchRole,
        messages,
        unreadMessages,
        markAllMessagesRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
};
