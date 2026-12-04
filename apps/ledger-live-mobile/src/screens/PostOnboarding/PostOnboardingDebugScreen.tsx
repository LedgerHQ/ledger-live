import { DeviceModelId } from "@ledgerhq/devices";
import React from "react";
import { ScrollView } from "react-native";
import SettingsRow from "~/components/SettingsRow";
import SafeAreaViewFixed from "~/components/SafeAreaView";
import {
  usePostOnboardingToolAdapter,
  useStartPostOnboardingWithPortfolioFallback,
} from "LLM/features/Settings/sections/debug/PostOnboardingTool/usePostOnboardingToolAdapter";

export default () => {
  const { onboardingDate, startPostOnboarding, setOnboardingDate, openHub, setRecoverState } =
    usePostOnboardingToolAdapter();
  const startPostOnboardingForDevice = useStartPostOnboardingWithPortfolioFallback();

  return (
    <SafeAreaViewFixed isFlex edges={["bottom"]}>
      <ScrollView>
        <SettingsRow
          title="Start (mock) post onboarding for stax"
          desc="Pressing this should trigger navigation to the post onboarding hub populated with a list of actions."
          onPress={() => startPostOnboarding({ device: "stax", mock: true })}
        />
        <SettingsRow
          title="Start post onboarding for stax"
          desc="Pressing this should trigger navigation to the post onboarding hub populated with a list of actions."
          onPress={() => startPostOnboarding({ device: "stax", mock: false })}
        />
        <SettingsRow
          title="Start (mock) post onboarding for europa"
          desc="Pressing this should trigger navigation to the post onboarding hub populated with a list of actions."
          onPress={() => startPostOnboarding({ device: "europa", mock: true })}
        />
        <SettingsRow
          title="Start post onboarding for europa"
          desc="Pressing this should trigger navigation to the post onboarding hub populated with a list of actions."
          onPress={() => startPostOnboarding({ device: "europa", mock: false })}
        />
        <SettingsRow
          title="Start (mock) post onboarding for nanoX"
          desc="Pressing this should not do anything. (no actions configured for this device)."
          onPress={() => startPostOnboardingForDevice(DeviceModelId.nanoX, true)}
        />
        <SettingsRow title="Open post onboarding hub" onPress={openHub} />

        <SettingsRow
          title="Recover - No Subscription"
          desc="Set recover local state to no subscription"
          onPress={() => setRecoverState("noSubscription")}
        />
        <SettingsRow
          title="Recover - In Progress"
          desc="Set recover local state to being in progress"
          onPress={() => setRecoverState("inProgress")}
        />
        <SettingsRow
          title="Recover - Complete"
          desc="Set recover local state to being complete"
          onPress={() => setRecoverState("complete")}
        />

        <SettingsRow
          title="onboardingDate - Set to today"
          desc={`Current: ${onboardingDate ? onboardingDate.toISOString() : "null"}`}
          onPress={() => setOnboardingDate(new Date())}
        />
        <SettingsRow
          title="onboardingDate - Reset to null"
          desc="Clears onboardingDate to test the legacy backfill on next launch."
          onPress={() => setOnboardingDate(null)}
        />
      </ScrollView>
    </SafeAreaViewFixed>
  );
};
