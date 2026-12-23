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
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import { LedgerSyncMembersUnresolvedError } from "../errors";
import { listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { fakeStream, member } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { ledgerSyncApi, membersArgOf } from "./api";
import { handleRecoveryError, resetLedgerSync, type RecoveryContext } from "./errorRecovery";

const RESET = "trustchain/keyRingReset";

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
    resetOnUnresolvedMembers: false,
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
    [true, 1],
    [false, 0],
  ])(
    "should reset on unresolved members when the app asks (%p)",
    (resetOnUnresolvedMembers, resets) => {
      const { context } = setup({ resetOnUnresolvedMembers });

      handleRecoveryError(context, new LedgerSyncMembersUnresolvedError(["members", null]));

      expect(context.onReset).toHaveBeenCalledTimes(resets);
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

  it("should reset a key ring once for one call, even when two rules match", () => {
    const { context } = setup({ resetOnUnresolvedMembers: true });

    handleRecoveryError(context, new LedgerSyncMembersUnresolvedError(["members", null]));

    expect(context.onReset).toHaveBeenCalledTimes(1);
  });
});
