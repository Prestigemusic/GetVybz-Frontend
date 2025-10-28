import React, { useEffect, useState } from "react";
import { View, ActivityIndicator } from "react-native";
import auth from "@react-native-firebase/auth";
import { useAuth } from "../context/AuthContext";
import AuthStack from "./AuthStack";
import CustomerTabs from "./CustomerTabs";
import ProTabs from "./ProTabs";
import CreateGigScreen from "../screens/CreateGigScreen";

const AppNavigator = () => {
  const { token, setUser, setToken, role } = useAuth();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    const unsubscribe = auth().onAuthStateChanged(async (user) => {
      if (user) {
        const tkn = await user.getIdToken();
        setUser(user);
        setToken(tkn);
      } else {
        setUser(null);
        setToken(null);
      }
      setCheckingAuth(false);
    });
    return unsubscribe;
  }, []);

  if (checkingAuth) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#6A0DFF" />
      </View>
    );
  }

  if (!token) return <AuthStack />;

  // ✅ Decide based on role
  if (role === "pro") return <ProTabs />;
  return <CustomerTabs />;
};

export default AppNavigator;
