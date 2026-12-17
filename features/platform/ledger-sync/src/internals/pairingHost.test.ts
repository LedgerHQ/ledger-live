/**
 * @jest-environment jsdom
 */
import keyRingReducer, { selectKeyRingTreeId } from "@domain/entity-key-ring";
import { waitFor } from "@testing-library/react";
import {
  KeyRingError,
  KeyRingPairingClosedError,
  commitKeyRingMemberKey,
  commitKeyRingTree,
  resetKeyRingState,
  type KeyRingTreeUpdate,
  selectKeyRingSession,
} from "@features/platform-key-ring";
import type { LedgerSyncPairingHostOptions } from "../types";
import { flushAnalytics, listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { mockEnvironmentKeyRingClient, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { startLedgerSyncOperation } from "./operation";
import {
  MIN_TIME_TO_REFRESH,
  createPairingHostContext,
  startHostPairing,
  onPairingFailed,
  onPairingSucceeded,
  type PairingHostLatest,
} from "./pairingHost";

function setup(
  overrides: Partial<LedgerSyncPairingHostOptions> = {},
  { isMember = true }: { isMember?: boolean } = {},
) {
  const sequence: string[] = [];
  const options = {
    client: {},
    memberName: "Desktop",
    startBinding: "session",
    notifyPaired: "before-members-refresh",
    onDisplayDigits: jest.fn(),
    onPaired: jest.fn(() => sequence.push("onPaired")),
    onDigitsCleared: jest.fn(() => sequence.push("onDigitsCleared")),
    getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
    onFailure: jest.fn(),
    onDropped: jest.fn(() => sequence.push("onDropped")),
    ...overrides,
  } as unknown as LedgerSyncPairingHostOptions;
  const { store } = renderLedgerSyncHook(() => null, { sequence });
  const operation = startLedgerSyncOperation(store.getState());
  const setUrl = jest.fn((url: string | null) => sequence.push(`setUrl:${url}`));
  const start = jest.fn();
  const latest: { current: PairingHostLatest } = {
    current: {
      options,
      isMember,
      start,
      latestOperation: operation,
      resetPairing: jest.fn(),
      abortLatestRequest: null,
    },
  };
  const resetRequest = jest.fn(() => sequence.push("resetRequest"));
  const context = createPairingHostContext(store, store.dispatch, setUrl, resetRequest, latest);
  return { context, operation, options, store, setUrl, resetRequest, start, latest, sequence };
}

afterEach(stopAnalytics);

describe("createPairingHostContext", () => {
  it("should read the latest options and start each time, not the ones it was created with", () => {
    const { context, latest, options, start } = setup();
    const nextStart = jest.fn();

    latest.current = {
      options,
      isMember: false,
      start: nextStart,
      latestOperation: null,
      resetPairing: jest.fn(),
      abortLatestRequest: null,
    };

    expect(context.readLatest().start).toBe(nextStart);
    expect(context.readLatest().start).not.toBe(start);
  });
});

describe("onPairingSucceeded", () => {
  const tree: KeyRingTreeUpdate = newTreeUpdate("paired-root");

  it.each([
    [
      "before-members-refresh",
      [
        "trustchain/keyRingTreeSet",
        "onPaired",
        "ledgerSyncApi/invalidateTags",
        "setUrl:null",
        "resetRequest",
        "onDigitsCleared",
      ],
    ],
    [
      "after-members-refresh",
      [
        "trustchain/keyRingTreeSet",
        "ledgerSyncApi/invalidateTags",
        "onPaired",
        "setUrl:null",
        "resetRequest",
        "onDigitsCleared",
      ],
    ],
  ] as const)("should store the key tree, then notify the app %s", (notifyPaired, expected) => {
    const { context, operation, sequence, store } = setup({ notifyPaired });

    onPairingSucceeded(context, operation, tree);

    expect(sequence).toEqual(expected);
    expect(selectKeyRingTreeId(store.getState())).toBe("paired-root");
  });

  it("should track the activation of a first key tree only", async () => {
    const vendor = listenToAnalytics();
    const first = setup({}, { isMember: false });
    const joined = setup({}, { isMember: true });

    onPairingSucceeded(first.context, first.operation, tree);
    onPairingSucceeded(joined.context, joined.operation, tree);

    await flushAnalytics();
    expect(vendor).toHaveBeenCalledTimes(1);
    expect(vendor).toHaveBeenCalledWith("ledgersync_activated", { flow: "Ledger Sync" });
  });

  it("should notify the app without storing anything when there is no key tree", async () => {
    const vendor = listenToAnalytics();
    const { context, operation, sequence } = setup({}, { isMember: false });

    onPairingSucceeded(context, operation, null);

    await flushAnalytics();
    expect(sequence).toEqual([
      "onPaired",
      "ledgerSyncApi/invalidateTags",
      "setUrl:null",
      "resetRequest",
      "onDigitsCleared",
    ]);
    expect(vendor).not.toHaveBeenCalled();
  });
});

describe("onPairingFailed", () => {
  it("should start a new pairing when the channel closed after 30 seconds", () => {
    const { context, operation, options, start } = setup();

    onPairingFailed(
      context,
      operation,
      new KeyRingPairingClosedError("closed", { elapsedMs: MIN_TIME_TO_REFRESH }),
    );

    expect(start).toHaveBeenCalledTimes(1);
    expect(options.onFailure).not.toHaveBeenCalled();
  });

  it.each([
    ["sooner", { elapsedMs: MIN_TIME_TO_REFRESH - 1 }],
    ["after an unknown time", undefined],
  ])("should neither restart nor report a channel closed %s", (_label, closedOptions) => {
    const { context, operation, options, start } = setup();

    onPairingFailed(context, operation, new KeyRingPairingClosedError("closed", closedOptions));

    expect(start).not.toHaveBeenCalled();
    expect(options.onFailure).not.toHaveBeenCalled();
  });

  it("should report a key ring error with its category and the latest start", () => {
    const { context, operation, options, start } = setup();
    const error = new KeyRingError("pairing-protocol");

    onPairingFailed(context, operation, error);

    expect(options.onFailure).toHaveBeenCalledWith({
      category: "pairing-protocol",
      error,
      restart: start,
    });
  });

  it("should report an error that is not a key ring error without a category", () => {
    const { context, operation, options, start } = setup();
    const error = new Error("boom");

    onPairingFailed(context, operation, error);

    expect(options.onFailure).toHaveBeenCalledWith({ category: undefined, error, restart: start });
    expect(start).not.toHaveBeenCalled();
  });
});

describe("a pairing the key ring left behind", () => {
  const tree: KeyRingTreeUpdate = newTreeUpdate("paired-root");
  const changes = [
    [
      "Ledger Sync was reset",
      (store: ReturnType<typeof setup>["store"]) => store.dispatch(resetKeyRingState()),
    ],
    [
      "a new member key replaced the member",
      async (store: ReturnType<typeof setup>["store"]) => {
        store.dispatch(resetKeyRingState());
        store.dispatch(
          commitKeyRingMemberKey(await mockEnvironmentKeyRingClient().createMemberKey()),
        );
      },
    ],
    [
      "another key tree was stored",
      (store: ReturnType<typeof setup>["store"]) =>
        store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root"))),
    ],
  ] as const;

  it.each(changes)(
    "should drop a success once %s: clear the QR code, tell the app",
    async (_, change) => {
      const vendor = listenToAnalytics();
      const { context, operation, options, sequence, store, setUrl } = setup(
        {},
        { isMember: false },
      );
      await change(store);
      const treeIdBefore = selectKeyRingTreeId(store.getState());
      sequence.length = 0;

      onPairingSucceeded(context, operation, tree);

      expect(selectKeyRingTreeId(store.getState())).toBe(treeIdBefore);
      expect(sequence).toEqual(["setUrl:null", "resetRequest", "onDropped"]);
      expect(options.onPaired).not.toHaveBeenCalled();
      expect(options.onDigitsCleared).not.toHaveBeenCalled();
      expect(options.onFailure).not.toHaveBeenCalled();
      expect(setUrl).toHaveBeenCalledTimes(1);
      await flushAnalytics();
      expect(vendor).not.toHaveBeenCalled();
    },
  );

  it.each(changes)("should drop a success without a key tree once %s", async (_, change) => {
    const { context, operation, options, sequence, store, setUrl } = setup();
    await change(store);
    sequence.length = 0;

    onPairingSucceeded(context, operation, null);

    expect(sequence).toEqual(["setUrl:null", "resetRequest", "onDropped"]);
    expect(options.onPaired).not.toHaveBeenCalled();
    expect(setUrl).toHaveBeenCalledTimes(1);
  });

  it("should end silently when a pairing of the hook started since: its QR code and screen stay", async () => {
    const { context, operation, options, sequence, store, setUrl, resetRequest, start, latest } =
      setup();
    await changes[0][1](store);
    latest.current = {
      ...latest.current,
      latestOperation: startLedgerSyncOperation(store.getState()),
    };
    sequence.length = 0;

    onPairingSucceeded(context, operation, null);
    onPairingSucceeded(context, operation, tree);
    onPairingFailed(context, operation, new KeyRingError("pairing-protocol"));

    expect(sequence).toEqual([]);
    expect(setUrl).not.toHaveBeenCalled();
    expect(resetRequest).not.toHaveBeenCalled();
    expect(options.onDropped).not.toHaveBeenCalled();
    expect(options.onFailure).not.toHaveBeenCalled();
    expect(start).not.toHaveBeenCalled();
  });

  it.each(changes)(
    "should drop a late failure once %s: no restart, no report, the app is told once",
    async (_, change) => {
      const { context, operation, options, resetRequest, start, store } = setup();
      await change(store);

      onPairingFailed(
        context,
        operation,
        new KeyRingPairingClosedError("closed", { elapsedMs: MIN_TIME_TO_REFRESH }),
      );
      onPairingFailed(context, operation, new KeyRingError("pairing-protocol"));

      expect(start).not.toHaveBeenCalled();
      expect(options.onFailure).not.toHaveBeenCalled();
      expect(options.onDropped).toHaveBeenCalledTimes(2);
      expect(resetRequest).toHaveBeenCalledTimes(2);
    },
  );
});

describe("startHostPairing", () => {
  it("should record the pairing as the latest one and hand a success to onPairingSucceeded", async () => {
    const { context, latest, options, store } = setup();
    const accept = jest.fn().mockResolvedValue({ data: null });

    startHostPairing(context, {
      startSession: selectKeyRingSession(store.getState()),
      startBinding: "session",
      acceptMembershipRequest: accept,
    });

    expect(latest.current.latestOperation).not.toBeNull();
    expect(accept).toHaveBeenCalledWith(expect.objectContaining({ client: options.client }));
    await waitFor(() => expect(options.onPaired).toHaveBeenCalledTimes(1));
  });

  it.each([
    ["session", true],
    ["member-key", false],
  ] as const)(
    "should pass the start session only with the %s binding",
    async (startBinding, passesSession) => {
      const { context, store } = setup();
      const startSession = selectKeyRingSession(store.getState());
      const accept = jest.fn().mockResolvedValue({ data: null });

      startHostPairing(context, { startSession, startBinding, acceptMembershipRequest: accept });

      const [{ getStartSession }] = accept.mock.calls[0];
      expect(getStartSession()).toBe(passesSession ? startSession : undefined);
    },
  );

  it("should hand a failure to onPairingFailed, as an Error", async () => {
    const { context, options, store } = setup();
    const failure = new KeyRingError("pairing-protocol");

    startHostPairing(context, {
      startSession: selectKeyRingSession(store.getState()),
      startBinding: "member-key",
      acceptMembershipRequest: jest.fn().mockResolvedValue({ error: failure }),
    });

    await waitFor(() =>
      expect(options.onFailure).toHaveBeenCalledWith(expect.objectContaining({ error: failure })),
    );
  });

  it("should start nothing without a member key", () => {
    const { context, latest, operation } = setup();
    const accept = jest.fn();
    const noMemberKey = selectKeyRingSession({
      trustchain: keyRingReducer(undefined, { type: "init" }),
    });

    startHostPairing(context, {
      startSession: noMemberKey,
      startBinding: "session",
      acceptMembershipRequest: accept,
    });

    expect(accept).not.toHaveBeenCalled();
    expect(latest.current.latestOperation).toBe(operation);
  });
});
