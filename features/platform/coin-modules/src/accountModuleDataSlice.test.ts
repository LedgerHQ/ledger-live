import { configureStore } from "@reduxjs/toolkit";
import { AccountUUIDSchema, remoteAccountsRemoved } from "@domain/entity-account";
import { readHistory, type AccountOperation } from "@ledgerhq/account-module-framework";
import {
  connectAccountModuleData,
  accountModuleDataSlice,
  createReduxAccountStores,
} from "./accountModuleDataSlice";

const ACCOUNT_UUID = AccountUUIDSchema.parse("00000000-0000-5000-8000-000000000001");
const OTHER_ACCOUNT_UUID = AccountUUIDSchema.parse("00000000-0000-5000-8000-000000000002");

const operation = (id: string, date: string): AccountOperation => ({
  id,
  hash: `0x${id}`,
  type: "IN",
  value: 1_000_000_000_000_000_000n,
  fee: 21_000n,
  asset: { type: "native" },
  senders: ["0x2222222222222222222222222222222222222222"],
  recipients: ["0x1111111111111111111111111111111111111111"],
  block: { height: 21_000_000, hash: "0xblock", time: new Date(date) },
  date: new Date(date),
  failed: false,
});

function setup() {
  const store = configureStore({
    reducer: { accountModuleData: accountModuleDataSlice.reducer },
  });
  const storesOf = createReduxAccountStores({
    getState: () => store.getState().accountModuleData,
    dispatch: store.dispatch,
  });
  return { store, storesOf };
}

describe("account stores kept in Redux", () => {
  it("keeps the state and history as JSON in the slice", async () => {
    const { store, storesOf } = setup();
    const { state, history } = storesOf(ACCOUNT_UUID);

    await state.put({ version: 3, data: { cursor: "42" } });
    await history.upsert([operation("a", "2026-12-01T00:00:00.000Z")]);

    expect(JSON.parse(JSON.stringify(store.getState()))).toEqual(store.getState());
    expect(await state.get()).toEqual({ version: 3, data: { cursor: "42" } });
  });

  it("gives the operations back as they were stored, newest first, page by page", async () => {
    const { storesOf } = setup();
    const { history } = storesOf(ACCOUNT_UUID);
    const older = operation("older", "2026-11-01T00:00:00.000Z");
    const newer = operation("newer", "2026-12-01T00:00:00.000Z");

    await history.upsert([older, newer]);

    expect(await history.list({ limit: 1 })).toEqual({ items: [newer], next: "1" });
    expect(await readHistory(history)).toEqual([newer, older]);
  });

  it("replaces an operation upserted again and drops a removed one", async () => {
    const { storesOf } = setup();
    const { history } = storesOf(ACCOUNT_UUID);
    const pending = { ...operation("tx", "2026-12-01T00:00:00.000Z"), block: null };

    await history.upsert([pending, operation("gone", "2026-11-01T00:00:00.000Z")]);
    await history.upsert([operation("tx", "2026-12-01T00:00:00.000Z")]);
    await history.remove(["gone"]);

    const items = await readHistory(history);
    expect(items.map(op => [op.id, op.block?.height])).toEqual([["tx", 21_000_000]]);
  });

  it("keeps each account's data apart", async () => {
    const { storesOf } = setup();

    await storesOf(ACCOUNT_UUID).state.put({ version: 1, data: "mine" });

    expect(await storesOf(OTHER_ACCOUNT_UUID).state.get()).toBeUndefined();
  });

  it("forgets the data of a remote account the wallet removes", async () => {
    const { store, storesOf } = setup();
    await storesOf(ACCOUNT_UUID).state.put({ version: 1, data: "mine" });

    store.dispatch(remoteAccountsRemoved([ACCOUNT_UUID]));

    expect(store.getState().accountModuleData).toEqual({});
  });

  it("forgets the data of an account once it leaves the wallet, never of one not listed yet", async () => {
    const { store, storesOf } = setup();
    let accountUUIDs = [ACCOUNT_UUID];
    connectAccountModuleData(store, () => accountUUIDs);
    await storesOf(ACCOUNT_UUID).state.put({ version: 1, data: "mine" });
    await storesOf(OTHER_ACCOUNT_UUID).state.put({ version: 1, data: "restored" });

    accountUUIDs = [];
    await storesOf(OTHER_ACCOUNT_UUID).history.remove([]);

    expect(Object.keys(store.getState().accountModuleData)).toEqual([OTHER_ACCOUNT_UUID]);
  });
});
