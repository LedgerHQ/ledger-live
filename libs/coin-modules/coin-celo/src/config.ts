import type { EvmConfigInfo, ExternalNodeConfig } from "@ledgerhq/coin-evm/config";
import type { Context } from "@ledgerhq/coin-module-framework/config";

export type CeloConfig = {
  node: ExternalNodeConfig & {
    /**
     * Lifetime of a resolved Celo Registry contract address.
     * @default DEFAULT_REGISTRY_CACHE_TTL_MS (3600000)
     */
    registryCacheTtlMs?: number;
    /**
     * Lifetime of a resolved vote signer account.
     * @default DEFAULT_VOTE_SIGNER_CACHE_TTL_MS (3600000)
     */
    voteSignerCacheTtlMs?: number;
  };
  /** Indexer serving the validator groups. */
  indexer: { url: string };
  /**
   * Token send and receive.
   * @default DEFAULT_ENABLE_TOKENS (true)
   */
  enableTokens?: boolean;
  fees?: {
    /**
     * Integer factor applied to the estimated gas to get the gas limit.
     * @default DEFAULT_GAS_LIMIT_MULTIPLIER (4)
     */
    gasLimitMultiplier?: number;
    /**
     * Gas limit of a staking transaction whose gas estimation reverts, for example a vote before
     * the CELO is locked.
     * @default DEFAULT_STAKING_FALLBACK_GAS_LIMIT (1000000)
     */
    stakingFallbackGasLimit?: number;
    /**
     * Balance in wei, as an integer string, kept aside for fees when the amount leaves less than it.
     * @default DEFAULT_FEES_SAFETY_BUFFER ("5000000000000000", 0.005 CELO)
     */
    safetyBuffer?: string;
  };
  staking?: {
    /**
     * Validator group shown as the Ledger one.
     * @default DEFAULT_LEDGER_VALIDATOR
     */
    ledgerValidator?: string;
  };
};

/** An EVM config whose node is external: `node` narrows to the external variant. */
export type CeloCoinConfig = EvmConfigInfo & CeloConfig;

/** The {@link Context} threaded through the coin-celo bridge and api (ADR-019). */
export type CeloContext = Context<CeloCoinConfig>;

export const celoDefaults = {
  celo: {
    status: {
      type: "active",
      features: [
        { id: "blockchain_txs", status: "active" },
        { id: "staking_txs", status: "active" },
      ],
    },
    chainId: 42220,
    name: "Celo",
    unit: { name: "CELO", code: "CELO", magnitude: 18 },
    node: {
      type: "external",
      uri: "https://celo.coin.ledger.com/archive",
    },
    indexer: {
      url: "https://celo.coin.ledger.com/indexer",
    },
    explorer: {
      type: "etherscan",
      uri: "https://proxyetherscan.api.live.ledger.com/v2/api/42220",
    },
  },
} satisfies Record<string, CeloCoinConfig>;
