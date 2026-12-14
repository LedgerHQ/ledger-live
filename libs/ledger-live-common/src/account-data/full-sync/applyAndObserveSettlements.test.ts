import type { Account, Operation } from "@ledgerhq/types-live";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import {
  setCoinObservabilityConfigReader,
  toCoinObservabilityConfig,
} from "@features/platform-coin-observability";
import {
  resetTransactionObservers,
  setTransactionObserver,
  type LogEvent,
} from "@ledgerhq/transaction-observability";
import { genAccount } from "../../mock/account";
import { applyAndObserveSettlements } from "./applyAndObserveSettlements";

const pending = { ...genAccount("settlement").operations[0], hash: "0xpending" } as Operation;
const withPending: Account = {
  ...genAccount("settlement", { currency: getCryptoCurrencyById("ethereum") }),
  pendingOperations: [pending],
};
const settle = (account: Account): Account => ({
  ...account,
  pendingOperations: [],
  operations: [{ ...pending, hasFailed: true }, ...account.operations],
});

const events: LogEvent[] = [];

function storeHolding(account: Account) {
  const store = { account, calls: [] as string[] };
  const apply = (accountId: string, updater: (a: Account) => Account) => {
    store.calls.push(accountId);
    store.account = updater(store.account);
  };
  return { store, apply };
}

beforeEach(() => {
  events.length = 0;
  setTransactionObserver(event => events.push(event));
  setCoinObservabilityConfigReader(() => toCoinObservabilityConfig({ enabled: true }));
});

afterEach(() => {
  resetTransactionObservers();
  setCoinObservabilityConfigReader(null);
});

describe("applyAndObserveSettlements", () => {
  it("emits the settlement event built from the settled operation", () => {
    const { store, apply } = storeHolding(withPending);
    const pendingWhenEmitted: unknown[] = [];
    setTransactionObserver(() => pendingWhenEmitted.push(store.account.pendingOperations));

    applyAndObserveSettlements(withPending.id, settle, apply);

    expect(pendingWhenEmitted).toEqual([[]]);
    expect(store.calls).toEqual([withPending.id]);
    expect(events).toEqual([
      expect.objectContaining({
        status: "settled_failed",
        stage: "settlement",
        currencyId: "ethereum",
      }),
    ]);
  });

  it("keeps the update when the event cannot be built", () => {
    const undated = { ...withPending, pendingOperations: [{ ...pending, date: undefined }] };
    const { store, apply } = storeHolding(undated as unknown as Account);

    expect(() => applyAndObserveSettlements(withPending.id, settle, apply)).not.toThrow();
    expect(store.account.pendingOperations).toEqual([]);
    expect(events).toEqual([]);
  });
});
