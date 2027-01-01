import React, { useEffect, useRef } from "react";
import { Pressable, Text } from "react-native";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { DeviceOnboardingFlowPorts } from "../model/ports";

const productNames: Partial<Record<DeviceModelId, string>> = {
  nanoS: "Ledger Nano S",
  nanoSP: "Ledger Nano S Plus",
  nanoX: "Ledger Nano X",
  stax: "Ledger Stax",
  flex: "Ledger Flex",
  apexp: "Ledger Nano Gen5",
};

/** Like the app's queued drawer: it reports a close when it hides or unmounts while requested. */
function FirmwareUpdateAvailable({
  isOpen,
  productName,
  firmwareVersion,
  onUpdate,
  onClose,
}: Readonly<{
  isOpen: boolean;
  productName: string;
  firmwareVersion: string;
  onUpdate: () => void;
  onClose: () => void;
}>) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const requestingRef = useRef(isOpen);
  useEffect(() => {
    if (requestingRef.current && !isOpen) onCloseRef.current();
    requestingRef.current = isOpen;
  }, [isOpen]);
  useEffect(
    () => () => {
      onCloseRef.current();
    },
    [],
  );

  if (!isOpen) return null;
  return (
    <>
      <Pressable testID="modal-close-button" onPress={onClose}>
        <Text>Close drawer</Text>
      </Pressable>
      <Text>{`${productName} OS update available`}</Text>
      <Text>{`Version ${firmwareVersion}`}</Text>
      <Pressable accessibilityRole="button" onPress={onUpdate}>
        <Text>Update now</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onUpdate}>
        <Text>See what's in the update</Text>
      </Pressable>
    </>
  );
}

const bluetoothUpdateMinimum = [2, 4, 0];

function isAtLeast(version: string, minimum: readonly number[]) {
  const parts = version.split(".").map(Number);
  for (let index = 0; index < minimum.length; index++) {
    const part = parts[index] ?? 0;
    if (part !== minimum[index]) return part > minimum[index];
  }
  return true;
}

/**
 * Ports for tests. The app drawers show as small views with the same wording and buttons, so a test
 * can see which one opened and press its actions.
 */
export const fakeUpdateSheetCopy = { close: "Close" } as const;

export function createFakePorts(
  overrides: Partial<DeviceOnboardingFlowPorts> = {},
): DeviceOnboardingFlowPorts {
  return {
    getDeviceModel: modelId => ({
      productName: productNames[modelId] ?? modelId,
      actionModelId: null,
    }),
    getContactSupportUrl: locale =>
      `https://support.ledger.com/${locale === "en" ? "" : `${locale}/`}article/4423020306705-zd`,
    setupInfoUrls: {
      faq: "https://support.ledger.com/",
      recoveryPhrase:
        "https://www.ledger.com/academy/crypto/what-is-a-recovery-phrase?utm_source=ledger_live_mobile&utm_medium=self_referral&utm_content=onboarding",
    },
    // Nano S, S Plus and X update over Bluetooth only from 2.4.0.
    isBleUpdateSupported: (device, version) =>
      !productNames[device.modelId]?.includes("Nano") || isAtLeast(version, bluetoothUpdateMinimum),
    isNewFirmwareUpdateUxSupported: () => true,
    isAndroid: false,
    renderCounterfeitWarning: ({ isOpen }) => (isOpen ? <Text>counterfeit-warning</Text> : null),
    renderFirmwareUpdateAvailable: props => <FirmwareUpdateAvailable {...props} />,
    renderUnsupportedUpdate: ({ isOpen, isUsbRequired, onClose, onClosePressed }) =>
      isOpen ? (
        <>
          <Text>{isUsbRequired ? "USB cable needed" : "Firmware Update"}</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              onClosePressed?.();
              onClose();
            }}
          >
            <Text>{fakeUpdateSheetCopy.close}</Text>
          </Pressable>
        </>
      ) : null,
    renderSkipLedgerSync: ({ isOpen, onClose, onClosePressed, onActivate, onSkip }) =>
      isOpen ? (
        <>
          <Pressable
            testID="modal-close-button"
            onPress={() => {
              onClosePressed();
              onClose();
            }}
          >
            <Text>Close drawer</Text>
          </Pressable>
          <Text>Are you sure?</Text>
          <Pressable accessibilityRole="button" onPress={onSkip}>
            <Text>Yes skip</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onActivate}>
            <Text>No, enable sync</Text>
          </Pressable>
        </>
      ) : null,
    hasExperimentalHeader: false,
    onOpenExperimentalSettings: () => undefined,
    isNewSettingsEnabled: false,
    counterfeitWarningEnabled: false,
    renderDeviceUnlockSheet: () => <Text>unlock-sheet</Text>,
    renderPowerOnSheet: ({ onQuit }) => (
      <Pressable accessibilityLabel="power-on-quit" onPress={onQuit}>
        <Text>power-on-sheet</Text>
      </Pressable>
    ),
    renderQuitConfirmation: ({ isOpen, stepName, onContinue, onLeave }) =>
      isOpen ? (
        <>
          <Text>{`quit-confirmation: ${stepName}`}</Text>
          <Pressable accessibilityLabel="quit-continue" onPress={onContinue}>
            <Text>Continue setup</Text>
          </Pressable>
          <Pressable accessibilityLabel="quit-leave" onPress={onLeave}>
            <Text>Leave</Text>
          </Pressable>
        </>
      ) : null,
    ...overrides,
  };
}
