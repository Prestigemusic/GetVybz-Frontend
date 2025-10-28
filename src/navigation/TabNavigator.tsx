// src/navigation/TabNavigator.tsx
import React, { useEffect } from "react";
import { StyleSheet, useWindowDimensions } from "react-native";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from "react-native-reanimated";
import { useAuth } from "../context/AuthContext";

// ---- Screens ----
import CustomerDashboardScreen from "../screens/Dashboard/CustomerDashboardScreen";
import ProDashboardScreen from "../screens/Dashboard/ProDashboardScreen";
import FindProScreen from "../screens/Pros/FindProScreen";
import BookingScreen from "../screens/Booking/BookingScreen";
import BookingDetailsScreen from "../screens/Booking/BookingDetailsScreen";
import MessagingScreen from "../screens/Messaging/MessagingScreen";
import CustomerProfileScreen from "../screens/Profile/CustomerProfileScreen";
import ProProfileScreen from "../screens/Profile/ProProfileScreen";
import EditProfileScreen from "../screens/Profile/EditProfileScreen";

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

/* ---------- Glassy Background ---------- */
function GlassBackground() {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(20);

  useEffect(() => {
    opacity.value = withDelay(100, withTiming(1, { duration: 500 }));
    translateY.value = withDelay(100, withTiming(0, { duration: 500 }));
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
      <LinearGradient
        colors={["#6A0DFF", "#7B1FF0"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <BlurView intensity={25} tint="dark" style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

/* ---------- Animated Tab Icon ---------- */
const AnimatedTabIcon = React.memo(
  ({
    name,
    color,
    size,
    focused,
  }: {
    name: string;
    color: string;
    size: number;
    focused: boolean;
  }) => {
    const scale = useSharedValue(focused ? 1.15 : 1);
    const opacity = useSharedValue(focused ? 1 : 0.7);

    useEffect(() => {
      scale.value = withTiming(focused ? 1.15 : 1, { duration: 250 });
      opacity.value = withTiming(focused ? 1 : 0.7, { duration: 250 });
    }, [focused]);

    const style = useAnimatedStyle(() => ({
      transform: [{ scale: scale.value }],
      opacity: opacity.value,
    }));

    return (
      <Animated.View style={style}>
        <Ionicons name={name as any} size={size} color={color} />
      </Animated.View>
    );
  }
);

/* ---------- Booking Stack ---------- */
function BookingStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="BookingsMain"
        component={BookingScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="BookingDetails"
        component={BookingDetailsScreen}
        options={{
          title: "Booking Details",
          headerStyle: { backgroundColor: "#6A0DFF" },
          headerTintColor: "#fff",
        }}
      />
    </Stack.Navigator>
  );
}

/* ---------- Tab Navigator ---------- */
export default function TabNavigator() {
  const { user, unreadMessages } = useAuth();
  const { width } = useWindowDimensions();

  const role = user?.role || "customer";
  const isCustomer = role === "customer";

  const Dashboard = isCustomer ? CustomerDashboardScreen : ProDashboardScreen;
  const Profile = isCustomer ? CustomerProfileScreen : ProProfileScreen;

  const isTablet = width >= 768;
  const tabHeight = isTablet ? 70 : 58;
  const horizontalPadding = isTablet ? 60 : 18;
  const borderRadius = isTablet ? 30 : 24;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: "#fff",
        tabBarInactiveTintColor: "rgba(255,255,255,0.6)",
        tabBarLabelStyle: {
          fontSize: isTablet ? 14 : 11,
          fontWeight: "500",
          marginBottom: isTablet ? 6 : 3,
        },
        tabBarStyle: {
          backgroundColor: "transparent",
          borderTopWidth: 0,
          elevation: 0,
          position: "absolute",
          bottom: isTablet ? 24 : 14,
          left: horizontalPadding,
          right: horizontalPadding,
          borderRadius: borderRadius,
          height: tabHeight,
          paddingBottom: isTablet ? 12 : 6,
        },
        tabBarBackground: () => <GlassBackground />,
        tabBarIcon: ({ color, size, focused }) => {
          const iconSize = isTablet ? size + 6 : size;
          let icon = "home";
          if (route.name === "Dashboard") icon = "home";
          else if (route.name === "FindPro" || route.name === "Clients")
            icon = "search";
          else if (route.name === "Bookings") icon = "calendar";
          else if (route.name === "Messages") icon = "chatbubbles";
          else if (route.name === "Profile") icon = "person";
          return (
            <AnimatedTabIcon
              name={icon}
              color={color}
              size={iconSize}
              focused={focused}
            />
          );
        },
      })}
    >
      <Tab.Screen name="Dashboard" component={Dashboard} />

      {isCustomer ? (
        <Tab.Screen
          name="FindPro"
          component={FindProScreen}
          options={{ title: "Find a Pro" }}
        />
      ) : (
        <Tab.Screen
          name="Messages"
          component={MessagingScreen}
          options={{
            title: "Messages",
            tabBarBadge:
              unreadMessages && unreadMessages > 0
                ? unreadMessages
                : undefined,
          }}
        />
      )}

      <Tab.Screen
        name="Bookings"
        children={() => <BookingStack />}
        options={{ title: "Bookings" }}
      />

      <Tab.Screen
        name="Profile"
        component={Profile}
        options={{ title: "Profile" }}
      />
    </Tab.Navigator>
  );
}
