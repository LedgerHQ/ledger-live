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

const bluetoothUpdateMinimum = [2, 4, 0];

function isAtLeast(version: string, minimum: readonly number[]) {
  const parts = version.split(".").map(Number);
  for (let index = 0; index < minimum.length; index++) {
    const part = parts[index] ?? 0;
    if (part !== minimum[index]) return part > minimum[index];
  }
  return true;
}

/** Ports that render each app slot as a text marker, so a test can see which drawer opened. */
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
    // Nano S, S Plus and X update over Bluetooth only from 2.4.0.
    isBleUpdateSupported: (device, version) =>
      !productNames[device.modelId]?.includes("Nano") || isAtLeast(version, bluetoothUpdateMinimum),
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
