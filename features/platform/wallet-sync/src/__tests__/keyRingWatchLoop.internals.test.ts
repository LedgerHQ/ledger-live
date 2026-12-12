import { z } from "zod";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import type { CloudSyncDataManager } from "@shared/cloud-sync-module";
import { KeyRingMemberRemovedError, type KeyRingStream } from "@features/platform-key-ring";
import type { KeyRingCloudSync } from "../cloudSync/keyRingCloudSync";
import {
  createWatchLoopContext,
  debounceUserIntent,
  routeCycleError,
  runCycle,
  schedulePoll,
  stopLoop,
  type KeyRingWatchLoopParams,
} from "../internals/keyRingWatchLoop.internals";

const schema = z.object({ value: z.string() });
type Doc = z.infer<typeof schema>;
type Local = { value: string };

const walletsync: CloudSyncDataManager<Local, string, typeof schema> = {
  schema,
  diffLocalToDistant: (local, latest) => ({
    hasChanges: local.value !== latest?.value,
    nextState: { value: local.value },
  }),
  resolveIncrementalUpdate: async () => ({ hasChanges: false }),
  applyUpdate: (_local, update) => ({ value: update }),
};

const stream: KeyRingStream = {
  ref: { treeId: KeyRingTreeIdSchema.parse("root-id"), streamPath: "m/0'/16'/0'" },
  withAuth: jest.fn(),
  encrypt: jest.fn(),
  decrypt: jest.fn(),
};

function deferred() {
  const pull: { finish: () => void; promise: Promise<void> } = {
    finish: () => undefined,
    promise: Promise.resolve(),
  };
  pull.promise = new Promise<void>(resolve => {
    pull.finish = resolve;
  });
  return pull;
}

function setup(
  overrides: Partial<KeyRingWatchLoopParams<Local, Local, string, typeof schema, Doc>> = {},
) {
  const cloudSync = {
    pull: jest.fn(async () => undefined),
    push: jest.fn(async () => undefined),
    listenNotifications: jest.fn(),
  } as unknown as jest.Mocked<KeyRingCloudSync<Doc>>;
  const params = {
    walletsync,
    cloudSync,
    stream,
    onRefreshNeeded: jest.fn(async () => undefined),
    onError: jest.fn(),
    getState: () => ({ value: "local" }),
    localStateSelector: (state: Local) => state,
    latestDistantStateSelector: () => ({ value: "local" }) as Doc | null,
    localIncrementUpdate: jest.fn(async () => undefined),
    ...overrides,
  };
  return { params, cloudSync, context: createWatchLoopContext(params) };
}

describe("createWatchLoopContext", () => {
  it("defaults the timings and starts idle", () => {
    const { context } = setup();
    expect(context).toMatchObject({
      visualPendingTimeout: 1000,
      pollingInterval: 10000,
      initialTimeout: 1000,
      userIntentDebounce: 1000,
      notificationsEnabled: false,
      unsubscribed: false,
      pending: false,
      timeout: null,
      visualTimeout: null,
    });
  });

  it("takes the timings of the configs", () => {
    const { context } = setup({
      watchConfig: {
        pollingInterval: 5,
        initialTimeout: 6,
        userIntentDebounce: 7,
        notificationsEnabled: true,
      },
      visualConfig: { visualPendingTimeout: 8 },
    });
    expect(context).toMatchObject({
      pollingInterval: 5,
      initialTimeout: 6,
      userIntentDebounce: 7,
      visualPendingTimeout: 8,
      notificationsEnabled: true,
    });
  });
});

