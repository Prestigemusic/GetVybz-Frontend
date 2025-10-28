// FILE: src/screens/Auth/ForgotPasswordScreen.tsx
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
import { LinearGradient } from "expo-linear-gradient";
import { useNavigation } from "@react-navigation/native";
import { apiPost } from "../../api/client"; // Assuming you use apiPost for reset
import { Ionicons } from '@expo/vector-icons';

// Glow Wrapper (Reused from LoginScreen for consistency)
const InputGlowWrapper = ({ children }: { children: React.ReactNode }) => (
  <View style={styles.inputGlowWrapper}>
    <LinearGradient
      colors={["#00F5FF", "#B400FF", "#6A0DFF"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.inputGlowBorder}
    />
    {children}
  </View>
);

const ForgotPasswordScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handlePasswordReset = async () => {
    if (!email.trim()) {
      Alert.alert("Error", "Please enter your email address.");
      return;
    }

    setIsLoading(true);
    try {
      // ⚠️ IMPORTANT: Replace '/auth/forgot-password' with your actual API endpoint
      await apiPost("/auth/forgot-password", {
        email: email.trim().toLowerCase(),
      });

      // Success message and redirect
      Alert.alert(
        "Success",
        "If an account is associated with this email, a password reset link has been sent."
      );
      // Redirect back to login after success
      navigation.navigate("Login"); 

    } catch (err: any) {
      console.error("Password reset error:", err);
      // We often give a generic success message even on failure for security reasons
      // to avoid revealing which emails exist in the system.
      Alert.alert(
        "Success", 
        "If an account is associated with this email, a password reset link has been sent."
      );
      
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={["#12003D", "#6A0DFF", "#B400FF"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.container}
    >
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.keyboardContainer}
        >
          <View style={styles.content}>
            <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                <Ionicons name="arrow-back" size={24} color="#FFF" />
            </TouchableOpacity>

            <Text style={styles.title}>Reset Password</Text>
            <Text style={styles.subtitle}>
              Enter the email address associated with your account, and we'll send you a link to reset your password.
            </Text>

            <View style={styles.form}>
              <InputGlowWrapper>
                <TextInput
                  style={styles.input}
                  placeholder="Email Address"
                  placeholderTextColor="#BBB"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </InputGlowWrapper>
            </View>

            <TouchableOpacity
              onPress={handlePasswordReset}
              disabled={isLoading}
              style={[
                styles.gradientButtonWrapper,
                isLoading && { opacity: 0.7 },
              ]}
            >
              <LinearGradient
                colors={["#FFFFFF", "#F0F0F0"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.buttonInner}
              >
                {isLoading ? (
                  <ActivityIndicator color="#6A0DFF" size="small" />
                ) : (
                  <Text style={styles.buttonText}>Send Reset Link</Text>
                )}
              </LinearGradient>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  keyboardContainer: { flex: 1, justifyContent: "center" },
  content: { paddingHorizontal: 24, paddingVertical: 50 },
  backButton: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 10 : 30,
    left: 20,
    zIndex: 10,
    padding: 10,
  },
  title: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#fff",
    marginBottom: 10,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 16,
    color: "#DDD",
    marginBottom: 40,
    textAlign: "center",
  },
  form: { marginBottom: 24 },

  inputGlowWrapper: {
    marginBottom: 16,
    borderRadius: 14,
    padding: 2,
    position: "relative",
    overflow: "hidden",
  },
  inputGlowBorder: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 14,
    zIndex: -1,
  },
  input: {
    backgroundColor: "#20004A",
    color: "#fff",
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    width: "100%",
  },
  gradientButtonWrapper: {
    borderRadius: 12,
    padding: 2,
    backgroundColor: "#fff",
    marginTop: 20,
  },
  buttonInner: {
    borderRadius: 10,
    padding: 14,
    alignItems: "center",
  },
  buttonText: { color: "#6A0DFF", fontSize: 18, fontWeight: "bold" },
});

export default ForgotPasswordScreen;