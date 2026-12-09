import { useCallback, useEffect, useRef, useState } from "react";
import type { AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import {
  checkSwapQuote,
  swapBlockReasonOf,
  type SwapBlockReason,
  type SwapPreparationPorts,
  type SwapQuote,
} from "@features/platform-agent-intent/swap";
import type { Account } from "@ledgerhq/types-live";
import { useAgentIntentSwapPorts } from "../../hooks/useAgentIntentSwapPorts";

export const LIVE_SWAP_QUOTE_REFRESH_MS = 30_000;

export type LiveSwapQuote =
  | Readonly<{ status: "pending" }>
  | Readonly<{ status: "failed"; blockReason: SwapBlockReason }>
  | Readonly<{
      status: "answered";
      quote: SwapQuote;
      blockReason: SwapBlockReason | undefined;
      answeredAt: number;
    }>;

export type LiveSwapQuoteState = Readonly<{
  liveQuote: LiveSwapQuote | undefined;
  isFetching: boolean;
  refresh: () => void;
}>;

type WatchedQuote = Readonly<{
  operation: AgentIntentSwapOperation;
  ports: SwapPreparationPorts;
  liveQuote: LiveSwapQuote;
}>;

const PENDING: LiveSwapQuote = { status: "pending" };

function liveQuoteOf(
  operation: AgentIntentSwapOperation | undefined,
  ports: SwapPreparationPorts | undefined,
  watched: WatchedQuote | undefined,
): LiveSwapQuote | undefined {
  if (!operation) return undefined;
  if (!watched) return PENDING;
  const answersThisSwap = watched.operation === operation && watched.ports === ports;
  return answersThisSwap ? watched.liveQuote : PENDING;
}

export function useAgentIntentLiveSwapQuote(
  operation: AgentIntentSwapOperation | undefined,
  account: Account | undefined,
  refreshMs: number = LIVE_SWAP_QUOTE_REFRESH_MS,
): LiveSwapQuoteState {
  const ports = useAgentIntentSwapPorts(account);
  const refreshMsRef = useRef(refreshMs);
  useEffect(() => {
    refreshMsRef.current = refreshMs;
  }, [refreshMs]);
  const [watched, setWatched] = useState<WatchedQuote>();
  const [isFetching, setIsFetching] = useState(false);
  const [refreshCount, setRefreshCount] = useState(0);
  const isWatching = operation !== undefined && ports !== undefined;

  useEffect(() => {
    if (!operation || !ports) return;
    const controller = new AbortController();
    let nextRefresh: ReturnType<typeof setTimeout> | undefined;

    const load = async () => {
      setIsFetching(true);
      const next = await checkSwapQuote(operation, ports, controller.signal).then(
        (checked): LiveSwapQuote => ({ status: "answered", ...checked, answeredAt: Date.now() }),
        (error: unknown): LiveSwapQuote => ({
          status: "failed",
          blockReason: swapBlockReasonOf(error) ?? "quote_unavailable",
        }),
      );
      if (controller.signal.aborted) return;
      setWatched({ operation, ports, liveQuote: next });
      setIsFetching(false);
      nextRefresh = setTimeout(load, refreshMsRef.current);
    };

    void load();
    return () => {
      controller.abort();
      clearTimeout(nextRefresh);
    };
  }, [operation, ports, refreshCount]);

  useEffect(() => {
    if (!isWatching) setIsFetching(false);
  }, [isWatching]);

  const refresh = useCallback(() => setRefreshCount(count => count + 1), []);

  return { liveQuote: liveQuoteOf(operation, ports, watched), isFetching, refresh };
}
