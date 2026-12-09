import type { AgentIntentSwapCraftParameters } from "@domain/api-agent-intent";
import type { AgentIntentSwapOperation } from "@domain/entity-agent-intent";
import { EVM_NATIVE_DECIMALS, isNativeAssetId, normalizeAssetId } from "../display/assets";
import { SwapBlockedError, type SwapBlockReason } from "./errors";
import { selectSwapQuote } from "./internals/selectSwapQuote";
import { decimalToUnits } from "./internals/swapAmounts";
import {
  adjustedAggregatorGasLimit,
  adjustedDexGasLimit,
  usableGasLimit,
} from "./internals/swapGas";
import {
  findSwapProvider,
  isSupportedQuoteProvider,
  quoteDexProvider,
  SWAP_PROVIDERS,
  type KnownSwapProvider,
  type SwapProviderRegistry,
} from "./swapProviders";
import type { DexTransactionRequest, SwapQuote, SwapQuoteRequest } from "./swapQuote";

export type DexTransaction = Readonly<{
  recipient: string;
  data: string;
  value: bigint;
  gasEstimate: number | undefined;
}>;

export type AggregatorTransactionRequest = SwapQuoteRequest & Readonly<{ amountFromUnits: bigint }>;

export type AggregatorTransaction = Readonly<{ recipient: string; data: string }>;

export type SwapPreparationPorts = Readonly<{
  fetchQuoteRows: (request: SwapQuoteRequest, signal: AbortSignal) => Promise<unknown>;
  buildDexTransaction: (
    request: DexTransactionRequest,
    signal: AbortSignal,
  ) => Promise<DexTransaction>;
  requestAggregatorTransaction: (
    request: AggregatorTransactionRequest,
    signal: AbortSignal,
  ) => Promise<AggregatorTransaction>;
  tokenDecimals: (assetId: string, signal: AbortSignal) => Promise<number>;
  providers?: SwapProviderRegistry;
}>;

export type CheckedSwapQuote = Readonly<{
  quote: SwapQuote;
  blockReason: SwapBlockReason | undefined;
}>;

export type PreparedSwap = Readonly<{
  quote: SwapQuote;
  craftParameters: AgentIntentSwapCraftParameters;
}>;

function toPrefixedEvmAddress(address: string): string {
  const lowercase = address.trim().toLowerCase();
  return lowercase.startsWith("0x") ? lowercase : `0x${lowercase}`;
}

function swapQuoteRequest(
  operation: AgentIntentSwapOperation,
  providers: SwapProviderRegistry,
): SwapQuoteRequest {
  return {
    from: normalizeAssetId(operation.fromAsset),
    to: normalizeAssetId(operation.toAsset),
    amountFrom: operation.fromAmount,
    sender: toPrefixedEvmAddress(operation.sender),
    provider: findSwapProvider(operation.provider, providers)?.key ?? operation.provider,
  };
}

export async function checkSwapQuote(
  operation: AgentIntentSwapOperation,
  ports: Pick<SwapPreparationPorts, "fetchQuoteRows" | "providers">,
  signal: AbortSignal,
): Promise<CheckedSwapQuote> {
  const providers = ports.providers ?? SWAP_PROVIDERS;
  const request = swapQuoteRequest(operation, providers);
  const quote = await fetchQuote(request, ports, signal);
  const blockReason = quoteBlockReason(quote, isSupportedQuoteProvider(quote, providers));
  if (!blockReason) {
    requireAggregatorGasLimit(quote, providers);
    checkDexQuote(quote, request.sender, providers);
  }
  return { quote, blockReason };
}

export async function prepareSwap(
  operation: AgentIntentSwapOperation,
  ports: SwapPreparationPorts,
  signal: AbortSignal,
): Promise<PreparedSwap> {
  const providers = ports.providers ?? SWAP_PROVIDERS;
  const request = swapQuoteRequest(operation, providers);
  const { quote, blockReason } = await checkSwapQuote(operation, ports, signal);
  if (blockReason) throw new SwapBlockedError(blockReason);

  const dex = quoteDexProvider(quote, providers);
  if (dex) return prepareDexSwap(operation, request, quote, dex, ports, signal);

  const quoteGasLimit = usableGasLimit(quote.gasLimit);
  if (quoteGasLimit === undefined) throw noGasLimit(quote);
  const amountFromUnits = await swapAmountFromUnits(operation, ports, signal);
  const transaction = await blockedIfFailed(
    ports.requestAggregatorTransaction({ ...request, amountFromUnits }, signal),
    `${quote.provider} could not build this swap.`,
    signal,
  );
  return {
    quote,
    craftParameters: {
      recipient: transaction.recipient,
      data: transaction.data,
      amount: expectedNativeValue(request.from, quote, amountFromUnits),
      gasLimit: adjustedAggregatorGasLimit(quoteGasLimit),
    },
  };
}

