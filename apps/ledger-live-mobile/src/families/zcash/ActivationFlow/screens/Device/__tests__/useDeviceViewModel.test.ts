import type { State } from "~/reducers/types";
import { renderHook, act } from "@tests/test-renderer";
import { track } from "@shared/analytics";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import { ScreenName } from "~/const";
import { useDeviceViewModel, type DeviceProps } from "../useDeviceViewModel";

const mockSetExportedKey = jest.fn();

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useFocusEffect: jest.fn(),
}));
jest.mock("~/hooks/deviceActions", () => ({ useAppDeviceAction: () => ({}) }));
jest.mock("@ledgerhq/live-common/bridge/index", () => ({ getAccountBridge: jest.fn() }));
jest.mock("../../../ActivationFlowContext", () => ({
  useActivationFlow: () => ({ setExportedKey: mockSetExportedKey }),
}));

const account = {
  id: "acc-1",
  type: "Account",
  currency: { id: "zcash" },
  freshAddressPath: "44'/133'/0'/0/0",
};
const navigation = { replace: jest.fn(), getParent: jest.fn() };
const props = { navigation, route: { params: { accountId: "acc-1" } } } as unknown as DeviceProps;
const stax = { modelId: "stax", deviceId: "dev-1" };

const render = () =>
  renderHook(() => useDeviceViewModel(props), {
    overrideInitialState: (state: State) => ({
      ...state,
      accounts: { ...state.accounts, active: [account] as State["accounts"]["active"] },
    }),
  });

const mockBridge = (bridge: object) =>
  jest.mocked(getAccountBridge).mockResolvedValue(bridge as never);

const named = (name: string) => Object.assign(new Error(name), { name });

describe("useDeviceViewModel", () => {
  beforeEach(() => jest.clearAllMocks());

  it("stores the key and address then replaces to the confirmation step", async () => {
    mockBridge({
      getFullViewingKey: jest.fn().mockResolvedValue({ viewKey: "uview1" }),
      deriveShieldedAddress: jest.fn().mockResolvedValue("u1addr"),
    });
    const { result } = render();

    await act(() => result.current.onAppResult({ device: stax } as never));

    expect(mockSetExportedKey).toHaveBeenCalledWith("uview1", "u1addr");
    expect(navigation.replace).toHaveBeenCalledWith(ScreenName.ZcashActivationConfirmation, {
      accountId: "acc-1",
    });
  });

  it("shows the retry screen and keeps nothing when the derivation fails", async () => {
    mockBridge({
      getFullViewingKey: jest.fn().mockResolvedValue({ viewKey: "uview1" }),
      deriveShieldedAddress: jest.fn().mockRejectedValue(new Error("derive")),
    });
    const { result } = render();

    await act(() => result.current.onAppResult({ device: stax } as never));

    expect(result.current.error?.message).toBe("derive");
    expect(mockSetExportedKey).not.toHaveBeenCalled();
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it.each([
    ["UserRefusedOnDevice", "user_refused"],
    ["DisconnectedDevice", "device_error"],
    ["WrongAppForCurrency", "app_error"],
  ])("tracks %s as %s and shows the error", async (name, reason) => {
    mockBridge({ getFullViewingKey: jest.fn().mockRejectedValue(named(name)) });
    const { result } = render();

    await act(() => result.current.onAppResult({ device: stax } as never));

    expect(result.current.error?.name).toBe(name);
    expect(track).toHaveBeenCalledWith("zcash_private_balance_enable_failed", {
      flow: "exportUfvk",
      currency: "zcash",
      reason,
    });
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it("tracks a device connection failure and leaves its recovery to the device modal", () => {
    const { result } = render();

    act(() => result.current.onDeviceActionError(named("LatestFirmwareVersionRequired")));

    expect(track).toHaveBeenCalledWith(
      "zcash_private_balance_enable_failed",
      expect.objectContaining({ reason: "unknown" }),
    );
    expect(result.current.error).toBeNull();
  });

  it("refuses a Nano S without calling the bridge", async () => {
    const { result } = render();

    await act(() =>
      result.current.onAppResult({ device: { modelId: "nanoS", deviceId: "dev-2" } } as never),
    );

    expect(getAccountBridge).not.toHaveBeenCalled();
    expect(result.current.error?.name).toBe("ZcashShieldedNotSupportedOnDevice");
  });

  it("sends one request per attempt and allows a new one after retry", async () => {
    const getFullViewingKey = jest.fn().mockRejectedValue(named("DisconnectedDevice"));
    mockBridge({ getFullViewingKey });
    const { result } = render();

    await act(async () => {
      await result.current.onAppResult({ device: stax } as never);
      await result.current.onAppResult({ device: stax } as never);
    });
    expect(getFullViewingKey).toHaveBeenCalledTimes(1);

    act(() => result.current.onRetry());
    expect(result.current.error).toBeNull();

    await act(() => result.current.onAppResult({ device: stax } as never));
    expect(getFullViewingKey).toHaveBeenCalledTimes(2);
  });
});
