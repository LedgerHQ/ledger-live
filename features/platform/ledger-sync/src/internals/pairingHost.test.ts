import {
  KeyRingError,
  KeyRingPairingClosedError,
  commitKeyRingTree,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import type { LedgerSyncPairingHostOptions } from "../types";
import { flushAnalytics, listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { newTreeUpdate } from "../__tests__/fixtures";
import { invalidateLedgerSyncMembers } from "./api";
import {
  MIN_TIME_TO_REFRESH,
  createPairingHostContext,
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
    ...overrides,
  } as unknown as LedgerSyncPairingHostOptions;
  const dispatch = jest.fn((action: unknown) => {
    sequence.push(`dispatch:${(action as { type: string }).type}`);
    return action;
  });
  const setUrl = jest.fn((url: string | null) => sequence.push(`setUrl:${url}`));
  const start = jest.fn();
  const latest: { current: PairingHostLatest } = { current: { options, isMember, start } };
  const context = createPairingHostContext(dispatch as never, setUrl, latest);
  return { context, options, dispatch, setUrl, start, latest, sequence };
}

afterEach(stopAnalytics);

describe("createPairingHostContext", () => {
  it("should read the latest options and start each time, not the ones it was created with", () => {
    const { context, latest, options, start } = setup();
    const nextStart = jest.fn();

    latest.current = { options, isMember: false, start: nextStart };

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
        "dispatch:trustchain/keyRingTreeSet",
        "onPaired",
        "dispatch:ledgerSyncApi/invalidateTags",
        "setUrl:null",
        "onDigitsCleared",
      ],
    ],
    [
      "after-members-refresh",
      [
        "dispatch:trustchain/keyRingTreeSet",
        "dispatch:ledgerSyncApi/invalidateTags",
        "onPaired",
        "setUrl:null",
        "onDigitsCleared",
      ],
    ],
  ] as const)("should store the key tree, then notify the app %s", (notifyPaired, expected) => {
    const { context, sequence, dispatch } = setup({ notifyPaired });

    onPairingSucceeded(context, tree);

    expect(sequence).toEqual(expected);
    expect(dispatch).toHaveBeenNthCalledWith(1, commitKeyRingTree(tree));
    expect(dispatch).toHaveBeenNthCalledWith(2, invalidateLedgerSyncMembers());
  });

  it("should track the activation of a first key tree only", async () => {
    const vendor = listenToAnalytics();
    const first = setup({}, { isMember: false });
    const joined = setup({}, { isMember: true });

    onPairingSucceeded(first.context, tree);
    onPairingSucceeded(joined.context, tree);

    await flushAnalytics();
    expect(vendor).toHaveBeenCalledTimes(1);
    expect(vendor).toHaveBeenCalledWith("ledgersync_activated", { flow: "Ledger Sync" });
  });

  it("should notify the app without storing anything when there is no key tree", async () => {
    const vendor = listenToAnalytics();
    const { context, sequence } = setup({}, { isMember: false });

    onPairingSucceeded(context, null);

    await flushAnalytics();
    expect(sequence).toEqual([
      "onPaired",
      "dispatch:ledgerSyncApi/invalidateTags",
      "setUrl:null",
      "onDigitsCleared",
    ]);
    expect(vendor).not.toHaveBeenCalled();
  });
});

describe("onPairingFailed", () => {
  it("should start a new pairing when the channel closed after 30 seconds", () => {
    const { context, options, start } = setup();

    onPairingFailed(
      context,
      new KeyRingPairingClosedError("closed", { elapsedMs: MIN_TIME_TO_REFRESH }),
    );

    expect(start).toHaveBeenCalledTimes(1);
    expect(options.onFailure).not.toHaveBeenCalled();
  });

  it.each([
    ["sooner", { elapsedMs: MIN_TIME_TO_REFRESH - 1 }],
    ["after an unknown time", undefined],
  ])("should neither restart nor report a channel closed %s", (_label, closedOptions) => {
    const { context, options, start } = setup();

    onPairingFailed(context, new KeyRingPairingClosedError("closed", closedOptions));

    expect(start).not.toHaveBeenCalled();
    expect(options.onFailure).not.toHaveBeenCalled();
  });

  it("should report a key ring error with its category and the latest start", () => {
    const { context, options, start } = setup();
    const error = new KeyRingError("pairing-protocol");

    onPairingFailed(context, error);

    expect(options.onFailure).toHaveBeenCalledWith({
      category: "pairing-protocol",
      error,
      restart: start,
    });
  });

  it("should report an error that is not a key ring error without a category", () => {
    const { context, options, start } = setup();
    const error = new Error("boom");

    onPairingFailed(context, error);

    expect(options.onFailure).toHaveBeenCalledWith({ category: undefined, error, restart: start });
    expect(start).not.toHaveBeenCalled();
  });
});
