import {
  commitKeyRingTree,
  KeyRingError,
  type KeyRingTreeUpdate,
} from "@features/platform-key-ring";
import type { LedgerSyncPairingJoinOptions } from "../types";
import { flushAnalytics, listenToAnalytics, stopAnalytics } from "../__tests__/analytics";
import { newTreeUpdate } from "../__tests__/fixtures";
import {
  createPairingJoinContext,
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
    ...overrides,
  } as unknown as LedgerSyncPairingJoinOptions;
  const dispatch = jest.fn();
  const setDigitsCount = jest.fn((count: number | null) => sequence.push(`digits:${count}`));
  const setInput = jest.fn((input: string | null) => sequence.push(`input:${input}`));
  const submitDigits: { current: ((digits: string) => void) | null } = { current: null };
  const latest: { current: PairingJoinLatest } = { current: { options, isMember } };
  const context = createPairingJoinContext(
    dispatch as never,
    setDigitsCount,
    setInput,
    submitDigits,
    latest,
  );
  return { context, options, dispatch, setDigitsCount, setInput, submitDigits, latest, sequence };
}

afterEach(stopAnalytics);

describe("createPairingJoinContext", () => {
  it("should read the latest options and membership each time, not the ones it was created with", () => {
    const { context, latest, options } = setup();

    latest.current = { options, isMember: true };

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
    const { context, dispatch, sequence, submitDigits } = setup();
    submitDigits.current = jest.fn();

    onJoinSucceeded(context, tree);

    expect(dispatch).toHaveBeenCalledWith(commitKeyRingTree(tree));
    expect(sequence).toEqual(["digits:null", "input:null", "onJoined"]);
    expect(submitDigits.current).toBeNull();
  });

  it("should track the activation of a first key tree only", async () => {
    const vendor = listenToAnalytics();
    const first = setup({}, { isMember: false });
    const joined = setup({}, { isMember: true });

    onJoinSucceeded(first.context, tree);
    onJoinSucceeded(joined.context, tree);

    await flushAnalytics();
    expect(vendor).toHaveBeenCalledTimes(1);
    expect(vendor).toHaveBeenCalledWith("ledgersync_activated", { flow: "Ledger Sync" });
  });

  it("should tell the app without storing anything when there is no key tree", async () => {
    const vendor = listenToAnalytics();
    const { context, dispatch, sequence } = setup();

    onJoinSucceeded(context, null);

    await flushAnalytics();
    expect(dispatch).not.toHaveBeenCalled();
    expect(sequence).toEqual(["digits:null", "input:null", "onJoined"]);
    expect(vendor).not.toHaveBeenCalled();
  });
});

describe("onJoinFailed", () => {
  it("should return undefined when the app handles the failure", () => {
    const onFailure = jest.fn(() => true);
    const { context, options } = setup({ onFailure });
    const error = new KeyRingError("pairing-invalid-qr-code");

    expect(onJoinFailed(context, error)).toBeUndefined();
    expect(options.onFailure).toHaveBeenCalledWith({ outcome: undefined, error });
    expect(options.onJoined).not.toHaveBeenCalled();
  });

  it("should throw again a failure the app does not handle", () => {
    const { context } = setup();
    const error = new Error("boom");

    expect(() => onJoinFailed(context, error)).toThrow(error);
  });
});
