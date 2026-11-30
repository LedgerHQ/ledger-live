import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { AccountDataNotServedError } from "@domain/api-account-data";
import { genAccount } from "../../mock/account";
import { toTronAccountResources } from "./tronResources";

describe("toTronAccountResources", () => {
  it("extracts bandwidth, energy and total frozen balance from tronResources", () => {
    const base = genAccount("tron-resources", { currency: getCryptoCurrencyById("tron") });
    const account = {
      ...base,
      tronResources: {
        energy: new BigNumber("2500"),
        bandwidth: {
          freeUsed: new BigNumber("100"),
          freeLimit: new BigNumber("600"),
          gainedUsed: new BigNumber("50"),
          gainedLimit: new BigNumber("400"),
        },
        frozen: {
          bandwidth: { amount: new BigNumber("1000") },
          energy: { amount: new BigNumber("2000") },
        },
        legacyFrozen: {
          bandwidth: { amount: new BigNumber("100") },
          energy: { amount: new BigNumber("200") },
        },
        delegatedFrozen: {
          bandwidth: { amount: new BigNumber("300") },
        },
        unFrozen: {
          energy: [{ amount: new BigNumber("400") }],
        },
      },
    };

    expect(toTronAccountResources(account)).toEqual({
      energy: "2500",
      bandwidth: "850",
      frozenBalance: "4000",
    });
  });

  it("throws AccountDataNotServedError for non-Tron accounts", () => {
    const eth = genAccount("eth", { currency: getCryptoCurrencyById("ethereum") });
    expect(() => toTronAccountResources(eth)).toThrow(AccountDataNotServedError);
  });
});
