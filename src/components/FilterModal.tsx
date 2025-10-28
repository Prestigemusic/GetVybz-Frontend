// src/components/FilterModal.tsx
import React, { useState } from "react";
import { View, Text, Modal, Pressable, StyleSheet } from "react-native";
import Slider from "@react-native-community/slider";
import DateTimePicker from "@react-native-community/datetimepicker";

interface FilterModalProps {
  visible: boolean;
  onClose: () => void;
  onApply: (filters: { price: number; date: Date | null }) => void;
}

export default function FilterModal({ visible, onClose, onApply }: FilterModalProps) {
  const [price, setPrice] = useState(50);
  const [date, setDate] = useState<Date | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);

  return (
    <Modal animationType="slide" visible={visible} transparent>
      <View style={styles.overlay}>
        <View style={styles.container}>
          <Text style={styles.title}>Filter Options</Text>

          {/* Price Slider */}
          <Text style={styles.label}>Max Price: ${price}</Text>
          <Slider
            style={{ width: "100%", height: 40 }}
            minimumValue={0}
            maximumValue={500}
            step={5}
            value={price}
            onValueChange={(val) => setPrice(val)}
            minimumTrackTintColor="#6A0DFF"
            maximumTrackTintColor="#ccc"
            thumbTintColor="#6A0DFF"
          />

          {/* Date Picker */}
          <Pressable onPress={() => setShowDatePicker(true)} style={styles.dateButton}>
            <Text style={{ color: "#fff" }}>
              {date ? date.toDateString() : "Pick a date"}
            </Text>
          </Pressable>
          {showDatePicker && (
            <DateTimePicker
              value={date || new Date()}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) setDate(selectedDate);
              }}
            />
          )}

          {/* Buttons */}
          <View style={styles.actions}>
            <Pressable onPress={onClose} style={styles.cancelBtn}>
              <Text style={{ color: "#6A0DFF" }}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                onApply({ price, date });
                onClose();
              }}
              style={styles.applyBtn}
            >
              <Text style={{ color: "#fff" }}>Apply</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  container: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    marginBottom: 15,
  },
  label: {
    marginTop: 10,
    fontWeight: "600",
  },
  dateButton: {
    backgroundColor: "#6A0DFF",
    padding: 12,
    borderRadius: 10,
    marginTop: 15,
    alignItems: "center",
  },
  actions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 20,
  },
  cancelBtn: {
    marginRight: 15,
  },
  applyBtn: {
    backgroundColor: "#6A0DFF",
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
});
