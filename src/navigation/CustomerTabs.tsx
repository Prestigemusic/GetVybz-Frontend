import React from "react";
import TabNavigator from "./TabNavigator";
import CustomerDashboardScreen from "../screens/Dashboard/CustomerDashboardScreen";
import FindProScreen from "../screens/Pros/FindProScreen";
import BookingScreen from "../screens/Booking/BookingScreen";
import ConversationsScreen from "../screens/Messaging/ConversationsScreen";
import CustomerProfileScreen from "../screens/Profile/CustomerProfileScreen";

export default function CustomerTabs() {
  return (
    <TabNavigator
      role="customer"
      dashboard={CustomerDashboardScreen}
      profile={CustomerProfileScreen}
      findPro={FindProScreen}
      booking={BookingScreen}
      messages={ConversationsScreen}
    />
  );
}
