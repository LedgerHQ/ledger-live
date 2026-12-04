import { act, renderHook } from "@tests/test-renderer";
import { useRefreshAccountsOrderingWhenIdle } from "./general";

const mockDispatch = jest.fn();

jest.mock("~/context/hooks", () => ({
  ...jest.requireActual("~/context/hooks"),
  useDispatch: () => mockDispatch,
}));

describe("useRefreshAccountsOrderingWhenIdle", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should dispatch the accounts ordering refresh once the idle callback runs", () => {
    const { result } = renderHook(() => useRefreshAccountsOrderingWhenIdle());

    act(() => {
      result.current();
    });

    expect(mockDispatch).not.toHaveBeenCalled();

    act(() => {
      jest.runOnlyPendingTimers();
    });

    expect(mockDispatch).toHaveBeenCalledTimes(1);
  });

  it("should not dispatch the accounts ordering refresh when cleaned up before the idle callback runs", () => {
    const { result } = renderHook(() => useRefreshAccountsOrderingWhenIdle());

    let cleanup: (() => void) | undefined;
    act(() => {
      cleanup = result.current();
    });
    cleanup?.();

    act(() => {
      jest.runOnlyPendingTimers();
    });

    expect(mockDispatch).not.toHaveBeenCalled();
  });
});
