import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { coinModuleLoaders } from "../coin-modules/loaders";
import { registerCoinModules, resetCoinModulesForTests } from "../coin-modules/registry";
import { bitcoinConfig } from "../families/bitcoin/config";
import { nearConfig } from "../families/near/config";
import type { SignedOperation } from "@ledgerhq/types-live";
import { broadcast as legacyBroadcast } from "@ledgerhq/coin-bitcoin/broadcast";
import { genAccount } from "../mock/account";
import { getCoinFrameworkAccountBridge } from "./generic-coin-framework/accountBridge";
import { genericBroadcast } from "./generic-coin-framework/broadcast";
import {
  isListedAccountModuleCurrency,
  setAccountModuleCurrencies,
} from "./generic-coin-framework/account-module/config";
import { getCoinFrameworkCurrencyBridge } from "./generic-coin-framework/currencyBridge";
import { clearBridgeCache, getAccountBridgeByFamily, getCurrencyBridge } from "./impl";

jest.mock("./generic-coin-framework/accountBridge", () => ({
  getCoinFrameworkAccountBridge: jest.fn(async () => ({})),
}));
jest.mock("./generic-coin-framework/currencyBridge", () => ({
  getCoinFrameworkCurrencyBridge: jest.fn(async () => ({})),
}));

const mockModuleBroadcast = jest.fn(async () => ({ hash: "module" }));
jest.mock("./generic-coin-framework/broadcast", () => ({
  genericBroadcast: jest.fn(() => mockModuleBroadcast),
}));
jest.mock("@ledgerhq/coin-bitcoin/broadcast", () => ({
  broadcast: jest.fn(async () => ({ hash: "legacy" })),
}));

const genericAccountBridge = jest.mocked(getCoinFrameworkAccountBridge);
const genericCurrencyBridge = jest.mocked(getCoinFrameworkCurrencyBridge);

const BITCOIN = getCryptoCurrencyById("bitcoin");
const LITECOIN = getCryptoCurrencyById("litecoin");
const ETHEREUM = getCryptoCurrencyById("ethereum");
const POLYGON = getCryptoCurrencyById("polygon");
const NEAR = getCryptoCurrencyById("near");

const list = (...currencyIds: string[]) => setAccountModuleCurrencies(() => currencyIds);

const accountBridgeOf = ({ family, id }: CryptoCurrency) =>
  getAccountBridgeByFamily(family, `js:2:${id}:xpubOrAddress:`);

async function expectGeneric(currency: CryptoCurrency) {
  expect(await getCurrencyBridge(currency)).toBe(
    await genericCurrencyBridge.mock.results.at(-1)?.value,
  );
  await accountBridgeOf(currency);
  expect(genericCurrencyBridge).toHaveBeenLastCalledWith(currency.family, "local");
  expect(genericAccountBridge).toHaveBeenLastCalledWith(currency.family, "local");
}

async function expectLegacy(currency: CryptoCurrency) {
  genericCurrencyBridge.mockClear();
  genericAccountBridge.mockClear();
  expect(await getCurrencyBridge(currency)).toHaveProperty("scanAccounts");
  expect(await accountBridgeOf(currency)).toHaveProperty("sync");
  expect(genericCurrencyBridge).not.toHaveBeenCalled();
  expect(genericAccountBridge).not.toHaveBeenCalled();
}

describe("account module routing", () => {
  beforeAll(() => {
    LiveConfig.setConfig({ ...bitcoinConfig, ...nearConfig });
    resetCoinModulesForTests();
    registerCoinModules(
      coinModuleLoaders.filter(({ family }) => ["bitcoin", "evm", "near"].includes(family)),
    );
  });

  beforeEach(() => {
    list();
    clearBridgeCache();
    jest.clearAllMocks();
  });

  afterAll(() => {
    list();
    LiveConfig.setOverride("config_near_generic_bridge", undefined);
    resetCoinModulesForTests();
    clearBridgeCache();
  });

  it("shares the family's legacy bridges between bitcoin currencies when none is listed", async () => {
    await expectLegacy(BITCOIN);

    expect(getCurrencyBridge(LITECOIN)).toBe(getCurrencyBridge(BITCOIN));
    expect(accountBridgeOf(LITECOIN)).toBe(accountBridgeOf(BITCOIN));
  });

  it("moves a listed bitcoin currency alone to the generic bridge", async () => {
    list("litecoin");

    await expectGeneric(LITECOIN);
    await expectLegacy(BITCOIN);
    expect(getAccountBridgeByFamily("bitcoin")).toBe(accountBridgeOf(BITCOIN));
  });

  it("keeps the bridges of a listed currency already on the generic bridge", async () => {
    const currencyBridge = getCurrencyBridge(ETHEREUM);
    const accountBridge = accountBridgeOf(ETHEREUM);

    list("ethereum");

    expect(getCurrencyBridge(ETHEREUM)).toBe(currencyBridge);
    expect(accountBridgeOf(ETHEREUM)).toBe(accountBridge);
    expect(isListedAccountModuleCurrency(ETHEREUM)).toBe(true);
    expect(isListedAccountModuleCurrency(POLYGON)).toBe(false);
  });

  it("keeps a listed currency on the legacy bridge when its family's kill switch is off", async () => {
    LiveConfig.setOverride("config_near_generic_bridge", false);
    list("near");

    await expectLegacy(NEAR);
  });

  it("follows the list both ways without clearing the cache", async () => {
    await expectLegacy(LITECOIN);

    list("litecoin");
    await expectGeneric(LITECOIN);

    list();
    await expectLegacy(LITECOIN);
  });

  it("drops the bridges of a listed currency with its family's cache", () => {
    list("litecoin");
    const currencyBridge = getCurrencyBridge(LITECOIN);
    const accountBridge = accountBridgeOf(LITECOIN);

    clearBridgeCache("bitcoin");

    expect(getCurrencyBridge(LITECOIN)).not.toBe(currencyBridge);
    expect(accountBridgeOf(LITECOIN)).not.toBe(accountBridge);
  });

  it.each([
    ["its account module signed", { accountModule: {} }, "module"],
    ["its legacy bridge signed", undefined, "legacy"],
  ])("broadcasts, for an unlisted currency, a transaction %s", async (_, rawData, sender) => {
    const account = genAccount("sender", { currency: BITCOIN });
    const signedOperation = { signature: "", operation: account.operations[0], rawData };
    const bridge = await accountBridgeOf(BITCOIN);

    const sent = await bridge.broadcast({
      account,
      signedOperation: signedOperation as SignedOperation,
    });

    expect(sent.hash).toBe(sender);
    expect(genericBroadcast).toHaveBeenCalledWith("bitcoin", "local");
    expect(mockModuleBroadcast).toHaveBeenCalledTimes(sender === "module" ? 1 : 0);
    expect(legacyBroadcast).toHaveBeenCalledTimes(sender === "legacy" ? 1 : 0);
  });
});
