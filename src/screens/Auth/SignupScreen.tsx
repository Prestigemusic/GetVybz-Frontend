// IMPORTS
import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useNavigation } from "@react-navigation/native";
import { apiPost, setAuthToken } from "../../api/client";
import { useAuth } from "../../context/AuthContext";

// COMPONENT
const SignupScreen = () => {
  // STATE
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigation = useNavigation();
  const { setUser, setToken } = useAuth();

  // HANDLE SIGNUP
  const handleSignup = async () => {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert("Error", "All fields are required.");
      return;
    }

    setIsLoading(true);
    try {
      const data = await apiPost("/api/auth/signup", {
        name,
        email: email.trim().toLowerCase(),
        password,
      });

      if (data && data.token) {
        await setAuthToken(data.token);
        setToken(data.token);
        setUser(data.user);
        Alert.alert("Success", "Account created successfully!");
        setIsLoading(false);
        // AuthContext will switch to App stack automatically
      }
    } catch (error: any) {
      Alert.alert(
        "Signup Failed",
        error.response?.data?.error || "Unexpected error"
      );
    } finally {
      setIsLoading(false);
    }
  };

  // UI
  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.keyboardContainer}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <View style={styles.content}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Sign up to book creatives</Text>

          <TextInput
            style={styles.input}
            placeholder="Full Name"
            placeholderTextColor="#888"
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={styles.input}
            placeholder="Email Address"
            placeholderTextColor="#888"
            keyboardType="email-address"
            autoCapitalize="none"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            placeholder="Password"
            placeholderTextColor="#888"
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          <TouchableOpacity
            style={[styles.button, isLoading && styles.buttonDisabled]}
            onPress={handleSignup}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Sign Up</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => navigation.navigate("Login" as never)}
          >
            <Text style={styles.linkText}>
              Already have an account?{" "}
              <Text style={styles.linkTextBold}>Log In</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

// STYLES
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#1E1E2F" },
  keyboardContainer: { flex: 1 },
  content: { flex: 1, justifyContent: "center", paddingHorizontal: 20 },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    textAlign: "center",
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: "#ccc",
    textAlign: "center",
    marginBottom: 40,
  },
  input: {
    backgroundColor: "#303045",
    color: "#fff",
    borderRadius: 10,
    padding: 15,
    fontSize: 16,
    marginBottom: 15,
  },
  button: {
    backgroundColor: "#6A0DFF",
    borderRadius: 10,
    padding: 15,
    alignItems: "center",
  },
  buttonDisabled: { backgroundColor: "#3C008F" },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  linkButton: { marginTop: 20 },
  linkText: { color: "#ccc", textAlign: "center" },
  linkTextBold: { fontWeight: "bold", color: "#fff" },
});

export default SignupScreen;
