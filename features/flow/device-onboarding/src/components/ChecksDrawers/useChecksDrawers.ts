import { useCallback, useMemo, useState } from "react";
import { track } from "@shared/analytics";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import { useTranslation } from "@shared/i18n";
import { useOpenLink, useUrlLocalizer } from "@shared/linking";
import {
  onboardingButtons,
  onboardingPages,
  withSource,
  type FunnelProps,
  type OnboardingPage,
  type TrackingProps,
} from "@features/platform-device-onboarding-analytics";
import type {
  ChecksScreenState,
  GenuineErrorKind,
  OnboardingDevice,
  UpdateStep,
} from "../../types";
import type { DeviceOnboardingFlowPorts, UnsupportedUpdateSlotProps } from "../../model/ports";
import { useDeviceOnboardingFlowPorts } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { checksDrawerUrls } from "./urls";

export type AllowSheetProps = Readonly<{
  deviceModelId: DeviceModelId;
  deviceName: string;
  isOpen: boolean;
  onClose?: () => void;
}>;

export type FirmwareUpdateDrawerProps = Readonly<{
  isOpen: boolean;
  onUpdate: () => void;
  onClose: () => void;
  productName: string;
  firmwareVersion: string;
}>;

export type UnsupportedUpdateDrawerProps = UnsupportedUpdateSlotProps &
  Readonly<{ mounted: boolean }>;

type RecoverableErrorKind = Exclude<GenuineErrorKind, "notGenuine">;

export type DrawerTracking = Readonly<{
  trackName?: string;
  trackCategory?: string;
  trackProps?: TrackingProps;
}>;

export type ErrorDrawerProps = Readonly<{
  tracking: DrawerTracking;
  isOpen: boolean;
  kind: RecoverableErrorKind;
  productName: string;
  onRetry: () => void;
  onCancel: () => void;
  /** Replaces cancel when the failed check is the firmware one the user may skip. */
  onSkip?: () => void;
  onClose: () => void;
  onContactSupport: () => void;
  onGoToSettings: () => void;
}>;

export type NotGenuineDrawerProps = Readonly<{
  tracking: DrawerTracking;
  isOpen: boolean;
  productName: string;
  onClose: () => void;
  /** The user pressed the header close, not code. */
  onClosePressed: () => void;
  onContactSupport: () => void;
}>;

export type ChecksDrawerProps = Readonly<{
  allowSheet: AllowSheetProps;
  firmwareUpdate: FirmwareUpdateDrawerProps;
  unsupportedUpdate: UnsupportedUpdateDrawerProps;
  errorDrawer: ErrorDrawerProps;
  notGenuineDrawer: NotGenuineDrawerProps;
}>;

type OfferedUpdate = { current: string; available: string };

type ChecksErrorDrawersInput = Readonly<{
  device: OnboardingDevice;
  state: ChecksScreenState | null;
  error: { kind: GenuineErrorKind } | null;
  onRetry: () => void;
  onCloseSheet: () => void;
  onErrorCancel: () => void;
  onSkipFirmwareCheck?: () => void;
  onAllowDismiss: () => void;
  onNotGenuineClose: () => void;
  onOpenExperimentalSettings: () => void;
  /** Set in a tracked funnel: the drawers then send the funnel page names with these props. */
  funnelProps?: FunnelProps | null;
  suspendSheets?: boolean;
}>;

type FirmwareUpdateRequestInput = Readonly<{
  device: OnboardingDevice;
  update: OfferedUpdate | null;
  phase?: NonNullable<UnsupportedUpdateSlotProps["osUpdate"]>["phase"];
  onAcceptUpdate: () => void;
  onContinueWithoutUpdate?: () => void;
  onRequestUpdate?: () => void;
  /** Runs when the user closes the unsupported-update sheet, not when code hides it. */
  onUnsupportedClosePressed?: () => void;
  suspendSheets?: boolean;
  /**
   * The update an unseeded Nano held back until it was seeded. Asking for a USB cable would break
   * the setup the user just finished, so Bluetooth that cannot update says it is not possible.
   */
  updateAfterSetup?: boolean;
}>;

type ChecksDrawerInput = ChecksErrorDrawersInput &
  Readonly<{
    update: OfferedUpdate | null;
    onAcceptUpdate: () => void;
    onContinueWithoutUpdate?: () => void;
    onRequestUpdate?: () => void;
    onUpdateSheetClosed?: () => void;
    updateAfterSetup?: boolean;
  }>;

