// src/screens/Profile/CustomerProfileScreen.tsx
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image,
  Modal,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Dimensions,
  Animated,
  Alert,
  ActivityIndicator,
} from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";

const { width } = Dimensions.get("window");

const DEFAULT_AVATAR = "https://via.placeholder.com/400x400.png?text=Avatar&bg=6A0DFF&fg=fff";

type ProfileShape = {
  id?: string;
  uid?: string;
  name?: string;
  email?: string;
  location?: string;
  bio?: string;
  profilePicture?: string | null;
  avatarUri?: string | null;
  bannerUri?: string | null;
  role?: string;
  createdAt?: string | Date;
  // if the user account has pro-capabilities (e.g. upgraded pro account)
  isPro?: boolean;
};

export default function CustomerProfileScreen() {
  const { token, user: authUser, setUser, logout } = useAuth() as any;

  const [profile, setProfile] = useState<ProfileShape | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // editable fields
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUri, setAvatarUri] = useState("");

  // visual animations
  const neonPulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(neonPulse, { toValue: 1.2, duration: 1500, useNativeDriver: true }),
        Animated.timing(neonPulse, { toValue: 1, duration: 1500, useNativeDriver: true }),
      ])
    ).start();
  }, [neonPulse]);

  useEffect(() => {
    let mounted = true;
    const fetchProfile = async () => {
      setLoading(true);
      try {
        // If we don't have a backend token, fall back to auth context user object
        if (!token) {
          if (authUser) {
            setProfile(authUser);
            setName(authUser.name || "");
            setLocation(authUser.location || "");
            setBio(authUser.bio || "");
            setAvatarUri(authUser.profilePicture || authUser.avatarUri || "");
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
      } catch (err: any) {
        console.error("Error fetching customer profile:", err?.response?.data || err.message || err);
        // fallback to auth context user
        if (authUser) {
          setProfile(authUser);
          setName(authUser.name || "");
          setLocation(authUser.location || "");
          setBio(authUser.bio || "");
          setAvatarUri(authUser.profilePicture || authUser.avatarUri || "");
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

  const openEdit = () => {
    setName(profile?.name || authUser?.name || "");
    setLocation(profile?.location || authUser?.location || "");
    setBio(profile?.bio || authUser?.bio || "");
    setAvatarUri(profile?.profilePicture || profile?.avatarUri || authUser?.profilePicture || "");
    setModalVisible(true);
  };

  const handleSave = async () => {
    if (!token) {
      Alert.alert("Not authenticated", "Sign in to update your profile.");
      return;
    }
    if (!name.trim()) {
      Alert.alert("Validation", "Please enter your name.");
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
      };

      const res = await axios.put(`${host}/api/profiles/me`, payload, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        timeout: 10000,
      });

      // update local + central state
      setProfile(res.data);
      if (setUser) await setUser(res.data);
      setModalVisible(false);
      Alert.alert("Saved", "Profile updated successfully.");
    } catch (err: any) {
      console.error("Error saving profile:", err?.response?.data || err.message || err);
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
        <Text style={{ color: "#fff", marginTop: 12 }}>Loading profile...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: "#0E0120" }]}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <BlurView intensity={30} tint="dark" style={styles.profileCard}>
          <Animated.View style={[styles.avatarGlow, { transform: [{ scale: neonPulse }] }] as any}>
            <Image source={{ uri: profile?.profilePicture || profile?.avatarUri || DEFAULT_AVATAR }} style={styles.avatar} />
          </Animated.View>

          <Text style={styles.name}>{profile?.name || "No name set"}</Text>
          <Text style={styles.location}>{profile?.location || "Location not set"}</Text>

          <TouchableOpacity style={styles.editButton} onPress={openEdit}>
            <Ionicons name="create-outline" size={18} color="#fff" />
            <Text style={styles.editButtonText}>Edit Info</Text>
          </TouchableOpacity>

          <View style={styles.infoBox}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{profile?.email || authUser?.email || "Not set"}</Text>

            <Text style={styles.infoLabel}>Joined</Text>
            <Text style={styles.infoValue}>{displayJoinedDate(profile?.createdAt || authUser?.createdAt)}</Text>

            <Text style={[styles.infoLabel, { marginTop: 8 }]}>Bio</Text>
            <Text style={styles.infoValue}>{profile?.bio || "No bio yet."}</Text>
          </View>

          <TouchableOpacity
            style={styles.logoutButton}
            onPress={() =>
              Alert.alert("Log out", "Are you sure you want to log out?", [
                { text: "Cancel", style: "cancel" },
                {
                  text: "Log out",
                  style: "destructive",
                  onPress: async () => {
                    try {
                      await logout?.();
                    } catch (err) {
                      console.warn("Logout error:", err);
                    }
                  },
                },
              ])
            }
          >
            <Ionicons name="log-out-outline" size={18} color="#FF5A5F" />
            <Text style={styles.logoutButtonText}>Log Out</Text>
          </TouchableOpacity>
        </BlurView>
      </ScrollView>

      {/* Edit Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={() => setModalVisible(false)}>
        <BlurView intensity={80} tint="dark" style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Edit Profile</Text>

            <TextInput placeholder="Full name" style={styles.input} placeholderTextColor="rgba(255,255,255,0.5)" value={name} onChangeText={setName} />
            <TextInput placeholder="Location" style={styles.input} placeholderTextColor="rgba(255,255,255,0.5)" value={location} onChangeText={setLocation} />
            <TextInput
              placeholder="Bio"
              style={[styles.input, { height: 90 }]}
              placeholderTextColor="rgba(255,255,255,0.5)"
              value={bio}
              onChangeText={setBio}
              multiline
            />
            <TextInput
              placeholder="Avatar URL (optional)"
              style={styles.input}
              placeholderTextColor="rgba(255,255,255,0.5)"
              value={avatarUri}
              onChangeText={setAvatarUri}
              autoCapitalize="none"
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity style={[styles.saveButton, isSaving && { opacity: 0.7 }]} onPress={handleSave} disabled={isSaving}>
                {isSaving ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>Save</Text>}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => {
                  setName(profile?.name || authUser?.name || "");
                  setLocation(profile?.location || authUser?.location || "");
                  setBio(profile?.bio || authUser?.bio || "");
                  setAvatarUri(profile?.profilePicture || profile?.avatarUri || "");
                  setModalVisible(false);
                }}
                disabled={isSaving}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </BlurView>
      </Modal>
    </View>
  );
}

/** ------------- styles ------------- */
const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { alignItems: "center", paddingTop: 60, paddingBottom: 120 },
  profileCard: {
    width: width * 0.92,
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    backgroundColor: "rgba(255,255,255,0.03)",
    alignItems: "center",
  },
  avatarGlow: {
    width: width * 0.28,
    height: width * 0.28,
    borderRadius: (width * 0.28) / 2,
    borderWidth: 3,
    borderColor: "#6A0DFF",
    marginBottom: 16,
    shadowColor: "#6A0DFF",
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 18,
    elevation: 8,
    overflow: "hidden",
  },
  avatar: { width: "100%", height: "100%", borderRadius: 100 },
  name: { fontSize: 24, fontWeight: "800", color: "#fff", textAlign: "center" },
  location: { fontSize: 14, color: "rgba(255,255,255,0.8)", marginBottom: 10 },
  editButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#6A0DFF",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginBottom: 18,
  },
  editButtonText: { color: "#fff", marginLeft: 8, fontWeight: "700" },
  infoBox: { width: "100%", borderTopWidth: 1, borderColor: "rgba(255,255,255,0.06)", paddingTop: 16 },
  infoLabel: { color: "rgba(255,255,255,0.6)", fontSize: 12, marginBottom: 6 },
  infoValue: { color: "#fff", fontSize: 15, fontWeight: "600", marginBottom: 12 },
  logoutButton: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "transparent",
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255,90,95,0.12)",
  },
  logoutButtonText: { color: "#FF5A5F", marginLeft: 8, fontWeight: "700" },

  modalBackdrop: { flex: 1, justifyContent: "flex-end" },
  modalContent: {
    backgroundColor: "rgba(12,12,20,0.96)",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.04)",
  },
  modalTitle: { fontSize: 18, fontWeight: "800", color: "#fff", marginBottom: 12, textAlign: "center" },
  input: {
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: 12,
    color: "#fff",
    padding: 12,
    marginBottom: 12,
  },
  modalButtons: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  saveButton: {
    backgroundColor: "#6A0DFF",
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    minWidth: 120,
    alignItems: "center",
  },
  saveButtonText: { color: "#fff", fontWeight: "800" },
  cancelButton: {
    borderColor: "#999",
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 24,
    minWidth: 120,
    alignItems: "center",
  },
  cancelButtonText: { color: "#aaa", fontWeight: "700" },
});
