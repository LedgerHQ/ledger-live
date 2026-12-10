import { useEffect } from "react";
import { AppState, NativeModules, Platform } from "react-native";
import { track } from "@shared/analytics";

type InstalledWidget = Readonly<{ widget: string; size: string }>;

type InstallChanges = Readonly<{
  added: readonly InstalledWidget[];
  removed: readonly InstalledWidget[];
}>;

type MarketWidgetSettingsModule = Readonly<{
  syncInstalledWidgets: () => Promise<InstallChanges>;
}>;

let syncInFlight = false;

async function trackInstalledWidgetChanges() {
  const module: MarketWidgetSettingsModule | undefined = NativeModules.MarketWidgetSettingsModule;
  if (!module || syncInFlight) return;

  syncInFlight = true;
  try {
    const { added, removed } = await module.syncInstalledWidgets();
    added.forEach(({ widget, size }) => track("widget_added", { widget, size }));
    removed.forEach(({ widget, size }) => track("widget_removed", { widget, size }));
  } catch {
    return;
  } finally {
    syncInFlight = false;
  }
}

export function MarketWidgetInstallTracking() {
  useEffect(() => {
    if (Platform.OS !== "ios") return;

    trackInstalledWidgetChanges();
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") trackInstalledWidgetChanges();
    });
    return () => subscription.remove();
  }, []);

  return null;
}
