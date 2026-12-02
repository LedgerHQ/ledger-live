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
  /** @platform web Native shows the title and the back arrow in the navigation header. */
  header?: Readonly<{ title: string; backLabel: string; onBack: () => void }>;
  testID: string;
}>;
