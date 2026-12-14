import { mockSwapOperation } from "@domain/entity-agent-intent/schema.mock";
import {
  checkSwapQuote,
  SwapBlockedError,
  type SwapPreparationPorts,
  type SwapQuote,
} from "@features/platform-agent-intent/swap";
import type { Account } from "@ledgerhq/types-live";
import { act, renderHook, waitFor } from "@tests/test-renderer";
import { useAgentIntentSwapPorts } from "../../hooks/useAgentIntentSwapPorts";
import {
  LIVE_SWAP_QUOTE_REFRESH_MS,
  useAgentIntentLiveSwapQuote,
} from "./useAgentIntentLiveSwapQuote";

jest.mock("@features/platform-agent-intent/swap", () => ({
  ...jest.requireActual("@features/platform-agent-intent/swap"),
  checkSwapQuote: jest.fn(),
}));
jest.mock("../../hooks/useAgentIntentSwapPorts", () => ({ useAgentIntentSwapPorts: jest.fn() }));

const ACCOUNT = { id: "js:2:ethereum:0x71C7" } as Account;
const OPERATION = mockSwapOperation();
const PORTS = { fetchQuoteRows: jest.fn() } as unknown as SwapPreparationPorts;
const QUOTE: SwapQuote = {
  provider: "oneinch",
  providerType: "DEX",
  type: "float",
  fromAmount: "1",
  toAmount: "1643.31",
  approvalRequired: false,
};

beforeEach(() => {
  jest.useRealTimers();
  jest.mocked(useAgentIntentSwapPorts).mockReturnValue(PORTS);
  jest
    .mocked(checkSwapQuote)
    .mockReset()
    .mockResolvedValue({ quote: QUOTE, blockReason: undefined });
});

describe("useAgentIntentLiveSwapQuote", () => {
  it("should not watch a quote without a swap to review", () => {
    const { result } = renderHook(() => useAgentIntentLiveSwapQuote(undefined, ACCOUNT));

    expect(result.current.liveQuote).toBeUndefined();
    expect(checkSwapQuote).not.toHaveBeenCalled();
  });

  it("should stay pending, without asking, while the account to swap from resolves", () => {
    jest.mocked(useAgentIntentSwapPorts).mockReturnValue(undefined);
    const { result } = renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, undefined));

    expect(result.current.liveQuote).toEqual({ status: "pending" });
    expect(checkSwapQuote).not.toHaveBeenCalled();
  });

  it("should be pending until the provider answers, then give its quote", async () => {
    const { result } = renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, ACCOUNT));

    expect(result.current.liveQuote).toEqual({ status: "pending" });
    await waitFor(() =>
      expect(result.current.liveQuote).toEqual({
        status: "answered",
        quote: QUOTE,
        blockReason: undefined,
        answeredAt: expect.any(Number),
      }),
    );
    expect(result.current.isFetching).toBe(false);
    expect(checkSwapQuote).toHaveBeenCalledWith(OPERATION, PORTS, expect.any(AbortSignal));
  });

  it("should be pending again for another swap until the provider answers it", async () => {
    let operation = OPERATION;
    const { result, rerender } = renderHook(() => useAgentIntentLiveSwapQuote(operation, ACCOUNT));
    await waitFor(() => expect(result.current.liveQuote?.status).toBe("answered"));
    jest.mocked(checkSwapQuote).mockReturnValue(new Promise<never>(() => undefined));

    operation = mockSwapOperation({ fromAmount: "2" });
    rerender({});

    expect(result.current.liveQuote).toEqual({ status: "pending" });
  });

  it("should be pending again once the account to swap from changes", async () => {
    let account = ACCOUNT;
    const { result, rerender } = renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, account));
    await waitFor(() => expect(result.current.liveQuote?.status).toBe("answered"));
    jest.mocked(checkSwapQuote).mockReturnValue(new Promise<never>(() => undefined));
    jest
      .mocked(useAgentIntentSwapPorts)
      .mockReturnValue({ fetchQuoteRows: jest.fn() } as unknown as SwapPreparationPorts);

    account = { id: "js:2:ethereum:0x2B5A" } as Account;
    rerender({});

    expect(result.current.liveQuote).toEqual({ status: "pending" });
  });

  it("should keep the answered quote while the same swap refreshes", async () => {
    const { result } = renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, ACCOUNT));
    await waitFor(() => expect(result.current.liveQuote?.status).toBe("answered"));
    jest.mocked(checkSwapQuote).mockReturnValue(new Promise<never>(() => undefined));

    act(() => result.current.refresh());

    expect(result.current.liveQuote?.status).toBe("answered");
  });

  it("should give the block reason of a quote request that fails", async () => {
    jest.mocked(checkSwapQuote).mockRejectedValue(new SwapBlockedError("no_route"));
    const { result } = renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, ACCOUNT));

    await waitFor(() =>
      expect(result.current.liveQuote).toEqual({ status: "failed", blockReason: "no_route" }),
    );
  });

  it("should take an unexpected failure as an unavailable quote", async () => {
    jest.mocked(checkSwapQuote).mockRejectedValue(new Error("boom"));
    const { result } = renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, ACCOUNT));

    await waitFor(() =>
      expect(result.current.liveQuote).toEqual({
        status: "failed",
        blockReason: "quote_unavailable",
      }),
    );
  });

  it("should ask the provider again every 30 seconds", async () => {
    jest.useFakeTimers();
    renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, ACCOUNT));
    await act(async () => undefined);
    expect(checkSwapQuote).toHaveBeenCalledTimes(1);

    await act(async () => {
      jest.advanceTimersByTime(LIVE_SWAP_QUOTE_REFRESH_MS);
    });

    expect(checkSwapQuote).toHaveBeenCalledTimes(2);
  });

  it("should ask the provider again on refresh", async () => {
    const { result } = renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, ACCOUNT));
    await waitFor(() => expect(result.current.liveQuote?.status).toBe("answered"));

    act(() => result.current.refresh());

    await waitFor(() => expect(checkSwapQuote).toHaveBeenCalledTimes(2));
  });

  it("should stop asking once the screen leaves", async () => {
    jest.useFakeTimers();
    const { unmount } = renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, ACCOUNT));
    await act(async () => undefined);
    const [, , signal] = jest.mocked(checkSwapQuote).mock.lastCall!;

    unmount();
    jest.advanceTimersByTime(LIVE_SWAP_QUOTE_REFRESH_MS);

    expect(signal.aborted).toBe(true);
    expect(checkSwapQuote).toHaveBeenCalledTimes(1);
  });

  it("should ask the provider again at the pace it is given", async () => {
    jest.useFakeTimers();
    renderHook(() => useAgentIntentLiveSwapQuote(OPERATION, ACCOUNT, 5_000));
    await act(async () => undefined);

    await act(async () => {
      jest.advanceTimersByTime(5_000);
    });

    expect(checkSwapQuote).toHaveBeenCalledTimes(2);
  });

  it("should ask the provider again at the new pace once it changes", async () => {
    jest.useFakeTimers();
    let refreshMs = LIVE_SWAP_QUOTE_REFRESH_MS;
    const { rerender } = renderHook(() =>
      useAgentIntentLiveSwapQuote(OPERATION, ACCOUNT, refreshMs),
    );
    await act(async () => undefined);

    refreshMs = 5_000;
    rerender({});
    await act(async () => undefined);
    await act(async () => {
      jest.advanceTimersByTime(5_000);
    });

    expect(checkSwapQuote).toHaveBeenCalledTimes(3);
  });
});