async function prepareDexSwap(
  operation: AgentIntentSwapOperation,
  request: SwapQuoteRequest,
  quote: SwapQuote,
  { key, provider }: KnownSwapProvider,
  ports: SwapPreparationPorts,
  signal: AbortSignal,
): Promise<PreparedSwap> {
  const amountFromUnits = await swapAmountFromUnits(operation, ports, signal);
  const transaction = await blockedIfFailed(
    ports.buildDexTransaction({ ...request, provider: key, quote }, signal),
    `${quote.provider} could not build this swap.`,
    signal,
  );
  const nativeValue = expectedNativeValue(request.from, quote, amountFromUnits);
  verifyDexTransaction(transaction, quote, nativeValue, provider.approvesProxy);
  return {
    quote,
    craftParameters: {
      recipient: transaction.recipient,
      data: transaction.data,
      amount: transaction.value,
      gasLimit: adjustedDexGasLimit(transaction.gasEstimate),
    },
  };
}

async function blockedIfFailed<T>(
  request: Promise<T>,
  message: string,
  signal: AbortSignal,
): Promise<T> {
  try {
    return await request;
  } catch (cause) {
    if (signal.aborted || cause instanceof SwapBlockedError) throw cause;
    throw new SwapBlockedError("quote_unavailable", message, { cause });
  }
}

async function fetchQuote(
  request: SwapQuoteRequest,
  ports: Pick<SwapPreparationPorts, "fetchQuoteRows">,
  signal: AbortSignal,
): Promise<SwapQuote> {
  try {
    return selectSwapQuote(await ports.fetchQuoteRows(request, signal), request);
  } catch (error) {
    if (signal.aborted) throw error;
    if (error instanceof SwapBlockedError) throw asQuoteRequestFailure(error);
    throw new SwapBlockedError("quote_unavailable", "The Swap quote could not be loaded.", {
      cause: error,
      fromQuoteRequest: true,
    });
  }
}

function asQuoteRequestFailure(error: SwapBlockedError): SwapBlockedError {
  return new SwapBlockedError(error.reason, error.message, {
    cause: error,
    fromQuoteRequest: true,
  });
}

function checkDexQuote(quote: SwapQuote, sender: string, providers: SwapProviderRegistry): void {
  try {
    quoteDexProvider(quote, providers)?.provider.dex?.checkQuote(quote, sender);
  } catch (error) {
    if (error instanceof SwapBlockedError) throw asQuoteRequestFailure(error);
    throw error;
  }
}

function quoteBlockReason(
  quote: Pick<SwapQuote, "approvalRequired" | "permitRequired">,
  providerSupported: boolean,
): "permit_required" | "unsupported_provider" | "approval_required" | undefined {
  if (quote.permitRequired) return "permit_required";
  if (!providerSupported) return "unsupported_provider";
  if (quote.approvalRequired) return "approval_required";
  return undefined;
}

function expectedNativeValue(
  fromAssetId: string,
  quote: SwapQuote,
  amountFromUnits: bigint,
): bigint {
  const routerPullsTheSaleThroughAnAllowance = quote.pullsThroughAllowance === true;
  return isNativeAssetId(fromAssetId) && !routerPullsTheSaleThroughAnAllowance
    ? amountFromUnits
    : 0n;
}

function verifyDexTransaction(
  transaction: DexTransaction,
  quote: SwapQuote,
  nativeValue: bigint,
  approvesProxy: boolean | undefined,
): void {
  const routerIsNotTheApprovedSpender =
    quote.allowanceSpender !== undefined &&
    !approvesProxy &&
    transaction.recipient.toLowerCase() !== quote.allowanceSpender;
  if (routerIsNotTheApprovedSpender) {
    throw new SwapBlockedError(
      "quote_unavailable",
      `${quote.provider} returned a router that is not the one your allowance names.`,
    );
  }
  if (transaction.value !== nativeValue) throw new SwapBlockedError("value_mismatch");
}

function noGasLimit(quote: SwapQuote): SwapBlockedError {
  return new SwapBlockedError(
    "quote_unavailable",
    `${quote.provider} quoted no usable gas limit.`,
    { fromQuoteRequest: true },
  );
}

function requireAggregatorGasLimit(quote: SwapQuote, providers: SwapProviderRegistry): void {
  const buildsAtItsOwnEndpoint = quoteDexProvider(quote, providers) !== undefined;
  if (!buildsAtItsOwnEndpoint && usableGasLimit(quote.gasLimit) === undefined) {
    throw noGasLimit(quote);
  }
}

export async function swapAmountFromUnits(
  operation: Pick<AgentIntentSwapOperation, "fromAsset" | "fromAmount">,
  ports: Pick<SwapPreparationPorts, "tokenDecimals">,
  signal: AbortSignal,
): Promise<bigint> {
  const decimals = await sourceDecimals(normalizeAssetId(operation.fromAsset), ports, signal);
  try {
    return decimalToUnits(operation.fromAmount, decimals);
  } catch (cause) {
    throw new SwapBlockedError("amount_out_of_range", undefined, { cause });
  }
}

async function sourceDecimals(
  assetId: string,
  ports: Pick<SwapPreparationPorts, "tokenDecimals">,
  signal: AbortSignal,
): Promise<number> {
  if (isNativeAssetId(assetId)) return EVM_NATIVE_DECIMALS;
  try {
    return await ports.tokenDecimals(assetId, signal);
  } catch (cause) {
    if (signal.aborted) throw cause;
    throw new SwapBlockedError("quote_unavailable", "Could not load the source asset details.", {
      cause,
    });
  }
}
