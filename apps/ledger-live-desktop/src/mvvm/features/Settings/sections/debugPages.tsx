import React, { type ReactElement } from "react";
import { getDeviceModel } from "@ledgerhq/devices";
import { DeviceModelId } from "@ledgerhq/types-devices";
import {
  InfoStateTool,
  PostOnboardingTool,
  type DebugScreenId,
} from "@features/flow-settings-debug";
import { AddAccountTool, LottieDebugger } from "@features/flow-settings-debug/web";
import { DeviceOnboardingQa } from "LLD/features/DeviceOnboarding";
import { LargeScreenUpsellQa } from "LLD/features/LargeScreenUpsell";
import OsUpdatesDebugPage from "LLD/features/OsUpdate/Debug/OsUpdatesDebugPage";
import Animation from "~/renderer/animations";
import { getDeviceAnimation } from "~/renderer/components/DeviceAction/animations";
import { AnalyticsConsentOptInDevScreen } from "~/renderer/screens/settings/sections/Developer/AnalyticsConsentOptInDevTool/AnalyticsConsentOptInDevScreen";
import DeviceActionContentDevScreen from "~/renderer/screens/settings/sections/Developer/DeviceActionContentDevTool/screens/DeviceActionContentDevScreen";
import DeviceIntentExecutorDevScreen from "~/renderer/screens/settings/sections/Developer/DeviceIntentExecutorDevTool/screens/DeviceIntentExecutorDevScreen";
import { DeviceSimulationDevToolContent } from "~/renderer/screens/settings/sections/Developer/DeviceSimulationDevTool/DeviceSimulationDevToolContent";
import { useDeviceSimulationDevToolViewModel } from "~/renderer/screens/settings/sections/Developer/DeviceSimulationDevTool/useDeviceSimulationDevToolViewModel";
import { ReleaseToursDevToolContent } from "~/renderer/screens/settings/sections/Developer/FeaturesAndFlowsDevTool/ReleaseToursDevToolContent";
import GenericAwarenessModalDevScreen from "~/renderer/screens/settings/sections/Developer/GenericAwarenessModalDevTool/screens/GenericAwarenessModalDevScreen";
import { AddAccountToolFlow } from "./addAccountTool/AddAccountToolFlow";
import { useAddAccountToolAdapter } from "./addAccountTool/useAddAccountToolAdapter";
import { ConnectNewDeviceToolScreen } from "./connectNewDeviceTool/ConnectNewDeviceToolScreen";
import { CustomLockScreenToolScreen } from "./CustomLockScreenToolScreen";
import { MockAccountsToolScreen } from "./mockAccountsTool/MockAccountsToolScreen";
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

function DesktopAddAccountTool() {
  return (
    <AddAccountTool
      port={useAddAccountToolAdapter()}
      renderFlow={flow => <AddAccountToolFlow {...flow} />}
    />
  );
}

function ExpandedDeviceSimulation() {
  return <DeviceSimulationDevToolContent expanded {...useDeviceSimulationDevToolViewModel()} />;
}

/** The content of each tool the Debug section shows at `/settings/debug/<tool>`, below its `DebugToolPage` header. */
export const DESKTOP_DEBUG_PAGES = {
  mockAccounts: <MockAccountsToolScreen />,
  deviceOnboarding: <DeviceOnboardingQa />,
  customLockScreen: <CustomLockScreenToolScreen />,
  startTour: <ReleaseToursDevToolContent expanded />,
  lottie: (
    <LottieDebugger
      deviceModels={LOTTIE_DEVICE_MODELS}
      initialDeviceModelId={DeviceModelId.stax}
      getAnimation={getDeviceAnimation}
      AnimationPlayer={Animation}
    />
  ),
  deviceIntentExecutor: <DeviceIntentExecutorDevScreen />,
  connectNewDevice: <ConnectNewDeviceToolScreen />,
  infoState: <InfoStateTool />,
  deviceActionContent: <DeviceActionContentDevScreen />,
  osUpdates: <OsUpdatesDebugPage />,
  largeScreenUpsell: <LargeScreenUpsellQa />,
  deviceSimulation: <ExpandedDeviceSimulation />,
  genericAwarenessModal: <GenericAwarenessModalDevScreen />,
  analyticsConsentQa: <AnalyticsConsentOptInDevScreen />,
  addAccount: <DesktopAddAccountTool />,
  postOnboarding: <DesktopPostOnboardingTool />,
} as const satisfies Partial<Record<DebugScreenId<"desktop">, ReactElement>>;

export type DesktopDebugPageId = keyof typeof DESKTOP_DEBUG_PAGES;

export function isDesktopDebugPage(address: string): address is DesktopDebugPageId {
  return Object.prototype.hasOwnProperty.call(DESKTOP_DEBUG_PAGES, address);
}
