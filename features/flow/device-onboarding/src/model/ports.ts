import type { ReactNode } from "react";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { DeviceActionModelId } from "@features/platform-device-action-content";
import type { TrackingProps } from "@features/platform-device-onboarding-analytics";
import type { OnboardingDevice, QuitConfirmationModel } from "../types";

export type CounterfeitWarningSlotProps = Readonly<{
  isOpen: boolean;
  /** True while another sheet hides the drawer: its close is not the user's. */
  isSuspended: boolean;
  deviceModelId: DeviceModelId;
  onProceed: () => void;
  onDismiss: () => void;
}>;

export type FirmwareUpdateAvailableSlotProps = Readonly<{
  isOpen: boolean;
  onUpdate: () => void;
  onClose: () => void;
  productName: string;
  firmwareVersion: string;
}>;

export type UnsupportedUpdateSlotProps = Readonly<{
  isOpen: boolean;
  isUsbRequired: boolean;
  productName: string;
  osUpdate?: Readonly<{
    modelId: DeviceModelId;
    wired: boolean;
    phase: "beforeSetup" | "afterSetup";
    current: string;
    available: string;
  }>;
  onClose: () => void;
  /** The user closed it (header, backdrop or Close button), not code. */
  onClosePressed?: () => void;
}>;

export type SkipLedgerSyncSlotProps = Readonly<{
  isOpen: boolean;
  onClose: () => void;
  /** The user closed it (header or backdrop), not code. */
  onClosePressed: () => void;
  /** The user chose "Enable sync" in the skip dialog (desktop dialog); the mobile drawer has no such button. */
  onGoBackPressed?: () => void;
  onActivate: () => void;
  onSkip: () => void;
  declineAction?: "goBack" | "enableSync";
  /** Set in a tracked funnel: the drawer then sends its pages with these. */
  trackingProps?: TrackingProps;
}>;

export type UnlockSheetSlotProps = Readonly<{
  deviceModelId: DeviceModelId;
  deviceName: string;
}>;

export type PowerOnSheetSlotProps = UnlockSheetSlotProps & Readonly<{ onQuit: () => void }>;

export type OnboardingDeviceModel = Readonly<{
  productName: string;
  /** Selects the device animation; null when the model has none. */
  actionModelId: DeviceActionModelId | null;
}>;

/** What only the app knows. The app builds it once and mounts it with the provider. */
export type DeviceOnboardingFlowPorts = Readonly<{
  getDeviceModel: (modelId: DeviceModelId) => OnboardingDeviceModel;
  /** The localized "contact support" article the support webview opens. */
  getContactSupportUrl: (locale: string) => string;
  setupInfoUrls: Readonly<{ faq: string; recoveryPhrase: string }>;
  isOsUpdateSupported?: (input: {
    modelId: DeviceModelId;
    wired: boolean;
    version: string;
  }) => boolean;
  isBleUpdateSupported: (device: OnboardingDevice, firmwareVersion: string) => boolean;
  isNewFirmwareUpdateUxSupported: (device: OnboardingDevice, firmwareVersion: string) => boolean;
  /** Android cannot update every device over Bluetooth: it then asks for a USB cable. */
  isAndroid: boolean;
  /** The counterfeit warning flag of the touchscreen devices, apart from the one of legacy Nanos. Defaults to false. */
  touchscreenCounterfeitWarningEnabled?: boolean;
  /** Slots for app drawers that the legacy onboarding and the firmware update also use. */
  renderCounterfeitWarning: (props: CounterfeitWarningSlotProps) => ReactNode;
  renderFirmwareUpdateAvailable: (props: FirmwareUpdateAvailableSlotProps) => ReactNode;
  /**
   * Whether the firmware offer is a sheet or dialog that covers the header, so the header quit
   * button is hidden while it is open. Set to false when the offer is shown inline or in previews.
   * Defaults to true.
   */
  firmwareOfferCoversHeader?: boolean;
  renderUnsupportedUpdate: (props: UnsupportedUpdateSlotProps) => ReactNode;
  /** The legacy Ledger Sync activation also uses this drawer, so it stays in the app. */
  renderSkipLedgerSync: (props: SkipLedgerSyncSlotProps) => ReactNode;
  /** The app's experimental header already takes the top inset of the screens. */
  hasExperimentalHeader: boolean;
  onOpenExperimentalSettings: () => void;
  /** Whether the new Settings are on, which decides where the error copy sends the user. */
  isNewSettingsEnabled: boolean;
  /** The `lwmOnboardingCounterfeitWarning` flag: legacy Nanos then see a warning first. */
  counterfeitWarningEnabled: boolean;
  /** Sheets that the funnel shows over any screen, built from app device states. */
  renderDeviceUnlockSheet: (props: UnlockSheetSlotProps) => ReactNode;
  renderPowerOnSheet: (props: PowerOnSheetSlotProps) => ReactNode;
  renderQuitConfirmation: (props: QuitConfirmationModel) => ReactNode;
}>;
