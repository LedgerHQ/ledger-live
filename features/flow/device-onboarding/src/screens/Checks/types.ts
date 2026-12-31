import type { FunnelProps } from "@features/platform-device-onboarding-analytics";
import type {
  ChecksScreenState,
  GenuineErrorKind,
  OnboardingDevice,
  TrackedScreen,
  UpdateStep,
} from "../../types";
import type { ChecksDrawerProps } from "../../components/ChecksDrawers/useChecksDrawers";

export type ChecksScreenProps = {
  device: OnboardingDevice;
  state: ChecksScreenState;
  error: { kind: GenuineErrorKind } | null;
  update: { current: string; available: string } | null;
  firmwareUpToDate: boolean;
  onStart: () => void;
  onRetry: () => void;
  /** Given only when a failed firmware check may be skipped, which turns cancel into skip. */
  onSkipFirmwareCheck?: () => void;
  onAcceptUpdate: () => void;
  onDeclineUpdate: () => void;
  onContinueWithoutUpdate?: () => void;
  onRequestUpdate?: () => void;
  onInstallUpdate?: () => void;
  onUpdateSheetClosed?: () => void;
  screensFor?: (step: UpdateStep | null) => readonly TrackedScreen[];
  /** Set in a tracked funnel: the drawers then send the funnel page names with these props. */
  funnelProps?: FunnelProps | null;
  onCloseSheet: () => void;
  /** Missing while the success screen is shown but the machine is not waiting on it yet. */
  onContinue?: () => void;
  /** Missing while the machine cannot be left, so the close button is hidden. */
  onQuit?: () => void;
  /** Runs when the user taps a close control, before `onQuit`. Drawer Cancel does not call it. */
  onCloseScreen?: () => void;
  suspendSheets?: boolean;
  /**
   * The app's experimental header already takes the top inset.
   * @platform native
   */
  hasExperimentalHeader?: boolean;
  onOpenExperimentalSettings: () => void;
  /**
   * The update an unseeded Nano held back until it was seeded. Asking for a USB cable would break
   * the setup the user just finished, so Bluetooth that cannot update says it is not possible.
   */
  updateAfterSetup?: boolean;
};

export type ChecksIllustration = "loading" | "scan" | "success";

type SecondaryAction = Readonly<{
  label: string;
  testID: string;
  onPress: () => void;
}>;

export type ChecksViewProps = ChecksDrawerProps &
  Readonly<{
    illustration?: ChecksIllustration;
    title: string;
    description?: string;
    primaryLabel?: string;
    primaryTestID?: string;
    primaryLoading?: boolean;
    onPrimary?: () => void;
    secondary?: SecondaryAction;
    onQuit?: () => void;
    closeLabel: string;
    hasExperimentalHeader: boolean;
    screenTracking: readonly TrackedScreen[];
  }>;