const recoverableErrorPage = "Error: unknown error";

const providerErrorPage = "Error: Device OS version not recognized";
const providerSettingsPage = "Error: Ledger Stax OS version not recognized";

function trackRecoverableButton(
  button: string,
  page: string,
  kind: RecoverableErrorKind,
  funnelProps: FunnelProps | null | undefined,
) {
  if (!funnelProps) {
    track("button_clicked", { button, page });
    return;
  }
  trackFunnelDrawerClick(button, funnelErrorPage(kind), funnelProps);
}

/** A drawer does not become the current page, so its clicks name it as `page`. */
function trackFunnelDrawerClick(button: string, page: OnboardingPage, funnelProps: FunnelProps) {
  track("button_clicked", { ...withSource(funnelProps), button, page });
}

function funnelErrorPage(kind: RecoverableErrorKind) {
  return kind === "declined"
    ? onboardingPages.genuineCheckRefused
    : onboardingPages.genuineCheckError;
}

function errorDrawerTracking(
  kind: RecoverableErrorKind,
  funnelProps: FunnelProps | null | undefined,
): DrawerTracking {
  if (!funnelProps) {
    return { trackName: kind === "provider" ? providerErrorPage : recoverableErrorPage };
  }
  return { trackCategory: funnelErrorPage(kind), trackProps: funnelProps };
}

function notGenuineDrawerTracking(funnelProps: FunnelProps | null | undefined): DrawerTracking {
  if (!funnelProps) return { trackCategory: "Device not genuine" };
  return {
    trackCategory: onboardingPages.genuineCheckError,
    trackProps: funnelProps,
  };
}

function toUpdateStep(
  offered: boolean,
  offerOpen: boolean,
  unsupportedOpen: boolean,
  usbRequired: boolean,
  suspendSheets: boolean,
): UpdateStep | null {
  if (suspendSheets) return null;
  if (unsupportedOpen) return usbRequired ? "unsupportedUsbDrawer" : "unsupportedNotEligibleDrawer";
  if (!offered) return null;
  return offerOpen ? "offerSheet" : "decisionScreen";
}

function recoverableKindOf(error: ChecksDrawerInput["error"]): RecoverableErrorKind | null {
  if (!error || error.kind === "notGenuine") return null;
  return error.kind;
}

function firmwareEligibility(
  ports: DeviceOnboardingFlowPorts,
  device: OnboardingDevice,
  current: string,
  updateAfterSetup: boolean,
) {
  const newUxSupported = ports.isNewFirmwareUpdateUxSupported(device, current);
  const bleSupported = ports.isBleUpdateSupported(device, current);

  return {
    canUpdate: newUxSupported && (device.wired || bleSupported),
    isUsbRequired: ports.isAndroid && newUxSupported && !bleSupported && !updateAfterSetup,
  };
}

function dismissIfOpen(suspendSheets: boolean, open: boolean, close: () => void) {
  if (suspendSheets || !open) return;
  close();
}

function sheetOpen(active: boolean, suspendSheets: boolean) {
  return active && !suspendSheets;
}

function productNameOf(ports: DeviceOnboardingFlowPorts, device: OnboardingDevice) {
  return ports.getDeviceModel(device.modelId).productName || device.modelId;
}

function updateKeyOf(update: OfferedUpdate | null) {
  return update ? `${update.current}|${update.available}` : "";
}

/**
 * Starts the OS update when the device can take it, and otherwise opens the unsupported-update
 * sheet for the offered version.
 */
