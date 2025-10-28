// src/screens/Pros/FindProScreen.tsx

import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  Alert,
  SafeAreaView,
  Modal,
  Platform,
  KeyboardAvoidingView,
  Dimensions,
  Image,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";
import { useAuth } from "../../context/AuthContext";
import { db } from "../../firebaseConfig";
import {
  collection,
  onSnapshot,
  query as fsQuery,
  orderBy,
  limit,
} from "firebase/firestore";
import axios from "axios";
import { API_BASE } from "../../config";
import * as Haptics from "expo-haptics";

// Import ProCard (Assumed path and component structure)
import ProCard from "../../components/ProCard";

const { width } = Dimensions.get("window");

// --- CONSTANTS & MOCK DATA ---
const DEFAULT_CATEGORIES = [
  "All",
  "DJs", "MCs", "Musicians", "Live Bands", "Comedians",
  "Photographers", "Videographers", "Event Planners", "Caterers", "Venue Hire",
  "Decorators", "Security", "Ushers", "Lighting Techs",
  "Sound Engineers", "Bouncers", "Gele Expert", "Music Tutor", "Makeup Artist", "Hair Stylist", "Fashion Stylist", "Florists", "Magicians", "Dancers", "Choreographers", "Caricaturists", "Face Painters", "Clowns", "Balloon Artists", "Fire Performers", "Acrobats", "Event Hosts", "Translators", "Drivers", "Logistics Coordinators", "Event Organisers", "Graphic Designers", "Social Media Managers", "Event Coordinators", "Public Relations", "Event Promoters", "Event Venues", "Event Sponsors", "Event Promotion Agents", "Event Marketing Agents", "Event Management Agents", "Event Designers", "Event Production Agents", "Event Technologists", "Event Coordinators", "Content Creators",
];

const MOCK_PROS = [
  { id: "1", name: "DJ Zedd", services: ["DJs", "Producer"], avatarUri: "https://placehold.co/250x250/5B21B6/FFFFFF?text=DJ+Zedd", bio: "High-energy DJ with over 100 successful events.", rateCard: [{ label: "4hr set", price: 500 }], gallery: [], bookingDates: {}, location: "Lagos", isVerified: true, isBoosted: false },
  { id: "2", name: "Maria Jones", services: ["Comedians", "MCs"], avatarUri: "https://placehold.co/250x250/FACC15/000000?text=Maria", bio: "Stand-up star and charismatic MC.", rateCard: [{ label: "Show", price: 400 }], gallery: [], bookingDates: {}, reviews: [{ rating: 4.5 }], location: "Abuja", isBoosted: true, isVerified: true },
  { id: "3", name: "Lens Master", services: ["Photographers", "Videographers"], avatarUri: "https://placehold.co/250x250/00E0FF/000000?text=Lens", bio: "Capturing memories with a cinematic flair.", rateCard: [{ label: "Full Day", price: 800 }], gallery: [], bookingDates: { "2025-10-05": true }, reviews: [{ rating: 5 }, { rating: 4 }], location: "Port Harcourt", isBoosted: false, isVerified: false },
  { id: "4", name: "Alpha Beats", services: ["DJs"], avatarUri: "https://placehold.co/250x250/5B21B6/FFFFFF?text=Alpha+Beats", bio: "Top DJ in town.", rateCard: [{ label: "3hr set", price: 600 }], gallery: [], bookingDates: {}, location: "Lagos", isVerified: false, isBoosted: true },
];

const FALLBACK_ADS = [
  {
    id: "ad1",
    type: "promo",
    title: "Boost Your Profile 🚀",
    subtitle: "Get featured here! Verified & Boosted Pros attract 5x more bookings.",
    image: "https://placehold.co/600x300/FF5733/FFFFFF?text=Advertise+Here",
  },
  {
    id: "ad2",
    type: "sponsor",
    title: "Event Venues",
    subtitle: "Discover premium venues with discounts.",
    image: "https://placehold.co/600x300/0096FF/FFFFFF?text=Sponsored+Venue",
  },
];

