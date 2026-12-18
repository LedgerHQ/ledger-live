/**
 * @jest-environment jsdom
 */
import { selectKeyRingTreeId } from "@domain/entity-key-ring";
import {
  commitKeyRingMemberKey,
  commitKeyRingTree,
  KeyRingError,
  resetKeyRingState,
  type KeyRingTreeUpdate,
  selectKeyRingSession,
} from "@features/platform-key-ring";
import type { LedgerSyncPairingJoinOptions } from "../types";
import { flushAnalytics, listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { mockEnvironmentKeyRingClient, newTreeUpdate } from "../__tests__/fixtures";
import { renderLedgerSyncHook } from "../__tests__/harness";
import { startLedgerSyncOperation } from "./operation";
import {
  createPairingJoinContext,
  startJoinPairing,
  onJoinFailed,
  onJoinSucceeded,
  onPairingCodeRequested,
  sendPairingDigits,
  type PairingJoinLatest,
} from "./pairingJoin";

function setup(
  overrides: Partial<LedgerSyncPairingJoinOptions> = {},
  { isMember = false }: { isMember?: boolean } = {},
) {
  const sequence: string[] = [];
  const options = {
    client: {},
    memberName: "Mobile",
    getActivatedEventProperties: () => ({ flow: "Ledger Sync" }),
    onJoined: jest.fn(() => sequence.push("onJoined")),
    onFailure: jest.fn(() => false),
    onDropped: jest.fn(() => sequence.push("onDropped")),
    ...overrides,
  } as unknown as LedgerSyncPairingJoinOptions;
  const { store } = renderLedgerSyncHook(() => null);
  const operation = startLedgerSyncOperation(store.getState());
  const setDigitsCount = jest.fn((count: number | null) => sequence.push(`digits:${count}`));
  const setInput = jest.fn((input: string | null) => sequence.push(`input:${input}`));
  const submitDigits: { current: ((digits: string) => void) | null } = { current: null };
  const latest: { current: PairingJoinLatest } = {
    current: { options, isMember, latestOperation: operation },
  };
  const context = createPairingJoinContext(
    store,
    store.dispatch,
    setDigitsCount,
    setInput,
    submitDigits,
    latest,
  );
  return {
    context,
    operation,
    options,
    store,
    setDigitsCount,
    setInput,
    submitDigits,
    latest,
    sequence,
  };
}

afterEach(stopAnalytics);

describe("createPairingJoinContext", () => {
  it("should read the latest options and membership each time, not the ones it was created with", () => {
    const { context, latest } = setup();

    latest.current = { ...latest.current, isMember: true };

    expect(context.readLatest().isMember).toBe(true);
  });
});

describe("onPairingCodeRequested", () => {
  it("should keep how many digits the host shows and where to send them", () => {
    const { context, setDigitsCount, submitDigits } = setup();
    const submit = jest.fn();

    onPairingCodeRequested(context, { digits: 3 }, submit);

    expect(setDigitsCount).toHaveBeenCalledWith(3);
    expect(submitDigits.current).toBe(submit);
  });
});

describe("sendPairingDigits", () => {
  it("should send the digits to the pairing that asked for them", () => {
    const { context, submitDigits } = setup();
    submitDigits.current = jest.fn();

    sendPairingDigits(context, "123");

    expect(submitDigits.current).toHaveBeenCalledWith("123");
  });

  it("should send nothing before the pairing asks for digits", () => {
    const { context } = setup();

    expect(() => sendPairingDigits(context, "123")).not.toThrow();
  });
});

describe("onJoinSucceeded", () => {
  const tree: KeyRingTreeUpdate = newTreeUpdate("joined-root");

  it("should store the key tree, clear the digits state, then tell the app", () => {
    const { context, operation, store, sequence, submitDigits } = setup();
    submitDigits.current = jest.fn();

    expect(onJoinSucceeded(context, operation, tree)).toEqual({ type: "joined" });

    expect(selectKeyRingTreeId(store.getState())).toBe("joined-root");
    expect(sequence).toEqual(["digits:null", "input:null", "onJoined"]);
    expect(submitDigits.current).toBeNull();
  });

  it("should track the activation of a first key tree only", async () => {
    const vendor = listenToAnalytics();
    const first = setup({}, { isMember: false });
    const joined = setup({}, { isMember: true });

    onJoinSucceeded(first.context, first.operation, tree);
    onJoinSucceeded(joined.context, joined.operation, tree);

    await flushAnalytics();
    expect(vendor).toHaveBeenCalledTimes(1);
    expect(vendor).toHaveBeenCalledWith("ledgersync_activated", { flow: "Ledger Sync" });
  });

  it("should tell the app without storing anything when there is no key tree", async () => {
    const vendor = listenToAnalytics();
    const { context, operation, store, sequence } = setup();
    const treeIdBefore = selectKeyRingTreeId(store.getState());

    expect(onJoinSucceeded(context, operation, null)).toEqual({ type: "joined" });

    await flushAnalytics();
    expect(selectKeyRingTreeId(store.getState())).toBe(treeIdBefore);
    expect(sequence).toEqual(["digits:null", "input:null", "onJoined"]);
    expect(vendor).not.toHaveBeenCalled();
  });
});

describe("onJoinFailed", () => {
  it("should return undefined when the app handles the failure", () => {
    const onFailure = jest.fn(() => true);
    const { context, operation, options } = setup({ onFailure });
    const error = new KeyRingError("pairing-invalid-qr-code");

    expect(onJoinFailed(context, operation, error)).toEqual({ type: "failed" });
    expect(options.onFailure).toHaveBeenCalledWith(error);
    expect(options.onJoined).not.toHaveBeenCalled();
  });

  it("should throw again a failure the app does not handle", () => {
    const { context, operation } = setup();
    const error = new Error("boom");

    expect(() => onJoinFailed(context, operation, error)).toThrow(error);
  });
});

describe("a pairing the key ring left behind", () => {
  const tree: KeyRingTreeUpdate = newTreeUpdate("joined-root");
  type Setup = ReturnType<typeof setup>;
  const changes = [
    ["Ledger Sync was reset", (store: Setup["store"]) => store.dispatch(resetKeyRingState())],
    [
      "a new member key replaced the member",
      async (store: Setup["store"]) => {
        store.dispatch(resetKeyRingState());
        store.dispatch(
          commitKeyRingMemberKey(await mockEnvironmentKeyRingClient().createMemberKey()),
        );
      },
    ],
    [
      "another key tree was stored",
      (store: Setup["store"]) => store.dispatch(commitKeyRingTree(newTreeUpdate("rotated-root"))),
    ],
  ] as const;

  it.each(changes)(
    "should drop a success once %s: clear the digits, tell the app",
    async (_, change) => {
      const vendor = listenToAnalytics();
      const { context, operation, options, sequence, store, submitDigits } = setup();
      submitDigits.current = jest.fn();
      await change(store);
      const treeIdBefore = selectKeyRingTreeId(store.getState());

      expect(onJoinSucceeded(context, operation, tree)).toEqual({ type: "dropped" });

      expect(selectKeyRingTreeId(store.getState())).toBe(treeIdBefore);
      expect(sequence).toEqual(["digits:null", "input:null", "onDropped"]);
      expect(options.onJoined).not.toHaveBeenCalled();
      expect(options.onFailure).not.toHaveBeenCalled();
      expect(submitDigits.current).toBeNull();
      await flushAnalytics();
      expect(vendor).not.toHaveBeenCalled();
    },
  );

  it.each(changes)("should drop a success without a key tree once %s", async (_, change) => {
    const { context, operation, options, store } = setup();
    await change(store);

    expect(onJoinSucceeded(context, operation, null)).toEqual({ type: "dropped" });

    expect(options.onJoined).not.toHaveBeenCalled();
    expect(options.onDropped).toHaveBeenCalledTimes(1);
  });

  it("should resolve superseded but touch nothing when a pairing of the hook started since", async () => {
    const { context, operation, options, sequence, store, latest } = setup();
    await changes[0][1](store);
    latest.current = {
      ...latest.current,
      latestOperation: startLedgerSyncOperation(store.getState()),
    };
    sequence.length = 0;

    expect(onJoinSucceeded(context, operation, null)).toEqual({ type: "superseded" });
    expect(onJoinFailed(context, operation, new Error("late"))).toEqual({ type: "superseded" });

    expect(sequence).toEqual([]);
    expect(options.onDropped).not.toHaveBeenCalled();
    expect(options.onFailure).not.toHaveBeenCalled();
  });

  it.each(changes)(
    "should drop a late failure once %s, handled by the app or not: the app is told, nothing is thrown",
    async (_, change) => {
      const { context, operation, options, store } = setup();
      await change(store);

      expect(onJoinFailed(context, operation, new Error("late"))).toEqual({ type: "dropped" });

      expect(options.onFailure).not.toHaveBeenCalled();
      expect(options.onDropped).toHaveBeenCalledTimes(1);
    },
  );
});

describe("startJoinPairing", () => {
  it("should record the pairing as the latest one and resolve its success", async () => {
    const requestMembership = jest.fn().mockResolvedValue(null);
    const { context, latest, options, store } = setup({
      client: { requestMembership } as never,
    });

    const outcome = await startJoinPairing(context, "url", selectKeyRingSession(store.getState()));

    expect(outcome).toEqual({ type: "joined" });
    expect(latest.current.latestOperation).not.toBeNull();
    expect(options.onJoined).toHaveBeenCalledTimes(1);
    expect(requestMembership).toHaveBeenCalledWith(
      selectKeyRingSession(store.getState()),
      expect.objectContaining({ scannedUrl: "url", memberName: "Mobile" }),
    );
  });

  it("should hand a failure to the app and resolve failed once it handled it", async () => {
    const failure = new KeyRingError("pairing-protocol");
    const { context, options, store } = setup({
      client: { requestMembership: jest.fn().mockRejectedValue(failure) } as never,
      onFailure: jest.fn(() => true),
    });

    const outcome = await startJoinPairing(context, "url", selectKeyRingSession(store.getState()));

    expect(outcome).toEqual({ type: "failed" });
    expect(options.onFailure).toHaveBeenCalledWith(failure);
  });
});
