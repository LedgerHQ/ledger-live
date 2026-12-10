import { useMemo } from "react";
import { agentIntentSwapApi, type AgentIntentSwapCraftParameters } from "@domain/api-agent-intent";
import { swapQuotesApi } from "@domain/api-swap-quotes";
import type { AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import {
  prepareSwap,
  swapTransactionPorts,
  type SwapPreparationPorts,
} from "@features/platform-agent-intent/swap";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { Account } from "@ledgerhq/types-live";
import { useDispatch } from "~/context/hooks";

type AbortableRequest<T> = Readonly<{ abort: () => void; unwrap: () => Promise<T> }>;
type SubscribedRequest<T> = AbortableRequest<T> & Readonly<{ unsubscribe: () => void }>;

const QUOTE_COUNTER_VALUE_CURRENCY = "USD";
const UNTRACKED = { track: false } as const;

function unsubscribedOnceSettled<T>(request: SubscribedRequest<T>): AbortableRequest<T> {
  return {
    abort: () => request.abort(),
    unwrap: () => request.unwrap().finally(() => request.unsubscribe()),
  };
}

async function dispatchUntilAborted<T>(
  dispatchRequest: () => AbortableRequest<T>,
  signal: AbortSignal,
): Promise<T> {
  if (signal.aborted) throw new Error("The swap preparation was aborted.");
  const request = dispatchRequest();
  const abort = () => request.abort();
  signal.addEventListener("abort", abort, { once: true });
  try {
    return await request.unwrap();
  } finally {
    signal.removeEventListener("abort", abort);
  }
}

async function tokenDecimals(assetId: string): Promise<number> {
  const token = await getCryptoAssetsStore().findTokenById(assetId);
  const decimals = token?.units[0]?.magnitude;
  if (decimals === undefined) throw new Error(`No token ${assetId} in the asset store.`);
  return decimals;
}

export type AgentIntentSwapPreparation = (
  signal: AbortSignal,
) => Promise<AgentIntentSwapCraftParameters>;

export function useAgentIntentSwapPreparation(
  operation: AgentIntentSwapOperation | undefined,
  account: Account,
): AgentIntentSwapPreparation | undefined {
  const dispatch = useDispatch();

  return useMemo(() => {
    if (!operation) return undefined;
    const ports: SwapPreparationPorts = {
      fetchQuoteRows: async (request, signal) => {
        const { rawQuotes, providerErrors } = await dispatchUntilAborted(
          () =>
            unsubscribedOnceSettled(
              dispatch(
                swapQuotesApi.endpoints.fetchQuotes.initiate(
                  {
                    providers: [request.provider],
                    quotesInput: {
                      amount: request.amountFrom,
                      sendAccountId: account.id,
                      receiveAccountId: account.id,
                      sendAddress: request.sender,
                      receiveAddress: request.sender,
                      sendCurrencyId: request.from,
                      receiveCurrencyId: request.to,
                    },
                    counterValueCurrency: QUOTE_COUNTER_VALUE_CURRENCY,
                  },
                  { forceRefetch: true },
                ),
              ),
            ),
          signal,
        );
        return [...rawQuotes, ...providerErrors];
      },
      ...swapTransactionPorts({
        buildDexSwap: (args, signal) =>
          dispatchUntilAborted(
            () =>
              dispatch(
                agentIntentSwapApi.endpoints.buildAgentIntentDexSwap.initiate(args, UNTRACKED),
              ),
            signal,
          ),
        requestSwapTransaction: (args, signal) =>
          dispatchUntilAborted(
            () =>
              dispatch(
                agentIntentSwapApi.endpoints.requestAgentIntentSwapTransaction.initiate(
                  args,
                  UNTRACKED,
                ),
              ),
            signal,
          ),
      }),
      tokenDecimals,
    };
    return async signal => (await prepareSwap(operation, ports, signal)).craftParameters;
  }, [operation, account.id, dispatch]);
}
