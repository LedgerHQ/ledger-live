import { act, renderHook, waitFor } from "@tests/test-renderer";
import { useSoldToken } from "./useSoldToken";

const mockFindTokenById = jest.fn();
jest.mock("@ledgerhq/ledger-wallet-framework/cryptoAssetsStore", () => ({
  getCryptoAssetsStore: () => ({ findTokenById: mockFindTokenById }),
}));

const USDC = "ethereum/erc20/usd__coin";
const USDC_CONTRACT = "0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48";

beforeEach(() => mockFindTokenById.mockReset());

describe("useSoldToken", () => {
  it("should give the sold token's contract and name from the asset store", async () => {
    mockFindTokenById.mockResolvedValue({ contractAddress: USDC_CONTRACT, name: "USD Coin" });
    const { result } = renderHook(() => useSoldToken(USDC));

    expect(result.current.lookup).toEqual({ status: "pending" });
    await waitFor(() =>
      expect(result.current.lookup).toEqual({ status: "resolved", contract: USDC_CONTRACT }),
    );
    expect(result.current.name).toBe("USD Coin");
    expect(mockFindTokenById).toHaveBeenCalledWith(USDC);
  });

  it("should give no contract for an asset the store does not know", async () => {
    mockFindTokenById.mockResolvedValue(undefined);
    const { result } = renderHook(() => useSoldToken(USDC));

    await waitFor(() =>
      expect(result.current.lookup).toEqual({ status: "resolved", contract: undefined }),
    );
  });

  it("should report a failed lookup, and look again on retry", async () => {
    mockFindTokenById.mockRejectedValueOnce(new Error("offline"));
    mockFindTokenById.mockResolvedValue({ contractAddress: USDC_CONTRACT });
    const { result } = renderHook(() => useSoldToken(USDC));
    await waitFor(() => expect(result.current.lookup).toEqual({ status: "failed" }));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.lookup.status).toBe("resolved"));
  });

  it("should look nothing up without an asset", () => {
    const { result } = renderHook(() => useSoldToken(undefined));

    expect(result.current.lookup).toEqual({ status: "pending" });
    expect(mockFindTokenById).not.toHaveBeenCalled();
  });
});
