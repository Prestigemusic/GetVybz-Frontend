// IMPORTS
import React, { createContext, useContext, useState, useEffect } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { setAuthToken } from "../api/client";

// TYPES
interface AuthContextType {
  user: any | null;
  token: string | null;
  setUser: (user: any | null) => void;
  setToken: (token: string | null) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// PROVIDER
export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<any | null>(null);
  const [token, setTokenState] = useState<string | null>(null);

  // Load user/token from storage at startup
  useEffect(() => {
    const loadAuth = async () => {
      try {
        const savedToken = await AsyncStorage.getItem("token");
        const savedUser = await AsyncStorage.getItem("user");

        if (savedToken) {
          setTokenState(savedToken);
          await setAuthToken(savedToken); // apply token globally to axios
        }

        if (savedUser) {
          setUser(JSON.parse(savedUser));
        }
      } catch (err) {
        console.log("Auth load error:", err);
      }
    };

    loadAuth();
  }, []);

  // Save token + user when changed
  const setToken = async (newToken: string | null) => {
    setTokenState(newToken);
    if (newToken) {
      await AsyncStorage.setItem("token", newToken);
      await setAuthToken(newToken);
    } else {
      await AsyncStorage.removeItem("token");
      await setAuthToken(null);
    }
  };

  const setUserAndPersist = async (newUser: any | null) => {
    setUser(newUser);
    if (newUser) {
      await AsyncStorage.setItem("user", JSON.stringify(newUser));
    } else {
      await AsyncStorage.removeItem("user");
    }
  };

  // Logout → clear all
  const logout = async () => {
    await setToken(null);
    await setUserAndPersist(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, token, setUser: setUserAndPersist, setToken, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// HOOK
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
