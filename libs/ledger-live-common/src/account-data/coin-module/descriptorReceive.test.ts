import { CryptoOrTokenCurrencyIdSchema } from "@domain/entity-currency";
import { AccountDataSourceIdSchema } from "@domain/entity-account-data";
import {
  accountDataExtra,
  createAccountDataRouter,
  subscribeToAccountData,
} from "@domain/api-account-data";
import {
  mockAddressAccountDescriptor,
  mockUtxoAccountDescriptor,
} from "@domain/entity-account-descriptor/schema.mock";
import { createCoinModuleSource } from "@features/platform-account-source-coin-module";
import type { Account } from "@ledgerhq/types-live";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { registerAllCoins } from "../../coin-modules/load-all-coins";
import { createFullSyncSource } from "../full-sync/createFullSyncSource";
import { FullSyncAccountNotFoundError } from "../full-sync/errors";
import { createCoinModuleHost } from "./createCoinModuleHost";

registerAllCoins();
const link = CryptoOrTokenCurrencyIdSchema.parse("optimism/erc20/chainlink");
const source = createCoinModuleSource(
  createCoinModuleHost({
    tokenParentId: async assetId => (assetId === link ? "optimism" : undefined),
  }),
);
const findLegacyAccount = jest.fn(() => undefined);
const fullSync = createFullSyncSource({
  findAccount: findLegacyAccount,
  prepareCurrency: jest.fn(),
  updateAccountWithUpdater: jest.fn(),
});
const router = createAccountDataRouter([source, fullSync]);

