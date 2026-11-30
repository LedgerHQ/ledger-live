import { act, renderHook } from "@testing-library/react";
import { useTokensData } from "@features/platform-currencies";
import { copyToClipboard } from "@shared/clipboard";
import { useCryptoAssetsListToolProps } from "./useCryptoAssetsListToolProps";

jest.mock("@features/platform-currencies", () => ({ useTokensData: jest.fn() }));
jest.mock("@shared/clipboard", () => ({ copyToClipboard: jest.fn() }));

const useTokensDataMock = jest.mocked(useTokensData);

const USDC = {
  type: "TokenCurrency",
  id: "ethereum/erc20/usd__coin",
  parentCurrencyId: "ethereum",
  contractAddress: "0xa0b8",
  tokenType: "erc20",
  name: "USD Coin",
  ticker: "USDC",
  units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
  delisted: undefined,
  ledgerSignature: "3045",
};

const refetch = jest.fn();
const loadNext = jest.fn();

const mockRead = (overrides: Partial<ReturnType<typeof useTokensData>> = {}) =>
  useTokensDataMock.mockReturnValue({
    data: { tokens: [USDC], pagination: {} },
    isLoading: false,
    error: null,
    loadNext,
    refetch,
    ...overrides,
  } as unknown as ReturnType<typeof useTokensData>);

const lastParams = () => useTokensDataMock.mock.calls.at(-1)?.[0];
const lastOptions = () => useTokensDataMock.mock.calls.at(-1)?.[1];

describe("useCryptoAssetsListToolProps", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRead();
  });

  it("does not read the list until a read is asked for", () => {
    const { result } = renderHook(() => useCryptoAssetsListToolProps());
    expect(result.current.hasRead).toBe(false);
    expect(lastOptions()).toEqual({ skip: true });

    act(() => result.current.read());

    expect(result.current.hasRead).toBe(true);
    expect(lastOptions()).toEqual({ skip: false });
    expect(refetch).not.toHaveBeenCalled();
  });

  it("asks the same read again once it started", () => {
    const { result } = renderHook(() => useCryptoAssetsListToolProps());
    act(() => result.current.read());

    act(() => result.current.read());

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it("reads ethereum, 1000 per page, with every output field, by default", () => {
    const { result } = renderHook(() => useCryptoAssetsListToolProps());

    expect(lastParams()).toEqual({
      networkFamily: "ethereum",
      pageSize: 1000,
      output: result.current.outputFields,
      limit: undefined,
      ref: undefined,
    });
    expect(result.current.outputFields).toContain("id");
  });

  it("reads with the options set, and the default ones again after a reset", () => {
    const { result } = renderHook(() => useCryptoAssetsListToolProps());

    act(() =>
      result.current.setQuery({
        networkFamily: "solana",
        pageSize: "10",
        limit: "5",
        ref: "branch:main",
        output: ["id"],
      }),
    );
    expect(lastParams()).toEqual({
      networkFamily: "solana",
      pageSize: 10,
      output: ["id"],
      limit: 5,
      ref: "branch:main",
    });

    act(() => result.current.resetQuery());
    expect(lastParams()).toMatchObject({ networkFamily: "ethereum", pageSize: 1000 });
  });

  it("asks for the default output fields when none is selected", () => {
    const { result } = renderHook(() => useCryptoAssetsListToolProps());

    act(() => result.current.setQuery({ output: [] }));

    expect(lastParams()?.output).toBeUndefined();
  });

  it("ignores a limit that is not a number", () => {
    const { result } = renderHook(() => useCryptoAssetsListToolProps());

    act(() => result.current.setQuery({ limit: "abc" }));

    expect(lastParams()?.limit).toBeUndefined();
  });

  it("maps a token to what the tool shows, with its parent currency", () => {
    const { result } = renderHook(() => useCryptoAssetsListToolProps());

    expect(result.current.tokens).toEqual([
      {
        id: "ethereum/erc20/usd__coin",
        name: "USD Coin",
        ticker: "USDC",
        delisted: false,
        contractAddress: "0xa0b8",
        tokenType: "erc20",
        parentCurrency: "Ethereum (ETH)",
        ledgerSignature: "3045",
        units: [{ name: "USD Coin", code: "USDC", magnitude: 6 }],
      },
    ]);
  });

  it("has no token while nothing is read, and reports the error as text", () => {
    mockRead({ data: undefined, error: new Error("boom") });
    const { result } = renderHook(() => useCryptoAssetsListToolProps());

    expect(result.current.tokens).toEqual([]);
    expect(result.current.error).toBe("Error: boom");
  });

  it("passes the next page through and copies to the clipboard", () => {
    const { result } = renderHook(() => useCryptoAssetsListToolProps());

    result.current.copyToClipboard("ethereum/erc20/usd__coin");

    expect(copyToClipboard).toHaveBeenCalledWith("ethereum/erc20/usd__coin");
    expect(result.current.loadNext).toBe(loadNext);
  });
});
