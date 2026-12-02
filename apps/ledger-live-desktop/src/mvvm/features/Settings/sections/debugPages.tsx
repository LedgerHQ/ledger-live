import React, { type ReactElement } from "react";
import type { DebugScreenId } from "@features/flow-settings-debug";
import { LargeScreenUpsellQa } from "LLD/features/LargeScreenUpsell";
import LottieDebugger from "LLD/features/LottieDebugger";
import { AnalyticsConsentOptInDevScreen } from "~/renderer/screens/settings/sections/Developer/AnalyticsConsentOptInDevTool/AnalyticsConsentOptInDevScreen";
import DeviceIntentExecutorDevScreen from "~/renderer/screens/settings/sections/Developer/DeviceIntentExecutorDevTool/screens/DeviceIntentExecutorDevScreen";

/** The tools shown inside the Debug section itself, keyed by the address after `/settings/debug/`. */
export const DESKTOP_DEBUG_PAGES = {
  lottie: <LottieDebugger />,
  deviceIntentExecutor: <DeviceIntentExecutorDevScreen />,
  largeScreenUpsell: <LargeScreenUpsellQa />,
  analyticsConsentQa: <AnalyticsConsentOptInDevScreen />,
} as const satisfies Partial<Record<DebugScreenId<"desktop">, ReactElement>>;

const PAGES_BY_ADDRESS = new Map<string, ReactElement>(Object.entries(DESKTOP_DEBUG_PAGES));

export function getDesktopDebugPage(address: string): ReactElement | undefined {
  return PAGES_BY_ADDRESS.get(address);
}
