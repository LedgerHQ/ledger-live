export type DeviceOnboardingCloseBarProps = Readonly<{
  label: string;
  testID: string;
  onPress?: () => void;
  /** The app's experimental header already takes the top inset. */
  hasExperimentalHeader?: boolean;
}>;
