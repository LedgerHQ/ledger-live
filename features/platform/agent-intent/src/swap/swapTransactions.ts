import type {
  AgentIntentDexSwapArgs,
  AgentIntentSwapTransactionArgs,
} from "@domain/api-agent-intent";
import { SwapBlockedError } from "./errors";
import {
  decodeAggregatorTransaction,
  decodeDexTransaction,
} from "./internals/swapTransactionResponses";
import type { SwapPreparationPorts } from "./prepareSwap";
import { findSwapProvider, SWAP_PROVIDERS, type SwapProviderRegistry } from "./swapProviders";

export type SwapTransactionEndpoints = Readonly<{
  buildDexSwap: (args: AgentIntentDexSwapArgs, signal: AbortSignal) => Promise<unknown>;
  requestSwapTransaction: (
    args: AgentIntentSwapTransactionArgs,
    signal: AbortSignal,
  ) => Promise<unknown>;
}>;

export function swapTransactionPorts(
  endpoints: SwapTransactionEndpoints,
  providers: SwapProviderRegistry = SWAP_PROVIDERS,
): Pick<SwapPreparationPorts, "buildDexTransaction" | "requestAggregatorTransaction"> {
  return {
    buildDexTransaction: async (request, signal) => {
      const dex = findSwapProvider(request.provider, providers)?.provider.dex;
      if (!dex) throw new SwapBlockedError("unsupported_provider");
      const payload = await endpoints.buildDexSwap(
        { provider: request.provider, body: dex.swapBody(request) },
        signal,
      );
      return decodeDexTransaction(payload);
    },
    requestAggregatorTransaction: async (
      { provider, from, to, sender, amountFrom, amountFromUnits },
      signal,
    ) => {
      const payload = await endpoints.requestSwapTransaction(
        { provider, from, to, sender, amountFrom, amountFromUnits },
        signal,
      );
      return decodeAggregatorTransaction(payload);
    },
  };
}
