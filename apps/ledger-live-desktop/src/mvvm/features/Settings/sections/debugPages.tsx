import React, { type ReactElement } from "react";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { PostOnboardingTool, type DebugScreenId } from "@features/flow-settings-debug";
import { LottieDebugger } from "@features/flow-settings-debug/web";
import { LargeScreenUpsellQa } from "LLD/features/LargeScreenUpsell";
import Animation from "~/renderer/animations";
import { getDeviceAnimation } from "~/renderer/components/DeviceAction/animations";
import { AnalyticsConsentOptInDevScreen } from "~/renderer/screens/settings/sections/Developer/AnalyticsConsentOptInDevTool/AnalyticsConsentOptInDevScreen";
import DeviceIntentExecutorDevScreen from "~/renderer/screens/settings/sections/Developer/DeviceIntentExecutorDevTool/screens/DeviceIntentExecutorDevScreen";
import { usePostOnboardingToolAdapter } from "./postOnboardingTool/usePostOnboardingToolAdapter";

export const LOTTIE_DEVICE_MODELS = [
  DeviceModelId.apex,
  DeviceModelId.europa,
  DeviceModelId.stax,
  DeviceModelId.nanoSP,
  DeviceModelId.nanoX,
  DeviceModelId.nanoS,
].map(id => ({ id, name: getDeviceModel(id).productName }));

function DesktopPostOnboardingTool() {
  return <PostOnboardingTool port={usePostOnboardingToolAdapter()} />;
}

/** The content of each tool the Debug section shows at `/settings/debug/<tool>`, below its `DebugToolPage` header. */
export const DESKTOP_DEBUG_PAGES = {
  lottie: (
    <LottieDebugger
      deviceModels={LOTTIE_DEVICE_MODELS}
      initialDeviceModelId={DeviceModelId.stax}
      getAnimation={getDeviceAnimation}
      AnimationPlayer={Animation}
    />
  ),
  deviceIntentExecutor: <DeviceIntentExecutorDevScreen />,
  largeScreenUpsell: <LargeScreenUpsellQa />,
  analyticsConsentQa: <AnalyticsConsentOptInDevScreen />,
  postOnboarding: <DesktopPostOnboardingTool />,
} as const satisfies Partial<Record<DebugScreenId<"desktop">, ReactElement>>;

export type DesktopDebugPageId = keyof typeof DESKTOP_DEBUG_PAGES;

export function isDesktopDebugPage(address: string): address is DesktopDebugPageId {
  return Object.prototype.hasOwnProperty.call(DESKTOP_DEBUG_PAGES, address);
}
