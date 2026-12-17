import type { ReactElement } from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { dmkToLedgerDeviceIdMap } from "@ledgerhq/live-dmk-shared";
import { renderHook, withFlagOverrides } from "tests/testSetup";
import CounterfeitWarningDialog from "LLD/features/Onboarding/components/CounterfeitWarningDialog";
import { useDeviceOnboardingFlowPortsAdapter } from "./useDeviceOnboardingFlowPortsAdapter";

jest.mock("LLD/features/Onboarding/components/CounterfeitWarningDialog", () => ({
  __esModule: true,
  default: () => null,
}));

const counterfeitWarningProps = {
  isOpen: true,
  isSuspended: false,
  deviceModelId: DeviceModelId.NANO_X,
  onProceed: jest.fn(),
  onDismiss: jest.fn(),
};

function portsWith(flags: Parameters<typeof withFlagOverrides>[0] = {}) {
  return renderHook(() => useDeviceOnboardingFlowPortsAdapter(), {
    initialState: withFlagOverrides(flags),
  }).result.current;
}

describe("useDeviceOnboardingFlowPortsAdapter", () => {
  it("enables the counterfeit warning when lwdOnboardingCounterfeitWarning is on", () => {
    expect(
      portsWith({ lwdOnboardingCounterfeitWarning: { enabled: true } }).counterfeitWarningEnabled,
    ).toBe(true);
  });

  it("keeps the counterfeit warning off when lwdOnboardingCounterfeitWarning is off", () => {
    expect(
      portsWith({ lwdOnboardingCounterfeitWarning: { enabled: false } }).counterfeitWarningEnabled,
    ).toBe(false);
  });

  it("renders the Desktop counterfeit warning dialog with the open state and the mapped device model", () => {
    const element = portsWith().renderCounterfeitWarning(counterfeitWarningProps) as ReactElement;

    expect(element.type).toBe(CounterfeitWarningDialog);
    expect(element.props).toEqual(
      expect.objectContaining({
        open: true,
        deviceModelId: dmkToLedgerDeviceIdMap[DeviceModelId.NANO_X],
        isSuspended: false,
      }),
    );
  });
});
