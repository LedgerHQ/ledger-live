import { setCoinObservabilityConfigReader, toCoinObservabilityConfig } from "./config";
import { observeSettlingUpdate, type SettlementObserver } from "./observeSettlingUpdate";
import type {
  SettlementAccount,
  SettlementMainAccount,
  SettlementOperation,
} from "./settledPendingOperations";

type Account = SettlementMainAccount<SettlementAccount>;
type Observer = SettlementObserver<Account, SettlementAccount, SettlementOperation>;

const pending = { hash: "0xpending" };
const withPending: Account = { id: "main", operations: [], pendingOperations: [pending] };
const settle = (account: Account): Account => ({
  ...account,
  pendingOperations: [],
  operations: [{ ...pending, hasFailed: true, blockHeight: 100 }],
});

function storeHolding(account: Account) {
  const store = { account, calls: [] as string[] };
  const apply = (accountId: string, updater: (a: Account) => Account) => {
    store.calls.push(accountId);
    store.account = updater(store.account);
  };
  return { store, apply };
}

function recordingObserver() {
  const observer = {
    onSettled: jest.fn<void, Parameters<Observer["onSettled"]>>(),
    onError: jest.fn<void, [unknown]>(),
  };
  return observer;
}

beforeEach(() => {
  setCoinObservabilityConfigReader(() => toCoinObservabilityConfig({ enabled: true }));
});

afterEach(() => {
  setCoinObservabilityConfigReader(null);
});

describe("observeSettlingUpdate", () => {
  it("reports each settled operation with the updated account, once the store holds it", () => {
    const { store, apply } = storeHolding(withPending);
    const observer = recordingObserver();
    const pendingWhenReported: unknown[] = [];
    observer.onSettled.mockImplementation(() =>
      pendingWhenReported.push(store.account.pendingOperations),
    );

    observeSettlingUpdate(withPending.id, settle, apply, observer);

    expect(pendingWhenReported).toEqual([[]]);
    expect(store.calls).toEqual([withPending.id]);
    expect(observer.onSettled).toHaveBeenCalledTimes(1);
    expect(observer.onSettled).toHaveBeenCalledWith(
      { account: withPending, operation: pending, outcome: "settled_failed" },
      store.account,
    );
  });

  it("applies the update untouched and reports nothing when coin observability is off", () => {
    setCoinObservabilityConfigReader(null);
    const apply = jest.fn();
    const observer = recordingObserver();

    observeSettlingUpdate(withPending.id, settle, apply, observer);

    expect(apply).toHaveBeenCalledWith(withPending.id, settle);
    expect(observer.onSettled).not.toHaveBeenCalled();
  });

  it("reports nothing when the store never runs the update", () => {
    const observer = recordingObserver();

    observeSettlingUpdate(withPending.id, settle, () => {}, observer);

    expect(observer.onSettled).not.toHaveBeenCalled();
  });

  it("reports nothing when the update returns the same account", () => {
    const { apply } = storeHolding(withPending);
    const observer = recordingObserver();

    observeSettlingUpdate(withPending.id, account => account, apply, observer);

    expect(observer.onSettled).not.toHaveBeenCalled();
  });

  it("keeps the update and hands the error over when reporting fails", () => {
    const { store, apply } = storeHolding(withPending);
    const observer = recordingObserver();
    const failure = new Error("cannot build");
    observer.onSettled.mockImplementation(() => {
      throw failure;
    });

    expect(() => observeSettlingUpdate(withPending.id, settle, apply, observer)).not.toThrow();
    expect(store.account.pendingOperations).toEqual([]);
    expect(observer.onError).toHaveBeenCalledWith(failure);
  });

  it("still reports the other settled operations when one fails to report", () => {
    const other = { hash: "0xother" };
    const account: Account = { ...withPending, pendingOperations: [pending, other] };
    const { apply } = storeHolding(account);
    const observer = recordingObserver();
    const failure = new Error("cannot build");
    observer.onSettled.mockImplementationOnce(() => {
      throw failure;
    });

    observeSettlingUpdate(account.id, settle, apply, observer);

    expect(observer.onError).toHaveBeenCalledWith(failure);
    expect(observer.onSettled).toHaveBeenCalledTimes(2);
    expect(observer.onSettled).toHaveBeenLastCalledWith(
      { account, operation: other, outcome: "expired_unconfirmed" },
      expect.anything(),
    );
  });
});
