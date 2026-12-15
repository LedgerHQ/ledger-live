import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { getCoinFrameworkAccountBridge } from "./accountBridge";
import { getCoinModuleApi } from "./api";
import { buildContext } from "./api/context";
import { getCoinFrameworkCurrencyBridge } from "./currencyBridge";
import { isGenericCoinFrameworkFamily } from "./genericCoinFrameworkFamilies";

describe("Algorand coin framework layer", () => {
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

  it("serves its coin module api from the local module, not the remote coin service", async () => {
    const api = await getCoinModuleApi("algorand", "local");

    expect(() => api.getNextSequence(buildContext("algorand"), "ADDRESS")).toThrow(
      "getNextSequence is not supported",
    );
  });
});
