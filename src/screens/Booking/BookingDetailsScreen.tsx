import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useRoute } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { authFetch } from "../../utils/authFetch";

export default function BookingDetailsScreen() {
  const navigation = useNavigation<any>();
  const route = useRoute();
  const { bookingId } = route.params as { bookingId: string };

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // fetch booking details
  useEffect(() => {
    const fetchBooking = async () => {
      try {
        setLoading(true);
        const res = await authFetch(`/api/bookings/${bookingId}`);
        const data = await res.json();
        setBooking(data);
      } catch (err) {
        console.error("Failed to fetch booking details:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchBooking();
  }, [bookingId]);

  const confirmBooking = async () => {
    try {
      const res = await authFetch(`/api/bookings/${bookingId}/confirm`, { method: "PATCH" });
      const data = await res.json();
      if (res.ok) {
        setBooking(data.booking);
        Alert.alert("Success", "Booking confirmed");
      } else {
        Alert.alert("Error", data.error || "Failed to confirm booking");
      }
    } catch (err) {
      console.error(err);
    }
  };

  const cancelBooking = async () => {
    try {
      const res = await authFetch(`/api/bookings/${bookingId}/cancel`, { method: "PATCH" });
      const data = await res.json();
      if (res.ok) {
        setBooking(data.booking);
        Alert.alert("Cancelled", "Booking has been cancelled");
      } else {
        Alert.alert("Error", data.error || "Failed to cancel booking");
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#fff" style={{ marginTop: 50 }} />
      </SafeAreaView>
    );
  }

  if (!booking) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Booking details not found.</Text>
      </SafeAreaView>
    );
  }

  const isConfirmed = booking.status === "Confirmed";
  const statusColor = isConfirmed ? "#4ADE80" : "#FFD60A";
  const statusIcon = isConfirmed ? "checkmark-circle" : "hourglass";

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Booking Details</Text>
      </View>

      {/* Details Card */}
      <View style={styles.detailsCard}>
        <LinearGradient
          colors={["#1F0A3C", "#2a0d5e"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.detailsGradient}
        >
          <View style={styles.detailItem}>
            <Ionicons name="person-circle" size={24} color="#E0D5FF" style={styles.icon} />
            <View>
              <Text style={styles.label}>Pro</Text>
              <Text style={styles.value}>{booking.pro?.name || "N/A"}</Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Ionicons name="person-outline" size={24} color="#E0D5FF" style={styles.icon} />
            <View>
              <Text style={styles.label}>Customer</Text>
              <Text style={styles.value}>{booking.customer?.name || "N/A"}</Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Ionicons name="calendar-outline" size={24} color="#E0D5FF" style={styles.icon} />
            <View>
              <Text style={styles.label}>Date</Text>
              <Text style={styles.value}>{booking.date}</Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Ionicons name="time-outline" size={24} color="#E0D5FF" style={styles.icon} />
            <View>
              <Text style={styles.label}>Time</Text>
              <Text style={styles.value}>{booking.time}</Text>
            </View>
          </View>

          <View style={styles.detailItem}>
            <Ionicons name={statusIcon as any} size={24} color={statusColor} style={styles.icon} />
            <View>
              <Text style={styles.label}>Status</Text>
              <Text style={[styles.value, { color: statusColor, fontWeight: "bold" }]}>{booking.status}</Text>
            </View>
          </View>

          {/* Actions */}
          {booking.status === "Pending" && (
            <View style={styles.actions}>
              <TouchableOpacity style={styles.confirmBtn} onPress={confirmBooking}>
                <Text style={styles.btnText}>Confirm</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.cancelBtn} onPress={cancelBooking}>
                <Text style={styles.btnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          )}
        </LinearGradient>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0220" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  backButton: { marginRight: 10 },
  headerTitle: { color: "#fff", fontSize: 24, fontWeight: "bold" },
  detailsCard: {
    margin: 20,
    borderRadius: 20,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 10,
  },
  detailsGradient: { padding: 20 },
  detailItem: { flexDirection: "row", alignItems: "center", marginBottom: 20 },
  icon: { marginRight: 15 },
  label: { color: "#E0D5FF", fontSize: 14 },
  value: { color: "#fff", fontSize: 18, fontWeight: "600", marginTop: 2 },
  errorText: { color: "#FF4D67", textAlign: "center", marginTop: 50, fontSize: 18 },
  actions: { marginTop: 20 },
  confirmBtn: {
    backgroundColor: "#4ADE80",
    padding: 12,
    borderRadius: 10,
    marginBottom: 10,
  },
  cancelBtn: { backgroundColor: "#e53935", padding: 12, borderRadius: 10 },
  btnText: { color: "#fff", fontWeight: "bold", textAlign: "center" },
});
