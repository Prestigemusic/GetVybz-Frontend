// src/screens/Profile/ProProfileScreen.tsx
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  Dimensions,
  Alert,
  ActivityIndicator,
  Animated,
} from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "../../context/AuthContext";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../../firebaseConfig";

const { width } = Dimensions.get("window");
const DEFAULT_AVATAR = "https://via.placeholder.com/400x400.png?text=Pro&bg=7B1FF0&fg=fff";

type ProProfile = {
  uid?: string;
  id?: string;
  name?: string;
  email?: string;
  location?: string;
  bio?: string;
  profilePicture?: string | null;
  avatarUri?: string | null;
  bannerUri?: string | null;
  rateCard?: Array<{ id?: string; label: string; price: number }>;
  services?: Array<{ id?: string; name: string; price?: number }>;
  isPro?: boolean;
  role?: string;
  createdAt?: string | Date;
};

export default function ProProfileScreen() {
  const { token, user: authUser, setUser, logout, role, switchRole } = useAuth() as any;

  const [profile, setProfile] = useState<ProProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Editable fields
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUri, setAvatarUri] = useState("");
  const [bannerUri, setBannerUri] = useState("");
  const [rateCard, setRateCard] = useState<Array<{ id?: string; label: string; price: number }>>([]);
  const [services, setServices] = useState<Array<{ id?: string; name: string; price?: number }>>([]);

  // visual
  const neonPulse = useRef(new Animated.Value(1)).current;
  const switchAnim = useRef(new Animated.Value(role === "pro" ? 0 : 1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(neonPulse, { toValue: 1.1, duration: 1400, useNativeDriver: true }),
        Animated.timing(neonPulse, { toValue: 1, duration: 1400, useNativeDriver: true }),
      ])
    ).start();
  }, [neonPulse]);

  useEffect(() => {
    let mounted = true;

    const fetchProfile = async () => {
      setLoading(true);
      try {
        // if there's no backend token, fallback to context user
        if (!token) {
          if (authUser) {
            setProfile(authUser);
            setName(authUser.name || "");
            setLocation(authUser.location || "");
            setBio(authUser.bio || "");
            setAvatarUri(authUser.profilePicture || authUser.avatarUri || "");
            setBannerUri(authUser.bannerUri || "");
            setRateCard(authUser.rateCard || []);
            setServices(authUser.services || []);
          } else {
            setProfile(null);
          }
          return;
        }

        const host = (global as any).__PREFERRED_HOST__ || "https://getvybz-backend-9imn.onrender.com";
        const res = await axios.get(`${host}/api/profiles/me`, {
          headers: { Authorization: `Bearer ${token}` },
          timeout: 10000,
        });

        if (!mounted) return;
        setProfile(res.data);
        setName(res.data.name || "");
        setLocation(res.data.location || "");
        setBio(res.data.bio || "");
        setAvatarUri(res.data.profilePicture || res.data.avatarUri || "");
        setBannerUri(res.data.bannerUri || "");
        setRateCard(res.data.rateCard || []);
        setServices(res.data.services || []);
      } catch (err: any) {
        console.error("Error fetching pro profile:", err?.response?.data || err.message || err);
        if (authUser) {
          setProfile(authUser);
          setName(authUser.name || "");
          setLocation(authUser.location || "");
          setBio(authUser.bio || "");
          setAvatarUri(authUser.profilePicture || authUser.avatarUri || "");
          setBannerUri(authUser.bannerUri || "");
          setRateCard(authUser.rateCard || []);
          setServices(authUser.services || []);
        } else {
          setProfile(null);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchProfile();
    return () => {
      mounted = false;
    };
  }, [token, authUser]);

  // keep switch anim synced with role
  useEffect(() => {
    Animated.timing(switchAnim, {
      toValue: role === "pro" ? 0 : 1,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [role]);

  const startEdit = () => setEditing(true);
  const cancelEdit = () => {
    setName(profile?.name || "");
    setLocation(profile?.location || "");
    setBio(profile?.bio || "");
    setAvatarUri(profile?.profilePicture || profile?.avatarUri || "");
    setBannerUri(profile?.bannerUri || "");
    setRateCard(profile?.rateCard || []);
    setServices(profile?.services || []);
    setEditing(false);
  };

  const saveProfile = async () => {
    if (!token) {
      Alert.alert("Not authenticated", "Sign in to update your profile.");
      return;
    }
    if (!name.trim()) {
      Alert.alert("Validation", "Please provide a name.");
      return;
    }

    setIsSaving(true);
    try {
      const host = (global as any).__PREFERRED_HOST__ || "https://getvybz-backend-9imn.onrender.com";
      const payload = {
        name: name.trim(),
        location: location?.trim() || "",
        bio: bio || "",
        profilePicture: avatarUri || "",
        bannerUri: bannerUri || "",
        rateCard,
        services,
      };

      const res = await axios.put(`${host}/api/profiles/me`, payload, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        timeout: 10000,
      });

      setProfile(res.data);
      if (setUser) await setUser(res.data);

      // Also sync to Firestore 'users' doc (merge)
      try {
        const uid = res.data.uid || res.data.id || authUser?.uid;
        if (uid) {
          const userRef = doc(db, "users", uid);
          await setDoc(userRef, { profilePicture: res.data.profilePicture, bannerUri: res.data.bannerUri, isPro: true }, { merge: true });
        }
      } catch (err) {
        console.warn("Failed to sync image fields to Firestore:", err);
      }

      setEditing(false);
      Alert.alert("Saved", "Pro profile updated successfully.");
    } catch (err: any) {
      console.error("Error saving pro profile:", err?.response?.data || err.message || err);
      const status = err?.response?.status;
      if (status === 401) {
        Alert.alert("Session expired", "Please sign in again.", [{ text: "OK", onPress: () => logout?.() }]);
        return;
      }
      Alert.alert("Save failed", err?.response?.data?.error || "Could not update profile");
    } finally {
      setIsSaving(false);
    }
  };

  // Cloudinary upload flow via backend
  const pickAndUploadImage = async (type: "avatar" | "banner") => {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== "granted") {
        Alert.alert("Permission required", "Please allow access to your photo library.");
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: type === "avatar" ? [1, 1] : [16, 9],
        quality: 0.8,
      });

      if (result.canceled) return;

      const asset = result.assets?.[0];
      if (!asset?.uri) return;

      const formData = new FormData();
      // @ts-ignore - RN FormData file type
      formData.append("image", {
        uri: asset.uri,
        type: "image/jpeg",
        name: `${type}.jpg`,
      });

      const host = (global as any).__PREFERRED_HOST__ || "https://getvybz-backend-9imn.onrender.com";
      const uploadRes = await axios.post(`${host}/api/upload/profile-picture`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: token ? `Bearer ${token}` : undefined,
        },
        timeout: 30000,
      });

      const uploadedUrl = uploadRes?.data?.url || uploadRes?.data?.secure_url;
      if (!uploadedUrl) throw new Error("Upload did not return url");

      // persist to backend profile
      const payload = type === "avatar" ? { profilePicture: uploadedUrl } : { bannerUri: uploadedUrl };
      const saveRes = await axios.put(`${host}/api/profiles/me`, payload, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        timeout: 15000,
      });

      // update local & context
      setProfile(saveRes.data);
      if (setUser) await setUser(saveRes.data);

      // persist to Firestore
      try {
        const uid = saveRes.data.uid || saveRes.data.id || authUser?.uid;
        if (uid) {
          const userRef = doc(db, "users", uid);
          await setDoc(userRef, { ...(type === "avatar" ? { profilePicture: uploadedUrl } : { bannerUri: uploadedUrl }) }, { merge: true });
        }
      } catch (err) {
        console.warn("Firestore sync failed:", err);
      }

      // update local fields
      if (type === "avatar") setAvatarUri(uploadedUrl);
      else setBannerUri(uploadedUrl);

      Alert.alert("Success", `${type === "avatar" ? "Profile picture" : "Banner"} updated`);
    } catch (err: any) {
      console.error("Upload error:", err?.response?.data || err.message || err);
      Alert.alert("Upload failed", err?.response?.data?.error || "Could not upload image");
    }
  };

  // Role toggle: allow pro accounts to switch back to customer mode
  const canSwitchToCustomer = true; // pro can switch to customer; pro account implies isPro
  const knobTranslateX = switchAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 46],
  });

  const handleToggleSwitch = async () => {
    // if not allowed, block
    if (!canSwitchToCustomer) {
      Alert.alert("Not allowed", "You cannot switch modes.");
      return;
    }
    const targetRole = role === "pro" ? "customer" : "pro";
    try {
      await switchRole(targetRole);
    } catch (err) {
      console.warn("Switch role failed:", err);
      Alert.alert("Switch failed", "Unable to switch mode. Try again.");
    }
  };

  const displayJoinedDate = (d?: string | Date) => {
    if (!d) return "N/A";
    try {
      const date = typeof d === "string" ? new Date(d) : (d as Date);
      return date.toLocaleDateString(undefined, { year: "numeric", month: "long" });
    } catch {
      return "N/A";
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center", backgroundColor: "#0E0120" }]}>
        <ActivityIndicator size="large" color="#6A0DFF" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} style={{ backgroundColor: "#0E0120" }}>
      <BlurView intensity={30} tint="dark" style={styles.profileCard}>
        {/* Banner (if present) */}
        {bannerUri ? (
          <Image source={{ uri: bannerUri }} style={styles.banner} />
        ) : (
          <View style={styles.bannerPlaceholder}>
            <Text style={{ color: "rgba(255,255,255,0.6)" }}>No banner yet</Text>
          </View>
        )}

        <Animated.View style={[styles.avatarGlow, { transform: [{ scale: neonPulse }] } as any]}>
          <Image source={{ uri: avatarUri || profile?.profilePicture || profile?.avatarUri || DEFAULT_AVATAR }} style={styles.avatar} />
        </Animated.View>

        <View style={styles.topRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{profile?.name || "No name set"}</Text>
            <Text style={styles.location}>{profile?.location || "Location not set"}</Text>
            <Text style={styles.email}>{profile?.email || authUser?.email || ""}</Text>
          </View>

          {/* pro/customer toggle */}
          <View style={{ alignItems: "flex-end" }}>
            <Text style={styles.switchLabel}>{role === "pro" ? "Pro Mode" : "Customer Mode"}</Text>
            <TouchableOpacity activeOpacity={0.9} onPress={handleToggleSwitch} style={styles.switchWrapper}>
              <Animated.View
                style={[
                  styles.switchBackground,
                  {
                    backgroundColor: role === "pro" ? "rgba(123,31,240,0.18)" : "rgba(255,255,255,0.06)",
                  },
                ]}
              />
              <Animated.View style={[styles.switchInner, { transform: [{ translateX: knobTranslateX }] }]}>
                <Ionicons name={role === "pro" ? "briefcase" : "person"} size={18} color="#fff" />
              </Animated.View>
            </TouchableOpacity>
          </View>
        </View>

        <View style={{ flexDirection: "row", marginTop: 12, justifyContent: "space-between" }}>
          <TouchableOpacity onPress={() => pickAndUploadImage("avatar")} style={styles.avatarButton}>
            <Ionicons name="camera-outline" size={16} color="#fff" />
            <Text style={styles.avatarButtonText}>Change Avatar</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => pickAndUploadImage("banner")} style={[styles.avatarButton, { marginLeft: 10 }]}>
            <Ionicons name="image-outline" size={16} color="#fff" />
            <Text style={styles.avatarButtonText}>Edit Banner</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={[styles.editButton, { marginTop: 14 }]} onPress={editing ? saveProfile : startEdit}>
          <Text style={styles.editButtonText}>{editing ? (isSaving ? "Saving..." : "Save") : "Edit Profile"}</Text>
        </TouchableOpacity>

        <View style={{ width: "100%", marginTop: 12 }}>
          <Text style={styles.sectionLabel}>About</Text>
          <TextInput value={bio} onChangeText={setBio} placeholder="Tell people about yourself" placeholderTextColor="rgba(255,255,255,0.5)" style={[styles.input, { height: 90 }]} multiline editable={editing} />
        </View>

        <View style={{ width: "100%", marginTop: 10 }}>
          <Text style={styles.sectionLabel}>Rate Card</Text>
          {rateCard.length === 0 && <Text style={{ color: "#AAA" }}>No rate card yet.</Text>}
          {rateCard.map((r, idx) => (
            <View key={idx} style={styles.rateRow}>
              <TextInput value={r.label} onChangeText={(v) => {
                setRateCard(prev => {
                  const copy = [...prev]; copy[idx] = { ...copy[idx], label: v }; return copy;
                });
              }} style={styles.smallInput} editable={editing} />
              <TextInput value={String(r.price ?? "")} onChangeText={(v) => {
                setRateCard(prev => {
                  const copy = [...prev]; copy[idx] = { ...copy[idx], price: Number(v || 0) }; return copy;
                });
              }} style={[styles.smallInput, { width: 110 }]} keyboardType="numeric" editable={editing} />
            </View>
          ))}
        </View>

        <View style={{ marginTop: 12, width: "100%" }}>
          <TouchableOpacity style={styles.logoutButton} onPress={() =>
            Alert.alert("Log out", "Are you sure you want to log out?", [
              { text: "Cancel", style: "cancel" },
              { text: "Log out", style: "destructive", onPress: async () => { try { await logout?.(); } catch (err) { console.warn("Logout error:", err); } } },
            ])
          }>
            <Ionicons name="log-out-outline" size={18} color="#FF5A5F" />
            <Text style={styles.logoutButtonText}>Log Out</Text>
          </TouchableOpacity>
        </View>
      </BlurView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { alignItems: "center", paddingTop: 24, paddingBottom: 120 },
  profileCard: {
    width: width * 0.96,
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  banner: { width: "100%", height: 120, borderRadius: 10, marginBottom: 12 },
  bannerPlaceholder: { width: "100%", height: 120, borderRadius: 10, marginBottom: 12, backgroundColor: "rgba(255,255,255,0.02)", justifyContent: "center", alignItems: "center" },
  topRow: { flexDirection: "row", alignItems: "center" },
  avatarGlow: {
    position: "absolute",
    top: 70,
    left: width * 0.96 / 2 - 42,
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 2,
    borderColor: "#7B1FF0",
    shadowColor: "#7B1FF0",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 6,
    overflow: "hidden",
  },
  avatar: { width: "100%", height: "100%", borderRadius: 42 },
  name: { color: "#fff", fontWeight: "800", fontSize: 18, marginTop: 52, textAlign: "center" },
  location: { color: "rgba(255,255,255,0.8)", fontSize: 13, textAlign: "center" },
  email: { color: "rgba(255,255,255,0.6)", fontSize: 12 },
  editButton: { marginTop: 12, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: "#6A0DFF", alignSelf: "center" },
  editButtonText: { color: "#fff", fontWeight: "700" },
  sectionLabel: { color: "rgba(255,255,255,0.8)", fontWeight: "700", marginBottom: 8 },
  input: { backgroundColor: "rgba(255,255,255,0.04)", color: "#fff", borderRadius: 8, padding: 10 },
  rateRow: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  smallInput: { flex: 1, backgroundColor: "rgba(255,255,255,0.04)", color: "#fff", borderRadius: 8, padding: 8, marginRight: 8 },
  avatarButton: { flexDirection: "row", alignItems: "center", backgroundColor: "#6A0DFF", paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  avatarButtonText: { color: "#fff", marginLeft: 8, fontWeight: "700" },
  logoutButton: { marginTop: 6, flexDirection: "row", alignItems: "center", backgroundColor: "transparent", paddingVertical: 10, paddingHorizontal: 14, borderRadius: 12, borderWidth: 1, borderColor: "rgba(255,90,95,0.12)" },
  logoutButtonText: { color: "#FF5A5F", marginLeft: 8, fontWeight: "700" },

  /* Switch styles */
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
    elevation: 6,
    shadowColor: "#7B1FF0",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  switchLabel: { color: "#E0D5FF", fontSize: 12, fontWeight: "700", marginBottom: 6, textAlign: "right" },
});
