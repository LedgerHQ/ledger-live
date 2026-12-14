import type { ZcashCoinConfig, ZcashConfig, ZcashContext } from "../config";
import { zainoEndpoint } from "../constants";

// `.invalid` hosts never resolve: a test that forgets to mock the network fails fast.
export const TEST_CONFIG: ZcashCoinConfig = {
  status: { type: "active" },
  name: "Zcash",
  unit: { name: "zcash", code: "ZEC", magnitude: 8 },
  zaino: { url: "https://zaino.test.invalid" },
  explorer: { url: "https://explorer.test.invalid" },
};

export const testContext: ZcashContext = {
  config: () => Promise.resolve(TEST_CONFIG),
  logger: () => {},
};

export const TEST_ZAINO_ENDPOINT = zainoEndpoint(TEST_CONFIG.zaino.url, "zcash");

/** A {@link testContext} whose Zaino server is `url`. */
export const contextWithZaino = (url: string): ZcashContext => ({
  ...testContext,
  config: () => Promise.resolve({ ...TEST_CONFIG, zaino: { url } }),
});

/** A {@link testContext} whose coin config carries the given `zip2009` setting. */
export const contextWithZip2009 = (zip2009: ZcashConfig["zip2009"]): ZcashContext => ({
  ...testContext,
  config: () => Promise.resolve({ ...TEST_CONFIG, ...(zip2009 !== undefined && { zip2009 }) }),
});

/** A {@link testContext} whose coin config carries the given `nu8` setting. */
export const contextWithNu8 = (nu8: ZcashConfig["nu8"]): ZcashContext => ({
  ...testContext,
  config: () => Promise.resolve({ ...TEST_CONFIG, ...(nu8 !== undefined && { nu8 }) }),
});
