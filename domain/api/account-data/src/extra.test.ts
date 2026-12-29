import { AccountDataRouterMissingError } from "./errors";
import { addAccountDataSource, getAccountDataRuntime, subscribeToAccountData } from "./extra";
import { fetchAccountData } from "./fetchAccountData";
import { accountUUID, descriptor, makeStore, sourceIdOf } from "./testing";

const late = {
  id: sourceIdOf("late"),
  supports: () => true,
  read: { counter: async () => 7 },
};

describe("addAccountDataSource", () => {
  it("adds a source to the store's router, until removed", async () => {
    const store = makeStore([]);
    const remove = store.dispatch(addAccountDataSource(late));
    await store.dispatch(fetchAccountData("counter", descriptor));
    expect(store.getState().counter[accountUUID]).toBe(7);

    remove();
    await store.dispatch(fetchAccountData("counter", descriptor, { maxAge: 0 }));
    expect(store.getState().accountData.counter?.[accountUUID]?.[""]?.error?.name).toBe(
      "NoAccountDataSourceError",
    );
  });

  it("throws when the app did not inject the router", () => {
    expect(() => getAccountDataRuntime({})).toThrow(AccountDataRouterMissingError);
    expect(() => addAccountDataSource(late)(undefined, undefined, {})).toThrow(
      AccountDataRouterMissingError,
    );
  });
});

describe("subscribeToAccountData", () => {
  it("listens for changes from eligible sources, including a fallback, until unsubscribed", () => {
    const unsubscribe = jest.fn();
    const subscribe = jest.fn(() => unsubscribe);
    const unrelated = jest.fn(() => jest.fn());
    const store = makeStore([
      late,
      { ...late, id: sourceIdOf("fallback"), subscribe: { counter: subscribe } },
      {
        ...late,
        id: sourceIdOf("ineligible"),
        supports: () => false,
        subscribe: { counter: unrelated },
      },
      { ...late, id: sourceIdOf("mock"), purposes: ["mock"], subscribe: { counter: unrelated } },
    ]);
    const onChange = jest.fn();
    const stop = store.dispatch(subscribeToAccountData("counter", descriptor, onChange));
    expect(subscribe).toHaveBeenCalledWith({ descriptor, accountUUID }, onChange);
    expect(unrelated).not.toHaveBeenCalled();
    stop();
    expect(unsubscribe).toHaveBeenCalledTimes(1);
  });
});
