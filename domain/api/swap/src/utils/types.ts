import type { DeviceModelId } from "@ledgerhq/devices";
import type BigNumber from "bignumber.js";
import type { $brand } from "zod";
import type { TradeMethod } from "../quotes/types";

export type TransactionStatusValue =
  | "pending"
  | "onhold"
  | "expired"
  | "finished"
  | "refunded"
  | "unknown";

type AccountBrandName = "AccountId" | "TokenAccountId" | "OperationId" | "Xpub" | "AccountKey";

type NonAccountString = string & {
  readonly [$brand]?: { readonly [Name in AccountBrandName]?: never } & {
    readonly [name: string]: true | undefined;
  };
};

export type SwapRequestContext = {
  baseUrl: string;
  userIP?: string;
  useMocks?: boolean;
};

export type SwapCurrenciesResponse = {
  currencyGroups: Array<{
    network: string;
    supportedCurrencies: Array<string>;
  }>;
};

export type SwapCurrenciesAllResponse = {
  from: SwapCurrenciesResponse["currencyGroups"];
  to: SwapCurrenciesResponse["currencyGroups"];
};

export type SwapStatusRequest = {
  provider: string;
  swapId: string;
  transactionId?: string;
  operationId?: NonAccountString;
  // Needed by 1inch Fusion to find the order
  network?: string;
};

export type SwapStatus = {
  provider: string;
  swapId: string;
  status: TransactionStatusValue;
  finalAmount?: string;
  /** The payout transaction hash, returned once known (e.g. perps withdraw). */
  txHash?: string;
  /** The payin transaction hash (swapkit_hyperliquid), returned once known. */
  payinTxHash?: string;
};

export type SwapFeatureFlags = {
  wallet40Ux?: boolean;
};

type SwapStateRequest = {
  provider: string;
  swapId: string;
} & Partial<{
  swapStep: string;
  statusCode: string;
  errorMessage: string;
  sourceCurrencyId: string;
  targetCurrencyId: string;
  hardwareWalletType: DeviceModelId;
  swapType: TradeMethod;
  swapAppVersion?: string;
  fromAccountAddress?: string;
  toAccountAddress?: string;
  fromAmount?: string;
  seedIdFrom?: string;
  seedIdTo?: string;
  refundAddress?: string;
  payoutAddress?: string;
  sponsored?: boolean;
  flags?: SwapFeatureFlags;
  exchangeAppVersion?: string;
  signingAppName?: string;
  signingAppVersion?: string;
  nativeBalance?: string;
  nativeCurrency?: string;
  totalFees?: string;
  gasLimit?: string;
  gasPrice?: string;
  maxFeePerGas?: string;
  maxPriorityFeePerGas?: string;
  balance?: string;
  spendableBalance?: string;
  pendingOperationsCount?: string;
}>;

export type SwapStateAcceptedRequest = SwapStateRequest & {
  transactionId: string;
};

export type SwapStateCancelledRequest = SwapStateRequest & {
  data?: string;
};

export type PostSwapAccepted = (arg0: SwapStateAcceptedRequest) => Promise<null>;

export type PostSwapCancelled = (arg0: SwapStateCancelledRequest) => Promise<null>;

export type GetMultipleStatus = (arg0: SwapStatusRequest[]) => Promise<SwapStatus[]>;

export type SwapPayloadRequestData = {
  provider: string;
  deviceTransactionId: string;
  fromAccountAddress: string;
  toAccountAddress: string;
  fromAccountCurrency: string;
  toAccountCurrency: string;
  amount: string;
  amountInAtomicUnit: BigNumber;
  quoteId?: string;
  toNewTokenId?: string;
  flags?: SwapFeatureFlags;
  correlationId?: string;
};

export type SwapPayloadResponse = {
  binaryPayload: string;
  signature: string;
  payinAddress: string;
  swapId: string;
  payinExtraId?: string;
  extraTransactionParameters?: string;
};