export function useFirmwareUpdateRequest({
  device,
  update,
  phase = "afterSetup",
  onAcceptUpdate,
  onContinueWithoutUpdate,
  onRequestUpdate,
  onUnsupportedClosePressed,
  suspendSheets = false,
  updateAfterSetup = false,
}: FirmwareUpdateRequestInput): Readonly<{
  requestUpdate: () => void;
  unsupportedUpdate: UnsupportedUpdateDrawerProps;
}> {
  const ports = useDeviceOnboardingFlowPorts();
  const [unsupportedFor, setUnsupportedFor] = useState<string | null>(null);
  const updateKey = updateKeyOf(update);
  const legacyEligibility =
    update && !ports.isOsUpdateSupported
      ? firmwareEligibility(ports, device, update.current, updateAfterSetup)
      : null;
  const isUnsupportedUpdateOpen = unsupportedFor === updateKey && updateKey !== "";
  const { modelId, wired } = device;

  return {
    requestUpdate: () => {
      if (!update) return;
      if (
        ports.isOsUpdateSupported &&
        !ports.isOsUpdateSupported({ modelId, wired, version: update.current })
      ) {
        setUnsupportedFor(updateKey);
        return;
      }
      onRequestUpdate?.();
      if (legacyEligibility && !legacyEligibility.canUpdate) setUnsupportedFor(updateKey);
      else onAcceptUpdate();
    },
    unsupportedUpdate: {
      isOpen: sheetOpen(isUnsupportedUpdateOpen, suspendSheets),
      mounted: isUnsupportedUpdateOpen,
      isUsbRequired: legacyEligibility?.isUsbRequired ?? false,
      osUpdate:
        ports.isOsUpdateSupported && update ? { modelId, wired, phase, ...update } : undefined,
      productName: productNameOf(ports, device),
      onClose: () => {
        if (suspendSheets || !isUnsupportedUpdateOpen) return;
        setUnsupportedFor(null);
        if (ports.isOsUpdateSupported) onContinueWithoutUpdate?.();
      },
      onClosePressed: onUnsupportedClosePressed,
    },
  };
}

/** The allow, recoverable error and not-genuine sheets of the checks. */
export function useChecksErrorDrawers({
  device,
  state,
  error,
  onRetry,
  onCloseSheet,
  onErrorCancel,
  onSkipFirmwareCheck,
  onAllowDismiss,
  onNotGenuineClose,
  onOpenExperimentalSettings,
  funnelProps,
  suspendSheets = false,
}: ChecksErrorDrawersInput): Pick<
  ChecksDrawerProps,
  "allowSheet" | "errorDrawer" | "notGenuineDrawer"
> {
  const ports = useDeviceOnboardingFlowPorts();
  const { i18n } = useTranslation();
  const openLink = useOpenLink();
  const localizeUrl = useUrlLocalizer();
  const productName = productNameOf(ports, device);
  const openSupport = useCallback(
    () => openLink(localizeUrl(checksDrawerUrls.contactSupport)),
    [openLink, localizeUrl],
  );
  const recoverableKind = recoverableKindOf(error);
  const [retainedRecoverableKind, setRetainedRecoverableKind] = useState(recoverableKind);
  if (recoverableKind && recoverableKind !== retainedRecoverableKind) {
    setRetainedRecoverableKind(recoverableKind);
  }
  const errorDrawerKind = recoverableKind ?? retainedRecoverableKind ?? "unknown";
  const retry = useCallback(() => {
    const retryAfterRefusal = funnelProps && errorDrawerKind === "declined";
    const button = retryAfterRefusal ? onboardingButtons.retryGenuineCheck : "Try again";
    trackRecoverableButton(button, recoverableErrorPage, errorDrawerKind, funnelProps);
    onRetry();
  }, [errorDrawerKind, onRetry, funnelProps]);
  const cancel = useCallback(() => {
    trackRecoverableButton(
      "Cancel",
      errorDrawerKind === "provider" ? providerErrorPage : recoverableErrorPage,
      errorDrawerKind,
      funnelProps,
    );
    onErrorCancel();
  }, [errorDrawerKind, onErrorCancel, funnelProps]);
  const skip = useMemo(
    () =>
      onSkipFirmwareCheck
        ? () => {
            trackRecoverableButton(
              "Skip Ledger OS update",
              recoverableErrorPage,
              errorDrawerKind,
              funnelProps,
            );
            onSkipFirmwareCheck();
          }
        : undefined,
    [errorDrawerKind, onSkipFirmwareCheck, funnelProps],
  );
  const onContactSupport = useCallback(() => {
    trackRecoverableButton(
      "Contact Ledger Support",
      recoverableErrorPage,
      errorDrawerKind,
      funnelProps,
    );
    openSupport();
  }, [errorDrawerKind, openSupport, funnelProps]);
  const onContactNotGenuineSupport = useCallback(() => {
    const button = "Contacting support about non genuine device";
    if (funnelProps) {
      trackFunnelDrawerClick(button, onboardingPages.genuineCheckError, funnelProps);
    } else {
      track("button_clicked", { button });
    }
    openLink(ports.getContactSupportUrl(i18n.language));
  }, [openLink, ports, i18n.language, funnelProps]);
  const onNotGenuineClosePressed = useCallback(() => {
    if (!funnelProps) return;
    trackFunnelDrawerClick(onboardingButtons.close, onboardingPages.genuineCheckError, funnelProps);
  }, [funnelProps]);
  const onGoToSettings = useCallback(() => {
    trackRecoverableButton("Go to settings", providerSettingsPage, errorDrawerKind, funnelProps);
    onOpenExperimentalSettings();
  }, [errorDrawerKind, onOpenExperimentalSettings, funnelProps]);
  const [allowClosed, setAllowClosed] = useState(false);
  if ((state !== "awaitingAllow" || suspendSheets) && allowClosed) setAllowClosed(false);
  const allowOpen = state === "awaitingAllow" && !allowClosed && !suspendSheets;

  return {
    allowSheet: {
      deviceModelId: device.modelId,
      deviceName: device.name ?? "",
      isOpen: allowOpen,
      onClose: allowOpen
        ? () => {
            setAllowClosed(true);
            onAllowDismiss();
          }
        : undefined,
    },
    errorDrawer: {
      isOpen: sheetOpen(recoverableKind !== null, suspendSheets),
      kind: errorDrawerKind,
      tracking: errorDrawerTracking(errorDrawerKind, funnelProps),
      productName,
      onRetry: retry,
      onCancel: cancel,
      onSkip: skip,
      onClose: () => dismissIfOpen(suspendSheets, recoverableKind !== null, onCloseSheet),
      onContactSupport,
      onGoToSettings,
    },
    notGenuineDrawer: {
      isOpen: sheetOpen(error?.kind === "notGenuine", suspendSheets),
      tracking: notGenuineDrawerTracking(funnelProps),
      productName,
      onClose: () => dismissIfOpen(suspendSheets, error?.kind === "notGenuine", onNotGenuineClose),
      onClosePressed: onNotGenuineClosePressed,
      onContactSupport: onContactNotGenuineSupport,
    },
  };
}

