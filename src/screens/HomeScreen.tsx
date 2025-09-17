// src/screens/HomeScreen.tsx
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { apiGet } from "../api/client";

export default function HomeScreen() {
  const [status, setStatus] = useState("Loading...");

  useEffect(() => {
    async function load() {
      try {
        const data = await apiGet("/api/health");
        setStatus(`✅ ${data.message}`);
      } catch (err: any) {
        console.error("Health check error:", err);
        if (err.code === 'ECONNABORTED') {
          setStatus("❌ Connection timeout - backend may be starting up");
        } else {
          setStatus("❌ Backend not reachable");
        }
      }
    }
    load();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.text}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#1E1E2F',
  },
  text: {
    color: '#fff',
    fontSize: 16,
    textAlign: 'center',
  },
});