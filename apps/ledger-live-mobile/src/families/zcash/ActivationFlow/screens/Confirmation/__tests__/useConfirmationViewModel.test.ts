import { renderHook, act } from "@tests/test-renderer";
import { track } from "@shared/analytics";
import { DEFAULT_ZCASH_PRIVATE_INFO } from "@ledgerhq/coin-zcash/constants";
import { useConfirmationViewModel, type ConfirmationProps } from "../useConfirmationViewModel";

const mockDispatch = jest.fn();

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));
jest.mock("~/context/hooks", () => ({
  ...jest.requireActual("~/context/hooks"),
  useDispatch: () => mockDispatch,
}));
jest.mock("../../../ActivationFlowContext", () => ({
  useActivationFlow: () => ({
    ufvk: "uview1-secret-key",
    birthday: "2026-10-01",
    shieldedAddress: "u1-secret-address",
    syncFromZero: false,
  }),
}));

const goBack = jest.fn();
const props = {
  navigation: { getParent: () => ({ goBack }) },
  route: { params: { accountId: "acc-1" } },
} as unknown as ConfirmationProps;

const dispatchedPrivateInfo = () => {
  const { payload } = mockDispatch.mock.calls[0][0];
  expect(payload.accountId).toBe("acc-1");
  return payload.updater({ id: "acc-1", privateInfo: DEFAULT_ZCASH_PRIVATE_INFO }).privateInfo;
};

describe("useConfirmationViewModel", () => {
  beforeEach(() => jest.clearAllMocks());

  it("writes ready and the exported values for start sync now", () => {
    const { result } = renderHook(() => useConfirmationViewModel(props));

    act(() => result.current.onStartSync());

    expect(dispatchedPrivateInfo()).toMatchObject({
      syncState: "ready",
      ufvk: "uview1-secret-key",
      birthday: "2026-10-01",
      shieldedAddress: "u1-secret-address",
    });
  });

  it("writes ready for later too, so the next sync picks the account up", () => {
    const { result } = renderHook(() => useConfirmationViewModel(props));

    act(() => result.current.onLater());

    expect(dispatchedPrivateInfo()).toMatchObject({ syncState: "ready", lastSyncError: null });
  });

  it("tracks the booleans only", () => {
    const { result } = renderHook(() => useConfirmationViewModel(props));

    act(() => result.current.onStartSync());

    expect(track).toHaveBeenCalledWith("zcash_private_balance_enabled", {
      flow: "exportUfvk",
      currency: "zcash",
      syncFromZero: false,
      startSyncNow: true,
    });
  });

  it("closes the flow after writing", () => {
    const { result } = renderHook(() => useConfirmationViewModel(props));

    act(() => result.current.onLater());

    expect(goBack).toHaveBeenCalledTimes(1);
  });
});
