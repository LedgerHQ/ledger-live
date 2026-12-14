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
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import { coinModuleLoaders } from "../../coin-modules/loaders";
import { hasLocalApi, localApiServesAccountData } from "../../coin-modules/registry";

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

  it("runs on the generic coin framework", () => {
    expect(isGenericCoinFrameworkFamily("algorand")).toBe(true);
  });

  it("serves its coin module api from the local module, not the remote coin service", async () => {
    const api = await getCoinModuleApi("algorand", "local");

    expect(() => api.getNextSequence(buildContext("algorand"), "ADDRESS")).toThrow(
      "getNextSequence is not supported",
    );
  });

  it("keeps a legacy bridge that still constructs", async () => {
    const setup = await import("../../families/algorand/setup");

    expect(setup.bridge.currencyBridge.scanAccounts).toEqual(expect.any(Function));
    expect(setup.bridge.accountBridge.signOperation).toEqual(expect.any(Function));
  });

  it("ships a local api that the account data layer reads", () => {
    registerAllCoins();
    const algorand = getCryptoCurrencyById("algorand");

    expect(hasLocalApi(algorand)).toBe(true);
    expect(localApiServesAccountData(algorand)).toBe(true);
  });

  it("has a node and an indexer in its default configuration", () => {
    LiveConfig.setConfig(algorandConfig);
    const config = LiveConfig.getValueByKey("config_currency_algorand");

    expect(config.node).toEqual(expect.stringMatching(/^https:\/\//));
    expect(config.indexer).toEqual(expect.stringMatching(/^https:\/\//));
  });
});
