import { encodeAccountId } from "@ledgerhq/ledger-wallet-framework/account/accountId";
import { mockAccountEntry } from "@domain/entity-account/schema.mock";
import { AccountIdSchema } from "@domain/entity-account";
import { legacyAccountContexts, migrateLegacyEntry } from "./accounts";

const XPUB =
  "xpub6BosfCnifzxcFwrSzQiqu2DBVTshkCXacvNsWGYJVVhhawA7d4R5WSE1S2G4UrqdKFNvJx3bR7MNfYTc4FXnAFzBVNMcJYHx5ENKnG9WNzh";
const ETH = "0x71C7656EC7ab88b098defB751B7401B5f6d8976F";

describe("migrateLegacyEntry", () => {
  it("reads the xpub of a utxo account from its id", () => {
    const id = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: "bitcoin",
      xpubOrAddress: XPUB,
      derivationMode: "native_segwit",
    });
    expect(
      migrateLegacyEntry({
        id,
        currencyId: "bitcoin",
        freshAddress: "bc1qar0srrr7xfkvy5l643lydnw9re59gtzzwf5mdq",
        seedIdentifier: "",
        derivationMode: "native_segwit",
        index: 1,
      }),
    ).toEqual({
      descriptor: {
        purpose: "account",
        version: "2",
        type: "utxo",
        network: "bitcoin",
        key: XPUB,
        path: "m/84h/0h/1h",
      },
    });
  });

  it("keys an address account on its address", () => {
    const id = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: "ethereum",
      xpubOrAddress: ETH,
      derivationMode: "",
    });
    const entry = {
      id,
      currencyId: "ethereum",
      freshAddress: ETH,
      seedIdentifier: ETH,
      derivationMode: "",
      index: 0,
    };
    expect(migrateLegacyEntry(entry)).toEqual({
      descriptor: expect.objectContaining({ key: ETH, path: "m/44h/60h/0h/0/0" }),
    });
  });

  it("keeps the view key an Aleo id carries as the context", () => {
    const address = "aleo1uhf67fhy46jvv5hadf586pkdarax6ppuzq8xtpk7jdk9hhujku8sfa39ml";
    const viewKey = "AViewKey1jyaKC65RhaGN3b6h79hLdwTBk3YAMbRL1MMeCArLDJ6E";
    const id = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: "aleo",
      xpubOrAddress: address,
      derivationMode: "aleo",
      customData: viewKey,
    });
    const entry = {
      id,
      currencyId: "aleo",
      freshAddress: address,
      seedIdentifier: "",
      derivationMode: "aleo",
      index: 2,
    };
    expect(migrateLegacyEntry(entry)).toEqual({
      descriptor: expect.objectContaining({ key: address }),
      context: { viewKey },
    });
  });

  it("throws for an entry that holds no key of its family, as Aptos", () => {
    const address = "0x445fa0013887abd1a0c14acdec6e48090e0ad3fed3e08202aac15ca14f3be26b";
    const id = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: "aptos",
      xpubOrAddress: address,
      derivationMode: "aptos",
    });
    const entry = {
      id,
      currencyId: "aptos",
      freshAddress: address,
      seedIdentifier: "",
      derivationMode: "aptos",
      index: 0,
    };
    expect(() => migrateLegacyEntry(entry)).toThrow("no public key");
  });
});

describe("legacyAccountContexts", () => {
  it("keys the view key of an Aleo account by the AccountUUID of its entry", () => {
    const id = encodeAccountId({
      type: "js",
      version: "2",
      currencyId: "aleo",
      xpubOrAddress: "aleo1uhf67fhy46jvv5hadf586pkdarax6ppuzq8xtpk7jdk9hhujku8sfa39ml",
      derivationMode: "aleo",
      customData: "AViewKey1",
    });
    const eth = { id: `js:2:ethereum:${ETH}:`, currency: { id: "ethereum" } };
    const entry = mockAccountEntry({ legacyId: AccountIdSchema.parse(id) });
    expect(legacyAccountContexts([{ id, currency: { id: "aleo" } }, eth], [entry])).toEqual({
      [entry.accountUUID]: { viewKey: "AViewKey1" },
    });
  });
});
