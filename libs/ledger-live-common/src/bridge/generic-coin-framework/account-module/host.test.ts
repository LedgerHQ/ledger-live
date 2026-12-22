import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { AccountOperation } from "@ledgerhq/account-module-framework";
import type { Account } from "@ledgerhq/types-live";
import {
  descriptorOf,
  exportModuleState,
  getAccountData,
  isUtxoAccount,
  listAllOperations,
  storedModuleDataOf,
  syncedHeightOf,
} from "./host";

// The master public key of BIP-32 test vector 1.
const XPUB =
  "xpub661MyMwAqRbcFtXgS5sYJABqqG9YLmC4Q1Rdap9gSE8NqtwybGhePY2gZ29ESFjqJoCu1Rupje8YtGqsefD265TMg7usUDFdp6W1EGMcet8";
const PUBLIC_KEY = "0339a36013301597daef41fbe593a02cc513d0b55527ec2df1050e2e8ff49c85c2";
const ADDRESS = "bcrt1q3745t8vfjutfpcvfaa3w8shuw3cll0jyev7j56";

describe("isUtxoAccount", () => {
  const bitcoin = getCryptoCurrencyById("bitcoin_regtest");

  it("sends a bitcoin account keyed on an extended public key to the UTXO module", () => {
    expect(isUtxoAccount(bitcoin, XPUB)).toBe(true);
  });

  it.each([
    ["a public key", PUBLIC_KEY],
    ["an address", ADDRESS],
    ["no key", undefined],
  ])("keeps a bitcoin account keyed on %s on the single-address module", (_, key) => {
    expect(isUtxoAccount(bitcoin, key)).toBe(false);
  });

  it("keeps an account of another family on the single-address module", () => {
    expect(isUtxoAccount(getCryptoCurrencyById("stellar"), XPUB)).toBe(false);
  });
});

describe("exportModuleState", () => {
  const reservation: AccountOperation = {
    id: "reserved:aa-0@0123456789abcdef",
    hash: "",
    type: "OUT",
    value: 0n,
    fee: 0n,
    asset: { type: "native" },
    senders: [],
    recipients: [],
    block: null,
    date: new Date(1000),
    failed: false,
    optimistic: true,
    details: { inputs: ["aa-0"], replaceable: true },
  };
  const descriptor = descriptorOf({
    currencyId: "bitcoin",
    index: 0,
    key: XPUB,
    derivationPath: "84'/0'/0'",
  });
  const state = { version: 1, data: { syncedHeight: 1 } };

  it("keeps the state and the operations of no transaction, which no row holds", async () => {
    const data = await getAccountData(descriptor, { state, operations: [reservation] });

    const record = await exportModuleState(data);
    const restored = await getAccountData(
      descriptor,
      storedModuleDataOf(
        { operations: [], pendingOperations: [], accountModule: record } as unknown as Account,
        XPUB,
      ),
    );

    expect(record.state).toEqual(state);
    expect(await listAllOperations(restored)).toEqual([reservation]);
  });

  it("writes no reservation field when there is none", async () => {
    const data = await getAccountData(descriptor, { state, operations: [] });
    expect(await exportModuleState(data)).toEqual({ state });
  });
});

describe("syncedHeightOf", () => {
  it("reads the height the module state was synced at", () => {
    expect(syncedHeightOf({ state: { version: 1, data: { syncedHeight: 812 } } })).toBe(812);
  });

  it("is undefined for a state that records no height", () => {
    expect(syncedHeightOf(undefined)).toBeUndefined();
    expect(syncedHeightOf({ state: { version: 1, data: { syncedHeight: 0 } } })).toBeUndefined();
    expect(syncedHeightOf({ state: { version: 1, data: ["x"] } })).toBeUndefined();
  });
});
