import { act, renderHook } from "@tests/test-renderer";
import { useMockAccountsByTypeToolViewModel } from "./useMockAccountsByTypeToolViewModel";
import { setupAlertSpy } from "~/screens/Settings/Debug/Generators/__tests__/generateMockAccounts.testUtils";

describe("useMockAccountsByTypeToolViewModel", () => {
  it("replaces the accounts with Ethereum 41, without operations, when only the empty account is selected", () => {
    const alertSpy = setupAlertSpy();
    const { result, store } = renderHook(() => useMockAccountsByTypeToolViewModel());

    act(() => {
      result.current.onToggleCryptos(false);
      result.current.setIncludeStablecoins(false);
      result.current.setIncludeStocks(false);
      result.current.setIncludeEmpty(true);
    });
    act(() => result.current.onGenerate());

    expect(store.getState().accounts.active).toEqual([
      expect.objectContaining({
        currency: expect.objectContaining({ id: "ethereum" }),
        index: 40,
        operations: [],
      }),
    ]);
    alertSpy.mockRestore();
  });
});
