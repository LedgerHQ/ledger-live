import type { Transport } from "@devtools/transport";
import { replaceStoreAction, type CopyStoreMessages } from "@devtools/protocols/copyStore";
import { buildCopyStoreProtocol } from "./copyStore";

function makeStore(initialState: unknown = {}) {
  const state = initialState;
  return {
    dispatch: jest.fn(),
    getState: jest.fn(() => state),
  };
}

function makeListener() {
  return {
    startListening: jest.fn(() => jest.fn()),
  };
}

function makeTransport() {
  return { send: jest.fn() } as unknown as Transport<CopyStoreMessages>;
}

const env = {} as never;

describe("buildCopyStoreProtocol — setStoreState wiring", () => {
  it("should dispatch replaceStoreAction when a snapshot is received as tool", () => {
    const store = makeStore();
    const protocol = buildCopyStoreProtocol(store, makeListener(), "tool");
    const transport = makeTransport();

    protocol.onOpen?.(transport);
    protocol.onReceive("snapshot", { count: 5 }, env);

    expect(store.dispatch).toHaveBeenCalledWith(replaceStoreAction({ count: 5 }));
  });
});

describe("buildCopyStoreProtocol — getSnapshot wiring", () => {
  it("should read from store.getState() when sending the snapshot on open", () => {
    const store = makeStore({ value: 42 });
    const protocol = buildCopyStoreProtocol(store, makeListener(), "host");
    const transport = makeTransport();

    protocol.onOpen?.(transport);

    expect(store.getState).toHaveBeenCalled();
    expect(transport.send).toHaveBeenCalledWith("snapshot", { value: 42 });
  });
});

describe("buildCopyStoreProtocol — dispatch wiring", () => {
  it("should call store.dispatch when a remote action is received", () => {
    const store = makeStore();
    const protocol = buildCopyStoreProtocol(store, makeListener(), "host");
    const transport = makeTransport();

    protocol.onOpen?.(transport);
    store.dispatch.mockClear();

    protocol.onReceive("action", { type: "remote/inc" }, env);

    expect(store.dispatch).toHaveBeenCalledWith({ type: "remote/inc" });
  });
});

function ignoreAction(_action: unknown) {}

function makeCapturingListener() {
  let effect: (action: unknown) => void = ignoreAction;
  const listener = {
    startListening: jest.fn((options: { effect: (action: unknown) => void }) => {
      effect = options.effect;
      return jest.fn();
    }),
  };
  return { listener, relay: (action: unknown) => effect(action) };
}

