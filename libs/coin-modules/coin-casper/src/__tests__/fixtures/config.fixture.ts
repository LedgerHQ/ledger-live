import type { CasperConfig, CasperContext } from "../../types";

export const casperMainnetResolvedConfig: CasperConfig = {
  status: { type: "active" },
  name: "Casper",
  unit: { name: "CSPR", code: "CSPR", magnitude: 9 },
  infra: {
    API_CASPER_NODE_ENDPOINT: "https://casper.coin.ledger.com/node/",
    API_CASPER_INDEXER: "https://casper.coin.ledger.com/indexer/",
  },
};

/** A mock {@link CasperContext} resolving to {@link casperMainnetResolvedConfig}. */
export const createMockContext = (
  config: CasperConfig = casperMainnetResolvedConfig,
): CasperContext => ({
  config: async () => config,
  logger: () => {},
});
