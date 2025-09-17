// src/screens/CustomerDashboardScreen.tsx
import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, FlatList } from "react-native";
import { apiGet } from "../api/client";

interface Booking {
  id: string;
  service: string;
  date: string;
}

export default function CustomerDashboardScreen() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchBookings() {
      try {
        const data = await apiGet("/api/bookings");
        setBookings(data);
      } catch (err: any) {
        console.error("Fetch bookings error:", err);
        setBookings([]);
      } finally {
        setLoading(false);
      }
    }
    fetchBookings();
  }, []);

  const renderBooking = ({ item }: { item: Booking }) => (
    <View style={styles.bookingItem}>
      <Text style={styles.bookingText}>- {item.service} on {item.date}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📊 Customer Dashboard</Text>
      {loading ? (
        <Text style={styles.loadingText}>Loading bookings...</Text>
      ) : bookings.length > 0 ? (
        <FlatList
          data={bookings}
          renderItem={renderBooking}
          keyExtractor={(item) => item.id}
          style={styles.list}
        />
      ) : (
        <Text style={styles.noBookingsText}>No bookings yet</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#1E1E2F',
  },
  title: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  list: {
    flex: 1,
  },
  bookingItem: {
    backgroundColor: '#303045',
    padding: 15,
    marginBottom: 10,
    borderRadius: 8,
  },
  bookingText: {
    color: '#fff',
    fontSize: 16,
  },
  loadingText: {
    color: '#ccc',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
  noBookingsText: {
    color: '#ccc',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 50,
  },
});