// --- MAIN COMPONENT ---
const FindProScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { token } = useAuth();

  const [pros, setPros] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(["All"]);
  const [filterDraft, setFilterDraft] = useState<string[]>(["All"]);
  const [queryText, setQueryText] = useState<string>("");
  const [categories, setCategories] = useState<string[]>(DEFAULT_CATEGORIES);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const [aiModalVisible, setAiModalVisible] = useState(false);
  const [aiRunning, setAiRunning] = useState(false);
  const [aiConversation, setAiConversation] = useState<Array<{ role: string; text: string }>>([]);
  const [aiInput, setAiInput] = useState<string>("");

  // --- DATA FETCHING EFFECTS ---
  useEffect(() => {
    let unsubPros: (() => void) | null = null;
    let unsubCats: (() => void) | null = null;

    // Pros Listener
    try {
      const coll = collection(db, "pros");
      const q = fsQuery(coll, orderBy("name", "asc"));
      unsubPros = onSnapshot(q, async (snap) => {
        const results: any[] = [];
        snap.forEach((doc) => results.push({ id: doc.id, ...(doc.data() as any) }));
        setPros(results.length ? results : MOCK_PROS);
        setLoading(false);
      }, () => {
        setPros(MOCK_PROS);
        setLoading(false);
      });
    } catch (err) {
      console.error("Pros listener failed:", err);
      setPros(MOCK_PROS);
      setLoading(false);
    }

    // Categories Listener
    try {
      const coll = collection(db, "categories");
      const q = fsQuery(coll, orderBy("name", "asc"), limit(200));
      unsubCats = onSnapshot(q, (snap) => {
        const cats: string[] = [];
        snap.forEach((d) => {
          const data = d.data() as any;
          if (data?.name) cats.push(data.name);
        });
        if (cats.length) {
          setCategories(["All", ...cats]);
        }
      }, () => {});
    } catch (err) {
      console.warn("Categories listener failed:", err);
    }

    return () => {
      if (unsubPros) unsubPros();
      if (unsubCats) unsubCats();
    };
  }, []);

  // --- HELPERS ---
  const getAvgRating = (p: any): number | null => {
    if (!p?.reviews || !Array.isArray(p.reviews) || p.reviews.length === 0) return null;
    const avg = p.reviews.reduce((a: number, r: any) => a + (r.rating || 0), 0) / p.reviews.length;
    return Number(avg.toFixed(1));
  };

  const getProPrimaryPrice = (p: any) => {
    if (!p?.rateCard || !Array.isArray(p.rateCard) || p.rateCard.length === 0) return null;
    const priced = p.rateCard.filter((r: any) => r?.price != null);
    if (priced.length === 0) return null;
    priced.sort((a: any, b: any) => a.price - b.price);
    return priced[0];
  };

  const isAvailableSoon = (p: any) => {
    if (!p?.bookingDates) return true;
    try {
      return Object.keys(p.bookingDates).length === 0;
    } catch {
      return true;
    }
  };

  /**
   * GATES access to chat/booking behind sign-in.
   */
  const requireAuth = useCallback((action: string, pro: any, cb?: () => void) => {
    if (!token) {
      Alert.alert(
        "Sign up required",
        `You need to sign up or log in to ${action} ${pro?.name || "this pro"}`,
        [
          { text: "Cancel", style: "cancel" },
          { text: "Sign Up", onPress: () => navigation.navigate("Signup") },
        ]
      );
      return false;
    }
    if (cb) cb();
    return true;
  }, [token, navigation]);

  const sendAiMessage = async (message: string) => {
    if (!message || !message.trim()) return;
    const trimmed = message.trim();
    const newConv = [...aiConversation, { role: "user", text: trimmed }];
    setAiConversation(newConv);
    setAiRunning(true);
    setAiInput("");
    try {
      const resp = await axios.post(`${API_BASE}/api/openai/plan`, { query: trimmed, budget: "" });
      const suggestions = resp.data?.suggestions || [];
      const replyText = (resp.data?.explanation || (Array.isArray(suggestions) ? suggestions.join(", ") : String(suggestions))) || "I couldn't generate a plan.";
      setAiConversation((c) => [...c, { role: "assistant", text: replyText }]);
      if (Array.isArray(suggestions) && suggestions.length) {
        const newCats = Array.from(new Set(suggestions.map((s: any) => String(s).trim()).filter(Boolean)));
        setCategories((prev) => ["All", ...Array.from(new Set([...newCats, ...prev.filter(c => c !== "All")]))]);
        setSelectedCategories(newCats.length ? newCats : ["All"]);
        setQueryText("");
      }
    } catch (err) {
      console.error("AI call failed:", err);
      setAiConversation((c) => [...c, { role: "assistant", text: "Sorry — couldn't reach the AI. Try again later." }]);
    } finally {
      setAiRunning(false);
    }
  };

  const startAiConversation = () => {
    setAiConversation([{ role: "assistant", text: "Hi! What do you have in mind? I'm Vybz AI, ready to help you plan the perfect event. Tell me the vibe, date, and budget." }]);
    setAiModalVisible(true);
  };

  // QUICK TOGGLE: select/deselect category chips (fixed to add/remove correctly)
  const quickToggleCategory = useCallback((cat: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelectedCategories((prev) => {
      if (cat === "All") return ["All"];
      // if All currently selected, start with empty array
      const baseline = prev.includes("All") ? [] : [...prev];
      if (baseline.includes(cat)) {
        const next = baseline.filter((c) => c !== cat);
        return next.length > 0 ? next : ["All"];
      } else {
        return [...baseline, cat];
      }
    });
    setQueryText("");
  }, []);

  // Filter modal draft toggler (unchanged logic)
  const toggleFilter = useCallback((cat: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFilterDraft((prev) => {
      if (cat === "All") return ["All"];
      const newDraft = prev.filter(c => c !== "All");
      if (newDraft.includes(cat)) {
        const next = newDraft.filter((c) => c !== cat);
        return next.length > 0 ? next : ["All"];
      } else {
        return [...newDraft, cat];
      }
    });
  }, []);

  const applyFilters = useCallback(() => {
    setSelectedCategories(filterDraft);
    setFilterModalVisible(false);
    setQueryText("");
  }, [filterDraft]);

  const openFilterModal = () => {
    setFilterDraft(selectedCategories);
    setFilterModalVisible(true);
  };

  // Sorting Logic: Boosted/Verified first
  const filtered = useMemo(() => {
    const qLower = queryText.trim().toLowerCase();
    const activeCategories = selectedCategories.includes("All") ? categories.slice(1) : selectedCategories;

    if (loading) return [];

    const results = pros.filter((p) => {
      const proServices = (p.services || []).map((s: string) => s.toLowerCase());
      const matchesCategory = selectedCategories.includes("All") ||
        activeCategories.some(cat => proServices.includes(cat.toLowerCase()));
      const matchesQuery =
        !qLower ||
        (p.name || "").toLowerCase().includes(qLower) ||
        (p.bio || "").toLowerCase().includes(qLower) ||
        (proServices.join(" ").toLowerCase().includes(qLower));

      return matchesCategory && matchesQuery;
    });

    results.sort((a, b) => {
      const aIsTop = (a.isBoosted || a.isVerified) ? 1 : 0;
      const bIsTop = (b.isBoosted || b.isVerified) ? 1 : 0;
      if (aIsTop !== bIsTop) {
        return bIsTop - aIsTop;
      }

      const aVerified = a.isVerified ? 1 : 0;
      const bVerified = b.isVerified ? 1 : 0;
      if (aVerified !== bVerified) {
        return bVerified - aVerified;
      }

      const aBoosted = a.isBoosted ? 1 : 0;
      const bBoosted = b.isBoosted ? 1 : 0;
      if (aBoosted !== bBoosted) {
        return bBoosted - aBoosted;
      }

      return (a.name || "").localeCompare(b.name || "");
    });

    return results;
  }, [pros, selectedCategories, queryText, categories, loading]);

  const sponsoredItems = useMemo(() => {
    const boosted = pros
      .filter((p) => p.isBoosted || p.isVerified)
      .sort((a, b) => {
        if (a.isVerified && !b.isVerified) return -1;
        if (!a.isVerified && b.isVerified) return 1;
        if (a.isBoosted && !b.isBoosted) return -1;
        if (!a.isBoosted && b.isBoosted) return 1;
        return 0;
      });

    return boosted.length ? boosted.map((b) => ({ ...b, type: "pro" })) : FALLBACK_ADS;
  }, [pros]);

  // --- RENDER FUNCTIONS ---
  const renderSponsored = ({ item }: { item: any }) => {
    if (item.type === "pro") {
      const priceInfo = getProPrimaryPrice(item);
      const rating = getAvgRating(item);
      const isAvailable = isAvailableSoon(item);

      return (
        <TouchableOpacity
          onPress={() => navigation.navigate("ProProfile", { proId: item.id })}
          style={styles.adCard}
          activeOpacity={0.9}
        >
          <ProCard
            name={item.name}
            profilePic={item.avatarUri || item.profilePictureUrl || item.avatar || "https://placehold.co/250"}
            bio={item.bio || (item.tagline || "Experienced professional")}
            services={item.services}
            rating={rating}
            rate={priceInfo?.price}
            location={item.location}
            isAvailable={isAvailable}
            isVerified={item.isVerified}
            isBoosted={item.isBoosted}
            onPress={() => navigation.navigate("ProProfile", { proId: item.id })}
            onChat={() =>
              requireAuth("chat with", item, () =>
                navigation.navigate("Messaging", { recipientId: item.id })
              )
            }
            onBook={() =>
              requireAuth("book", item, () =>
                navigation.navigate("CreateBooking", { proId: item.id })
              )
            }
          />
        </TouchableOpacity>
      );
    }

    return (
      <View style={[styles.adCard, { backgroundColor: '#1A0A3A', justifyContent: 'center' }]}>
        <Image source={{ uri: item.image }} style={styles.adImage} />
        <LinearGradient colors={['transparent', 'rgba(0,0,0,0.8)']} style={styles.adOverlay}>
          <Text style={styles.adTitle}>{item.title}</Text>
          <Text style={styles.adSubtitle}>{item.subtitle}</Text>
        </LinearGradient>
      </View>
    );
  };

  const renderPro = ({ item }: { item: any }) => {
    const priceInfo = getProPrimaryPrice(item);
    const rating = getAvgRating(item);
    const isAvailable = isAvailableSoon(item);

    return (
      <TouchableOpacity
        style={{ marginBottom: 16, marginHorizontal: 16 }}
        onPress={() => navigation.navigate("ProProfile", { proId: item.id })}
        activeOpacity={0.8}
      >
        <ProCard
          name={item.name}
          profilePic={item.avatarUri || item.profilePictureUrl || item.avatar || "https://placehold.co/250"}
          bio={item.bio || (item.tagline || "Experienced professional")}
          services={item.services || []}
          rating={rating}
          rate={priceInfo?.price}
          location={item.location || "Lagos, Nigeria"}
          isAvailable={isAvailable}
          isVerified={item.isVerified}
          isBoosted={item.isBoosted}
          onChat={() =>
            requireAuth("chat with", item, () =>
              navigation.navigate("Messaging", { recipientId: item.id })
            )
          }
          onBook={() =>
            requireAuth("book", item, () =>
              navigation.navigate("CreateBooking", { proId: item.id })
            )
          }
          onPress={() => navigation.navigate("ProProfile", { proId: item.id })}
        />
      </TouchableOpacity>
    );
  };

  const ListHeaderComponent = () => (
    <>
      <Text style={styles.screenTitle}>Find the Best Pros</Text>

      <TouchableOpacity style={styles.aiCard} activeOpacity={0.9} onPress={startAiConversation}>
        <View style={{ flex: 1 }}>
          <Text style={styles.aiTitle}>Vybz AI </Text>
          <Text style={styles.aiSubtitle}>Save time! Simply tell me what you have in mind- church prog, birthday, or wedding. 
            I'll generate a plan for you, based on my expertise. Start here....</Text>
        </View>
        <View>
          <Ionicons name="sparkles-outline" size={32} color="#12003D" />
        </View>
      </TouchableOpacity>

      <View style={{ marginVertical: 12 }}>
        <FlatList
          data={sponsoredItems}
          horizontal
          showsHorizontalScrollIndicator={false}
          keyExtractor={(i) => i.id}
          renderItem={renderSponsored}
          pagingEnabled={false}
          snapToInterval={width * 0.9 + 16}
          decelerationRate="fast"
          contentContainerStyle={{ paddingHorizontal: 8 }}
        />
      </View>
      <Text style={styles.listSectionTitle}>Featured Professionals</Text>
    </>
  );

  // --- MAIN RENDER ---
  return (
    <SafeAreaView style={styles.container}>
      {/* 1. STATIC SEARCH HEADER (Fixed) */}
      <LinearGradient colors={["#12003D", "#6A0DFF"]} style={styles.staticHeader}>
        <View style={styles.topRow}>
          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color="#fff" style={{ marginLeft: 6 }} />
            <TextInput
              placeholder="Search by name, service, or bio..."
              placeholderTextColor="#ddd"
              style={styles.searchInput}
              value={queryText}
              onChangeText={setQueryText}
              accessibilityLabel="search-pros"
            />
          </View>

          <TouchableOpacity
            style={styles.filterBtn}
            onPress={openFilterModal}
            accessibilityLabel="open-filters"
          >
            <Ionicons name="funnel" size={20} color="#0A0A0A" />
            {selectedCategories.length > 0 && selectedCategories[0] !== "All" && (
              <View style={styles.filterBadge}>
                <Text style={styles.filterBadgeText}>{selectedCategories.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Selected Filters Chips (Now Fixed) */}
        <View style={styles.filterRow}>
          <FlatList
            data={selectedCategories}
            horizontal
            showsHorizontalScrollIndicator={false}
            keyExtractor={(c) => c}
            contentContainerStyle={{ paddingHorizontal: 0 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.filterToken, styles.filterActive]}
                onPress={() => quickToggleCategory(item)}
              >
                <Text style={[styles.filterText, styles.filterTextActive]}>{item}</Text>
              </TouchableOpacity>
            )}
            ListEmptyComponent={() => (
              <Text style={{ color: "#aaa" }}>All Pros</Text>
            )}
          />
        </View>
      </LinearGradient>

      {/* 2. MAIN SCROLLABLE LIST */}
      {loading ? (
        <ActivityIndicator style={{ marginTop: 60 }} color="#00E0FF" size="large" />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(p) => p.id}
          renderItem={renderPro}
          ListHeaderComponent={ListHeaderComponent}
          contentContainerStyle={{ paddingBottom: 16 }}
          ListEmptyComponent={() => (
            <View style={{ padding: 18 }}>
              <Text style={{ color: "#aaa", textAlign: "center", marginTop: 40, fontSize: 16 }}>
                No pros found for your criteria. Try adjusting the search or filters.
              </Text>
            </View>
          )}
        />
      )}

      {/* --- Filter Modal --- */}
      <Modal visible={filterModalVisible} animationType="slide" transparent>
        <View style={modalStyles.backdrop}>
          <View style={modalStyles.container}>
            <Text style={modalStyles.title}>Select Services & Categories</Text>
            <FlatList
              data={categories}
              keyExtractor={(c) => c}
              numColumns={2}
              style={{ flexGrow: 0 }}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[modalStyles.token, filterDraft.includes(item) && modalStyles.tokenActive]}
                  onPress={() => toggleFilter(item)}
                >
                  <Text style={[modalStyles.tokenText, filterDraft.includes(item) && modalStyles.tokenTextActive]}>{item}</Text>
                </TouchableOpacity>
              )}
            />
            <View style={modalStyles.modalActions}>
              <TouchableOpacity style={modalStyles.closeBtn} onPress={() => setFilterModalVisible(false)}>
                <Text style={{ color: "#ff0606ff", fontWeight: "700" }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[modalStyles.applyBtn, filterDraft.length === 0 && { opacity: 0.5 }]}
                onPress={applyFilters}
                disabled={filterDraft.length === 0}
              >
                <Text style={{ color: "#eeebf5ff", fontWeight: "700" }}>Apply Filters ({filterDraft.length})</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* AI Modal */}
      <Modal visible={aiModalVisible} animationType="slide" onRequestClose={() => setAiModalVisible(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: "#0F0220" }}>
          <KeyboardAvoidingView
            behavior={Platform.OS === "ios" ? "padding" : "height"}
            style={{ flex: 1 }}
          >
            <View style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: "#1A0A3A", flexDirection: "row", justifyContent: 'space-between', alignItems: 'center' }}>
              <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700" }}>Vybz AI</Text>
              <TouchableOpacity onPress={() => setAiModalVisible(false)}>
                <Ionicons name="close-circle-outline" size={24} color="#00E0FF" />
              </TouchableOpacity>
            </View>

            <FlatList
              data={aiConversation}
              keyExtractor={(_, i) => String(i)}
              contentContainerStyle={{ padding: 16 }}
              renderItem={({ item }) => (
                <View style={[item.role === "assistant" ? aiStyles.assistant : aiStyles.user]}>
                  <Text style={{ color: item.role === "assistant" ? "#000" : "#fff" }}>{item.text}</Text>
                </View>
              )}
            />

            <View style={{ padding: 12, borderTopWidth: 1, borderTopColor: "#1A0A3A", flexDirection: "row", alignItems: "center" }}>
              <TextInput
                placeholder="Describe your event..."
                placeholderTextColor="#888"
                style={{ flex: 1, backgroundColor: "#1A0A3A", color: "#fff", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 12 }}
                value={aiInput}
                onChangeText={setAiInput}
                onSubmitEditing={() => {
                  if (aiInput.trim() && !aiRunning) sendAiMessage(aiInput);
                }}
                editable={!aiRunning}
              />
              {aiRunning ? (
                <ActivityIndicator size="small" color="#00E0FF" style={{ marginLeft: 12 }} />
              ) : (
                <TouchableOpacity style={{ marginLeft: 12 }} onPress={() => { if (aiInput.trim()) sendAiMessage(aiInput); else Alert.alert("Tip", "Type your query and press 'Send' or use the keyboard 'Enter'."); }}>
                  <Ionicons name="send" size={24} color="#00E0FF" />
                </TouchableOpacity>
              )}
            </View>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
};

