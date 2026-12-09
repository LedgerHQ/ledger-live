import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import type { BorrowEntry } from "@features/platform-borrow";
import { act, renderHook } from "@tests/test-renderer";
import { NavigatorName, ScreenName } from "~/const";
import { useAssetDetailBorrowCtaViewModel } from "../useAssetDetailBorrowCtaViewModel";

const mockNavigate = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate }),
}));

const ENTRY: BorrowEntry = {
  source: "asset_page",
  intent: "deposit",
  loanCurrencyId: CryptoOrTokenCurrencyIdSchema.parse("ethereum"),
};

describe("useAssetDetailBorrowCtaViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should have no funded currency when the user does not hold the asset", () => {
    const { result } = renderHook(() => useAssetDetailBorrowCtaViewModel(undefined));

    expect(result.current.fundedCurrencyTickers.size).toBe(0);
  });

  it("should open the Borrow screen with the entry and a new openId on each call", () => {
    const { result } = renderHook(() => useAssetDetailBorrowCtaViewModel(undefined));

    act(() => result.current.onOpenBorrow(ENTRY));
    act(() => result.current.onOpenBorrow(ENTRY));

    expect(mockNavigate).toHaveBeenCalledWith(NavigatorName.Borrow, {
      screen: ScreenName.Borrow,
      params: { ...ENTRY, openId: expect.any(String) },
    });
    const [first, second] = mockNavigate.mock.calls.map(([, options]) => options.params.openId);
    expect(second).not.toBe(first);
  });
});
