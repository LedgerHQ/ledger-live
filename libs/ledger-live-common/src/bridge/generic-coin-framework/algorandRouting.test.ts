import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { algorandConfig } from "../../families/algorand/config";
import { getCoinFrameworkAccountBridge } from "./accountBridge";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import { getCoinFrameworkCurrencyBridge } from "./currencyBridge";
import { isGenericCoinFrameworkFamily } from "./genericCoinFrameworkFamilies";
import { coinModuleLoaders } from "../../coin-modules/loaders";

describe("Algorand coin framework layer", () => {
  const loader = coinModuleLoaders.find(({ family }) => family === "algorand");

  it.each(["loadLocalApi", "loadSigner", "loadBridgeApi", "loadAccountRawAssign"] as const)(
    "registers %s",
    key => {
      expect(loader?.[key]).toEqual(expect.any(Function));
    },
  );

  it("builds the account and currency bridges", async () => {
    await expect(getCoinFrameworkAccountBridge("algorand", "local")).resolves.toBeDefined();
    await expect(getCoinFrameworkCurrencyBridge("algorand", "local")).resolves.toBeDefined();
  });

  it("creates a transaction with a zero nonce, so signing skips getNextSequence", async () => {
    const bridge = await getCoinFrameworkAccountBridge("algorand", "local");
    const account = {
      type: "Account",
      currency: getCryptoCurrencyById("algorand"),
    } as unknown as Account;

    expect(bridge.createTransaction(account)).toMatchObject({
      family: "algorand",
      nonce: new BigNumber(0),
    });
  });

  it("stays off the generic coin framework", () => {
    expect(isGenericCoinFrameworkFamily("algorand")).toBe(false);
  });

  it("leaves its account data to FullSync while the legacy bridge runs", () => {
    expect(loader?.localApiServesAccountData).toBe(false);
  });

  it("serves its coin module api from the local module, not the remote coin service", async () => {
    const api = await getCoinModuleApi("algorand", "local");

    expect(() => api.getNextSequence(buildContext("algorand"), "ADDRESS")).toThrow(
      "getNextSequence is not supported",
    );
  });

  it("has a node and an indexer in its default configuration", () => {
    LiveConfig.setConfig(algorandConfig);
    const config = LiveConfig.getValueByKey("config_currency_algorand");

    expect(config.node).toBe("https://algorand.coin.ledger.com/ps2/v2");
    expect(config.indexer).toBe("https://algorand.coin.ledger.com/idx2/v2");
  });
});
