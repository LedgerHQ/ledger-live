import type { CoinUILoaders } from "@features/platform-coin-ui";

export const coinUILoaders: CoinUILoaders = {
  tron: () => import("../tron/tronUI").then(({ tronUI }) => tronUI),
};
