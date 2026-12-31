import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { urls } from "~/config/urls";
import { toDeviceActionModelId } from "@features/platform-device-action-content";
import type { DeviceOnboardingFlowPorts } from "@features/flow-device-onboarding";

export const PREVIEW_MODELS = [
  { id: DeviceModelId.STAX, productName: "Ledger Stax", actionModelId: "stax" },
  { id: DeviceModelId.FLEX, productName: "Ledger Flex", actionModelId: "europa" },
  { id: DeviceModelId.NANO_X, productName: "Ledger Nano X", actionModelId: "nanoX" },
  { id: DeviceModelId.NANO_SP, productName: "Ledger Nano S Plus", actionModelId: "nanoSP" },
  { id: DeviceModelId.APEX, productName: "Ledger Nano Gen5", actionModelId: "apex" },
] as const;

export const previewPorts: DeviceOnboardingFlowPorts = {
  getDeviceModel: modelId => {
    const model = PREVIEW_MODELS.find(({ id }) => id === modelId);
    return {
      productName: model?.productName ?? modelId,
      actionModelId: toDeviceActionModelId(model?.actionModelId ?? modelId),
    };
  },
  getContactSupportUrl: () => "https://support.ledger.com",
  setupInfoUrls: { faq: urls.faq, recoveryPhrase: urls.whatIsARecoveryPhrase },
  isBleUpdateSupported: () => true,
  isNewFirmwareUpdateUxSupported: () => true,
  isAndroid: false,
  renderCounterfeitWarning: () => null,
  renderFirmwareUpdateAvailable: () => null,
  firmwareOfferCoversHeader: false,
  renderUnsupportedUpdate: () => null,
  renderSkipLedgerSync: () => null,
  hasExperimentalHeader: false,
  onOpenExperimentalSettings: () => undefined,
  isNewSettingsEnabled: false,
  counterfeitWarningEnabled: false,
  renderDeviceUnlockSheet: () => null,
  renderPowerOnSheet: () => null,
  renderQuitConfirmation: () => null,
};
