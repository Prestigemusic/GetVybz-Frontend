// src/screens/BookingScreen.tsx
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { apiPost } from "../api/client";

export default function BookingScreen() {
  const [result, setResult] = useState("Creating booking...");

  useEffect(() => {
    async function createBooking() {
      try {
        const data = await apiPost("/api/bookings", {
          service: "DJ",
          date: "2025-08-20",
        });
        setResult(`✅ Booking confirmed: ${JSON.stringify(data)}`);
      } catch (err: any) {
        console.error("Booking error:", err);
        const errorMessage = err.response?.data?.message || "Booking failed";
        setResult(`❌ ${errorMessage}`);
      }
    }
    createBooking();
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.text}>{result}</Text>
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