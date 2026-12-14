import type { CasperConfig } from "./types/config";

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
} satisfies Record<string, CasperConfig>;
