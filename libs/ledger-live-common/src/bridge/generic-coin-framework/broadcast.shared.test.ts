import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { AccountModuleHost } from "@features/platform-account-source-coin-module";
import {
  createAccountLock,
  createMemoryAccountStores,
  encodeCrafted,
} from "@features/platform-coin-modules";
import type {
  AccountModuleApi,
  AccountOperation,
  CraftedAccountTransaction,
} from "@ledgerhq/account-module-framework";
import type { Account } from "@ledgerhq/types-live";
import { accountUUIDOf, setAccountModuleHost } from "./account-module/shared";
import { genericBroadcast } from "./broadcast";

jest.mock("./bridge", () => ({
  getBridgeApi: jest.fn(async () => ({})),
}));

const XPUB =
  "xpub6DM4oxVnZiePFvQMu1RJLQwWUzZQP3UNaLqrGcbJQkAJZYdiRoRivHULWoYN3zBYU4mJRpM3WrGaqo1kS8Q2XFfd9E3QEc9P3MKHwbHz9LB";

const account = {
  type: "Account",
  id: `js:2:bitcoin:${XPUB}:native_segwit`,
  xpub: XPUB,
  currency: getCryptoCurrencyById("bitcoin"),
  derivationMode: "native_segwit",
  index: 0,
  freshAddress: "",
  freshAddressPath: "84'/0'/0'/0/0",
  operations: [],
  pendingOperations: [],
} as unknown as Account;

const crafted: CraftedAccountTransaction = {
  transaction: "unsigned-psbt",
  operation: { id: "pending", hash: "", type: "OUT" } as unknown as AccountOperation,
} as CraftedAccountTransaction;

function hostWith(module: Partial<AccountModuleApi<never>>) {
  const realLock = createAccountLock();
  let held = 0;
  const host: AccountModuleHost = {
    isCurrencySupported: () => true,
    getAccountModule: async () => ({ module }) as never,
    lock: {
      run: (accountUUID, task) =>
        realLock.run(accountUUID, async () => {
          held++;
          try {
            return await task();
          } finally {
            held--;
          }
        }),
    },
    storesOf: createMemoryAccountStores(),
  };
  return { host, isHeld: () => held > 0 };
}

describe("genericBroadcast on the app's account module host", () => {
  afterEach(() => setAccountModuleHost(undefined));

  it("broadcasts under the host's lock, leaving the stores the account data source reads alone", async () => {
    const accountUUID = accountUUIDOf(account);
    if (!accountUUID) throw new Error("the account has no AccountUUID");
    let broadcastHeldTheLock = false;
    const { host, isHeld } = hostWith({
      readBatch: jest.fn(async (_context, data) => {
        await data.state.put({ version: 1, data: { synced: true } });
        return {};
      }) as never,
      broadcast: jest.fn(async (_context, data) => {
        broadcastHeldTheLock = isHeld();
        const operation = {
          id: "sent",
          hash: "0xhash",
          type: "OUT",
        } as unknown as AccountOperation;
        await data.history.upsert([operation]);
        return operation;
      }) as never,
    });
    setAccountModuleHost(host);

    const operation = await genericBroadcast(
      "bitcoin",
      "local",
    )({
      account,
      signedOperation: {
        signature: "signed-psbt",
        operation: { id: "optimistic" },
        rawData: { accountModule: encodeCrafted(crafted) },
      },
    } as never);

    expect(operation.hash).toBe("0xhash");
    expect(broadcastHeldTheLock).toBe(true);
    const { items } = await host.storesOf!(accountUUID).history.list();
    expect(items).toEqual([]);
  });

  it("names the module's optimistic operation on the pending row", async () => {
    const { host } = hostWith({
      readBatch: jest.fn(async (_context, data) => {
        await data.state.put({ version: 1, data: { synced: true } });
        return {};
      }) as never,
      broadcast: jest.fn(async (_context, data) => {
        const optimistic = {
          id: "0xhash-OUT",
          hash: "0xhash",
          type: "OUT",
          senders: [],
          recipients: [],
          block: null,
          date: new Date(0),
          optimistic: true,
        } as unknown as AccountOperation;
        await data.history.upsert([optimistic]);
        return optimistic;
      }) as never,
    });
    setAccountModuleHost(host);

    const operation = await genericBroadcast(
      "bitcoin",
      "local",
    )({
      account,
      signedOperation: {
        signature: "signed-psbt",
        operation: { id: "optimistic", type: "OUT", extra: {} },
        rawData: { accountModule: encodeCrafted(crafted) },
      },
    } as never);

    expect(operation.extra).toEqual({ accountModule: { c: "#-OUT" } });
  });

  it("keeps the spent outputs of the module's operation on the pending row", async () => {
    const { host } = hostWith({
      readBatch: jest.fn(async (_context, data) => {
        await data.state.put({ version: 1, data: { synced: true } });
        return {};
      }) as never,
      broadcast: jest.fn(async (_context, data) => {
        const optimistic = {
          id: "0xhash-OUT",
          hash: "0xhash",
          type: "OUT",
          senders: [],
          recipients: [],
          block: null,
          date: new Date(0),
          optimistic: true,
          details: { inputs: ["prev:0", "prev:1"], replaceable: true },
        } as unknown as AccountOperation;
        await data.history.upsert([optimistic]);
        return optimistic;
      }) as never,
    });
    setAccountModuleHost(host);

    const operation = await genericBroadcast(
      "bitcoin",
      "local",
    )({
      account,
      signedOperation: {
        signature: "signed-psbt",
        operation: { id: "optimistic", type: "OUT", extra: {} },
        rawData: { accountModule: encodeCrafted(crafted) },
      },
    } as never);

    expect(operation.extra).toMatchObject({ inputs: ["prev:0", "prev:1"] });
  });
});
