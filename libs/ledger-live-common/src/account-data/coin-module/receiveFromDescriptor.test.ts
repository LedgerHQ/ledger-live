import { AccountDataNotServedError } from "@domain/api-account-data";
import { AccountDescriptorSchema, type AccountDescriptor } from "@domain/entity-account-descriptor";
import { CryptoCurrencyIdSchema, type CryptoCurrency } from "@domain/entity-currency-crypto";
import { DerivationPathSchema } from "@domain/entity-derivation-path";
import { networkFromCurrencyId } from "@domain/entity-network";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import {
  derivationModeSupportsIndex,
  getDerivationModesForCurrency,
  getDerivationModeStartsAt,
  getDerivationScheme,
  runDerivationScheme,
} from "@ledgerhq/ledger-wallet-framework/derivation";
import type { Account, DerivationMode } from "@ledgerhq/types-live";
import { setEnv } from "@shared/env";
import { fromLegacyAccount } from "../../account/accountDescriptor";
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import {
  getAccountDescriptorType,
  listSupportedCurrencies,
  localApiServesAccountData,
} from "../../coin-modules/registry";
import { genAccount } from "../../mock/account";
import { toAccountReceive } from "../full-sync/receive";
import { createCoinModuleHost } from "./createCoinModuleHost";

registerAllCoins();

const descriptorOf = (currencyId: string, key = "k"): AccountDescriptor =>
  AccountDescriptorSchema.parse({
    purpose: "account",
    version: "2",
    type: "address",
    network: networkFromCurrencyId(CryptoCurrencyIdSchema.parse(currencyId)),
    key,
    path: DerivationPathSchema.parse("m/44h/0h/0h/0/0"),
  });

/** A synced account of `derivationMode` at its first index, its fresh address at the mode's path. */
function legacyAccountOf(currency: CryptoCurrency, derivationMode: DerivationMode): Account {
  const start = getDerivationModeStartsAt(derivationMode);
  const index = derivationModeSupportsIndex(derivationMode, start) ? start : start + 1;
  const { freshAddress, ...account } = genAccount(`${currency.id}-${derivationMode}`, { currency });
  return {
    ...account,
    id: encodeAccountId({
      type: "js",
      version: "2",
      currencyId: currency.id,
      xpubOrAddress: freshAddress,
      derivationMode,
    }),
    derivationMode,
    index,
    freshAddress,
    freshAddressPath: runDerivationScheme(
      getDerivationScheme({ derivationMode, currency }),
      currency,
      { account: index },
    ),
  };
}

const host = createCoinModuleHost();

const servedCurrencies = listSupportedCurrencies().filter(
  currency =>
    localApiServesAccountData(currency) &&
    getAccountDescriptorType(currency.family) === "address" &&
    host.isReceiveFromDescriptor?.(descriptorOf(currency.id)),
);

afterEach(() => setEnv("MOCK", ""));

describe("isReceiveFromDescriptor", () => {
  it.each([
    ["aptos", "aptos"],
    ["stacks", "stacks"],
    ["ton", "ton"],
    ["internet_computer", "internet_computer"],
    ["hedera", "hedera"],
    ["canton_network", "canton"],
    ["concordium", "concordium"],
  ])("leaves %s to FullSync: its %s key is not its receive address", currencyId => {
    expect(host.isReceiveFromDescriptor?.(descriptorOf(currencyId))).toBe(false);
  });

  it("leaves a utxo account to FullSync, Zcash included", () => {
    expect(host.isReceiveFromDescriptor?.({ ...descriptorOf("zcash"), type: "utxo" })).toBe(false);
    expect(host.isReceiveFromDescriptor?.({ ...descriptorOf("bitcoin"), type: "utxo" })).toBe(
      false,
    );
  });

  it("serves the families whose key is their receive address", () => {
    const families = new Set(servedCurrencies.map(({ family }) => family));
    for (const family of [
      "evm",
      "solana",
      "xrp",
      "tron",
      "cosmos",
      "stellar",
      "tezos",
      "near",
      "celo",
      "casper",
      "multiversx",
      "hypercore",
      "vechain",
      "aleo",
    ]) {
      expect(families).toContain(family);
    }
  });
});

describe("receiveFromDescriptor", () => {
  it("receives on the descriptor key, which the device shows at the descriptor path", () => {
    const descriptor = fromLegacyAccount(legacyAccountOf(getCryptoCurrencyById("ethereum"), ""));
    expect(host.receiveFromDescriptor?.(descriptor)).toEqual({
      address: descriptor.key,
      verification: { type: "address", path: "m/44h/60h/0h/0/0", address: descriptor.key },
    });
  });

  it("adds the memo a Solana sender can attach", () => {
    expect(host.receiveFromDescriptor?.(descriptorOf("solana"))).toMatchObject({
      memo: { type: "text" },
    });
  });

  it("adds the destination tag an XRP sender can attach", () => {
    expect(host.receiveFromDescriptor?.(descriptorOf("ripple"))).toMatchObject({
      memo: { type: "tag" },
    });
  });

  it("rejects a descriptor whose key is not its receive address", () => {
    expect(() => host.receiveFromDescriptor?.(descriptorOf("hedera"))).toThrow(
      AccountDataNotServedError,
    );
  });
});

describe("receiveFromDescriptor matches the FullSync receive of a synced account", () => {
  const cases = servedCurrencies.flatMap(currency =>
    getDerivationModesForCurrency(currency).map(
      derivationMode => [currency.id, derivationMode, currency] as const,
    ),
  );

  it.each(cases)("%s, derivation mode %p", async (_id, derivationMode, currency) => {
    const account = legacyAccountOf(currency, derivationMode);
    expect(host.receiveFromDescriptor?.(fromLegacyAccount(account))).toEqual(
      await toAccountReceive(account),
    );
  });
});
