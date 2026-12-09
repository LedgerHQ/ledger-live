import { useMemo } from "react";
import { agentIntentSwapApi } from "@domain/api-agent-intent";
import { swapQuotesApi } from "@domain/api-swap-quotes";
import {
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

export function useAgentIntentSwapPorts(
  account: Account | undefined,
): SwapPreparationPorts | undefined {
  const dispatch = useDispatch();
  const accountId = account?.id;

  return useMemo(() => {
    if (!accountId) return undefined;
    return {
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
                      sendAccountId: accountId,
                      receiveAccountId: accountId,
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
  }, [accountId, dispatch]);
}
