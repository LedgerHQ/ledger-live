import { AccountUUIDSchema } from "@domain/entity-account";
import { type AccountModuleApi, type AccountOperation } from "@ledgerhq/account-module-framework";
import {
  createAccountLock,
  createCoinFamilyRegistry,
  createMemoryAccountStores,
  isLocalOnlyNetwork,
  toModuleAccountDescriptor,
} from "./index";

const ACCOUNT_UUID = AccountUUIDSchema.parse("00000000-0000-5000-8000-000000000001");
const OTHER_ACCOUNT_UUID = AccountUUIDSchema.parse("00000000-0000-5000-8000-000000000002");

const operation = (
  id: string,
  date: string,
  overrides: Partial<AccountOperation> = {},
): AccountOperation => ({
  id,
  hash: `0x${id}`,
  type: "IN",
  value: 1_000_000_000_000_000_000n,
  fee: 21_000n,
  asset: { type: "native" },
  senders: ["0x2222222222222222222222222222222222222222"],
  recipients: ["0x1111111111111111111111111111111111111111"],
  block: { height: 20_999_999, hash: "0xblock", time: new Date(date) },
  date: new Date(date),
  failed: false,
  ...overrides,
});

const confirmed = operation("op-1", "2026-12-08T10:00:00.000Z");
const olderPending = operation("op-2", "2026-12-08T09:00:00.000Z", {
  type: "OUT",
  value: 500_000n,
  block: null,
  optimistic: true,
});

describe("createCoinFamilyRegistry", () => {
  it("resolves coin families by family name and currency id", () => {
    const fakeModule = {} as AccountModuleApi;
    const registry = createCoinFamilyRegistry([
      { family: "evm", currencies: ["ethereum", "polygon"], accountModule: async () => fakeModule },
    ]);

    expect(registry.hasCurrency("polygon")).toBe(true);
    expect(registry.hasCurrency("solana")).toBe(false);
    expect(registry.getByCurrency("polygon")?.family).toBe("evm");
    expect(registry.getByFamily("evm")?.currencies).toEqual(["ethereum", "polygon"]);
    expect(registry.list()).toHaveLength(1);
  });
});

describe("toModuleAccountDescriptor", () => {
  it("maps the path to the apostrophe form, with the derivation mode and index given", () => {
    expect(
      toModuleAccountDescriptor(
        "bitcoin",
        { key: "xpub", path: "m/86h/0h/2h" },
        { derivationMode: "taproot", index: 2 },
      ),
    ).toEqual({
      currencyId: "bitcoin",
      derivationMode: "taproot",
      index: 2,
      key: "xpub",
      derivationPath: "86'/0'/2'",
    });
  });
});

describe("isLocalOnlyNetwork", () => {
  it("names the shielded networks", () => {
    expect(isLocalOnlyNetwork("zcash")).toBe(true);
    expect(isLocalOnlyNetwork("ethereum")).toBe(false);
  });
});

describe("createMemoryAccountStores", () => {
  it("gives an account the same stores on every call, and each account its own", async () => {
    const storesOf = createMemoryAccountStores();
    await storesOf(ACCOUNT_UUID).state.put({ version: 1, data: { syncedHeight: 21_000_000 } });
    await storesOf(ACCOUNT_UUID).history.upsert([confirmed, olderPending]);

    expect(await storesOf(ACCOUNT_UUID).state.get()).toEqual({
      version: 1,
      data: { syncedHeight: 21_000_000 },
    });
    expect((await storesOf(ACCOUNT_UUID).history.list()).items.map(op => op.id)).toEqual([
      "op-1",
      "op-2",
    ]);
    expect(await storesOf(OTHER_ACCOUNT_UUID).state.get()).toBeUndefined();
    expect(await storesOf(OTHER_ACCOUNT_UUID).history.list()).toEqual({ items: [] });
  });
});

describe("createAccountLock", () => {
  it("runs the tasks of one account in call order, other accounts alongside", async () => {
    const lock = createAccountLock();
    const events: string[] = [];
    const task = (name: string, ms: number) => async () => {
      events.push(`${name}:start`);
      await new Promise(resolve => setTimeout(resolve, ms));
      events.push(`${name}:end`);
    };
    await Promise.all([
      lock.run("a", task("a1", 10)),
      lock.run("a", task("a2", 0)),
      lock.run("b", task("b1", 0)),
    ]);
    expect(events).toEqual(["a1:start", "b1:start", "b1:end", "a1:end", "a2:start", "a2:end"]);
  });

  it("rejects only to its caller when a task fails, and runs the next task", async () => {
    const unhandled = jest.fn();
    process.on("unhandledRejection", unhandled);
    try {
      const lock = createAccountLock();
      await expect(
        lock.run("a", async () => {
          throw new Error("refresh failed");
        }),
      ).rejects.toThrow("refresh failed");
      await expect(lock.run("a", async () => "next")).resolves.toBe("next");
      await new Promise(resolve => setTimeout(resolve, 10));
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
    }
  });
});
