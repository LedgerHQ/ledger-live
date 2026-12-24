import { AccountUUIDSchema } from "@domain/entity-account";
import type { AccountOperation } from "@ledgerhq/account-module-framework";
import { createMemoryAccountStores } from "./accountStores";

const ACCOUNT = AccountUUIDSchema.parse("00000000-0000-5000-8000-000000000001");
const OTHER_ACCOUNT = AccountUUIDSchema.parse("00000000-0000-5000-8000-000000000002");

const DATE = new Date("2026-12-08T10:00:00.000Z");

const operation: AccountOperation = {
  id: "op-1",
  hash: "0xop-1",
  type: "IN",
  value: 1_000n,
  fee: 21n,
  asset: { type: "native" },
  senders: ["0x2222222222222222222222222222222222222222"],
  recipients: ["0x1111111111111111111111111111111111111111"],
  block: { height: 20_999_999, hash: "0xblock", time: DATE },
  date: DATE,
  failed: false,
};

describe("createMemoryAccountStores", () => {
  it("gives an account the same stores on every call", async () => {
    const storesOf = createMemoryAccountStores();
    const state = { version: 1, data: { syncedHeight: 21_000_000 } };
    await storesOf(ACCOUNT).state.put(state);
    await storesOf(ACCOUNT).history.upsert([operation]);

    expect(await storesOf(ACCOUNT).state.get()).toEqual(state);
    expect((await storesOf(ACCOUNT).history.list()).items).toEqual([operation]);
  });

  it("keeps the stores of two accounts apart", async () => {
    const storesOf = createMemoryAccountStores();
    await storesOf(ACCOUNT).state.put({ version: 1, data: {} });
    await storesOf(ACCOUNT).history.upsert([operation]);

    expect(await storesOf(OTHER_ACCOUNT).state.get()).toBeUndefined();
    expect((await storesOf(OTHER_ACCOUNT).history.list()).items).toEqual([]);
  });
});
