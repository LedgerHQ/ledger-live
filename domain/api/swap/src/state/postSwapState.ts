import network from "@ledgerhq/live-network";
import { log } from "@ledgerhq/logs";
import { sha256 } from "@noble/hashes/sha2.js";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils.js";
import { mockPostSwapAccepted, mockPostSwapCancelled } from "../utils/mock";
import { swapUserIPHeader } from "../utils/swapUserIPHeader";
import type {
  SwapFeatureFlags,
  SwapRequestContext,
  SwapStateAcceptedRequest,
  SwapStateCancelledRequest,
} from "../utils/types";

function createSwapIntentHashes({
  provider,
  fromAccountAddress,
  toAccountAddress,
  fromAmount,
}: {
  provider: string;
  fromAccountAddress?: string;
  toAccountAddress?: string;
  fromAmount?: string;
}): { swapIntentWithProvider?: string; swapIntentWithoutProvider?: string } {
  try {
    const currentday = new Date().toISOString().split("T")[0];

    const swapIntentWithProvider = bytesToHex(
      sha256(
        utf8ToBytes(
          JSON.stringify({
            provider,
            fromAccountAddress,
            toAccountAddress,
            fromAmount,
            currentday,
          }),
        ),
      ),
    );

    const swapIntentWithoutProvider = bytesToHex(
      sha256(
        utf8ToBytes(
          JSON.stringify({
            fromAccountAddress,
            toAccountAddress,
            fromAmount,
            currentday,
          }),
        ),
      ),
    );

    return { swapIntentWithProvider, swapIntentWithoutProvider };
  } catch (error) {
    log("error", "[createSwapIntentHashes] sha256 hashing failed", { error });
    return {};
  }
}

const APPROVED_STATE_FIELDS = [
  "swapStep",
  "statusCode",
  "errorMessage",
  "sourceCurrencyId",
  "targetCurrencyId",
  "hardwareWalletType",
  "swapType",
] as const;

function approvedStateFields(
  request: Partial<Pick<SwapStateAcceptedRequest, (typeof APPROVED_STATE_FIELDS)[number]>>,
) {
  return Object.fromEntries(APPROVED_STATE_FIELDS.map(field => [field, request[field]]));
}

const getWallet40Header = (flags?: SwapFeatureFlags): Record<string, string> =>
  flags?.wallet40Ux ? { "x-ledger-client-v4-ux": "true" } : {};

const swapStateHeaders = (
  userIP: string | undefined,
  swapAppVersion: string | undefined,
  flags: SwapFeatureFlags | undefined,
): Record<string, string> => ({
  ...swapUserIPHeader(userIP),
  ...(swapAppVersion ? { "x-swap-app-version": swapAppVersion } : {}),
  ...getWallet40Header(flags),
});

function definedStringFields(fields: Record<string, string | undefined>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (value) result[key] = value;
  }
  return result;
}

function loggableError(error: unknown) {
  const { name, message, status } = error as Error & { status?: number };
  return { name, message, status };
}

export const postSwapAccepted = async (
  context: SwapRequestContext,
  {
    provider,
    swapId = "",
    transactionId,
    swapAppVersion,
    fromAccountAddress,
    toAccountAddress,
    fromAmount,
    flags,
    ...rest
  }: SwapStateAcceptedRequest,
): Promise<null> => {
  if (context.useMocks) return mockPostSwapAccepted({ provider, swapId, transactionId, ...rest });

  if (!swapId) {
    return null;
  }

  try {
    const { swapIntentWithProvider, swapIntentWithoutProvider } = createSwapIntentHashes({
      provider,
      fromAccountAddress,
      toAccountAddress,
      fromAmount,
    });

    const headers = swapStateHeaders(context.userIP, swapAppVersion, flags);

    await network({
      method: "POST",
      url: `${context.baseUrl}/swap/accepted`,
      data: {
        provider,
        swapId,
        swapIntentWithProvider,
        swapIntentWithoutProvider,
        ...approvedStateFields(rest),
      },
      ...(Object.keys(headers).length > 0 ? { headers } : {}),
    });
  } catch (error) {
    log("error", "[postSwapAccepted] failed to post swap accepted", {
      error: loggableError(error),
    });
  }

  return null;
};

export const postSwapCancelled = async (
  context: SwapRequestContext,
  {
    provider,
    swapId = "",
    swapAppVersion,
    fromAccountAddress,
    toAccountAddress,
    fromAmount,
    seedIdFrom,
    seedIdTo,
    refundAddress,
    payoutAddress,
    data,
    flags,
    exchangeAppVersion,
    signingAppName,
    signingAppVersion,
    nativeBalance,
    nativeCurrency,
    totalFees,
    gasLimit,
    gasPrice,
    maxFeePerGas,
    maxPriorityFeePerGas,
    balance,
    spendableBalance,
    pendingOperationsCount,
    ...rest
  }: SwapStateCancelledRequest,
): Promise<null> => {
  if (context.useMocks) return mockPostSwapCancelled({ provider, swapId, ...rest });

  if (!swapId) {
    return null;
  }

  try {
    const { swapIntentWithProvider, swapIntentWithoutProvider } = createSwapIntentHashes({
      provider,
      fromAccountAddress,
      toAccountAddress,
      fromAmount,
    });

    const payloadAddressMatchAccountAddress =
      fromAccountAddress === refundAddress && toAccountAddress === payoutAddress;

    const headers = swapStateHeaders(context.userIP, swapAppVersion, flags);

    const requestData = {
      provider,
      swapId,
      swapIntentWithProvider,
      swapIntentWithoutProvider,
      payloadAddressMatchAccountAddress,
      fromAmount,
      fromAccountAddress,
      maybeSeedMatch: seedIdFrom === seedIdTo,
      data,
      ...definedStringFields({
        exchangeAppVersion,
        signingAppName,
        signingAppVersion,
        nativeBalance,
        nativeCurrency,
        totalFees,
        gasLimit,
        gasPrice,
        maxFeePerGas,
        maxPriorityFeePerGas,
        balance,
        spendableBalance,
        pendingOperationsCount,
      }),
      ...approvedStateFields(rest),
    };

    await network({
      method: "POST",
      url: `${context.baseUrl}/swap/cancelled`,
      data: requestData,
      ...(Object.keys(headers).length > 0 ? { headers } : {}),
    });
  } catch (error) {
    log("error", "[postSwapCancelled] failed to post swap cancelled", {
      error: loggableError(error),
    });
  }

  return null;
};
