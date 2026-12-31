import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import {
  KeyRingMemberRemovedError,
  KeyRingNetworkError,
  KeyRingNotAllowedError,
  KeyRingOutdatedError,
  type KeyRingSession,
  type KeyRingStream,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import type { KeyRingWatchLoopHandle } from "../cloudSync/keyRingWatchConfig";
import {
  attachLoop,
  createLoopErrorContext,
  handleLoopError,
  openWatchedStream,
  resetLedgerSyncState,
  shouldResetOnError,
  toWalletSyncError,
} from "../hooks/useWalletSyncWatcher.internals";

describe("shouldResetOnError", () => {
  it("resets when this instance is not allowed", () => {
    expect(shouldResetOnError(new KeyRingNotAllowedError())).toBe(true);
  });

  it("resets when this instance was removed", () => {
    expect(shouldResetOnError(new KeyRingMemberRemovedError())).toBe(true);
  });

  it("keeps the state on an outdated key", () => {
    expect(shouldResetOnError(new KeyRingOutdatedError())).toBe(false);
  });

  it("keeps the state on an unclassified error", () => {
    expect(shouldResetOnError(new Error("boom"))).toBe(false);
  });
});

describe("resetLedgerSyncState", () => {
  it("clears the key ring state, then the saved document", () => {
    const dispatch = jest.fn();

    resetLedgerSyncState(dispatch);

    const [resetThunk, clearDocument] = dispatch.mock.calls.map(([action]) => action);
    expect(resetThunk).toEqual(expect.any(Function));
    expect(clearDocument).toEqual(walletSyncUpdate({ data: null, version: 0 }));
  });
});

describe("toWalletSyncError", () => {
  it("keeps an Error as is", () => {
    const error = new KeyRingNotAllowedError();

    expect(toWalletSyncError(error)).toBe(error);
  });

  it("keeps the category of a serialized key ring error", () => {
    const error = toWalletSyncError({ name: "KeyRingNotAllowedError", message: "denied" });

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe("denied");
    expect(shouldResetOnError(error)).toBe(true);
  });

  it("keeps the message of a serialized error of another kind", () => {
    expect(toWalletSyncError({ message: "boom" }).message).toBe("boom");
  });

  it.each([
    ["a string", "boom", "boom"],
    ["null", null, "null"],
    ["undefined", undefined, "undefined"],
  ])("wraps %s in an Error", (_label, thrown, message) => {
    const error = toWalletSyncError(thrown);

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe(message);
  });
});

describe("openWatchedStream", () => {
  const session = {} as KeyRingSession;
  const stream: KeyRingStream = {
    ref: { treeId: KeyRingTreeIdSchema.parse("root-id"), streamPath: "m/0'/16'/0'" },
    withAuth: async job => job({ accessToken: "token" }),
    encrypt: async data => data,
    decrypt: async data => data,
  };

  it("opens no stream while the flag is off", () => {
    const getStream = jest.fn(() => stream);
    const keyRing = fakeKeyRingClient({ getStream });

    expect(openWatchedStream(keyRing, session, false)).toBeNull();
    expect(openWatchedStream(keyRing, session, undefined)).toBeNull();
    expect(getStream).not.toHaveBeenCalled();
  });

  it("returns the stream of the session while the flag is on", () => {
    const getStream = jest.fn(() => stream);
    const keyRing = fakeKeyRingClient({ getStream });

    expect(openWatchedStream(keyRing, session, true)).toBe(stream);
    expect(getStream).toHaveBeenCalledWith(session);
  });

  it("returns null when the session opens no stream", () => {
    const keyRing = fakeKeyRingClient({ getStream: () => null });

    expect(openWatchedStream(keyRing, session, true)).toBeNull();
  });
});

function fakeLoop(): jest.Mocked<KeyRingWatchLoopHandle> {
  return { onUserRefreshIntent: jest.fn(), unsubscribe: jest.fn() };
}

describe("createLoopErrorContext", () => {
  it("starts with no loop and no stop requested", () => {
    expect(createLoopErrorContext()).toEqual({ loop: undefined, stopRequested: false });
  });
});

describe("handleLoopError", () => {
  it.each([
    ["not-allowed", new KeyRingNotAllowedError()],
    ["member-removed", new KeyRingMemberRemovedError()],
  ])("stops the loop, then resets, then reports a %s error", (_category, error) => {
    const calls: string[] = [];
    const context = createLoopErrorContext();
    const loop = fakeLoop();
    loop.unsubscribe.mockImplementation(() => calls.push("stop"));
    attachLoop(context, loop);
    const dispatch = jest.fn(() => calls.push("reset"));
    const setWalletSyncError = jest.fn(() => calls.push("report"));

    handleLoopError(context, dispatch, setWalletSyncError, error);

    expect(calls).toEqual(["stop", "reset", "reset", "report"]);
    expect(dispatch).toHaveBeenNthCalledWith(2, walletSyncUpdate({ data: null, version: 0 }));
    expect(setWalletSyncError).toHaveBeenCalledWith(error);
    expect(context.stopRequested).toBe(true);
  });

  it("only reports a network error", () => {
    const context = createLoopErrorContext();
    const loop = fakeLoop();
    attachLoop(context, loop);
    const dispatch = jest.fn();
    const setWalletSyncError = jest.fn();
    const error = new KeyRingNetworkError();

    handleLoopError(context, dispatch, setWalletSyncError, error);

    expect(loop.unsubscribe).not.toHaveBeenCalled();
    expect(dispatch).not.toHaveBeenCalled();
    expect(setWalletSyncError).toHaveBeenCalledWith(error);
    expect(context.stopRequested).toBe(false);
  });

  it("reports a thrown value that is not an Error as an Error", () => {
    const setWalletSyncError = jest.fn();
    handleLoopError(createLoopErrorContext(), jest.fn(), setWalletSyncError, "boom");
    expect(setWalletSyncError).toHaveBeenCalledWith(expect.objectContaining({ message: "boom" }));
  });

  it("resets without a loop yet and remembers to stop", () => {
    const context = createLoopErrorContext();
    const dispatch = jest.fn();

    handleLoopError(context, dispatch, jest.fn(), new KeyRingNotAllowedError());

    expect(dispatch).toHaveBeenCalledTimes(2);
    expect(context).toEqual({ loop: undefined, stopRequested: true });
  });
});

describe("attachLoop", () => {
  it("keeps a loop running when no reset was requested", () => {
    const context = createLoopErrorContext();
    const loop = fakeLoop();

    expect(attachLoop(context, loop)).toBe(loop);

    expect(context.loop).toBe(loop);
    expect(loop.unsubscribe).not.toHaveBeenCalled();
  });

  it("stops at once a loop whose reset was requested while it started", () => {
    const context = createLoopErrorContext();
    handleLoopError(context, jest.fn(), jest.fn(), new KeyRingNotAllowedError());
    const loop = fakeLoop();

    expect(attachLoop(context, loop)).toBe(loop);

    expect(loop.unsubscribe).toHaveBeenCalledTimes(1);
  });
});
