import type { Context, CurrencyConfig } from "@ledgerhq/coin-module-framework/config";

export type IcpConfig = {
  gateway: {
    /** IC gateway the module talks to. */
    url: string;
    /**
     * Largest page of the transaction index to request. It cannot be below the default: a smaller
     * page makes the sync less likely to catch a transfer the index lists late.
     * @default 100
     */
    maxTxQuery?: number;
  };
  broadcast?: {
    /**
     * Attempts to read a call's outcome from the gateway after a broadcast.
     * @default 20
     */
    retries?: number;
    /**
     * Delay between two of those attempts, in milliseconds, up to 2147483647.
     * @default 1000
     */
    retryDelayMs?: number;
  };
  fees?: {
    /**
     * Fee of a ledger transfer, in e8s. The ledger refuses a transfer whose fee differs from its own.
     * @default 10000
     */
    transferFee?: number;
  };
  staking?: {
    /**
     * Minimum stake of a neuron, in e8s. The NNS can change it by proposal.
     * @default 100000000
     */
    minNeuronStake?: number;
  };
};

export type IcpCurrencyConfig = CurrencyConfig & IcpConfig;

/** The {@link Context} threaded through the coin-internet_computer API layer (ADR-019). */
export type IcpContext = Context<IcpCurrencyConfig>;

export const internet_computerDefaults = {
  internet_computer: {
    status: {
      type: "active",
      features: [{ id: "blockchain_txs", status: "active" }],
    },
    name: "Internet Computer",
    unit: { name: "ICP", code: "ICP", magnitude: 8 },
    gateway: { url: "https://ic0.app" },
  },
} satisfies Record<string, IcpCurrencyConfig>;
