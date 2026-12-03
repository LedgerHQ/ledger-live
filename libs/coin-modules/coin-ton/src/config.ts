import type { Context, CurrencyConfig } from "@ledgerhq/coin-module-framework/config";

export type TonConfig = {
  node: {
    /** Base URL of the toncenter v3 indexer: https, or http for a loopback host. */
    url: string;
    /**
     * Page size of the legacy bridge's sync requests (`bridge/bridgeHelpers/api.ts`), from 20
     * to 1000. Paginated `network` requests use their own page size.
     * @default DEFAULT_MAX_TX_QUERY (256)
     */
    maxTxQuery?: number;
  };
  fees?: {
    /**
     * NanoTON attached to a jetton transfer to pay its fees; the excess is refunded.
     * @default DEFAULT_JETTON_TRANSFER_MAX_FEE (100000000, 0.1 TON)
     */
    jettonTransferMaxFee?: number;
    /**
     * NanoTON the account must hold to send TON.
     * @default DEFAULT_MINIMUM_REQUIRED_BALANCE (20000000, 0.02 TON)
     */
    minimumRequiredBalance?: number;
  };
};

export type TonCoinConfig = CurrencyConfig & TonConfig;

/** The {@link Context} threaded through the coin-ton bridge and api (ADR-019). */
export type TonContext = Context<TonCoinConfig>;

export const tonDefaults = {
  ton: {
    status: {
      type: "active",
      features: [{ id: "blockchain_txs", status: "active" }],
    },
    name: "Gram",
    unit: { name: "GRAM", code: "GRAM", magnitude: 9 },
    node: { url: "https://ton.coin.ledger.com/api/v3" },
  },
} satisfies Record<string, TonCoinConfig>;
