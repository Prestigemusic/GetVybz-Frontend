// src/navigation/RootNavigation.ts
import { createNavigationContainerRef, CommonActions } from "@react-navigation/native";

export const navigationRef = createNavigationContainerRef();

export function navigate(name: string, params?: any) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name as never, params as never);
  } else {
    console.warn("⚠️ Navigation attempted before ref was ready:", name);
  }
}

export function resetToWelcome() {
  if (navigationRef.isReady()) {
    navigationRef.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [{ name: "Welcome" }], // ✅ match screen name
      })
    );
  }
}

export function resetToAppTabs(role?: "pro" | "customer") {
  if (navigationRef.isReady()) {
    navigationRef.dispatch(
      CommonActions.reset({
        index: 0,
        routes: [
          {
            name: "AppTabs", // ✅ exact match
            params: { role: role || "customer" },
          },
        ],
      })
    );
  } else {
    console.warn("⚠️ resetToAppTabs called before nav ready");
  }
}

export function goBack() {
  if (navigationRef.isReady() && navigationRef.canGoBack()) {
    navigationRef.goBack();
  }
}
