import type { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import { makeSuiConfig, makeSuiContext } from "../test/context";
import { makeGetPreloadStrategy } from "./preload";

const currency = { id: "sui" } as CryptoCurrency;
const DEFAULT_MAX_AGE_MS = 30 * 60 * 1000;

describe("Sui Preload Functions", () => {
  describe("makeGetPreloadStrategy", () => {
    it("should return preload strategy with correct max age", async () => {
      const strategy = await makeGetPreloadStrategy(makeSuiContext())(currency);

      expect(strategy).toHaveProperty("preloadMaxAge");
      expect(strategy.preloadMaxAge).toBe(DEFAULT_MAX_AGE_MS);
    });

    it("should return consistent strategy object", async () => {
      const getPreloadStrategy = makeGetPreloadStrategy(makeSuiContext());
      const strategy1 = await getPreloadStrategy(currency);
      const strategy2 = await getPreloadStrategy(currency);

      expect(strategy1).toEqual(strategy2);
      expect(strategy1.preloadMaxAge).toBe(DEFAULT_MAX_AGE_MS);
    });

    it("should resolve the config for the given currency id", async () => {
      const context = makeSuiContext();
      const config = jest.fn(context.config);

      await makeGetPreloadStrategy({ ...context, config })(currency);

      expect(config).toHaveBeenCalledWith("sui");
    });

    it("should honour a configured max age", async () => {
      const base = makeSuiConfig();
      const context = makeSuiContext(
        makeSuiConfig({ validators: { ...base.validators, preloadMaxAgeMs: 60_000 } } as never),
      );

      const strategy = await makeGetPreloadStrategy(context)(currency);

      expect(strategy.preloadMaxAge).toBe(60_000);
    });

    it("should fall back to the default and log when the configured max age is malformed", async () => {
      const logger = jest.fn();
      const context = makeSuiContext(
        makeSuiConfig({ validators: { preloadMaxAgeMs: -1 } } as never),
        logger,
      );

      const strategy = await makeGetPreloadStrategy(context)(currency);

      expect(strategy.preloadMaxAge).toBe(DEFAULT_MAX_AGE_MS);
      expect(logger).toHaveBeenCalledWith("warn", "sui:preload-max-age-fallback", {
        error: expect.any(String),
      });
    });

    it("should fall back to the default and log when the config cannot be read", async () => {
      const logger = jest.fn();
      const context = {
        config: jest.fn().mockRejectedValue(new Error("No currency configuration available")),
        logger,
      };

      const strategy = await makeGetPreloadStrategy(context)(currency);

      expect(strategy.preloadMaxAge).toBe(DEFAULT_MAX_AGE_MS);
      expect(logger).toHaveBeenCalledWith("warn", "sui:preload-max-age-fallback", {
        error: "No currency configuration available",
      });
    });
  });
});
