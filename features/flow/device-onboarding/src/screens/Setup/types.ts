import type { ChecksScreenState, ChecksError, OnboardingDevice, SetupInfoCard } from "../../types";
import type { SessionReconnect } from "../../hooks/useSessionReconnect";
import type { SetupStage } from "../../logic/toSetupStage";
import type { FunnelProps, TrackingProps } from "@features/platform-device-onboarding-analytics";
import type { DeviceActionModelId } from "@features/platform-device-action-content";
import type { ChecksDrawerProps } from "../../components/ChecksDrawers/useChecksDrawers";
import type { SetupStepperProps } from "./components/SetupStepper/types";
import type { UpdateOfferSheetsProps } from "./components/UpdateOfferSheets/types";

/** A stepper stage, with the info card the screen shows above it. */
export type SetupScreenStage = SetupStage & { infoCard?: SetupInfoCard };

export type SetupChecksProps = {
  state: ChecksScreenState;
  error: ChecksError | null;
  /** The device failed the genuine check in this session: no retry can pass it. */
  deviceNotGenuine: boolean;
  update: { current: string; available: string } | null;
  /** The user left the update screen without updating: the re-offered update asks to confirm the skip. */
  confirmSkipUpdate: boolean;
  onStart: () => void;
  onRetry: () => void;
  onCloseSheet: () => void;
  onAcceptUpdate: () => void;
  onDeclineUpdate: () => void;
  /** Ends the OS check after setup when it fails: the device is set up and usable without it. */
  onSkipFirmwareCheck?: () => void;
};

export type SetupScreenProps = {
  device: OnboardingDevice;
  stage: SetupScreenStage;
  checks: SetupChecksProps | null;
  onQuit: () => void;
  suspendSheets?: boolean;
  reportsRecoveryKey?: boolean;
  connection?: SessionReconnect | null;
  firmwareDeclined?: boolean;
  /** Set for a tracked funnel: the checks and update sheets send their events with these. */
  funnelProps?: FunnelProps | null;
  /** The firmware the device runs and the one it is offered, sent with the update pages. */
  offerProps?: TrackingProps;
  /** The app's experimental header already takes the top inset. */
  hasExperimentalHeader?: boolean;
  onOpenExperimentalSettings: () => void;
};

export type SetupViewProps = Omit<ChecksDrawerProps, "allowSheet" | "firmwareUpdate"> &
  Readonly<{
    infoCard: SetupInfoCard | undefined;
    suspendInfoSheet: boolean;
    reportsRecoveryKey: boolean;
    connection: SessionReconnect | null;
    updateOffer: UpdateOfferSheetsProps;
    productName: string;
    suspendSheets: boolean;
    actionModelId: DeviceActionModelId | null;
    hasExperimentalHeader: boolean;
    deviceName?: string;
    title: string;
    stepper: SetupStepperProps;
    closeLabel: string;
    onAskLeave?: () => void;
    startLabel?: string;
    onStart?: () => void;
    supportLabel?: string;
    onContactSupport?: () => void;
  }>;
