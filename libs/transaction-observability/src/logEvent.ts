import type { OperationType, TransactionSource } from "@ledgerhq/types-live";
import type { StakingMethod } from "./stakingApps";
import type { ErrorCategory } from "./errorCategory";
import type { EarnTransactionType } from "./earnTransactionType";

/**
 * The technical route a transaction took — the granular "where", complementing the live-app
 * `manifestId`.
 *
 * Deliberately *not* called `flow`: the analytics payload uses `flow` for the product funnel,
 * which is always `"stake"` here, and reaches Mixpanel as `tx_pathway`. Two different things.
 *
 * Deliberately finer-grained than the `TransactionSource["type"]` it is attributed from
 * (`"dApp" | "live-app" | "coin-module" | "swap"`, `libs/types-live/src/transaction.ts`): the
 * values name the concrete entry point, so a future per-route tap can add one without
 * changing the source union. Every source type maps onto exactly one value today, and a test
 * in the seam pins that mapping. `Unknown` belongs to the sign stage, where no
 * `broadcastConfig` exists yet and the route is genuinely not known.
 */
export enum TransactionPathway {
  Send = "send",
  WalletApiSignAndBroadcast = "wallet-api/transaction.signAndBroadcast",
  Dapp = "dApp/eth_sendTransaction",
  Swap = "swap",
  Unknown = "unknown",
}

/** Which stage of the transaction lifecycle produced the event. */
export enum TransactionStage {
  Sign = "sign",
  Broadcast = "broadcast",
  Settlement = "settlement",
}

/** Final on-chain outcome of a broadcast transaction. */
export type SettlementOutcome = "settled_success" | "settled_failed" | "expired_unconfirmed";

/**
 * Where the event's transaction data came from. Broadcast has no transaction of its own, so
 * it either reuses the sign stage's (richer) data or falls back to the optimistic operation.
 * Reported so the correlation hit-rate is measurable rather than assumed.
 */
export enum TransactionDataSource {
  Sign = "sign",
  Broadcast = "broadcast",
}

type CommonLogEvent = {
  appVersion: string;
  /** The technical route; the product funnel is a separate concept — see above. */
  pathway: TransactionPathway;
  /**
   * Manifest id of the live-app or dApp that originated the transaction — the primary "where".
   * Both routes carry one: the dApp path sends `manifest.id` too (`useDappLogic.ts`), so `type`
   * on the source distinguishes the route, not the kind of identifier. Absent for native send.
   */
  manifestId?: string;
  /**
   * How the originating app stakes. Absent for native staking, and absent when the manifest
   * serves more than one product — see `stakingApps.ts`.
   */
  stakingMethod?: StakingMethod;
  /**
   * The staking contract a dApp call targeted. Public infrastructure, identical for every
   * user, and only ever set for a call inside a known staking app — never for a plain send,
   * whose recipient is the user's own payee.
   */
  dappContract?: string;
  /**
   * Receipt token a deposit returns, e.g. `stETH`. Native staking has none: stake ADA and
   * nothing comes back. Matches the Earn live-app's field of the same name.
   */
  outputCurrency?: string;
  source?: TransactionSource;
  /** Parent/network currency id (e.g. "ethereum"); token id is reported separately. */
  currencyId: string;
  family: string;
  tokenId?: string;
  /** Tickers, so analytics can report the asset the user recognises ("ETH", "USDC"). */
  currencyTicker: string;
  tokenTicker?: string;
  /**
   * Normalized staking action, derived per family. Distinct from `pathway` (the technical
   * origin). Undefined when the transaction is not a recognised staking action — e.g. a
   * plain send or a swap — which is what keeps those out of the earn funnel.
   */
  earnTransactionType?: EarnTransactionType;
  /**
   * The family-specific value `earnTransactionType` was derived from — a family `mode`,
   * Solana `model.kind`, or (at broadcast) an `OperationType`. Kept for drill-down and to
   * measure how often the normalization misses.
   */
  rawTransactionType?: string;
  /**
   * Delegation target(s) — validator addresses / staking pool id(s). Public ids, not the
   * human-readable pool name. Read from the transaction at the sign stage; at broadcast only
   * available for families that copy it into the optimistic operation's `extra`.
   */
  validators?: string[];
  isTestnet: boolean;
  isSendMax: boolean;
  dataSource: TransactionDataSource;
};

type FailureLogEvent = {
  status: "failure";
  stage: TransactionStage.Sign | TransactionStage.Broadcast;
  error: Error;
  errorCategory: ErrorCategory;
  abandoned?: boolean;
  operationalOnly?: boolean;
  /** Present only when signing succeeded (i.e. broadcast-stage failures). */
  txPayload?: {
    signature: string;
    rawData?: Record<string, unknown>;
  };
} & CommonLogEvent;

type IntentLogEvent = {
  status: "intent";
  stage: TransactionStage.Sign;
} & CommonLogEvent;

type SuccessLogEvent = {
  status: "success";
  stage: TransactionStage.Broadcast;
} & CommonLogEvent;

/**
 * Settlement outcome of a broadcast transaction. Carries no hash, account or address: it is
 * built for operational monitoring only.
 */
type SettlementLogEvent = {
  status: SettlementOutcome;
  stage: TransactionStage.Settlement;
  appVersion: string;
  pathway: TransactionPathway;
  manifestId?: string;
  source?: TransactionSource;
  currencyId: string;
  family: string;
  tokenId?: string;
  operationType: OperationType;
  isTestnet: boolean;
  timeToSettleMs?: number;
};

export type LogEvent = IntentLogEvent | SuccessLogEvent | FailureLogEvent | SettlementLogEvent;

/** Injected by each host app to forward events to an observability sink. */
export type TransactionLogger = (event: LogEvent) => void;

export type {
  CommonLogEvent,
  FailureLogEvent,
  IntentLogEvent,
  SettlementLogEvent,
  SuccessLogEvent,
};
