import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Image,
  ActivityIndicator,
  ScrollView,
  Alert,
  Platform,
} from "react-native";

/**
 * GetVybz - UpdateProfileScreen (Reworked for bundler-safety)
 *
 * Changes made to fix Rollup / bundling errors in sandboxed environments:
 * - Removed top-level imports of native modules (expo-image-picker, firebase/*)
 *   which can cause bundlers (Rollup/jsDelivr) to fail in some environments.
 * - Lazy/dynamic import of expo-image-picker and firebase modules at runtime.
 * - Graceful fallbacks when native modules aren't available (useful for web previews).
 * - Kept full functionality for native/runtime where modules are present.
 *
 * Usage notes:
 * - Replace CLOUDINARY_CLOUD_NAME and CLOUDINARY_UPLOAD_PRESET with your values.
 * - Ensure Firebase is initialized before this screen runs (we dynamically import the auth/firestore
 *   functions but expect initialization elsewhere -- same as before).
 * - For production, prefer server-signed Cloudinary uploads; unsigned presets are shown for simplicity.
 */

const CLOUDINARY_CLOUD_NAME = "YOUR_CLOUD_NAME"; // replace
const CLOUDINARY_UPLOAD_PRESET = "YOUR_UPLOAD_PRESET"; // replace
const CLOUDINARY_API_URL = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;

type Props = {
  navigation?: any;
};

