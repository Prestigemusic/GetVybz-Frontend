import React from "react";
import TabNavigator from "./TabNavigator";
import ProDashboardScreen from "../screens/Dashboard/ProDashboardScreen";
import ProProfileScreen from "../screens/Profile/ProProfileScreen";
import BookingScreen from "../screens/Booking/BookingScreen";
import ConversationsScreen from "../screens/Messaging/ConversationsScreen";

export default function ProTabs() {
  return (
    <TabNavigator
      role="pro"
      dashboard={ProDashboardScreen}
      profile={ProProfileScreen}
      booking={BookingScreen}
      messages={ConversationsScreen}
    />
  );
}