describe("buildCopyStoreProtocol — private slices", () => {
  const privateSlices = ["identity"];
  const state = { count: 1, identity: { records: { production: "secret" } } };

  it("should leave a private slice out of the snapshot a host sends", () => {
    const protocol = buildCopyStoreProtocol(makeStore(state), makeListener(), "host", {
      privateSlices,
    });
    const transport = makeTransport();

    protocol.onOpen?.(transport);

    expect(transport.send).toHaveBeenCalledTimes(1);
    expect(transport.send).toHaveBeenCalledWith("snapshot", { count: 1 });
  });

  it("should leave a private slice out of the snapshot it answers a request with", () => {
    const protocol = buildCopyStoreProtocol(makeStore(state), makeListener(), "host", {
      privateSlices,
    });
    const transport = makeTransport();
    protocol.onOpen?.(transport);
    (transport.send as jest.Mock).mockClear();

    protocol.onReceive("requestSnapshot", null, env);

    expect(transport.send).toHaveBeenCalledTimes(1);
    expect(transport.send).toHaveBeenCalledWith("snapshot", { count: 1 });
  });

  it("should keep the local private slice when a snapshot replaces the state", () => {
    const store = makeStore(state);
    const protocol = buildCopyStoreProtocol(store, makeListener(), "tool", { privateSlices });
    protocol.onOpen?.(makeTransport());

    protocol.onReceive("snapshot", { count: 5 }, env);

    expect(store.dispatch).toHaveBeenCalledTimes(1);
    expect(store.dispatch).toHaveBeenCalledWith(
      replaceStoreAction({ count: 5, identity: state.identity }),
    );
  });

  it("should ignore a private slice that a received snapshot carries", () => {
    const store = makeStore(state);
    const protocol = buildCopyStoreProtocol(store, makeListener(), "tool", { privateSlices });
    protocol.onOpen?.(makeTransport());

    protocol.onReceive("snapshot", { count: 5, identity: { records: "forged" } }, env);

    expect(store.dispatch).toHaveBeenCalledTimes(1);
    expect(store.dispatch).toHaveBeenCalledWith(
      replaceStoreAction({ count: 5, identity: state.identity }),
    );
  });

  it.each([[], "x", 5, null])(
    "should ignore a snapshot %p that is not a state object, as it would reset the private slice",
    snapshot => {
      const store = makeStore(state);
      const protocol = buildCopyStoreProtocol(store, makeListener(), "tool", { privateSlices });
      protocol.onOpen?.(makeTransport());

      protocol.onReceive("snapshot", snapshot, env);

      expect(store.dispatch).not.toHaveBeenCalled();
    },
  );

  it("should not relay an action of a private slice", () => {
    const { listener, relay } = makeCapturingListener();
    const transport = makeTransport();
    buildCopyStoreProtocol(makeStore(state), listener, "host", { privateSlices }).onOpen?.(
      transport,
    );
    (transport.send as jest.Mock).mockClear();

    relay({ type: "identity/setRecord", payload: { privatekey: "secret" } });

    expect(transport.send).not.toHaveBeenCalled();
  });

  it("should relay an action of another slice, even one that starts with the same name", () => {
    const { listener, relay } = makeCapturingListener();
    const transport = makeTransport();
    buildCopyStoreProtocol(makeStore(state), listener, "host", { privateSlices }).onOpen?.(
      transport,
    );

    (transport.send as jest.Mock).mockClear();

    relay({ type: "identityOther/set" });

    expect(transport.send).toHaveBeenCalledTimes(1);
    expect(transport.send).toHaveBeenCalledWith("action", { type: "identityOther/set" });
  });

  it("should not dispatch a received action of a private slice", () => {
    const store = makeStore(state);
    const protocol = buildCopyStoreProtocol(store, makeListener(), "host", { privateSlices });
    protocol.onOpen?.(makeTransport());
    store.dispatch.mockClear();

    protocol.onReceive("action", { type: "identity/clearRecord", payload: "production" }, env);

    expect(store.dispatch).not.toHaveBeenCalled();
  });

  it("should dispatch a received action of another slice", () => {
    const store = makeStore(state);
    const protocol = buildCopyStoreProtocol(store, makeListener(), "host", { privateSlices });
    protocol.onOpen?.(makeTransport());
    store.dispatch.mockClear();

    protocol.onReceive("action", { type: "count/inc" }, env);

    expect(store.dispatch).toHaveBeenCalledTimes(1);
    expect(store.dispatch).toHaveBeenCalledWith({ type: "count/inc" });
  });

  it("should not dispatch a received replace action, which would overwrite the private slice", () => {
    const store = makeStore(state);
    const protocol = buildCopyStoreProtocol(store, makeListener(), "host", { privateSlices });
    protocol.onOpen?.(makeTransport());
    store.dispatch.mockClear();

    protocol.onReceive("action", replaceStoreAction({ identity: { records: "forged" } }), env);

    expect(store.dispatch).not.toHaveBeenCalled();
  });

  it("should dispatch a received replace action when no slice is private", () => {
    const store = makeStore(state);
    const protocol = buildCopyStoreProtocol(store, makeListener(), "host");
    protocol.onOpen?.(makeTransport());
    store.dispatch.mockClear();

    protocol.onReceive("action", replaceStoreAction({ count: 2 }), env);

    expect(store.dispatch).toHaveBeenCalledTimes(1);
    expect(store.dispatch).toHaveBeenCalledWith(replaceStoreAction({ count: 2 }));
  });
});

describe("buildCopyStoreProtocol — role wiring", () => {
  it("should send snapshot on open when role is host", () => {
    const store = makeStore({ x: 1 });
    const protocol = buildCopyStoreProtocol(store, makeListener(), "host");
    const transport = makeTransport();

    protocol.onOpen?.(transport);

    expect(transport.send).toHaveBeenCalledWith("snapshot", { x: 1 });
  });

  it("should request snapshot on open when role is tool", () => {
    const store = makeStore();
    const protocol = buildCopyStoreProtocol(store, makeListener(), "tool");
    const transport = makeTransport();

    protocol.onOpen?.(transport);

    expect(transport.send).toHaveBeenCalledWith("requestSnapshot", null);
  });
});