export default function UpdateProfileScreen({ navigation }: Props) {
  // Firebase references will be loaded dynamically
  const authRef = useRef<any>(null);
  const firestoreRef = useRef<any>(null);
  const ImagePickerRef = useRef<any>(null);

  const [initialized, setInitialized] = useState(false);
  const [user, setUser] = useState<any>(null);

  const [displayName, setDisplayName] = useState<string>("");
  const [phone, setPhone] = useState<string>("");
  const [bio, setBio] = useState<string>("");
  const [location, setLocation] = useState<string>("");
  const [skills, setSkills] = useState<string>("");
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [uploading, setUploading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  // Load modules lazily to avoid bundler/native module issues in preview environments
  useEffect(() => {
    let mounted = true;

    (async () => {
      try {
        // Dynamic import of expo-image-picker (may fail in web / bundler previews)
        try {
          const ImagePickerMod = await import("expo-image-picker");
          ImagePickerRef.current = ImagePickerMod;
        } catch (e) {
          console.warn("expo-image-picker not available in this environment:", e);
          ImagePickerRef.current = null;
        }

        // Dynamic import of firebase auth + firestore (modular)
        try {
          const authMod = await import("firebase/auth");
          const firestoreMod = await import("firebase/firestore");
          // We don't initialize Firebase here; we expect it was initialized elsewhere as before.
          // We only get the helpers (getAuth, getFirestore, updateProfile, doc, getDoc, setDoc)
          authRef.current = authMod;
          firestoreRef.current = firestoreMod;
        } catch (e) {
          console.warn("firebase modules not available as dynamic imports:", e);
          authRef.current = null;
          firestoreRef.current = null;
        }

        // If auth is available, fetch current user and populate fields
        if (authRef.current) {
          const { getAuth } = authRef.current;
          const auth = getAuth();
          const currentUser = auth.currentUser;
          if (!mounted) return;
          setUser(currentUser);

          setDisplayName(currentUser?.displayName || "");
          setPhotoUri(currentUser?.photoURL || null);

          // Load Firestore profile if possible
          if (firestoreRef.current && currentUser?.uid) {
            try {
              const { getFirestore, doc, getDoc } = firestoreRef.current;
              const firestore = getFirestore();
              const userRef = doc(firestore, "users", currentUser.uid);
              const snap = await getDoc(userRef);
              if (snap.exists()) {
                const data = snap.data() as any;
                setPhone(data.phone || "");
                setBio(data.bio || "");
                setLocation(data.location || "");
                setSkills((data.skills || []).join(", ") || "");
                if (data.photoURL) setPhotoUri(data.photoURL);
              }
            } catch (fsErr) {
              console.warn("Failed to load Firestore profile:", fsErr);
            }
          }
        }
      } catch (err) {
        console.error("Initialization error:", err);
      } finally {
        if (mounted) setInitialized(true);
      }
    })();

    return () => {
      mounted = false;
    };
  }, []);

  const pickImage = async () => {
    if (!ImagePickerRef.current) {
      Alert.alert(
        "Unavailable",
        "Image picker is not available in this environment. Test this feature on a real device or in the Expo Go app."
      );
      return;
    }

    try {
      const ImagePicker = ImagePickerRef.current;
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
      });

      // Newer versions return { cancelled } or an object with assets on web/native; handle both
      if ((result as any).cancelled === false || (result as any).uri) {
        // legacy shape
        const uri = (result as any).uri ?? (result as any).assets?.[0]?.uri;
        if (uri) setPhotoUri(uri);
      }
    } catch (err) {
      console.error("Image picker error:", err);
      Alert.alert("Error", "Could not open image picker.");
    }
  };

  const takePhoto = async () => {
    if (!ImagePickerRef.current) {
      Alert.alert(
        "Unavailable",
        "Camera is not available in this environment. Test this feature on a real device or in the Expo Go app."
      );
      return;
    }

    try {
      const ImagePicker = ImagePickerRef.current;
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.8,
      });

      const uri = (result as any).uri ?? (result as any).assets?.[0]?.uri;
      if (uri) setPhotoUri(uri);
    } catch (err) {
      console.error("Camera error:", err);
      Alert.alert("Error", "Could not open camera.");
    }
  };

  async function uploadImageToCloudinary(uri: string) {
    setUploading(true);
    try {
      const formData = new FormData();
      // @ts-ignore - React Native file payload
      formData.append("file", {
        uri,
        type: "image/jpeg",
        name: `profile_${Date.now()}.jpg`,
      });
      formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

      const res = await fetch(CLOUDINARY_API_URL, {
        method: "POST",
        body: formData as any,
      });

      const data = await res.json();
      setUploading(false);

      if (data.secure_url) return data.secure_url;
      console.error("Cloudinary response:", data);
      throw new Error("Cloudinary upload failed");
    } catch (err) {
      setUploading(false);
      console.error("Cloudinary upload error:", err);
      Alert.alert("Upload failed", "Could not upload image to Cloudinary. Check your network and Cloudinary settings.");
      throw err;
    }
  }

  const handleSave = async () => {
    // Ensure firebase modules are available
    if (!authRef.current || !firestoreRef.current) {
      Alert.alert(
        "Unavailable",
        "Firebase modules are not available in this environment. Make sure Firebase is initialized in your app and run this on a real device / emulator."
      );
      return;
    }

    const { getAuth, updateProfile } = authRef.current;
    const { getFirestore, doc, setDoc } = firestoreRef.current;

    const auth = getAuth();
    const currentUser = auth.currentUser;

    if (!currentUser) {
      Alert.alert("Not signed in", "Please sign in to update your profile.");
      return;
    }

    setSaving(true);
    try {
      let photoURL = currentUser.photoURL || null;

      if (photoUri && photoUri !== currentUser.photoURL) {
        photoURL = await uploadImageToCloudinary(photoUri);
      }

      // Update Firebase Auth profile (displayName & photoURL)
      if (displayName || photoURL) {
        await updateProfile(currentUser, {
          displayName: displayName || currentUser.displayName || "",
          photoURL: photoURL || currentUser.photoURL || "",
        });
      }

      const payload = {
        displayName: displayName || currentUser.displayName || "",
        phone: phone || "",
        bio: bio || "",
        location: location || "",
        skills: skills ? skills.split(",").map((s) => s.trim()).filter((s) => s.length > 0) : [],
        photoURL: photoURL || currentUser.photoURL || "",
        updatedAt: new Date(),
      } as any;

      const firestore = getFirestore();
      const userRef = doc(firestore, "users", currentUser.uid);
      await setDoc(userRef, payload, { merge: true });

      setSaving(false);
      Alert.alert("Profile updated", "Your profile has been successfully updated.");
    } catch (err) {
      console.error("Save profile error:", err);
      setSaving(false);
      Alert.alert("Failed", "Could not update profile. Try again.");
    }
  };

  // Render
  if (!initialized) {
    return (
      <View style={[styles.container, { justifyContent: "center", alignItems: "center" }]}> 
        <ActivityIndicator size="large" />
        <Text style={{ marginTop: 12 }}>Preparing profile editor...</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.header}>Update Profile</Text>

      <TouchableOpacity style={styles.avatarContainer} onPress={pickImage}>
        {photoUri ? (
          <Image source={{ uri: photoUri }} style={styles.avatar} />
        ) : (
          <View style={styles.placeholderAvatar}>
            <Text style={styles.placeholderText}>Add Photo</Text>
          </View>
        )}
      </TouchableOpacity>

      <View style={styles.rowButtons}>
        <TouchableOpacity style={styles.smallButton} onPress={pickImage}>
          <Text style={styles.smallButtonText}>Choose</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.smallButton} onPress={takePhoto}>
          <Text style={styles.smallButtonText}>Take Photo</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Full name</Text>
      <TextInput style={styles.input} value={displayName} onChangeText={setDisplayName} placeholder="John Doe" />

      <Text style={styles.label}>Phone</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} placeholder="+234 8xx xxx xxxx" keyboardType="phone-pad" />

      <Text style={styles.label}>Location</Text>
      <TextInput style={styles.input} value={location} onChangeText={setLocation} placeholder="Lagos, Nigeria" />

      <Text style={styles.label}>Short bio</Text>
      <TextInput
        style={[styles.input, { height: 100 }]}
        value={bio}
        onChangeText={setBio}
        placeholder="Tell people about yourself"
        multiline
      />

      <Text style={styles.label}>Skills (comma separated)</Text>
      <TextInput style={styles.input} value={skills} onChangeText={setSkills} placeholder="Singer, Guitarist, Sound Engineer" />

      {(uploading || saving) && (
        <View style={styles.loadingRow}>
          <ActivityIndicator size="small" />
          <Text style={{ marginLeft: 8 }}>{uploading ? "Uploading image..." : "Saving..."}</Text>
        </View>
      )}

      <TouchableOpacity style={[styles.saveButton, (uploading || saving) ? { opacity: 0.6 } : {}]} onPress={handleSave} disabled={uploading || saving}>
        <Text style={styles.saveButtonText}>{saving ? "Saving..." : "Save Profile"}</Text>
      </TouchableOpacity>

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: "#fff",
    flexGrow: 1,
  },
  header: {
    fontSize: 24,
    fontWeight: "700",
    marginBottom: 16,
  },
  avatarContainer: {
    alignSelf: "center",
    marginBottom: 12,
  },
  avatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    resizeMode: "cover",
  },
  placeholderAvatar: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#f0f0f0",
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderText: {
    color: "#999",
  },
  rowButtons: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20,
  },
  smallButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    marginHorizontal: 8,
  },
  smallButtonText: {
    fontSize: 14,
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: "#e6e6e6",
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  loadingRow: {
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
  },
  saveButton: {
    marginTop: 18,
    backgroundColor: "#0b5fff",
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  saveButtonText: {
    color: "#fff",
    fontWeight: "700",
    fontSize: 16,
  },
});
