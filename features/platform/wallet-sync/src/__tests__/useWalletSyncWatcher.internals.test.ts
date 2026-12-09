import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import {
  KeyRingMemberRemovedError,
  KeyRingNotAllowedError,
  KeyRingOutdatedError,
  type KeyRingSession,
  type KeyRingStream,
} from "@features/platform-key-ring";
import { fakeKeyRingClient } from "@features/platform-key-ring/testing";
import {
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
    const openStream = jest.fn(() => stream);
    const keyRing = fakeKeyRingClient({ openStream });

    expect(openWatchedStream(keyRing, session, false)).toBeNull();
    expect(openWatchedStream(keyRing, session, undefined)).toBeNull();
    expect(openStream).not.toHaveBeenCalled();
  });

  it("returns the stream of the session while the flag is on", () => {
    const openStream = jest.fn(() => stream);
    const keyRing = fakeKeyRingClient({ openStream });

    expect(openWatchedStream(keyRing, session, true)).toBe(stream);
    expect(openStream).toHaveBeenCalledWith(session);
  });

  it("returns null when the session opens no stream", () => {
    const keyRing = fakeKeyRingClient({ openStream: () => null });

    expect(openWatchedStream(keyRing, session, true)).toBeNull();
  });
});
