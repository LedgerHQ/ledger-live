import { useEffect } from "react";
import { AppState } from "react-native";
import { track } from "@shared/analytics";
import { getWidgetsModule } from "./widgetsModule";

let syncInFlight = false;

async function trackInstalledWidgetChanges() {
  const module = getWidgetsModule();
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

export function useWidgetInstallTracking() {
  useEffect(() => {
    trackInstalledWidgetChanges();
    const subscription = AppState.addEventListener("change", state => {
      if (state === "active") trackInstalledWidgetChanges();
    });
    return () => subscription.remove();
  }, []);
}
