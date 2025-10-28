// src/components/ProCard.tsx

import React from "react";
import { View, Text, Image, StyleSheet, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";

type ProCardProps = {
  name: string;
  profilePic: string;
  bio: string;
  services: string[];
  rating: number | null;
  rate: number | null;
  isAvailable: boolean;
  location: string;
  isVerified?: boolean;
  isBoosted?: boolean;
  boostExpiry?: Date | null;   // ✅ NEW
  onPress: () => void;
  onChat?: () => void;
  onBook?: () => void;
  onVerify?: () => void;
  onBoost?: () => void;
  role?: string;
};

const ProCard: React.FC<ProCardProps> = ({
  name,
  profilePic,
  bio,
  services,
  rating,
  rate,
  isAvailable,
  location,
  isVerified = false,
  isBoosted = false,
  boostExpiry = null,
  onPress,
  onChat,
  onBook,
  onVerify,
  onBoost,
  role,
}) => {
  const displayRating = rating === null ? "New" : rating.toFixed(1);
  const displayRate = rate === null ? "Inquire" : `$${rate}`;
  const isProViewingOwnCard = role === "pro";

  const getBoostText = () => {
    if (!boostExpiry) return "Boosted";
    const daysLeft = Math.ceil(
      (new Date(boostExpiry).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    return `Boosted (${daysLeft}d left)`;
  };

  return (
    <TouchableOpacity
      style={[styles.card, isBoosted && styles.boostedCard]}
      onPress={onPress}
      activeOpacity={0.9}
    >
      <View style={styles.contentWrapper}>
        {/* Left Column: Avatar & Main Info */}
        <View style={styles.leftColumn}>
          <Image source={{ uri: profilePic }} style={styles.avatar} />
          <View style={styles.infoContainer}>
            <View style={styles.nameRow}>
              <Text style={styles.name}>{name}</Text>
              {isVerified && (
                <View style={styles.badgeVerified}>
                  <Ionicons
                    name="checkmark-circle"
                    size={14}
                    color="white"
                    style={{ marginRight: 3 }}
                  />
                  <Text style={styles.badgeText}>Verified</Text>
                </View>
              )}
              {isBoosted && (
                <View style={styles.badgeBoosted}>
                  <Ionicons
                    name="rocket-outline"
                    size={14}
                    color="white"
                    style={{ marginRight: 3 }}
                  />
                  <Text style={styles.badgeText}>{getBoostText()}</Text>
                </View>
              )}
            </View>
            <Text style={styles.location}>
              <Ionicons name="location-outline" size={12} color="#777" />{" "}
              {location}
            </Text>
            <View style={styles.ratingRow}>
              {rating !== null ? (
                <>
                  <Ionicons name="star" size={14} color="#FFD700" />
                  <Text style={styles.ratingText}>{displayRating}</Text>
                </>
              ) : (
                <Text style={styles.ratingText}>(No ratings yet)</Text>
              )}
            </View>
          </View>
        </View>

        {/* Right Column: Rate & Availability */}
        <View style={styles.rightColumn}>
          <Text style={styles.rateLabel}>Starting Rate</Text>
          <Text style={styles.rateValue}>{displayRate}</Text>
          <Text style={styles.rateUnit}>{rate !== null ? "/hr" : ""}</Text>
          <View style={styles.availabilityChip}>
            <Ionicons
              name={isAvailable ? "checkmark-circle" : "close-circle"}
              size={14}
              color={isAvailable ? "#28a745" : "#FF3B30"}
            />
            <Text
              style={[
                styles.availabilityText,
                { color: isAvailable ? "#28a745" : "#FF3B30" },
              ]}
            >
              {isAvailable ? "Available" : "Booked"}
            </Text>
          </View>
        </View>
      </View>

      {/* Bio and Services Section */}
      <View style={styles.bioAndServices}>
        <Text style={styles.bio}>{bio}</Text>
        <View style={styles.services}>
          {services.slice(0, 4).map((s, idx) => (
            <View key={idx} style={styles.serviceChip}>
              <Text style={styles.serviceText}>{s}</Text>
            </View>
          ))}
          {services.length > 4 && (
            <Text style={styles.moreText}>+{services.length - 4} more</Text>
          )}
        </View>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {!isProViewingOwnCard && (
          <>
            <TouchableOpacity style={styles.chatBtn} onPress={onChat}>
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={18}
                color="white"
              />
              <Text style={styles.chatText}>Chat Now</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.bookBtn} onPress={onBook}>
              <Ionicons name="calendar-outline" size={18} color="white" />
              <Text style={styles.bookText}>Book Slot</Text>
            </TouchableOpacity>
          </>
        )}

        {!isVerified && isProViewingOwnCard && (
          <TouchableOpacity
            style={[styles.bookBtn, { backgroundColor: "#FFAA00" }]}
            onPress={onVerify}
          >
            <Ionicons name="shield-checkmark-outline" size={18} color="white" />
            <Text style={styles.bookText}>Verify Me</Text>
          </TouchableOpacity>
        )}

        {!isBoosted && isProViewingOwnCard && (
          <TouchableOpacity
            style={[styles.bookBtn, { backgroundColor: "#00AAFF" }]}
            onPress={onBoost}
          >
            <Ionicons name="rocket-outline" size={18} color="white" />
            <Text style={styles.bookText}>Boost Me</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
    borderLeftWidth: 6,
    borderLeftColor: "#6A0DFF",
  },
  boostedCard: {
    borderColor: "#6A0DFF",
    borderWidth: 2,
    shadowColor: "#6A0DFF",
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  contentWrapper: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  leftColumn: {
    flexDirection: "row",
    alignItems: "flex-start",
    flex: 2,
  },
  rightColumn: { flex: 1, alignItems: "flex-end" },
  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    marginRight: 12,
    borderWidth: 2,
    borderColor: "#eee",
  },
  infoContainer: { flex: 1, justifyContent: "center" },
  nameRow: { flexDirection: "row", alignItems: "center", flexWrap: "wrap" },
  name: { fontSize: 20, fontWeight: "700", color: "#12003D" },
  badgeVerified: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#2ecc71",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 6,
  },
  badgeBoosted: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FF9800",
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    marginLeft: 6,
  },
  badgeText: { color: "white", fontSize: 11, fontWeight: "600" },
  location: { fontSize: 13, color: "#777", marginTop: 4 },
  ratingRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  ratingText: { fontSize: 14, color: "#333", marginLeft: 4, fontWeight: "600" },
  rateLabel: { fontSize: 12, color: "#555", fontWeight: "500" },
  rateValue: { fontSize: 22, fontWeight: "800", color: "#6A0DFF" },
  rateUnit: { fontSize: 14, color: "#6A0DFF", marginTop: -4 },
  availabilityChip: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    padding: 4,
    borderRadius: 8,
    backgroundColor: "#f5f5f5",
  },
  availabilityText: { fontSize: 12, marginLeft: 4, fontWeight: "600" },
  bioAndServices: {
    marginTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    paddingTop: 12,
  },
  bio: { fontSize: 14, color: "#444", fontStyle: "italic", marginBottom: 10 },
  services: { flexDirection: "row", flexWrap: "wrap" },
  serviceChip: {
    backgroundColor: "#00E0FF20",
    borderRadius: 16,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 8,
    marginBottom: 6,
  },
  serviceText: { fontSize: 12, color: "#12003D", fontWeight: "600" },
  moreText: { fontSize: 12, color: "#555", marginLeft: 4, alignSelf: "center" },
  actions: { flexDirection: "row", justifyContent: "space-between", marginTop: 16, flexWrap: "wrap" },
  chatBtn: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#25D366",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
    marginBottom: 8,
  },
  chatText: { color: "white", fontWeight: "700", marginLeft: 8, fontSize: 15 },
  bookBtn: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#6A0DFF",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: "center",
    justifyContent: "center",
    marginLeft: 8,
    marginBottom: 8,
  },
  bookText: { color: "white", fontWeight: "700", marginLeft: 8, fontSize: 15 },
});

export default ProCard;
