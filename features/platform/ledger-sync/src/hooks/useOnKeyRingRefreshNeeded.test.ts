/**
 * @jest-environment jsdom
 */
import { act } from "@testing-library/react";
import { listen } from "@ledgerhq/logs";
import {
  selectHasKeyRingMemberKey,
  selectIsKeyRingMember,
  selectKeyRingTreeId,
} from "@domain/entity-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import {
  KeyRingError,
  KeyRingMemberRemovedError,
  KeyRingNotAllowedError,
  commitKeyRingMemberKey,
  commitKeyRingTree,
  resetKeyRingState,
  selectKeyRingSession,
  type KeyRingClient,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import type { KeyRingRefreshOptions } from "../types";
import { listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { deferred, mockEnvironmentKeyRingClient, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { useOnKeyRingRefreshNeeded } from "./useOnKeyRingRefreshNeeded";

const DESKTOP: KeyRingRefreshOptions = {
  resetOnCategories: ["member-removed"],
  readTreeIdAt: "call",
};
const MOBILE: KeyRingRefreshOptions = {
  resetOnCategories: ["member-removed", "not-allowed"],
  readTreeIdAt: "render",
};
const RESET = "trustchain/keyRingReset";

function renderRefresh(
  client: KeyRingClient,
  options: KeyRingRefreshOptions,
  trustchain = mockKeyRingState(),
) {
  const sequence: string[] = [];
  listenToAnalytics(sequence);
  const rendered = renderLedgerSyncHook(() => useOnKeyRingRefreshNeeded(client, options), {
    trustchain,
    sequence,
  });
  sequence.length = 0;
  return { ...rendered, sequence };
}

function refreshLogs() {
  const messages: string[] = [];
  const unsubscribe = listen(entry => {
    if (entry.type === "walletsync" && entry.message) messages.push(entry.message);
  });
  return { messages, unsubscribe };
}

afterEach(stopAnalytics);

describe("useOnKeyRingRefreshNeeded", () => {
  it("should restore the key tree and store it", async () => {
    const restore = jest.fn().mockResolvedValue(newTreeUpdate("restored-root"));
    const { result, store } = renderRefresh(fakeKeyRingClient({ restore }), DESKTOP);
    const session = selectKeyRingSession(store.getState());

    await act(() => result.current(session));

    expect(restore).toHaveBeenCalledWith(session);
    expect(selectKeyRingTreeId(store.getState())).toBe("restored-root");
  });

  it("should drop a key tree that arrives after the key ring was reset", async () => {
    const tree = deferred<ReturnType<typeof newTreeUpdate>>();
    const restore = jest.fn(() => tree.promise);
    const { result, store } = renderRefresh(fakeKeyRingClient({ restore }), DESKTOP);
    const session = selectKeyRingSession(store.getState());

    let pending!: Promise<void>;
    act(() => {
      pending = result.current(session);
    });
    act(() => {
      store.dispatch(resetKeyRingState());
    });
    await act(async () => {
      tree.resolve(newTreeUpdate("restored-root"));
      await pending;
    });

    expect(selectKeyRingTreeId(store.getState())).not.toBe("restored-root");
  });

  it("should not reset or track when the key ring changed since the failed restore began", async () => {
    const failure = deferred<never>();
    const restore = jest.fn(() => failure.promise);
    const { result, store, sequence } = renderRefresh(fakeKeyRingClient({ restore }), DESKTOP);
    const session = selectKeyRingSession(store.getState());

    let pending!: Promise<void>;
    act(() => {
      pending = result.current(session);
    });
    const newMemberKey = await mockEnvironmentKeyRingClient().createMemberKey();
    act(() => {
      store.dispatch(resetKeyRingState());
      store.dispatch(commitKeyRingMemberKey(newMemberKey));
    });
    sequence.length = 0;
    await act(async () => {
      failure.reject(new KeyRingMemberRemovedError());
      await pending;
    });

    expect(sequence).toEqual([]);
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
    expect(selectHasKeyRingMemberKey(store.getState())).toBe(true);
  });

  describe("after the client was replaced by a backend switch", () => {
    function renderSwitchingRefresh(options: KeyRingRefreshOptions) {
      const held = deferred<ReturnType<typeof newTreeUpdate>>();
      const sequence: string[] = [];
      listenToAnalytics(sequence);
      const rendered = renderLedgerSyncHook(
        (client: KeyRingClient) => useOnKeyRingRefreshNeeded(client, options),
        { sequence, initialProps: fakeKeyRingClient({ restore: () => held.promise }) },
      );
      const state = rendered.store.getState().trustchain;
      let pending!: Promise<void>;
      act(() => {
        pending = rendered.result.current(selectKeyRingSession(rendered.store.getState()));
      });
      rendered.rerender(fakeKeyRingClient());
      sequence.length = 0;
      return { ...rendered, held, state, sequence, pending };
    }

    it.each([
      ["desktop", DESKTOP],
      ["mobile", MOBILE],
    ])(
      "should drop a late restored key tree from the old backend with the %s options",
      async (_app, options) => {
        const { store, held, state, pending } = renderSwitchingRefresh(options);

        await act(async () => {
          held.resolve(newTreeUpdate("old-backend-root"));
          await pending;
        });

        expect(store.getState().trustchain).toEqual(state);
      },
    );

    it.each([
      ["member-removed", "desktop", DESKTOP, new KeyRingMemberRemovedError()],
      ["member-removed", "mobile", MOBILE, new KeyRingMemberRemovedError()],
      ["not-allowed", "mobile", MOBILE, new KeyRingNotAllowedError()],
    ])(
      "should keep the state on a late %s failure from the old backend with the %s options",
      async (_category, _app, options, error) => {
        const { store, held, state, sequence, pending } = renderSwitchingRefresh(options);

        await act(async () => {
          held.reject(error);
          await pending;
        });

        expect(store.getState().trustchain).toEqual(state);
        expect(sequence).toEqual([]);
      },
    );
  });

  it("should do nothing without a member key", async () => {
    const restore = jest.fn();
    const { result, store } = renderRefresh(
      fakeKeyRingClient({ restore }),
      DESKTOP,
      mockKeyRingState({ memberCredentials: null }),
    );

    await act(() => result.current(selectKeyRingSession(store.getState())));

    expect(restore).not.toHaveBeenCalled();
  });

  it.each([
    ["desktop", DESKTOP],
    ["mobile", MOBILE],
  ])(
    "should reset and track on a member-removed restore with the %s options",
    async (_app, options) => {
      const restore = jest.fn().mockRejectedValue(new KeyRingMemberRemovedError());
      const { result, store, sequence } = renderRefresh(fakeKeyRingClient({ restore }), options);

      await act(() => result.current(selectKeyRingSession(store.getState())));

      expect(sequence).toEqual([RESET, "track"]);
      expect(selectIsKeyRingMember(store.getState())).toBe(false);
    },
  );

  it.each([
    ["desktop", DESKTOP, []],
    ["mobile", MOBILE, [RESET, "track"]],
  ])("should handle a not-allowed restore with the %s options", async (_app, options, expected) => {
    const restore = jest.fn().mockRejectedValue(new KeyRingNotAllowedError());
    const { result, store, sequence } = renderRefresh(fakeKeyRingClient({ restore }), options);

    await act(() => result.current(selectKeyRingSession(store.getState())));

    expect(sequence).toEqual(expected);
  });

  it("should ignore any other restore failure", async () => {
    const restore = jest.fn().mockRejectedValue(new KeyRingError("network"));
    const { result, store, sequence } = renderRefresh(fakeKeyRingClient({ restore }), MOBILE);

    await act(() => result.current(selectKeyRingSession(store.getState())));

    expect(sequence).toEqual([]);
  });

  it("should keep its identity when the key tree id changes, and log the id when it runs, when it reads the tree id at call", async () => {
    const restore = jest.fn().mockRejectedValue(new KeyRingError("network"));
    const { result, store, rerender } = renderRefresh(fakeKeyRingClient({ restore }), DESKTOP);
    const handler = result.current;
    const logs = refreshLogs();

    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });
    rerender();
    await act(() => handler(selectKeyRingSession(store.getState())));
    logs.unsubscribe();

    expect(result.current).toBe(handler);
    expect(logs.messages).toEqual(["onTrustchainRefreshNeeded rotated-root"]);
  });

  it("should change identity with the key tree id, and log the id of its render, when it reads the tree id at render", async () => {
    const restore = jest.fn().mockRejectedValue(new KeyRingError("network"));
    const { result, store } = renderRefresh(fakeKeyRingClient({ restore }), MOBILE);
    const firstHandler = result.current;
    const logs = refreshLogs();

    act(() => {
      store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root")));
    });
    await act(() => firstHandler(selectKeyRingSession(store.getState())));
    logs.unsubscribe();

    expect(result.current).not.toBe(firstHandler);
    expect(logs.messages).toEqual(["onTrustchainRefreshNeeded mock-root-id"]);
  });

  it("should keep its identity across renders that pass the same categories in a new array", () => {
    const client = fakeKeyRingClient();
    const { result, rerender } = renderLedgerSyncHook(
      (categories: KeyRingRefreshOptions["resetOnCategories"]) =>
        useOnKeyRingRefreshNeeded(client, { resetOnCategories: categories, readTreeIdAt: "call" }),
      { initialProps: ["member-removed"] },
    );
    const handler = result.current;

    rerender(["member-removed"]);

    expect(result.current).toBe(handler);
  });
});
