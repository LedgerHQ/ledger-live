import { computeAccountUUID } from "@domain/entity-account/descriptor";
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
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { setEnv } from "@shared/env";
import { liveConfig } from "../../config/sharedConfig";
import { fromLegacyAccount } from "../../account/accountDescriptor";
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import {
  getAccountDescriptorType,
  listSupportedCurrencies,
  localApiServesAccountData,
} from "../../coin-modules/registry";
import { genAccount } from "../../mock/account";
import { toAccountReceive } from "../full-sync/receive";
import {
  createCoinModuleSource,
  createAccountModuleHost as createHost,
  type AccountModuleHostOptions,
} from "@features/platform-account-source-coin-module";
import {
  accountModuleHostPorts,
  type AccountModuleHostPortsOptions,
} from "./accountModuleHostPorts";

function createAccountModuleHost({
  loadsUtxoCoinModule,
  createSingleAddressCoinModule,
  getContext,
  ...options
}: Omit<AccountModuleHostOptions, "ports"> & AccountModuleHostPortsOptions = {}) {
  return createHost({
    ...options,
    ports: accountModuleHostPorts({
      loadsUtxoCoinModule,
      createSingleAddressCoinModule,
      getContext,
    }),
  });
}

registerAllCoins();
LiveConfig.setConfig(liveConfig);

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

const host = createAccountModuleHost();
const source = createCoinModuleSource(host);
const receiveOf = (descriptor: AccountDescriptor) =>
  source.read!.receive!({ accountUUID: computeAccountUUID(descriptor), descriptor }, undefined);

const servedCurrencies = listSupportedCurrencies().filter(
  currency =>
    localApiServesAccountData(currency) &&
    getAccountDescriptorType(currency.family) === "address" &&
    host.servesReceive?.(descriptorOf(currency.id)),
);

afterEach(() => setEnv("MOCK", ""));

describe("servesReceive", () => {
  it.each([
    ["aptos", "aptos"],
    ["stacks", "stacks"],
    ["ton", "ton"],
    ["internet_computer", "internet_computer"],
    ["hedera", "hedera"],
    ["canton_network", "canton"],
    ["concordium", "concordium"],
  ])("leaves %s to FullSync: its %s key is not its receive address", currencyId => {
    expect(host.servesReceive?.(descriptorOf(currencyId))).toBe(false);
  });

  it("leaves a utxo account to FullSync, Zcash included", () => {
    expect(host.servesReceive?.({ ...descriptorOf("zcash"), type: "utxo" })).toBe(false);
    expect(host.servesReceive?.({ ...descriptorOf("bitcoin"), type: "utxo" })).toBe(false);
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

describe("receive", () => {
  it("receives on the descriptor key, which the device shows at the descriptor path", async () => {
    const descriptor = fromLegacyAccount(legacyAccountOf(getCryptoCurrencyById("ethereum"), ""));
    expect(await receiveOf(descriptor)).toEqual({
      address: descriptor.key,
      verification: { type: "address", path: "m/44h/60h/0h/0/0", address: descriptor.key },
    });
  });

  it("adds the memo a Solana sender can attach", async () => {
    const solana = getCryptoCurrencyById("solana");
    const descriptor = fromLegacyAccount(
      legacyAccountOf(solana, getDerivationModesForCurrency(solana)[0]),
    );
    expect(await receiveOf(descriptor)).toMatchObject({
      memo: { type: "text" },
    });
  });

  it("adds the destination tag an XRP sender can attach", async () => {
    const descriptor = fromLegacyAccount(legacyAccountOf(getCryptoCurrencyById("ripple"), ""));
    expect(await receiveOf(descriptor)).toMatchObject({
      memo: { type: "tag" },
    });
  });

  it("does not serve a descriptor whose key is not its receive address", () => {
    expect(source.supports(descriptorOf("hedera"), "receive")).toBe(false);
  });
});

describe("the receive matches the FullSync receive of a synced account", () => {
  const cases = servedCurrencies.flatMap(currency =>
    getDerivationModesForCurrency(currency).map(
      derivationMode => [currency.id, derivationMode, currency] as const,
    ),
  );

  it.each(cases)("%s, derivation mode %p", async (_id, derivationMode, currency) => {
    const account = legacyAccountOf(currency, derivationMode);
    expect(await receiveOf(fromLegacyAccount(account))).toEqual(await toAccountReceive(account));
  });
});