describe("descriptor receive with the registered coin loaders", () => {
  beforeEach(() => {
    findLegacyAccount.mockClear();
  });

  it.each([
    ["optimism", "0x0000000000000000000000000000000000000001", "m/44h/60h/2h/0/0", undefined],
    ["solana", "11111111111111111111111111111111", "m/44h/501h/1h/0h", { type: "text" }],
    ["ripple", "rPEPPER7kfTD9w2To4CQk6UCfuHM9c6GDY", "m/44h/144h/2h/0/0", { type: "tag" }],
  ] as const)(
    "reads the address, device path and memo for %s without FullSync",
    async (network, key, path, memo) => {
      const descriptor = mockAddressAccountDescriptor({ network, key, path });
      await expect(router.read("receive", descriptor)).resolves.toEqual({
        sourceId: source.id,
        data: {
          address: key,
          verification: { type: "address", address: key, path },
          ...(memo && { memo }),
        },
      });
      expect(findLegacyAccount).not.toHaveBeenCalled();
    },
  );

  it("reads the Tezos address locally and the delegation notice from the latest stored operations", async () => {
    const descriptor = mockAddressAccountDescriptor({ network: "tezos" });
    const account = genAccount("delegation", {
      currency: getCryptoCurrencyById("tezos"),
      operationsSize: 1,
    });
    const delegate = {
      ...account.operations[0],
      type: "DELEGATE" as const,
      hasFailed: false,
      date: new Date("2026-01-01"),
    };
    const incoming = {
      ...delegate,
      type: "IN" as const,
      hash: "incoming",
      date: new Date("2026-01-02"),
    };
    let stored: Account | undefined = { ...account, operations: [], pendingOperations: [delegate] };
    const prepareCurrency = jest.fn();
    const findAccount = jest.fn(() => stored);
    let storeChanged!: () => void;
    const unsubscribe = jest.fn();
    const extra = accountDataExtra([
      source,
      createFullSyncSource({
        findAccount,
        prepareCurrency,
        updateAccountWithUpdater: jest.fn(),
        subscribe: listener => {
          storeChanged = listener;
          return unsubscribe;
        },
      }),
    ]);
    const routed = extra.accountData.router;

    await expect(routed.read("receive", descriptor)).resolves.toMatchObject({
      sourceId: source.id,
    });
    expect(findAccount).not.toHaveBeenCalled();
    const onChange = jest.fn();
    const stop = subscribeToAccountData("receiveNotices", descriptor, onChange)(
      undefined,
      undefined,
      extra,
    );
    await expect(routed.read("receiveNotices", descriptor)).resolves.toMatchObject({
      data: { delegatedFunds: true },
    });

    stored = { ...stored, lastSyncDate: new Date() };
    storeChanged();
    expect(onChange).not.toHaveBeenCalled();
    stored = { ...stored, pendingOperations: [delegate, incoming] };
    storeChanged();
    expect(onChange).toHaveBeenCalledTimes(1);
    await expect(routed.read("receiveNotices", descriptor)).resolves.toEqual({
      sourceId: fullSync.id,
      data: {},
    });
    stored = { ...stored, operations: [incoming, delegate], pendingOperations: [] };
    storeChanged();
    expect(onChange).toHaveBeenCalledTimes(2);
    await expect(routed.read("receiveNotices", descriptor)).resolves.toMatchObject({ data: {} });
    stored = undefined;
    storeChanged();
    expect(onChange).toHaveBeenCalledTimes(3);
    await expect(routed.read("receiveNotices", descriptor)).resolves.toMatchObject({ data: {} });
    stop();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
    expect(prepareCurrency).not.toHaveBeenCalled();
    await expect(router.read("receiveNotices", descriptor)).resolves.toEqual({
      sourceId: fullSync.id,
      data: {},
    });
  });

  it("should route a Bitcoin receive request to FullSync for its fresh address", async () => {
    await expect(router.read("receive", mockUtxoAccountDescriptor())).rejects.toBeInstanceOf(
      FullSyncAccountNotFoundError,
    );
    expect(findLegacyAccount).toHaveBeenCalledTimes(1);
  });

  it("rejects a malformed EVM address", async () => {
    await expect(
      router.read("receive", mockAddressAccountDescriptor({ network: "optimism", key: "0xabc" })),
    ).rejects.toHaveProperty("name", "ReceiveAddressUnknownError");
  });

  it("resolves both receive gates for LINK on OP without reading the legacy account", async () => {
    const descriptor = mockAddressAccountDescriptor({ network: "optimism" });
    await expect(router.read("accountGate", descriptor)).resolves.toEqual({
      sourceId: source.id,
      data: { gate: null },
    });
    await expect(
      router.read("assetGate", descriptor, { query: { assetId: link } }),
    ).resolves.toEqual({
      sourceId: source.id,
      data: { assetId: link, gate: null },
    });
    await expect(
      router.read("assetGate", mockAddressAccountDescriptor({ network: "ethereum" }), {
        query: { assetId: link },
      }),
    ).rejects.toHaveProperty("name", "AssetNotOnNetworkError");
    expect(findLegacyAccount).not.toHaveBeenCalled();
  });

  it.each(["algorand", "stellar", "hedera", "ripple"])(
    "serves the native asset locally and delegates token activation for %s",
    async network => {
      const descriptor = mockAddressAccountDescriptor({ network });
      const native = CryptoOrTokenCurrencyIdSchema.parse(network);
      const token = CryptoOrTokenCurrencyIdSchema.parse(`${network}/token`);
      const readGate = jest.fn(async () => ({
        assetId: token,
        gate: { type: "activation" as const },
      }));
      const routed = createAccountDataRouter([
        source,
        {
          id: AccountDataSourceIdSchema.parse("activation"),
          supports: () => true,
          read: { assetGate: readGate },
        },
      ]);
      await expect(
        routed.read("assetGate", descriptor, { query: { assetId: native } }),
      ).resolves.toMatchObject({ sourceId: source.id, data: { gate: null } });
      await expect(
        routed.read("assetGate", descriptor, { query: { assetId: token } }),
      ).resolves.toMatchObject({
        sourceId: "activation",
        data: { gate: { type: "activation" } },
      });
      expect(readGate).toHaveBeenCalledTimes(1);
    },
  );
});
