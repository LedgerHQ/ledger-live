import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import type { BorrowEntry } from "@features/platform-borrow";
import { act, renderHook } from "tests/testSetup";
import { useAssetDetailBorrowCtaViewModel } from "../useAssetDetailBorrowCtaViewModel";

const mockNavigate = jest.fn();

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: () => mockNavigate,
}));

const ENTRY: BorrowEntry = {
  source: "asset_page",
  intent: "deposit",
  loanCurrencyId: CryptoOrTokenCurrencyIdSchema.parse("ethereum/erc20/usd_tether__erc20_"),
};

describe("useAssetDetailBorrowCtaViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should have no funded currency when the user does not hold the asset", () => {
    const { result } = renderHook(() => useAssetDetailBorrowCtaViewModel(undefined));

    expect(result.current.fundedCurrencyTickers.size).toBe(0);
  });

  it("should open the Borrow screen with the entry, the return path and a new openId on each call", () => {
    const { result } = renderHook(() => useAssetDetailBorrowCtaViewModel(undefined));

    act(() => result.current.onOpenBorrow(ENTRY));
    act(() => result.current.onOpenBorrow(ENTRY));

    expect(mockNavigate).toHaveBeenCalledWith("/borrow", {
      state: { ...ENTRY, returnTo: expect.any(String), openId: expect.any(String) },
    });
    const [first, second] = mockNavigate.mock.calls.map(([, options]) => options.state.openId);
    expect(second).not.toBe(first);
  });
});
