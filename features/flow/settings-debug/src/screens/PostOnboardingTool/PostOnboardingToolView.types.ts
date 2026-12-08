import type { SettingsRowProps } from "@features/flow-settings";

export type PostOnboardingToolRowViewProps = Readonly<
  Omit<SettingsRowProps, "icon" | "settingId"> & { id: string }
>;

export type PostOnboardingToolGroupViewProps = Readonly<{
  id: string;
  title: string;
  rows: readonly PostOnboardingToolRowViewProps[];
}>;

export type PostOnboardingToolViewProps = Readonly<{
  groups: readonly PostOnboardingToolGroupViewProps[];
  testID: string;
}>;
