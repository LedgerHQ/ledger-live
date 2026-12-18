import BigNumber from "bignumber.js";
import { listCryptoCurrencies } from "@ledgerhq/ledger-wallet-framework/currencies";
import {
  getAddressFormatDerivationMode,
  getDerivationModesForCurrency,
  getDerivationScheme,
  isSegwitDerivationMode,
  runDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import { getFormatFromPath } from "./hw-getAddress";
import { perCoinLogic } from "./logic";
import { buildAdditionals, isSegwitFormat } from "./signOperation";
import type { Transaction } from "./types";

const transaction: Transaction = {
  family: "bitcoin",
  amount: new BigNumber(0),
  utxoStrategy: { strategy: 0, excludeUTXOs: [] },
  recipient: "1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa",
  rbf: false,
  feePerByte: null,
  networkInfo: null,
  useAllAmount: false,
  feesStrategy: "medium",
};

const accountCases = listCryptoCurrencies(true)
  .filter(currency => currency.family === "bitcoin")
  .flatMap(currency =>
    getDerivationModesForCurrency(currency).map(derivationMode => {
      const freshAddressPath = runDerivationScheme(
        getDerivationScheme({ derivationMode, currency }),
        currency,
        { account: 0 },
      );
      return {
        currency,
        derivationMode,
        freshAddressPath,
        rootPath: freshAddressPath.split("/", 2).join("/"),
      };
    }),
  );

describe("getFormatFromPath", () => {
  it.each([
    ["44'/0'", "legacy"],
    ["49'/0'", "p2sh"],
    ["84'/0'", "bech32"],
    ["86'/0'", "bech32m"],
    ["m/84'/0'/0'/0/0", "bech32"],
    ["86h/0h/0h/0/0", "bech32m"],
  ])("reads the format of %s from its purpose: %s", (path, format) => {
    expect(getFormatFromPath(path)).toBe(format);
  });

  it("does not know a path with another purpose", () => {
    expect(getFormatFromPath("1'/0'/0'")).toBeUndefined();
  });

  it("covers the forks of Bitcoin", () => {
    expect(accountCases.map(c => c.currency.id)).toEqual(
      expect.arrayContaining(["bitcoin", "bitcoin_cash", "bitcoin_gold", "litecoin", "dogecoin"]),
    );
    expect(accountCases.map(c => c.derivationMode)).toEqual(
      expect.arrayContaining([
        "",
        "segwit",
        "native_segwit",
        "taproot",
        "unsplit",
        "segwit_unsplit",
      ]),
    );
  });
});

describe.each(accountCases)(
  "signing $currency.id with the $derivationMode derivation mode on $freshAddressPath",
  ({ currency, derivationMode, freshAddressPath, rootPath }) => {
    it.each([freshAddressPath, rootPath])(
      "derives from %s the address format of the derivation mode",
      path => {
        expect(getFormatFromPath(path)).toBe(getAddressFormatDerivationMode(derivationMode));
      },
    );

    it("derives from the account path whether the mode is segwit", () => {
      const format = getFormatFromPath(rootPath) ?? "legacy";

      expect(isSegwitFormat(format)).toBe(isSegwitDerivationMode(derivationMode));
    });

    it("derives from the account path the additionals of the derivation mode", () => {
      const format = getFormatFromPath(rootPath) ?? "legacy";
      const modeAdditionals = [
        currency.id,
        ...(derivationMode === "native_segwit" ? ["bech32"] : []),
        ...(derivationMode === "taproot" ? ["bech32m"] : []),
        ...(perCoinLogic[currency.id]?.getAdditionals?.({ transaction }) ?? []),
      ];

      expect(buildAdditionals(currency.id, format, transaction)).toEqual(modeAdditionals);
    });
  },
);
