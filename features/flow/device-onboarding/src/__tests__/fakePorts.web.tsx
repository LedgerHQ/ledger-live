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

export function createFakePorts(
  overrides: Partial<DeviceOnboardingFlowPorts> = {},
): DeviceOnboardingFlowPorts {
  return {
    getDeviceModel: modelId => ({
      productName: productNames[modelId] ?? modelId,
      actionModelId: null,
    }),
    getContactSupportUrl: () => "https://support.ledger.com",
    setupInfoUrls: {
      faq: "https://support.ledger.com",
      recoveryPhrase: "https://www.ledger.com/academy/crypto/what-is-a-recovery-phrase",
    },
    isBleUpdateSupported: () => true,
    isNewFirmwareUpdateUxSupported: () => true,
    isAndroid: false,
    renderCounterfeitWarning: () => null,
    renderFirmwareUpdateAvailable: () => null,
    renderUnsupportedUpdate: () => null,
    renderSkipLedgerSync: () => null,
    hasExperimentalHeader: false,
    onOpenExperimentalSettings: () => undefined,
    isNewSettingsEnabled: false,
    counterfeitWarningEnabled: false,
    renderDeviceUnlockSheet: () => null,
    renderPowerOnSheet: () => null,
    renderQuitConfirmation: () => null,
    ...overrides,
  };
}
