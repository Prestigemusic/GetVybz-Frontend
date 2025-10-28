import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface QuickActionsSectionProps {
  onAction?: (actionKey: string) => void;
}

const ACTIONS = [
  {
    key: "postGig",
    label: "Post Gig/Job",
    icon: "add-circle-outline",
    color: "#2EF8A0",
  },
  {
    key: "messages",
    label: "Messages",
    icon: "chatbubbles-outline",
    color: "#00E0FF",
  },
  {
    key: "findPro",
    label: "Find a Pro",
    icon: "search-outline",
    color: "#FFD60A",
  },
  {
    key: "favorites",
    label: "Favorites",
    icon: "heart-outline",
    color: "#FF00C7",
  },
  {
    key: "wallet",
    label: "Wallet",
    icon: "wallet-outline",
    color: "#B47CFF",
  },
];

const QuickActionsSection: React.FC<QuickActionsSectionProps> = ({
  onAction,
}) => {
  const renderAction = ({ item }: { item: typeof ACTIONS[0] }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onAction?.(item.key)}
      activeOpacity={0.9}
    >
      <View style={[styles.iconContainer, { backgroundColor: `${item.color}22` }]}>
        <Ionicons name={item.icon as any} size={26} color={item.color} />
      </View>
      <Text style={styles.label}>{item.label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Quick Actions</Text>
      <FlatList
        data={ACTIONS}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item.key}
        renderItem={renderAction}
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop: 25,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "700",
    marginBottom: 12,
  },
  listContainer: {
    paddingRight: 10,
  },
  card: {
    backgroundColor: "#1C0C3A",
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 14,
    width: 110,
  },
  iconContainer: {
    padding: 10,
    borderRadius: 50,
    marginBottom: 8,
  },
  label: {
    color: "#FFFFFF",
    fontWeight: "600",
    textAlign: "center",
    fontSize: 13,
  },
});

export default QuickActionsSection;
