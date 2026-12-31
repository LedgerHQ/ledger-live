/**
 * @jest-environment jsdom
 */
import keyRingReducer, { selectIsKeyRingMember, type KeyRingState } from "@domain/entity-key-ring";
import {
  KeyRingMemberRemovedError,
  KeyRingNotAllowedError,
  KeyRingOutdatedError,
  KeyRingTreeNotFoundError,
} from "@features/platform-key-ring";
import { mockKeyRingState } from "@domain/entity-key-ring/slice.mock";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { LedgerSyncMembersUnresolvedError } from "../errors";
import { isLedgerSyncTreeGone } from "../logic/errors";
import { listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { fakeStream, member } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { ledgerSyncApi, membersArgOf } from "./api";
import { handleRecoveryError, resetLedgerSync, type RecoveryContext } from "./errorRecovery";

const RESET = "trustchain/keyRingReset";
const NO_KEY_TREE = mockKeyRingState({ trustchain: null });
const WITH_KEY_TREE = mockKeyRingState();

function named(): Error {
  return Object.assign(new Error("TrustchainNotFound"), { name: "TrustchainNotFound" });
}

function api4xx(): Error {
  return Object.assign(new Error("No such trustchain 02ab"), { name: "LedgerAPI4xx" });
}

afterEach(stopAnalytics);

function setup(overrides: Partial<RecoveryContext> = {}, trustchain?: KeyRingState) {
  const sequence: string[] = [];
  listenToAnalytics(sequence);
  const { store } = renderLedgerSyncHook(() => null, { sequence, trustchain });
  sequence.length = 0;
  const client = fakeKeyRingClient({
    invalidateAuth: jest.fn(() => {
      sequence.push("invalidateAuth");
    }),
  });
  const context: RecoveryContext = {
    store,
    dispatch: store.dispatch,
    client,
    restoreKeyRing: jest.fn().mockResolvedValue({ type: "restored" }),
    onReset: jest.fn(() => {
      sequence.push("onReset");
    }),
    namedTreeNotFound: "reset",
    unresolvedMembers: "ignore",
    ...overrides,
  };
  return { store, context, sequence };
}

describe("resetLedgerSync", () => {
  it("should reset, track, run onReset then drop the token", () => {
    const { context, sequence, store } = setup();

    resetLedgerSync(context);

    expect(sequence).toEqual([RESET, "track", "onReset", "invalidateAuth"]);
    expect(selectIsKeyRingMember(store.getState())).toBe(false);
  });

  it("should forget the members cache", async () => {
    const { context, store } = setup();
    const arg = membersArgOf(
      fakeKeyRingClient({ getStream: () => fakeStream(), listMembers: async () => [member("a")] }),
      fakeStream().ref,
    );
    await store.dispatch(
      ledgerSyncApi.endpoints.listLedgerSyncMembers.initiate(arg, { subscribe: false }),
    );

    resetLedgerSync(context);

    expect(Object.keys(store.getState().ledgerSyncApi.queries)).toEqual([]);
  });
});

describe("handleRecoveryError", () => {
  it.each([new KeyRingMemberRemovedError(), new KeyRingNotAllowedError()])(
    "should reset once on %p",
    error => {
      const { context } = setup();

      handleRecoveryError(context, error);

      expect(context.onReset).toHaveBeenCalledTimes(1);
    },
  );

  it("should reset on a lost key tree while the instance has one", () => {
    const { context } = setup();

    handleRecoveryError(context, new KeyRingTreeNotFoundError());

    expect(context.onReset).toHaveBeenCalledTimes(1);
  });

  it("should ignore a missing key tree while the instance has none", () => {
    const { context } = setup({}, keyRingReducer(undefined, { type: "init" }));

    handleRecoveryError(context, new KeyRingTreeNotFoundError());

    expect(context.onReset).not.toHaveBeenCalled();
  });

  it("should restore on an outdated error, without a reset", () => {
    const { context } = setup();

    handleRecoveryError(context, new KeyRingOutdatedError());

    expect(context.restoreKeyRing).toHaveBeenCalledTimes(1);
    expect(context.onReset).not.toHaveBeenCalled();
  });

  it.each([
    ["ignore", NO_KEY_TREE, 0],
    ["ignore", WITH_KEY_TREE, 0],
    ["reset-without-key-tree", NO_KEY_TREE, 1],
    ["reset-without-key-tree", WITH_KEY_TREE, 0],
  ] as const)(
    "should reset on unresolved members with %p as the store holds it (%#)",
    (unresolvedMembers, trustchain, resets) => {
      const { context } = setup({ unresolvedMembers }, trustchain);

      handleRecoveryError(context, new LedgerSyncMembersUnresolvedError(["members", null]));

      expect(context.onReset).toHaveBeenCalledTimes(resets);
    },
  );

  it.each([
    [
      "mapped by the client",
      new KeyRingTreeNotFoundError("TrustchainNotFound", { cause: named() }),
    ],
    ["named TrustchainNotFound, without its prototype", named()],
    ["with no cause to trace it to the backend", new KeyRingTreeNotFoundError()],
  ])("should reset on a tree-not-found %s only when the app asks", (_case, error) => {
    const resetting = setup({ namedTreeNotFound: "reset" });
    const ignoring = setup({ namedTreeNotFound: "ignore" });

    handleRecoveryError(resetting.context, error);
    handleRecoveryError(ignoring.context, error);

    expect(resetting.context.onReset).toHaveBeenCalledTimes(1);
    expect(ignoring.context.onReset).not.toHaveBeenCalled();
  });

  it.each([
    ["a backend 4xx", api4xx()],
    [
      "a key ring error mapped from a backend 4xx",
      new KeyRingTreeNotFoundError(undefined, { cause: api4xx() }),
    ],
  ])(
    "should reset on a missing key tree reported as %s, even when the app ignores the others",
    (_case, error) => {
      const { context } = setup({ namedTreeNotFound: "ignore" });

      handleRecoveryError(context, error);

      expect(context.onReset).toHaveBeenCalledTimes(1);
    },
  );

  it.each([
    ["reset", true],
    ["ignore", false],
  ] as const)(
    "should reset on a client-reported missing key tree under %s exactly when isLedgerSyncTreeGone says so",
    (namedTreeNotFound, treeGone) => {
      const error = new KeyRingTreeNotFoundError("TrustchainNotFound", { cause: named() });
      const { context, store } = setup({ namedTreeNotFound }, WITH_KEY_TREE);
      const isKeyRingMember = selectIsKeyRingMember(store.getState());

      handleRecoveryError(context, error);

      expect(isLedgerSyncTreeGone(error, isKeyRingMember, namedTreeNotFound)).toBe(treeGone);
      expect(context.onReset).toHaveBeenCalledTimes(treeGone ? 1 : 0);
    },
  );

  it("should log the error first", () => {
    const calls: string[] = [];
    const logError = jest.fn(() => {
      calls.push("logError");
    });
    const { context } = setup({
      logError,
      onReset: () => {
        calls.push("onReset");
      },
    });

    handleRecoveryError(context, new KeyRingMemberRemovedError());

    expect(calls).toEqual(["logError", "onReset"]);
  });

  it("should reset a key ring once for one call", () => {
    const { context } = setup({ unresolvedMembers: "reset-without-key-tree" }, NO_KEY_TREE);

    handleRecoveryError(context, new LedgerSyncMembersUnresolvedError(["members", null]));

    expect(context.onReset).toHaveBeenCalledTimes(1);
  });
});
