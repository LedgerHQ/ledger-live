import { DeviceModelId } from "@ledgerhq/types-devices";
import { renderHook, withFlagOverrides } from "tests/testSetup";
import { useRecoverNewSeedAvailable } from "./useRecoverNewSeedAvailable";

type Conditions = {
  recover?: boolean;
  recoverDisplayed?: boolean;
  modelId?: DeviceModelId | null;
};

function availableWith({
  recover = true,
  recoverDisplayed = true,
  modelId = DeviceModelId.stax,
}: Conditions = {}) {
  const initialState = withFlagOverrides({
    deviceOnboarding: { enabled: true, params: { recover } },
    protectServicesDesktop: { enabled: recoverDisplayed },
  });
  return renderHook(() => useRecoverNewSeedAvailable(modelId), { initialState }).result.current;
}

describe("useRecoverNewSeedAvailable", () => {
  it("is available when the param is on and Recover is displayed for the model", () => {
    expect(availableWith()).toBe(true);
  });

  it("is available by default for a Nano X", () => {
    expect(availableWith({ modelId: DeviceModelId.nanoX })).toBe(true);
  });

  it("is off when the recover param is off", () => {
    expect(availableWith({ recover: false })).toBe(false);
  });

  it("is off when Recover is not displayed", () => {
    expect(availableWith({ recoverDisplayed: false })).toBe(false);
  });

  it("is off for a device model Recover does not support", () => {
    expect(availableWith({ modelId: DeviceModelId.nanoS })).toBe(false);
  });

  it("is off without a device", () => {
    expect(availableWith({ modelId: null })).toBe(false);
  });
});
