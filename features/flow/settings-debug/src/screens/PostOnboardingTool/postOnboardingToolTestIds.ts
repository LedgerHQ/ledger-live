export const POST_ONBOARDING_TOOL_TEST_IDS = {
  screen: "settings-debug-post-onboarding",
  start: (device: string, mock: boolean) =>
    `settings-debug-post-onboarding-start-${device}${mock ? "-mock" : ""}`,
  setOnboardingDate: "settings-debug-post-onboarding-date-set",
  resetOnboardingDate: "settings-debug-post-onboarding-date-reset",
  openHub: "settings-debug-post-onboarding-open-hub",
  recover: (state: string) => `settings-debug-post-onboarding-recover-${state}`,
} as const;
