import type { Logger } from "@ledgerhq/coin-module-framework/config";
import type { SuiCoinConfig, SuiContext, SuiResolvedContext } from "../config";

export const noopLogger: Logger = () => {};

/** A coin config for unit tests: mock endpoints, the gRPC transport, every tuning value defaulted. */
export const makeSuiConfig = (overrides: Partial<SuiCoinConfig> = {}): SuiCoinConfig => ({
  status: { type: "active" },
  node: { graphqlUrl: "https://mockapi.sui.io/graphql", grpcUrl: "https://mockapi.sui.io" },
  features: { transport: "grpc" },
  name: "Sui",
  unit: { name: "Sui", code: "SUI", magnitude: 9 },
  ...overrides,
});

/** The resolved pair the network and logic layers take as their first argument. */
export const makeResolvedContext = (
  config: SuiCoinConfig = makeSuiConfig(),
  logger: Logger = noopLogger,
): SuiResolvedContext => ({ config, logger });

/** The context the bridges and the api take; `config()` answers `config` for any currency id. */
export const makeSuiContext = (
  config: SuiCoinConfig = makeSuiConfig(),
  logger: Logger = noopLogger,
): SuiContext => ({ config: () => Promise.resolve(config), logger });
