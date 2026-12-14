import type { Context, CurrencyConfig, Logger } from "@ledgerhq/coin-module-framework/config";

/** Network transport coin-sui talks to the chain with. */
export type SuiTransport = "grpc" | "graphql";

/**
 * Per-currency feature flags scoped to coin-sui. Injected by the LLC `context.ts` from the central
 * `suiTransport` feature flag — not from LiveConfig.
 * `transport` selects which endpoint below every `withTransport` dispatcher in
 * `network/sdk.ts` uses; see `getTransport` there for the routing rules and exceptions.
 */
export type SuiFeatureFlags = {
  transport: SuiTransport;
};

export type SuiConfig = {
  node: {
    /** GraphQL endpoint URL — used by `withGraphQLApi` */
    graphqlUrl: string;
    /** gRPC-web base URL (no path) — used by `withGrpcApi` */
    grpcUrl: string;
    /**
     * Attempts per request. At most 10.
     * @default DEFAULT_RETRIES (3)
     */
    retries?: number;
    /**
     * Delay in ms before a retry, multiplied by the attempt number. At most 600000.
     * @default DEFAULT_RETRY_DELAY_MS (200)
     */
    retryDelayMs?: number;
    /**
     * Deadline in ms of one attempt. At most 600000.
     * @default DEFAULT_TIMEOUT_MS (30000)
     */
    timeoutMs?: number;
    /**
     * Transactions per page of the account-sync history walk, at most 50 (the GraphQL server caps
     * `last` at 50). `maxSyncTransactions` must fit in 50 pages, so with its 300 floor the
     * smallest accepted value is 6. List operations always request up to 50 per page.
     * @default DEFAULT_MAX_TX_QUERY (50)
     */
    maxTxQuery?: number;
    /**
     * Transactions read per account sync. At least `DEFAULT_MAX_SYNC_TRANSACTIONS`: the
     * resumed walk replays the saved checkpoint, so a lower budget can strand the history sync.
     * @default DEFAULT_MAX_SYNC_TRANSACTIONS (300)
     */
    maxSyncTransactions?: number;
    /**
     * Lifetime in ms of the cached balances of an address.
     * @default DEFAULT_CACHE_TTL_MS (60000)
     */
    cacheTtlMs?: number;
    /**
     * Parallel requests of a transport fan-out (exchange rates, objects).
     * @default DEFAULT_CONCURRENCY (4)
     */
    concurrency?: number;
    /**
     * Objects per gRPC exchange-rate batch.
     * @default DEFAULT_BATCH_SIZE (100)
     */
    batchSize?: number;
  };
  staking?: {
    /**
     * Validator shown as the Ledger one.
     * @default DEFAULT_LEDGER_VALIDATOR
     */
    ledgerValidator?: string;
  };
  validators?: {
    /**
     * Age in ms after which the validator list is preloaded again.
     * @default DEFAULT_PRELOAD_MAX_AGE_MS (1800000)
     */
    preloadMaxAgeMs?: number;
  };
  /**
   * Version sent in the `X-Ledger-Client-Version` header. The host app injects it; the header is
   * left out when it is empty.
   */
  ledgerClientVersion?: string;
  features: SuiFeatureFlags;
};

export type SuiCoinConfig = CurrencyConfig & SuiConfig;

/** The {@link Context} threaded through the coin-sui bridge and api (ADR-019). */
export type SuiContext = Context<SuiCoinConfig>;

/**
 * A {@link SuiContext} resolved for one call: the coin config read once, and the logger. The
 * network and logic layers take it as their first argument.
 */
export type SuiResolvedContext = { config: SuiCoinConfig; logger: Logger };

/** Resolves the coin config of `currencyId` (the context's default currency when omitted). */
export async function resolveContext(
  context: SuiContext,
  currencyId?: string,
): Promise<SuiResolvedContext> {
  return { config: await context.config(currencyId), logger: context.logger };
}

// `features.transport` is intentionally NOT defaulted here: it is an app-level runtime concern
// owned by the `suiTransport` feature flag and injected by the LLC `context.ts`.
export const suiDefaults = {
  sui: {
    status: {
      type: "active",
      features: [{ id: "blockchain_txs", status: "active" }],
    },
    name: "Sui",
    unit: { name: "Sui", code: "SUI", magnitude: 9 },
    node: {
      graphqlUrl: "https://sui.coin.ledger.com/graphql",
      grpcUrl: "https://sui.coin.ledger.com",
    },
  },
  sui_testnet: {
    status: {
      type: "active",
      features: [{ id: "blockchain_txs", status: "active" }],
    },
    name: "Sui (Testnet)",
    unit: { name: "Sui", code: "SUI", magnitude: 9 },
    node: {
      graphqlUrl: "https://graphql.testnet.sui.io/graphql",
      grpcUrl: "https://fullnode.testnet.sui.io:443",
    },
  },
} satisfies Record<string, Omit<SuiCoinConfig, "features">>;
