// src/screens/ProfileScreen.tsx
import React, { useEffect, useState } from "react";
import { StyleSheet, View, Text, Image, ScrollView, TouchableOpacity, ActivityIndicator, Alert, RefreshControl } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation, useFocusEffect } from "@react-navigation/native";
import { useAuth } from "../context/AuthContext";
import { apiGet } from "../api/client";

const ProfileScreen = () => {
  const navigation = useNavigation();
  const { user, setUser, token, logout } = useAuth();
  const [isLoading, setIsLoading] = useState<boolean>(!user);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  // If we already have `user` from login, show it. Otherwise attempt to fetch /api/profiles/me
  useEffect(() => {
    const fetchIfNeeded = async () => {
      if (!user && token) {
        setIsLoading(true);
        try {
          const data = await apiGet("/api/profiles/me"); // backend must implement this
          if (data?.user) setUser(data.user);
        } catch (err) {
          console.warn("Profile fetch:", err);
        } finally {
          setIsLoading(false);
        }
      } else {
        setIsLoading(false);
      }
    };
    fetchIfNeeded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const data = await apiGet("/api/profiles/me");
      if (data?.user) setUser(data.user);
    } catch (err) {
      console.warn("Refresh profile error:", err);
      Alert.alert("Error", "Failed to refresh profile.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleEdit = () => navigation.navigate("EditProfile" as never);

  const handleLogout = async () => {
    await logout();
    navigation.navigate("Welcome" as never);
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#6A0DFF" />
        <Text style={styles.loadingText}>Loading profile...</Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.errorText}>No profile available. Please log in.</Text>
        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate("Login" as never)}>
          <Text style={styles.buttonText}>Go to Login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}>
        <Image source={{ uri: user.coverPhoto || "https://via.placeholder.com/1200x400" }} style={styles.coverPhoto} />
        <View style={styles.header}>
          <Image source={{ uri: user.profilePicture || "https://via.placeholder.com/400" }} style={styles.profilePicture} />
          <View style={styles.headerInfo}>
            <Text style={styles.name}>{user.name}</Text>
            <Text style={styles.username}>@{user.username ?? user.email.split("@")[0]}</Text>
          </View>
          <TouchableOpacity onPress={handleEdit} style={styles.editButton}><Text style={styles.editButtonText}>Edit</Text></TouchableOpacity>
        </View>

        <View style={styles.bioContainer}>
          <Text style={styles.bioTitle}>Bio</Text>
          <Text style={styles.bioText}>{user.bio || "No bio yet."}</Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.stat}><Text style={styles.statCount}>{user.followers ?? 0}</Text><Text style={styles.statLabel}>Followers</Text></View>
          <View style={styles.stat}><Text style={styles.statCount}>{user.following ?? 0}</Text><Text style={styles.statLabel}>Following</Text></View>
          <View style={styles.stat}><Text style={styles.statCount}>{(user.rating || 0).toFixed(1)}</Text><Text style={styles.statLabel}>Rating</Text></View>
        </View>

        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}><Text style={styles.logoutButtonText}>Log Out</Text></TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1E1E2F" },
  center: { justifyContent: "center", alignItems: "center" },
  scrollContent: { paddingBottom: 20 },
  coverPhoto: { width: "100%", height: 150, resizeMode: "cover" },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 20, marginTop: -50, marginBottom: 20 },
  profilePicture: { width: 100, height: 100, borderRadius: 50, borderWidth: 4, borderColor: "#1E1E2F", marginRight: 20 },
  headerInfo: { flex: 1 },
  name: { fontSize: 24, fontWeight: "bold", color: "#fff" },
  username: { fontSize: 16, color: "#ccc" },
  editButton: { backgroundColor: "#303045", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 },
  editButtonText: { color: "#fff", fontWeight: "bold" },
  bioContainer: { paddingHorizontal: 20, marginBottom: 20 },
  bioTitle: { fontSize: 18, fontWeight: "bold", color: "#fff", marginBottom: 5 },
  bioText: { fontSize: 16, color: "#ccc" },
  statsContainer: { flexDirection: "row", justifyContent: "space-around", marginHorizontal: 20, backgroundColor: "#303045", borderRadius: 10, paddingVertical: 15, marginBottom: 20 },
  stat: { alignItems: "center" },
  statCount: { fontSize: 20, fontWeight: "bold", color: "#6A0DFF" },
  statLabel: { fontSize: 14, color: "#ccc" },
  logoutButton: { alignSelf: "center", padding: 15, borderRadius: 10, borderWidth: 1, borderColor: "#ff4d4d" },
  logoutButtonText: { color: "#ff4d4d", fontWeight: "bold" },
  loadingText: { color: "#fff", marginTop: 10 },
  errorText: { color: "#ff4d4d", fontSize: 16, marginBottom: 20 },
  button: { backgroundColor: "#6A0DFF", borderRadius: 10, padding: 15, alignItems: "center" },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});

export default ProfileScreen;
