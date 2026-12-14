import { celoDefaults, type CeloCoinConfig, type CeloContext } from "../config";

export const celoCoinConfig: CeloCoinConfig = celoDefaults.celo;

export const createMockContext = (
  resolve: (currencyId?: string) => CeloCoinConfig = () => celoCoinConfig,
  logger: CeloContext["logger"] = () => {},
): CeloContext => ({
  config: currencyId => Promise.resolve(resolve(currencyId)),
  logger,
});