describe("runCycle", () => {
  it("pulls, applies the local update, and pushes the diff", async () => {
    const { context, cloudSync, params } = setup({
      latestDistantStateSelector: () => ({ value: "old" }),
    });
    await runCycle(context);
    const options = { signal: context.stopController.signal };
    expect(cloudSync.pull).toHaveBeenCalledWith(stream, options);
    expect(params.localIncrementUpdate).toHaveBeenCalledWith(options);
    expect(cloudSync.push).toHaveBeenCalledWith(stream, { value: "local" }, options);
    expect(context.pending).toBe(false);
  });

  it("pushes nothing when the local state has no change", async () => {
    const { context, cloudSync } = setup();
    await runCycle(context);
    expect(cloudSync.push).not.toHaveBeenCalled();
  });

  it("runs one cycle at a time", async () => {
    const pull = deferred();
    const { context, cloudSync } = setup();
    cloudSync.pull.mockReturnValue(pull.promise);

    const first = runCycle(context);
    await runCycle(context);
    expect(cloudSync.pull).toHaveBeenCalledTimes(1);
    expect(context.pending).toBe(true);

    pull.finish();
    await first;
    expect(context.pending).toBe(false);
  });

  it("starts no cycle once the loop stopped", async () => {
    const { context, cloudSync } = setup();
    stopLoop(context);
    await runCycle(context);
    expect(cloudSync.pull).not.toHaveBeenCalled();
  });

  it("stops after the pull when the loop stops during it", async () => {
    const { context, cloudSync, params } = setup();
    cloudSync.pull.mockImplementation(async () => stopLoop(context));
    await runCycle(context);
    expect(params.localIncrementUpdate).not.toHaveBeenCalled();
    expect(params.onError).not.toHaveBeenCalled();
  });

  it("calls onStartPolling at the start of the cycle", async () => {
    const onStartPolling = jest.fn();
    const { context, cloudSync } = setup({ onStartPolling });
    cloudSync.pull.mockImplementation(async () => expect(onStartPolling).toHaveBeenCalledTimes(1));
    await runCycle(context);
  });

  it("routes a failed cycle and frees the guard", async () => {
    const failure = new Error("down");
    const { context, cloudSync, params } = setup();
    cloudSync.pull.mockRejectedValue(failure);
    await runCycle(context);
    expect(params.onError).toHaveBeenCalledWith(failure);
    expect(context.pending).toBe(false);
  });

  describe("visual pending", () => {
    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it("reports a cycle that outlasts the visual timeout, then its end", async () => {
      const setVisualPending = jest.fn();
      const pull = deferred();
      const { context, cloudSync } = setup({
        setVisualPending,
        visualConfig: { visualPendingTimeout: 50 },
      });
      cloudSync.pull.mockReturnValue(pull.promise);

      const cycle = runCycle(context);
      jest.advanceTimersByTime(49);
      expect(setVisualPending).not.toHaveBeenCalled();
      jest.advanceTimersByTime(1);
      expect(setVisualPending).toHaveBeenLastCalledWith(true);

      pull.finish();
      await cycle;
      expect(setVisualPending).toHaveBeenLastCalledWith(false);
    });

    it("drops the pending indicator of a loop that stopped before the timeout", async () => {
      const setVisualPending = jest.fn();
      const { context, cloudSync } = setup({
        setVisualPending,
        visualConfig: { visualPendingTimeout: 50 },
      });
      cloudSync.pull.mockReturnValue(deferred().promise);

      void runCycle(context);
      stopLoop(context);
      jest.advanceTimersByTime(5000);

      expect(setVisualPending).not.toHaveBeenCalled();
      expect(context.visualTimeout).toBeNull();
    });

    it("keeps the loop that replaced a stopped one from showing the stopped loop's indicator", async () => {
      const setVisualPending = jest.fn();
      const stopped = setup({ setVisualPending, visualConfig: { visualPendingTimeout: 50 } });
      stopped.cloudSync.pull.mockReturnValue(deferred().promise);
      void runCycle(stopped.context);
      stopLoop(stopped.context);

      const replacement = setup({ setVisualPending, visualConfig: { visualPendingTimeout: 50 } });
      await runCycle(replacement.context);
      setVisualPending.mockClear();
      jest.advanceTimersByTime(5000);

      expect(setVisualPending).not.toHaveBeenCalled();
    });

    it("keeps a stopped loop's cycle end from hiding the indicator of the loop that replaced it", async () => {
      const setVisualPending = jest.fn();
      const stoppedPull = deferred();
      const stopped = setup({ setVisualPending, visualConfig: { visualPendingTimeout: 50 } });
      stopped.cloudSync.pull.mockReturnValue(stoppedPull.promise);
      const stoppedCycle = runCycle(stopped.context);
      stopLoop(stopped.context);

      const replacementPull = deferred();
      const replacement = setup({ setVisualPending, visualConfig: { visualPendingTimeout: 50 } });
      replacement.cloudSync.pull.mockReturnValue(replacementPull.promise);
      const replacementCycle = runCycle(replacement.context);
      jest.advanceTimersByTime(50);
      expect(setVisualPending).toHaveBeenLastCalledWith(true);

      stoppedPull.finish();
      await stoppedCycle;
      expect(setVisualPending).toHaveBeenLastCalledWith(true);

      replacementPull.finish();
      await replacementCycle;
      expect(setVisualPending).toHaveBeenLastCalledWith(false);
    });

    it("never reports pending for a cycle shorter than the timeout", async () => {
      const setVisualPending = jest.fn();
      const { context } = setup({ setVisualPending });
      await runCycle(context);
      jest.advanceTimersByTime(5000);
      expect(setVisualPending.mock.calls).toEqual([[false]]);
    });
  });
});

