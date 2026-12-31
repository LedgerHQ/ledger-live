import type { State } from "~/reducers/types";
import { renderHook, act } from "@tests/test-renderer";
import { getAccountBridge } from "@ledgerhq/live-common/bridge/index";
import type { BirthdayProps } from "../screens/Birthday/useBirthdayViewModel";
import { useBirthdayViewModel } from "../screens/Birthday/useBirthdayViewModel";
import { useUfvkViewModel, type UfvkProps } from "../screens/Ufvk/useUfvkViewModel";
import { useDeviceViewModel, type DeviceProps } from "../screens/Device/useDeviceViewModel";
import {
  useConfirmationViewModel,
  type ConfirmationProps,
} from "../screens/Confirmation/useConfirmationViewModel";

const UFVK = "uview1-very-secret-key";
const mockDispatch = jest.fn();
const flow: {
  birthday: string;
  syncFromZero: boolean;
  ufvk: string;
  shieldedAddress: string | null;
} = { birthday: "2026-10-01", syncFromZero: false, ufvk: "", shieldedAddress: null };

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useFocusEffect: jest.fn(),
}));
jest.mock("~/context/hooks", () => ({
  ...jest.requireActual("~/context/hooks"),
  useDispatch: () => mockDispatch,
}));
jest.mock("~/hooks/deviceActions", () => ({ useAppDeviceAction: () => ({}) }));
jest.mock("@ledgerhq/live-common/bridge/index", () => ({ getAccountBridge: jest.fn() }));
jest.mock("../hooks/useBirthdayBlockHeight", () => ({ useBirthdayBlockHeight: () => null }));
jest.mock("../ActivationFlowContext", () => ({
  useActivationFlow: () => ({
    ...flow,
    setBirthday: jest.fn(),
    setSyncFromZero: jest.fn(),
    setExportedKey: (ufvk: string, address: string | null) => {
      flow.ufvk = ufvk;
      flow.shieldedAddress = address;
    },
  }),
}));

const account = {
  id: "acc-1",
  type: "Account",
  currency: { id: "zcash" },
  freshAddressPath: "44'/133'/0'/0/0",
};
const accountsState = (state: State) => ({
  ...state,
  accounts: { ...state.accounts, active: [account] as State["accounts"]["active"] },
});
const route = { params: { accountId: "acc-1" } };

describe("Zcash activation flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(flow, { ufvk: "", shieldedAddress: null });
  });

  it("writes nothing to the account before the confirmation step", async () => {
    const navigation = {
      navigate: jest.fn(),
      replace: jest.fn(),
      getParent: jest.fn(),
      setOptions: jest.fn(),
      addListener: jest.fn(() => () => {}),
    };
    jest.mocked(getAccountBridge).mockResolvedValue({
      getFullViewingKey: jest.fn().mockResolvedValue({ viewKey: UFVK }),
      deriveShieldedAddress: jest.fn().mockResolvedValue("u1addr"),
    } as never);

    const birthday = renderHook(
      () => useBirthdayViewModel({ navigation, route } as unknown as BirthdayProps),
      { overrideInitialState: accountsState },
    );
    act(() => birthday.result.current.onContinue());

    const ufvk = renderHook(() => useUfvkViewModel({ navigation, route } as unknown as UfvkProps));
    act(() => ufvk.result.current.onContinue());

    const device = renderHook(
      () => useDeviceViewModel({ navigation, route } as unknown as DeviceProps),
      { overrideInitialState: accountsState },
    );
    await act(() =>
      device.result.current.onAppResult({ device: { modelId: "stax", deviceId: "d" } } as never),
    );

    expect(mockDispatch).not.toHaveBeenCalled();
  });

  it("keeps the key out of every route param", async () => {
    const navigation = {
      navigate: jest.fn(),
      replace: jest.fn(),
      getParent: jest.fn(),
      setOptions: jest.fn(),
      addListener: jest.fn(() => () => {}),
    };
    jest.mocked(getAccountBridge).mockResolvedValue({
      getFullViewingKey: jest.fn().mockResolvedValue({ viewKey: UFVK }),
      deriveShieldedAddress: jest.fn().mockResolvedValue("u1addr"),
    } as never);

    const device = renderHook(
      () => useDeviceViewModel({ navigation, route } as unknown as DeviceProps),
      { overrideInitialState: accountsState },
    );
    await act(() =>
      device.result.current.onAppResult({ device: { modelId: "stax", deviceId: "d" } } as never),
    );

    expect(JSON.stringify(navigation.replace.mock.calls)).not.toContain(UFVK);
  });

  it("writes the exported key once the user confirms", async () => {
    const goBack = jest.fn();
    const navigation = { getParent: () => ({ goBack }) };
    flow.ufvk = UFVK;

    const confirmation = renderHook(() =>
      useConfirmationViewModel({ navigation, route } as unknown as ConfirmationProps),
    );
    act(() => confirmation.result.current.onStartSync());

    const { payload } = mockDispatch.mock.calls[0][0];
    expect(payload.updater({ id: "acc-1" }).privateInfo).toMatchObject({
      ufvk: UFVK,
      syncState: "ready",
    });
  });
});
