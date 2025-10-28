import React, { useEffect, useState } from "react";
import { ActivityIndicator, View, Text } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuth } from "../context/AuthContext";

// ----------- AUTH SCREENS -----------
import WelcomeScreen from "../screens/Auth/WelcomeScreen";
import LoginScreen from "../screens/Auth/LoginScreen";
import SignupScreen from "../screens/Auth/SignupScreen";
import ForgotPasswordScreen from "../screens/Auth/ForgotPasswordScreen";

// ----------- DASHBOARDS -----------
import CustomerDashboardScreen from "../screens/Dashboard/CustomerDashboardScreen";
import ProDashboardScreen from "../screens/Dashboard/ProDashboardScreen";

// ----------- PROFILE SCREENS -----------
import CustomerProfileScreen from "../screens/Profile/CustomerProfileScreen";
import ProProfileScreen from "../screens/Profile/ProProfileScreen";
import EditProfileScreen from "../screens/Profile/EditProfileScreen";

// ----------- GIGS & BOOKINGS -----------
import CreateGigScreen from "../screens/CreateGigScreen";
import BookingScreen from "../screens/Booking/BookingScreen";
import BookingDetailsScreen from "../screens/Booking/BookingDetailsScreen";

// ----------- PROS & JOBS -----------
import FindProScreen from "../screens/Pros/FindProScreen";
import ProJobsScreen from "../screens/Jobs/ProJobsScreen";
import JobDetailsScreen from "../screens/Jobs/JobDetailsScreen";

// ----------- MESSAGING -----------
import MessagingScreen from "../screens/Messaging/MessagingScreen";

// ----------- TAB NAVIGATOR -----------
import TabNavigator from "./TabNavigator";

const Stack = createNativeStackNavigator();

export default function RootNavigator() {
  const { token, user, role, loading, isAuthReady } = useAuth();
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    // Delay a bit for smoother UI during async restore
    const timer = setTimeout(() => {
      if (isAuthReady && !loading) setInitializing(false);
    }, 400);
    return () => clearTimeout(timer);
  }, [isAuthReady, loading]);

  // ✅ Splash Screen (App restoring state)
  if (initializing) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: "#6A0DFF",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <ActivityIndicator size="large" color="#fff" />
        <Text
          style={{
            color: "#fff",
            marginTop: 10,
            fontSize: 16,
            fontWeight: "600",
          }}
        >
          Restoring your vibe...
        </Text>
      </View>
    );
  }

  // ✅ Return appropriate navigation flow
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: "#0E0120" },
        }}
      >
        {/* ---------------- UNAUTHENTICATED FLOW ---------------- */}
        {!token ? (
          <>
            <Stack.Screen name="Welcome" component={WelcomeScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Signup" component={SignupScreen} />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
            />
            <Stack.Screen
              name="FindPro"
              component={FindProScreen}
              options={{
                headerShown: true,
                title: "Find a Pro",
                headerStyle: { backgroundColor: "#6A0DFF" },
                headerTintColor: "#fff",
              }}
            />
          </>
        ) : (
          <>
            {/* ---------------- AUTHENTICATED FLOW ---------------- */}
            <Stack.Screen
              name="AppTabs"
              component={TabNavigator}
              initialParams={{ role }}
            />

            {/* ✅ Dashboards */}
            <Stack.Screen
              name="CustomerDashboard"
              component={CustomerDashboardScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="ProDashboard"
              component={ProDashboardScreen}
              options={{ headerShown: false }}
            />

            {/* ✅ Profiles */}
            <Stack.Screen
              name="CustomerProfile"
              component={CustomerProfileScreen}
              options={{
                headerShown: true,
                title: "Your Profile",
                headerStyle: { backgroundColor: "#6A0DFF" },
                headerTintColor: "#fff",
              }}
            />

            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{
                headerShown: true,
                title: "Edit Profile",
                headerStyle: { backgroundColor: "#6A0DFF" },
                headerTintColor: "#fff",
              }}
            />

            <Stack.Screen
              name="ProProfile"
              component={ProProfileScreen}
              options={{
                headerShown: true,
                title: "Pro Profile",
                headerStyle: { backgroundColor: "#6A0DFF" },
                headerTintColor: "#fff",
              }}
            />

            {/* ✅ Gigs */}
            <Stack.Screen
              name="CreateGig"
              component={CreateGigScreen}
              options={{ title: "Post a Gig", headerShown: false }}
            />

            {/* ✅ Bookings */}
            <Stack.Screen
              name="Booking"
              component={BookingScreen}
              options={{
                headerShown: true,
                title: "Book a Pro",
                headerStyle: { backgroundColor: "#6A0DFF" },
                headerTintColor: "#fff",
              }}
            />
            <Stack.Screen
              name="BookingDetails"
              component={BookingDetailsScreen}
              options={{
                headerShown: true,
                title: "Booking Details",
                headerStyle: { backgroundColor: "#6A0DFF" },
                headerTintColor: "#fff",
              }}
            />

            {/* ✅ Messaging */}
            <Stack.Screen
              name="Messaging"
              component={MessagingScreen}
              options={{
                headerShown: true,
                title: "Messages",
                headerStyle: { backgroundColor: "#6A0DFF" },
                headerTintColor: "#fff",
              }}
            />

            {/* ✅ Jobs (Pro only) */}
            <Stack.Screen
              name="ProJobs"
              component={ProJobsScreen}
              options={{
                headerShown: true,
                title: "My Jobs",
                headerStyle: { backgroundColor: "#6A0DFF" },
                headerTintColor: "#fff",
              }}
            />
            <Stack.Screen
              name="JobDetails"
              component={JobDetailsScreen}
              options={{
                headerShown: true,
                title: "Job Details",
                headerStyle: { backgroundColor: "#6A0DFF" },
                headerTintColor: "#fff",
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
