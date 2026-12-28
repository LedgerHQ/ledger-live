import { renderHook, act } from "@tests/test-renderer";
import { ZCASH_ACTIVATION_DATE_STRING } from "@ledgerhq/coin-zcash/constants";
import { ScreenName } from "~/const";
import { localToday } from "../../../activation";
import { useBirthdayViewModel, type BirthdayProps } from "../useBirthdayViewModel";

const mockFlow = {
  birthday: "",
  syncFromZero: false,
  setBirthday: jest.fn(),
  setSyncFromZero: jest.fn(),
};

jest.mock("../../../ActivationFlowContext", () => ({
  useActivationFlow: () => mockFlow,
}));
jest.mock("../../../hooks/useBirthdayBlockHeight", () => ({
  useBirthdayBlockHeight: () => null,
}));

const navigation = { navigate: jest.fn() };
const props = { navigation, route: { params: { accountId: "acc-1" } } } as unknown as BirthdayProps;

describe("useBirthdayViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(mockFlow, { birthday: localToday(), syncFromZero: false });
  });

  it("is valid and has no cost notice for today", () => {
    const { result } = renderHook(() => useBirthdayViewModel(props));

    expect(result.current.invalid).toBe(false);
    expect(result.current.showCostNotice).toBe(false);
  });

  it("flags a date before the activation date as invalid", () => {
    mockFlow.birthday = "2020-01-01";
    const { result } = renderHook(() => useBirthdayViewModel(props));

    expect(result.current.invalid).toBe(true);
  });

  it("flags a malformed date as invalid", () => {
    mockFlow.birthday = "soon";
    const { result } = renderHook(() => useBirthdayViewModel(props));

    expect(result.current.invalid).toBe(true);
  });

  it("shows the cost notice for an earlier valid date", () => {
    mockFlow.birthday = ZCASH_ACTIVATION_DATE_STRING;
    const { result } = renderHook(() => useBirthdayViewModel(props));

    expect(result.current.showCostNotice).toBe(true);
  });

  it("shows the cost notice when syncing from zero", () => {
    mockFlow.syncFromZero = true;
    const { result } = renderHook(() => useBirthdayViewModel(props));

    expect(result.current.showCostNotice).toBe(true);
  });

  it("sets the activation date when sync from zero is switched on", () => {
    const { result } = renderHook(() => useBirthdayViewModel(props));

    act(() => result.current.onToggleSyncFromZero());

    expect(mockFlow.setBirthday).toHaveBeenCalledWith(ZCASH_ACTIVATION_DATE_STRING);
    expect(mockFlow.setSyncFromZero).toHaveBeenCalledWith(true);
  });

  it("goes back to today when sync from zero is switched off", () => {
    mockFlow.syncFromZero = true;
    const { result } = renderHook(() => useBirthdayViewModel(props));

    act(() => result.current.onToggleSyncFromZero());

    expect(mockFlow.setBirthday).toHaveBeenCalledWith(localToday());
    expect(mockFlow.setSyncFromZero).toHaveBeenCalledWith(false);
  });

  it("continues to the key step with the account id only", () => {
    const { result } = renderHook(() => useBirthdayViewModel(props));

    act(() => result.current.onContinue());

    expect(navigation.navigate).toHaveBeenCalledWith(ScreenName.ZcashActivationUfvk, {
      accountId: "acc-1",
    });
  });
});
