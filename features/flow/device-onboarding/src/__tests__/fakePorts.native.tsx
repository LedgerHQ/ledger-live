import React from "react";
import { Text } from "react-native";
import type { DeviceModelId } from "@ledgerhq/device-management-kit";
import type { DeviceOnboardingFlowPorts } from "../model/ports";

const productNames: Partial<Record<DeviceModelId, string>> = {
  nanoS: "Ledger Nano S",
  nanoSP: "Ledger Nano S Plus",
  nanoX: "Ledger Nano X",
  stax: "Ledger Stax",
  flex: "Ledger Flex",
  apexp: "Ledger Nano Gen5",
};

/** Ports that render each app slot as a text marker, so a test can see which drawer opened. */
export function createFakePorts(
  overrides: Partial<DeviceOnboardingFlowPorts> = {},
): DeviceOnboardingFlowPorts {
  return {
    getDeviceModel: modelId => ({
      productName: productNames[modelId] ?? modelId,
      actionModelId: null,
    }),
    getContactSupportUrl: locale => `https://support.ledger.com/${locale}/contact-webview`,
    isBleUpdateSupported: () => true,
    isNewFirmwareUpdateUxSupported: () => true,
    isAndroid: false,
    renderCounterfeitWarning: ({ isOpen }) => (isOpen ? <Text>counterfeit-warning</Text> : null),
    renderFirmwareUpdateAvailable: ({ isOpen, firmwareVersion }) =>
      isOpen ? <Text>{`firmware-update-available ${firmwareVersion}`}</Text> : null,
    renderUnsupportedUpdate: ({ isOpen, isUsbRequired }) =>
      isOpen ? <Text>{`unsupported-update usb=${isUsbRequired}`}</Text> : null,
    ...overrides,
  };
}
