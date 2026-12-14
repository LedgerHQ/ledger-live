import { useFeature } from "@features/platform-feature-flags";

/** Get Started opens the new device onboarding, which starts on the connect screen. */
export function useOpensDeviceOnboarding(): boolean {
  const deviceOnboarding = useFeature("deviceOnboarding");
  return Boolean(
    deviceOnboarding?.enabled &&
    (deviceOnboarding.params?.connectUnseededDevice ||
      deviceOnboarding.params?.connectSeededDevice),
  );
}