describe("routeCycleError", () => {
  it.each([
    ["a removal", new KeyRingMemberRemovedError()],
    ["an outdated error", Object.assign(new Error("old"), { name: "TrustchainOutdated" })],
  ])("asks for a refresh on %s, even after the loop stopped", async (_label, error) => {
    const { context, params } = setup();
    stopLoop(context);
    await routeCycleError(context, error);
    expect(params.onRefreshNeeded).toHaveBeenCalledTimes(1);
    expect(params.onError).not.toHaveBeenCalled();
  });

  it.each([
    ["a removal", new KeyRingMemberRemovedError()],
    ["an outdated error", Object.assign(new Error("old"), { name: "TrustchainOutdated" })],
  ])("reports a refresh that fails after %s to onError", async (_label, error) => {
    const refreshFailure = new Error("tree unreachable");
    const { context, params } = setup({
      onRefreshNeeded: jest.fn().mockRejectedValue(refreshFailure),
    });
    await expect(routeCycleError(context, error)).resolves.toBeUndefined();
    expect(params.onError).toHaveBeenCalledTimes(1);
    expect(params.onError).toHaveBeenCalledWith(refreshFailure);
  });

  it("keeps a failed refresh inside the cycle and frees the guard", async () => {
    const refreshFailure = new Error("tree unreachable");
    const { context, cloudSync, params } = setup({
      onRefreshNeeded: jest.fn().mockRejectedValue(refreshFailure),
    });
    cloudSync.pull.mockRejectedValue(new KeyRingMemberRemovedError());
    await expect(runCycle(context)).resolves.toBeUndefined();
    expect(params.onError).toHaveBeenCalledWith(refreshFailure);
    expect(context.pending).toBe(false);
  });

  it("reports a failed refresh of a stopped loop nowhere", async () => {
    const { context, params } = setup({
      onRefreshNeeded: jest.fn().mockRejectedValue(new Error("tree unreachable")),
    });
    stopLoop(context);
    await routeCycleError(context, new KeyRingMemberRemovedError());
    expect(params.onError).not.toHaveBeenCalled();
  });

  it("hands any other error to onError", async () => {
    const error = new Error("boom");
    const { context, params } = setup();
    await routeCycleError(context, error);
    expect(params.onError).toHaveBeenCalledWith(error);
    expect(params.onRefreshNeeded).not.toHaveBeenCalled();
  });

  it("logs any other error without onError", async () => {
    const error = new Error("boom");
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const { context } = setup({ onError: undefined });
    await routeCycleError(context, error);
    expect(consoleError).toHaveBeenCalledWith(error);
    consoleError.mockRestore();
  });

  it("reports nothing once the loop stopped", async () => {
    const { context, params } = setup();
    stopLoop(context);
    await routeCycleError(context, new Error("late"));
    expect(params.onError).not.toHaveBeenCalled();
  });
});

describe("stopLoop", () => {
  it("aborts the signal the cycle in flight saves under", async () => {
    const { context, cloudSync } = setup();
    let seen: AbortSignal | undefined;
    cloudSync.pull.mockImplementation(async (_stream, options) => {
      seen = options?.signal;
    });
    await runCycle(context);
    expect(seen?.aborted).toBe(false);

    stopLoop(context);
    expect(seen?.aborted).toBe(true);
  });
});

describe("polling", () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("runs a cycle after the delay and schedules the next one at the polling interval", async () => {
    const { context, cloudSync } = setup({ watchConfig: { pollingInterval: 100 } });
    schedulePoll(context, 10);
    await jest.advanceTimersByTimeAsync(9);
    expect(cloudSync.pull).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    expect(cloudSync.pull).toHaveBeenCalledTimes(1);

    cloudSync.pull.mockClear();
    await jest.advanceTimersByTimeAsync(100);
    expect(cloudSync.pull).toHaveBeenCalledTimes(1);
    stopLoop(context);
  });

  it("moves the next poll to the debounce delay on a user intent", () => {
    const { context, cloudSync } = setup({
      watchConfig: { initialTimeout: 1000, userIntentDebounce: 20 },
    });
    schedulePoll(context, context.initialTimeout);
    debounceUserIntent(context);
    jest.advanceTimersByTime(20);
    expect(cloudSync.pull).toHaveBeenCalledTimes(1);
    stopLoop(context);
  });

  it("ignores a user intent after the loop stopped", () => {
    const { context, cloudSync } = setup({ watchConfig: { userIntentDebounce: 20 } });
    stopLoop(context);
    debounceUserIntent(context);
    jest.advanceTimersByTime(1000);
    expect(cloudSync.pull).not.toHaveBeenCalled();
  });

  it("stops the scheduled poll", () => {
    const { context, cloudSync } = setup();
    schedulePoll(context, 10);
    stopLoop(context);
    jest.advanceTimersByTime(60000);
    expect(cloudSync.pull).not.toHaveBeenCalled();
    expect(context.unsubscribed).toBe(true);
  });
});
