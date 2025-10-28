import React, { useEffect, useMemo, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  Dimensions,
  Animated,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";

// Sections
import PromotionsSection from "./components/PromotionsSection";
import EventsSection from "./components/EventsSection";
import TopArtistesSection from "./components/TopArtistesSection";
import DiscoverSection from "./components/DiscoverSection";
import QuickActionsSection from "./components/QuickActionsSection";

const { width } = Dimensions.get("window");

const ROUTES = {
  MAIN_TABS: "MainTabs",
  FIND_PRO: "FindPro",
  BOOKINGS: "Bookings",
  PROFILE: "Profile",
  CONVERSATIONS: "Messages",
  CREATE_BOOKING: "CreateBooking",
  FAVORITES: "Favorites",
  WALLET: "Wallet",
  PRO_PROFILE: "ProProfile",
  CREATE_GIG: "CreateGig",
};

const MOCK_PROMOTIONS = [
  { id: "p1", title: "20% OFF Weekends", subtitle: "On selected DJs", imageUri: "https://placehold.co/600x300/7B1FF0/FFFFFF?text=Promo+1" },
  { id: "p2", title: "Save ₦5,000", subtitle: "First booking", imageUri: "https://placehold.co/600x300/9D4EDD/FFFFFF?text=Promo+2" },
];

const MOCK_EVENTS = [
  { id: "e1", title: "AfroFest 2025", date: "Nov 12", location: "Lagos", imageUri: "https://placehold.co/500x300/4a1a7a/FFFFFF?text=Event+1" },
  { id: "e2", title: "Sunset Party", date: "Oct 29", location: "Victoria Island", imageUri: "https://placehold.co/500x300/5a2a8a/FFFFFF?text=Event+2" },
];

const MOCK_TOP = [
  { id: "t1", name: "DJ Vibez", rating: 4.9, avatarUri: "https://placehold.co/120x120/7B1FF0/FFFFFF?text=DV" },
  { id: "t2", name: "MC Stellar", rating: 4.8, avatarUri: "https://placehold.co/120x120/9D4EDD/FFFFFF?text=MS" },
];

const MOCK_DISCOVER = [
  { id: "d1", name: "Rising Star", niche: "DJ", avatarUri: "https://placehold.co/120x120/7B1FF0/FFFFFF?text=RS" },
  { id: "d2", name: "New Talent", niche: "Photographer", avatarUri: "https://placehold.co/120x120/9D4EDD/FFFFFF?text=NT" },
];

const MOCK_BOOKINGS = [
  { id: "b1", proName: "DJ Prestige", date: "2025-10-25", status: "Confirmed" },
  { id: "b2", proName: "PhotoCrew", date: "2025-11-02", status: "Pending" },
];

const CustomerDashboardScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user, token, switchRole, role } = useAuth();
  const [loading, setLoading] = useState(false);
  const [bookings] = useState(MOCK_BOOKINGS);
  const [isSwitching, setIsSwitching] = useState(false);

  const firstName = useMemo(() => {
    if (!user?.name) return "there";
    const parts = String(user.name).trim().split(" ");
    return parts[0] || "there";
  }, [user]);

  const switchAnim = useRef(new Animated.Value(role === "pro" ? 0 : 1)).current;
  useEffect(() => {
    Animated.timing(switchAnim, {
      toValue: role === "pro" ? 0 : 1,
      duration: 240,
      useNativeDriver: true,
    }).start();
  }, [role]);

  const knobTranslateX = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 46],
  });

  const switchBgColor =
    role === "pro" ? "rgba(123,31,240,0.18)" : "rgba(255,255,255,0.06)";

  const handleToggleSwitch = async () => {
    if (isSwitching) return;
    const target: "pro" | "customer" = role === "pro" ? "customer" : "pro";

    if (target === "pro" && !user?.isPro) {
      Alert.alert(
        "Pro access required",
        "Customers cannot switch to Pro. Please sign up as a Pro to get Pro mode."
      );
      return;
    }

    try {
      setIsSwitching(true);
      await switchRole(target);
    } catch (err) {
      Alert.alert("Switch failed", "Unable to switch mode. Try again.");
    } finally {
      setIsSwitching(false);
    }
  };

  const safeNavigate = (routeName: string, params?: object) => {
    try {
      navigation.navigate(routeName as never, params as never);
    } catch (err) {
      console.warn("Navigation failed:", err);
    }
  };

  // ✅ Handle Quick Actions (linked properly)
  const handleQuickAction = (actionKey: string) => {
    switch (actionKey) {
      case "postGig":
        safeNavigate(ROUTES.CREATE_GIG);
        break;
      case "messages":
        safeNavigate(ROUTES.CONVERSATIONS);
        break;
      case "findPro":
        safeNavigate(ROUTES.FIND_PRO);
        break;
      case "favorites":
        safeNavigate(ROUTES.FAVORITES);
        break;
      case "wallet":
        safeNavigate(ROUTES.WALLET);
        break;
      default:
        console.log("Unhandled action:", actionKey);
    }
  };

  const ListHeader = () => (
    <LinearGradient
      colors={["#180045", "#25005F", "#0E0120"]}
      style={styles.headerGradient}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.headerGreeting}>Hi {firstName} 👋</Text>
          <Text style={styles.headerSub}>
            Discover top pros & events near you
          </Text>
        </View>

        {user?.isPro ? (
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.switchLabel}>
              {role === "pro" ? "Pro Mode" : "Customer Mode"}
            </Text>
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={handleToggleSwitch}
              style={styles.switchWrapper}
            >
              <Animated.View
                style={[
                  styles.switchBackground,
                  { backgroundColor: switchBgColor },
                ]}
              />
              <Animated.View
                style={[
                  styles.switchInner,
                  { transform: [{ translateX: knobTranslateX }] },
                ]}
              >
                <Ionicons
                  name={role === "pro" ? "briefcase" : "person"}
                  size={18}
                  color="#fff"
                />
              </Animated.View>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      <PromotionsSection data={MOCK_PROMOTIONS} />
      <EventsSection data={MOCK_EVENTS} />
      <TopArtistesSection data={MOCK_TOP} />

      {/* 🆕 POST A GIG BUTTON (same as Quick Action postGig) */}
      <View style={styles.postGigContainer}>
        <TouchableOpacity
          style={styles.postGigButton}
          onPress={() => handleQuickAction("postGig")}
        >
          <Text style={styles.postGigText}>Post a Gig</Text>
          <Ionicons name="add-circle" size={20} color="#0A0A0F" />
        </TouchableOpacity>
      </View>

      <DiscoverSection data={MOCK_DISCOVER} />
      <QuickActionsSection onAction={handleQuickAction} />
    </LinearGradient>
  );

  const renderBooking = ({ item }: { item: any }) => (
    <TouchableOpacity style={styles.bookingCard}>
      <Ionicons
        name="calendar-outline"
        size={26}
        color="#B47CFF"
        style={{ marginRight: 12 }}
      />
      <View style={{ flex: 1 }}>
        <Text style={styles.bookingTitle}>{item.proName}</Text>
        <Text style={styles.bookingSubtitle}>
          {new Date(item.date).toDateString()}
        </Text>
      </View>
      <Text
        style={[
          styles.bookingStatus,
          item.status === "Confirmed"
            ? styles.statusConfirmed
            : styles.statusPending,
        ]}
      >
        {item.status}
      </Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.screen}>
      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#B47CFF" />
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={ListHeader}
          renderItem={renderBooking}
          contentContainerStyle={styles.contentContainer}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "#0E0120" },
  contentContainer: { paddingBottom: 60 },
  headerGradient: {
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerRow: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 10,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  headerGreeting: {
    fontSize: 26,
    color: "#fff",
    fontWeight: "800",
  },
  headerSub: {
    fontSize: 14,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
  },
  switchWrapper: {
    width: 92,
    height: 36,
    borderRadius: 36,
    overflow: "hidden",
    justifyContent: "center",
    alignItems: "flex-start",
    position: "relative",
    marginTop: 6,
  },
  switchBackground: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    borderRadius: 36,
    opacity: 0.9,
  },
  switchInner: {
    width: 40,
    height: 32,
    borderRadius: 32,
    backgroundColor: "#7B1FF0",
    justifyContent: "center",
    alignItems: "center",
    marginLeft: 4,
  },
  switchLabel: {
    color: "#E0D5FF",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 4,
    textAlign: "right",
  },
  postGigContainer: {
    alignItems: "center",
    marginVertical: 20,
  },
  postGigButton: {
    backgroundColor: "#2EF8A0",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 12,
    gap: 8,
  },
  postGigText: {
    color: "#0A0A0F",
    fontWeight: "900",
    fontSize: 16,
  },
  bookingCard: {
    backgroundColor: "#1C0C3A",
    marginHorizontal: 20,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
  },
  bookingTitle: { color: "#fff", fontWeight: "700", fontSize: 15 },
  bookingSubtitle: { color: "#E0D5FF", marginTop: 4, fontSize: 13 },
  bookingStatus: { fontWeight: "700" },
  statusConfirmed: { color: "#4CAF50" },
  statusPending: { color: "#FFC107" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
});

export default CustomerDashboardScreen;
