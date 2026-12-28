import type { Context, CurrencyConfig } from "@ledgerhq/coin-module-framework/config";

export type CasperConfig = {
  infra: {
    API_CASPER_NODE_ENDPOINT: string;
    API_CASPER_INDEXER: string;
  };
};

export type CasperCoinConfig = CurrencyConfig & CasperConfig;

/** The {@link Context} threaded through the coin-casper low layers (ADR-019). */
export type CasperContext = Context<CasperCoinConfig>;

export const casperDefaults = {
  casper: {
    status: {
      type: "active",
      features: [
        { id: "blockchain_txs", status: "active" },
        { id: "staking_txs", status: "active" },
      ],
    },
    name: "Casper",
    unit: { name: "CSPR", code: "CSPR", magnitude: 9 },
    infra: {
      API_CASPER_NODE_ENDPOINT: "https://casper.coin.ledger.com/node/",
      API_CASPER_INDEXER: "https://casper.coin.ledger.com/indexer/",
    },
  },
} satisfies Record<string, CasperCoinConfig>;
