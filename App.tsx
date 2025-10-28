import React from "react";
import { StatusBar, LogBox } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "./src/context/AuthContext";
import RootNavigator from "./src/navigation/RootNavigator";

// Ignore irrelevant dev warnings
LogBox.ignoreLogs([
  "Non-serializable values were found in the navigation state",
]);

(global as any).__PREFERRED_HOST__ =
  (global as any).__PREFERRED_HOST__ ||
  "https://getvybz-backend-9imn.onrender.com";

export default function App() {
  return (
    <AuthProvider>
      <SafeAreaProvider>
        {/* ✅ RootNavigator already includes NavigationContainer */}
        <StatusBar barStyle="light-content" backgroundColor="#0E0120" />
        <RootNavigator />
      </SafeAreaProvider>
    </AuthProvider>
  );
}
