import { DeviceModelId } from "@ledgerhq/devices";
import { act, renderHook } from "tests/testSetup";
import { useSelector } from "LLD/hooks/redux";
import {
  hasCompletedOnboardingSelector,
  hasOnboardedDeviceSelector,
  INITIAL_STATE,
} from "~/renderer/reducers/settings";
import { useForgetDevices } from "./useForgetDevices";

describe("useForgetDevices", () => {
  it("should forget the onboarded device and keep the onboarding done", () => {
    const { result } = renderHook(
      () => ({
        forget: useForgetDevices(),
        hasCompletedOnboarding: useSelector(hasCompletedOnboardingSelector),
        hasOnboardedDevice: useSelector(hasOnboardedDeviceSelector),
      }),
      {
        initialState: {
          settings: {
            ...INITIAL_STATE,
            hasCompletedOnboarding: true,
            lastOnboardedDevice: { deviceId: "", modelId: DeviceModelId.stax, wired: true },
          },
        },
      },
    );
    expect(result.current.hasCompletedOnboarding).toBe(true);
    expect(result.current.hasOnboardedDevice).toBe(true);

    act(() => result.current.forget());

    expect(result.current.hasCompletedOnboarding).toBe(true);
    expect(result.current.hasOnboardedDevice).toBe(false);
  });
});
