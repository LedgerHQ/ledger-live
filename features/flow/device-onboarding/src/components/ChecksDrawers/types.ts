import type { ReactNode } from "react";
import type { InfoStateCta } from "@shared/ui-info-state";
import type {
  FirmwareUpdateAvailableSlotProps,
  OnboardingDeviceModel,
  UnsupportedUpdateSlotProps,
} from "../../model/ports";
import type { ChecksDrawerProps, DrawerTracking } from "./useChecksDrawers";

export type ChecksDrawerTestIds = Readonly<{
  allowSheet: string;
  declinedSheet: string;
  networkSheet: string;
  unknownSheet: string;
  providerSheet: string;
  notGenuineSheet: string;
}>;

export type ChecksDrawersProps = Omit<ChecksDrawerProps, "allowSheet" | "firmwareUpdate"> &
  Readonly<{
    allowSheet?: ChecksDrawerProps["allowSheet"];
    firmwareUpdate?: ChecksDrawerProps["firmwareUpdate"];
    testIds: ChecksDrawerTestIds;
    /** Web only: false removes the error dialogs' close control and ignores Escape and outside clicks. */
    dismissible?: boolean;
  }>;

export type ChecksInfoSheet = DrawerTracking &
  Readonly<{
    isOpen: boolean;
    testID: string;
    preset: "info" | "error";
    title: string;
    description?: string;
    primaryCta: InfoStateCta;
    secondaryCta?: InfoStateCta;
    onDismiss: () => void;
    showCloseButton?: boolean;
    onHeaderClosePressed?: () => void;
  }>;

export type ChecksDrawersViewProps = ChecksDrawersProps &
  Readonly<{
    errorSheet: ChecksInfoSheet;
    notGenuineSheet: ChecksInfoSheet;
    /** The model of the allow sheet's device: its animation and product name. */
    allowSheetDevice: OnboardingDeviceModel;
    renderFirmwareUpdateAvailable: (props: FirmwareUpdateAvailableSlotProps) => ReactNode;
    renderUnsupportedUpdate: (props: UnsupportedUpdateSlotProps) => ReactNode;
    copy: ChecksDrawersCopy;
  }>;

export type ChecksDrawersCopy = Readonly<{
  close: string;
  retry: string;
  continueOnDeviceTitle: string;
  continueOnDeviceDescription: string;
  declinedTitle: string;
  networkTitle: string;
  networkDescription: string;
  contactSupport: string;
  unknownTitle: string;
  unknownDescription: string;
  retryCta: string;
  skipUpdate: string;
  cancelSetup: string;
  providerTitle: string;
  providerDescription: string;
  goToSettings: string;
  notGenuineTitle: string;
  notGenuineDescription: string;
  notGenuineSupport: string;
}>;
