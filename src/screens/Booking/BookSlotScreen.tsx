// src/screens/Booking/BookSlotScreen.tsx
import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, Modal, StyleSheet, FlatList } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import CalendarPicker from "react-native-calendar-picker";
import { useNavigation, useRoute } from "@react-navigation/native";
import { apiGet, apiPost } from "../../utils/api";

export default function BookSlotScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { proId } = route.params as any;

  const [availability, setAvailability] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  // fetch pro availability
  useEffect(() => {
    apiGet(`/profiles/${proId}/availability`)
      .then(setAvailability)
      .catch((err) => console.error("Availability fetch error:", err));
  }, [proId]);

  const slotsForDate = availability.find((a) => a.date === selectedDate)?.slots || [];

  const handleConfirm = async () => {
    if (!selectedDate || !selectedSlot) return;

    try {
      const booking = await apiPost("/bookings", {
        proId,
        date: selectedDate,
        time: selectedSlot,
      });

      setShowModal(false);
      navigation.navigate("BookingDetailsScreen", { booking });
    } catch (err) {
      console.error("Booking failed:", err);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <CalendarPicker
        onDateChange={(date: any) => setSelectedDate(date.format("YYYY-MM-DD"))}
      />

      {selectedDate && (
        <View style={styles.slotContainer}>
          <Text style={styles.label}>Available Slots</Text>
          <FlatList
            data={slotsForDate}
            keyExtractor={(item, index) => index.toString()}
            horizontal
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.slot, selectedSlot === item && styles.slotSelected]}
                onPress={() => { setSelectedSlot(item); setShowModal(true); }}
              >
                <Text style={styles.slotText}>{item}</Text>
              </TouchableOpacity>
            )}
          />
        </View>
      )}

      <Modal visible={showModal} transparent animationType="fade">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text>Confirm booking on {selectedDate} at {selectedSlot}?</Text>
            <View style={styles.modalActions}>
              <TouchableOpacity onPress={() => setShowModal(false)}>
                <Text style={styles.cancel}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleConfirm}>
                <Text style={styles.confirm}>Confirm</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  slotContainer: { marginTop: 20, paddingHorizontal: 20 },
  label: { fontSize: 18, fontWeight: "bold", marginBottom: 10 },
  slot: { padding: 10, borderWidth: 1, borderColor: "#aaa", borderRadius: 8, marginRight: 10 },
  slotSelected: { backgroundColor: "#6C63FF" },
  slotText: { color: "#000" },
  modalContainer: { flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: "rgba(0,0,0,0.5)" },
  modalContent: { backgroundColor: "#fff", padding: 20, borderRadius: 12, width: "80%" },
  modalActions: { flexDirection: "row", justifyContent: "flex-end", marginTop: 15 },
  cancel: { marginRight: 20, color: "red" },
  confirm: { color: "green", fontWeight: "bold" },
});