// --- STYLES ---
const aiStyles = StyleSheet.create({
  assistant: { alignSelf: "flex-start", backgroundColor: "#fff", padding: 12, borderRadius: 16, borderTopLeftRadius: 4, marginVertical: 6, maxWidth: "85%" },
  user: { alignSelf: "flex-end", backgroundColor: "#6A0DFF", padding: 12, borderRadius: 16, borderBottomRightRadius: 4, marginVertical: 6, maxWidth: "85%" },
});

const modalStyles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.7)", justifyContent: "flex-end" },
  container: { backgroundColor: "#0B0420", padding: 18, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "80%" },
  title: { color: "#fff", fontWeight: "800", fontSize: 18, marginBottom: 16 },
  token: { padding: 10, margin: 8, borderRadius: 12, backgroundColor: "#1A0A3A", flex: 1, minWidth: '45%' },
  tokenActive: { backgroundColor: "#00E0FF" },
  tokenText: { color: "#ccc", textAlign: "center", fontWeight: '500' },
  tokenTextActive: { color: "#0B0420", fontWeight: "700" },
  modalActions: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  closeBtn: { flex: 1, backgroundColor: "#1A0A3A", padding: 14, borderRadius: 12, alignItems: "center", marginRight: 8 },
  applyBtn: { flex: 1, backgroundColor: "#6A0DFF", padding: 14, borderRadius: 12, alignItems: "center", marginLeft: 8 },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#0F0220" },

  staticHeader: {
    paddingHorizontal: 16,
    paddingBottom: 0,
    paddingTop: Platform.OS === "android" ? 30 : 2,
    borderBottomWidth: 1,
    borderBottomColor: '#1A0A3A',
  },

  screenTitle: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 24,
    marginLeft: 16,
    marginTop: 16,
    marginBottom: 12,
  },

  topRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 0 },
  searchRow: { flex: 1, flexDirection: "row", backgroundColor: "#00000040", borderRadius: 16, alignItems: "center", marginRight: 12, paddingVertical: Platform.OS === 'ios' ? 4 : 0 },
  searchInput: { flex: 1, color: "#fff", paddingHorizontal: 10, paddingVertical: 10, fontSize: 16 },
  filterBtn: {
    backgroundColor: "#00E0FF",
    padding: 12,
    borderRadius: 16,
    position: 'relative',
  },
  filterBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#FF3B30',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    minWidth: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBadgeText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
  },
  aiCard: {
    backgroundColor: "#FFF",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: '#eee',
    marginBottom: 16,
    marginHorizontal: 16,
  },
  aiTitle: { color: "#12003D", fontWeight: "800", fontSize: 18 },
  aiSubtitle: { color: "#333", marginTop: 4, fontSize: 14, maxWidth: "90%" },
  filterRow: {
    paddingTop: 10,
    paddingBottom: 16,
    backgroundColor: "transparent",
  },
  filterToken: { backgroundColor: "#6A0DFF", marginRight: 8, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1, borderColor: '#6A0DFF' },
  filterActive: { backgroundColor: "#00E0FF" },
  filterText: { color: "#ccc" },
  filterTextActive: { color: "#6a05b7ff", fontWeight: "700" },
  listSectionTitle: { color: "#fff", fontSize: 18, fontWeight: '700', marginLeft: 16, marginTop: 4, marginBottom: 10 },

  adCard: {
    width: width * 0.9,
    marginHorizontal: 8,
    borderRadius: 16,
    overflow: "hidden",
    backgroundColor: "#222",
  },
  adImage: { width: "100%", height: 180, borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  adOverlay: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 12,
  },
  adTitle: { color: "#fff", fontSize: 16, fontWeight: "700" },
  adSubtitle: { color: "#ccc", fontSize: 13, marginTop: 4 },
});

export default FindProScreen;