/** Every sheet of the seeded checks screen, with the legacy OS update drawer. */
export function useChecksDrawers({
  update,
  onAcceptUpdate,
  onContinueWithoutUpdate,
  onRequestUpdate,
  onUpdateSheetClosed,
  updateAfterSetup = false,
  ...input
}: ChecksDrawerInput): ChecksDrawerProps & {
  headerQuitHidden: boolean;
  reopenFirmwareOffer: () => void;
  requestUpdate: () => void;
  updateStep: UpdateStep | null;
} {
  const suspendSheets = input.suspendSheets ?? false;
  const ports = useDeviceOnboardingFlowPorts();
  const errorDrawers = useChecksErrorDrawers(input);
  const { requestUpdate, unsupportedUpdate } = useFirmwareUpdateRequest({
    device: input.device,
    update,
    onAcceptUpdate,
    onContinueWithoutUpdate,
    onRequestUpdate,
    onUnsupportedClosePressed: onUpdateSheetClosed,
    suspendSheets,
    updateAfterSetup,
  });
  const [dismissedOfferKey, setDismissedOfferKey] = useState<string | null>(null);
  const updateKey = updateKeyOf(update);
  const offered = input.state === "updating" && update !== null;
  const offerDismissed = dismissedOfferKey === updateKey;
  const offerOpen = offered && !offerDismissed && !unsupportedUpdate.mounted && !suspendSheets;

  return {
    ...errorDrawers,
    headerQuitHidden: offered && !offerDismissed && ports.firmwareOfferCoversHeader !== false,
    reopenFirmwareOffer: () => setDismissedOfferKey(null),
    requestUpdate,
    updateStep: toUpdateStep(
      offered,
      offerOpen,
      unsupportedUpdate.mounted,
      unsupportedUpdate.isUsbRequired,
      suspendSheets,
    ),
    firmwareUpdate: {
      isOpen: offerOpen,
      firmwareVersion: update?.available ?? "",
      productName: productNameOf(ports, input.device),
      onUpdate: requestUpdate,
      onClose: () => {
        // onClose also fires after a close by code, when the offer is no longer open.
        if (!offerOpen) return;
        onUpdateSheetClosed?.();
        setDismissedOfferKey(updateKey);
      },
    },
    unsupportedUpdate,
  };
}
