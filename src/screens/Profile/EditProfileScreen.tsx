// src/screens/Profile/EditProfileScreen.tsx
import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
  Image,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import axios from "axios";
import { useAuth } from "../../context/AuthContext";

const CLOUDINARY_UPLOAD_PRESET = "YOUR_UPLOAD_PRESET";
const CLOUDINARY_CLOUD_NAME = "YOUR_CLOUD_NAME";

export default function EditProfileScreen({ navigation }: any) {
  const { user: authUser, setUser, token } = useAuth() as any;

  const [name, setName] = useState(authUser?.name ?? "");
  const [bio, setBio] = useState(authUser?.bio ?? "");
  const [profilePicture, setProfilePicture] = useState(authUser?.profilePicture ?? null);
  const [coverPhoto, setCoverPhoto] = useState(authUser?.coverPhoto ?? null);
  const [loading, setLoading] = useState(false);

  /** --- Upload to Cloudinary --- */
  const uploadToCloudinary = async (uri: string) => {
    const data = new FormData();
    data.append("file", { uri, type: "image/jpeg", name: "upload.jpg" } as any);
    data.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

    const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/upload`, {
      method: "POST",
      body: data,
    });
    const result = await res.json();
    if (!result.secure_url) throw new Error("Upload failed");
    return result.secure_url;
  };

  /** --- Pick and upload image --- */
  const pickImage = async (type: "photo" | "banner") => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });

    if (!result.canceled) {
      try {
        setLoading(true);
        const fileUri = result.assets[0].uri;
        const uploadedUrl = await uploadToCloudinary(fileUri);

        if (type === "photo") setProfilePicture(uploadedUrl);
        else setCoverPhoto(uploadedUrl);

        Alert.alert("Uploaded", `${type === "photo" ? "Profile photo" : "Banner"} uploaded successfully`);
      } catch (err: any) {
        console.error("Upload error:", err);
        Alert.alert("Upload failed", err.message || "Could not upload image.");
      } finally {
        setLoading(false);
      }
    }
  };

  /** --- Save profile changes --- */
  const handleSave = async () => {
    if (!token) return Alert.alert("Not signed in", "Please log in to edit your profile.");

    setLoading(true);
    try {
      const host = (global as any).__PREFERRED_HOST__ || "https://getvybz-backend-9imn.onrender.com";

      const payload = {
        name: name.trim(),
        bio: bio.trim(),
        profilePicture,
        bannerUri: coverPhoto,
      };

      const res = await axios.put(`${host}/api/profiles/me`, payload, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });

      if (res?.data) {
        await setUser(res.data);
        Alert.alert("Saved", "Profile updated successfully!");
        navigation.goBack();
      }
    } catch (err: any) {
      console.error("Save failed:", err?.response?.data || err.message);
      Alert.alert("Error", err?.response?.data?.error || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardAvoidingView}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          {/* Banner */}
          <TouchableOpacity onPress={() => pickImage("banner")} style={styles.bannerContainer}>
            {coverPhoto ? (
              <Image source={{ uri: coverPhoto }} style={styles.banner} />
            ) : (
              <Text style={styles.uploadText}>Tap to upload banner</Text>
            )}
          </TouchableOpacity>

          {/* Profile Photo */}
          <TouchableOpacity onPress={() => pickImage("photo")} style={styles.photoContainer}>
            {profilePicture ? (
              <Image source={{ uri: profilePicture }} style={styles.photo} />
            ) : (
              <Text style={styles.uploadText}>Tap to upload profile photo</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.label}>Full name</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            style={styles.input}
            placeholder="Your name"
            placeholderTextColor="#aaa"
          />

          <Text style={[styles.label, { marginTop: 12 }]}>Bio</Text>
          <TextInput
            value={bio}
            onChangeText={setBio}
            style={[styles.input, { height: 100 }]}
            multiline
            placeholder="Tell us about yourself"
            placeholderTextColor="#aaa"
            textAlignVertical="top"
          />

          <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveText}>Save</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1A0033" },
  keyboardAvoidingView: { flex: 1 },
  scrollContent: { flexGrow: 1, padding: 20 },
  label: { color: "#fff", marginBottom: 6, fontWeight: "600" },
  input: { backgroundColor: "#2a0d5e", color: "#fff", padding: 12, borderRadius: 10 },
  saveBtn: {
    marginTop: 20,
    backgroundColor: "#6A0DFF",
    padding: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  saveText: { color: "#fff", fontWeight: "700" },
  bannerContainer: {
    backgroundColor: "#2a0d5e",
    height: 150,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  banner: { width: "100%", height: "100%", borderRadius: 12 },
  photoContainer: {
    alignSelf: "center",
    marginBottom: 20,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#2a0d5e",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  photo: { width: 120, height: 120, borderRadius: 60 },
  uploadText: { color: "#aaa", fontSize: 14, textAlign: "center" },
});
