import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl, // Import RefreshControl
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { authFetch } from "../../utils/authFetch";

export default function BookingScreen() {
  const navigation = useNavigation<any>();
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false); // State for pull-to-refresh

  // Separate the loading logic for initial fetch vs. refreshing
  const fetchBookings = useCallback(async (isRefreshing = false) => {
    try {
      if (!isRefreshing) setLoading(true); // Only show full screen loader on initial load
      const res = await authFetch("/api/bookings");
      const data = await res.json();
      setBookings(data);
    } catch (err) {
      console.error("Failed to fetch bookings:", err);
    } finally {
      if (!isRefreshing) setLoading(false);
      setRefreshing(false); // Always set refreshing to false when done
    }
  }, []);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Handle the pull-to-refresh action
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchBookings(true);
  }, [fetchBookings]);

  const renderItem = ({ item }: { item: any }) => {
    const isConfirmed = item.status === "Confirmed";
    const statusColor = isConfirmed ? "#4ADE80" : "#FFD60A";
    const statusText = isConfirmed ? "Confirmed" : "Pending";
    const iconName = isConfirmed ? "checkmark-circle-outline" : "hourglass-outline";

    return (
      <TouchableOpacity
        style={styles.cardContainer}
        activeOpacity={0.8}
        onPress={() => navigation.navigate("BookingDetails", { bookingId: item._id })}
      >
        <LinearGradient
          colors={["#1F0A3C", "#2a0d5e"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.cardGradient}
        >
          <View style={styles.cardContent}>
            {/* Left section */}
            <View style={styles.infoSection}>
              <View style={styles.iconContainer}>
                <Ionicons name="calendar-outline" size={24} color="#fff" />
              </View>
              <View style={styles.textContainer}>
                <Text style={styles.title}>{item.title || "Untitled Event"}</Text>
                <Text style={styles.date}>
                  {item.date} at {item.time}
                </Text>
              </View>
            </View>

            {/* Right section */}
            <View style={styles.statusSection}>
              <View style={[styles.statusPill, { borderColor: statusColor }]}>
                <Ionicons name={iconName as any} size={14} color={statusColor} />
                <Text style={[styles.statusText, { color: statusColor }]}>{statusText}</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#fff" style={{ marginTop: 50 }} />
      </SafeAreaView>
    );
  }

  // This check now occurs after the main loading spinner is gone,
  // but the FlatList handles refreshing in the main return block.
  if (bookings.length === 0 && !refreshing) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Bookings</Text>
          <Text style={styles.headerSubtitle}>Your scheduled events and sessions</Text>
        </View>
        <Text style={styles.emptyText}>No bookings found. Try refreshing.</Text>
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#E0D5FF" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Bookings</Text>
        <Text style={styles.headerSubtitle}>Your scheduled events and sessions</Text>
      </View>
      <FlatList
        data={bookings}
        keyExtractor={(item) => item._id}
        renderItem={renderItem}
        contentContainerStyle={{ padding: 20 }}
        // Add RefreshControl to the FlatList
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#E0D5FF" />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0220" },
  header: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 10 },
  headerTitle: { color: "#fff", fontSize: 32, fontWeight: "bold" },
  headerSubtitle: { color: "#E0D5FF", fontSize: 16, marginTop: 4 },
  cardContainer: {
    marginBottom: 16,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  cardGradient: { padding: 20 },
  cardContent: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  infoSection: { flexDirection: "row", alignItems: "center" },
  iconContainer: {
    backgroundColor: "rgba(255,255,255,0.1)",
    borderRadius: 14,
    padding: 12,
    marginRight: 15,
  },
  textContainer: { flexDirection: "column" },
  title: { color: "#fff", fontWeight: "bold", fontSize: 18 },
  date: { color: "#E0D5FF", fontSize: 14, marginTop: 4 },
  statusSection: { flexDirection: "row", alignItems: "center" },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
  },
  statusText: { fontWeight: "bold", fontSize: 12, marginLeft: 6 },
  emptyText: { color: "#fff", textAlign: "center", marginTop: 50, fontSize: 18 },
});
