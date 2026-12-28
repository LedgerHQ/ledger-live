import { z } from "zod";
import { KeyRingTreeIdSchema } from "@domain/entity-key-ring";
import type { CloudSyncDataManager } from "@shared/cloud-sync-module";
import { KeyRingMemberRemovedError, type KeyRingStream } from "@features/platform-key-ring";
import type { KeyRingCloudSync } from "../cloudSync/keyRingCloudSync";
import {
  createWatchLoopContext,
  debounceUserIntent,
  refreshKeyTree,
  reportLoopError,
  routeLoopError,
  routeNotificationError,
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
  const pull: { finish: () => void; fail: (error: Error) => void; promise: Promise<void> } = {
    finish: () => undefined,
    fail: () => undefined,
    promise: Promise.resolve(),
  };
  pull.promise = new Promise<void>((resolve, reject) => {
    pull.finish = resolve;
    pull.fail = reject;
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
      refreshing: false,
      refreshQueued: false,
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

describe("routeLoopError", () => {
  it.each([
    ["a removal", new KeyRingMemberRemovedError()],
    ["an outdated error", Object.assign(new Error("old"), { name: "TrustchainOutdated" })],
  ])("asks for a refresh on %s", async (_label, error) => {
    const { context, params } = setup();
    await routeLoopError(context, error);
    expect(params.onRefreshNeeded).toHaveBeenCalledTimes(1);
    expect(params.onError).not.toHaveBeenCalled();
  });

  it.each([
    ["a removal", new KeyRingMemberRemovedError()],
    ["an outdated error", Object.assign(new Error("old"), { name: "TrustchainOutdated" })],
  ])("starts no refresh on %s once the loop stopped", async (_label, error) => {
    const { context, params } = setup();
    stopLoop(context);
    await routeLoopError(context, error);
    expect(params.onRefreshNeeded).not.toHaveBeenCalled();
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
    await expect(routeLoopError(context, error)).resolves.toBeUndefined();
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

  it("hands any other error to onError", async () => {
    const error = new Error("boom");
    const { context, params } = setup();
    await routeLoopError(context, error);
    expect(params.onError).toHaveBeenCalledWith(error);
    expect(params.onRefreshNeeded).not.toHaveBeenCalled();
  });

  it("reports nothing once the loop stopped", async () => {
    const { context, params } = setup();
    stopLoop(context);
    await routeLoopError(context, new Error("late"));
    expect(params.onError).not.toHaveBeenCalled();
  });
});

describe("routeNotificationError", () => {
  const outdated = Object.assign(new Error("old"), { name: "TrustchainOutdated" });

  it("asks for a refresh at once when no cycle runs", async () => {
    const { context, params } = setup();
    await routeNotificationError(context, outdated);
    expect(params.onRefreshNeeded).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["a removal", new KeyRingMemberRemovedError()],
    ["an outdated error", outdated],
  ])("starts the refresh on %s only after the cycle in flight pushed", async (_label, error) => {
    const pull = deferred();
    const calls: string[] = [];
    const { context, cloudSync, params } = setup({
      latestDistantStateSelector: () => ({ value: "old" }),
      onRefreshNeeded: jest.fn(async () => {
        calls.push("refresh");
      }),
    });
    cloudSync.pull.mockReturnValue(pull.promise);
    cloudSync.push.mockImplementation(async () => {
      calls.push("push");
    });

    const cycle = runCycle(context);
    await routeNotificationError(context, error);
    expect(params.onRefreshNeeded).not.toHaveBeenCalled();
    expect(context.refreshQueued).toBe(true);

    pull.finish();
    await cycle;
    expect(calls).toEqual(["push", "refresh"]);
    expect(context.refreshQueued).toBe(false);
  });

  it("runs one refresh when the cycle in flight also asks for one", async () => {
    const pull = deferred();
    const { context, cloudSync, params } = setup();
    cloudSync.pull.mockReturnValue(pull.promise);

    const cycle = runCycle(context);
    await routeNotificationError(context, outdated);
    pull.fail(new KeyRingMemberRemovedError());
    await cycle;

    expect(params.onRefreshNeeded).toHaveBeenCalledTimes(1);
    expect(context.refreshQueued).toBe(false);
  });

  it("drops the queued refresh when the loop stops during the cycle", async () => {
    const pull = deferred();
    const { context, cloudSync, params } = setup();
    cloudSync.pull.mockReturnValue(pull.promise);

    const cycle = runCycle(context);
    await routeNotificationError(context, outdated);
    stopLoop(context);
    pull.finish();
    await cycle;

    expect(params.onRefreshNeeded).not.toHaveBeenCalled();
  });

  it("reports any other error at once, even during a cycle", async () => {
    const error = new Error("socket closed");
    const { context, cloudSync, params } = setup();
    cloudSync.pull.mockReturnValue(deferred().promise);

    void runCycle(context);
    await routeNotificationError(context, error);

    expect(params.onError).toHaveBeenCalledWith(error);
    expect(context.refreshQueued).toBe(false);
  });
});

describe("refreshKeyTree", () => {
  it("runs one refresh at a time and frees the guard once it settles", async () => {
    const refresh = deferred();
    const { context, params } = setup({ onRefreshNeeded: jest.fn(() => refresh.promise) });
    const first = refreshKeyTree(context);
    await refreshKeyTree(context);
    expect(params.onRefreshNeeded).toHaveBeenCalledTimes(1);
    expect(context.refreshing).toBe(true);

    refresh.finish();
    await first;
    expect(context.refreshing).toBe(false);
  });

  it("starts no cycle while a refresh runs", async () => {
    const refresh = deferred();
    const { context, cloudSync } = setup({ onRefreshNeeded: jest.fn(() => refresh.promise) });
    const refreshing = refreshKeyTree(context);
    await runCycle(context);
    expect(cloudSync.pull).not.toHaveBeenCalled();

    refresh.finish();
    await refreshing;
    await runCycle(context);
    expect(cloudSync.pull).toHaveBeenCalledTimes(1);
  });

  it("reports nowhere a refresh that fails after the loop stopped", async () => {
    const refresh = deferred();
    const { context, params } = setup({
      onRefreshNeeded: jest.fn(async () => {
        await refresh.promise;
        throw new Error("tree unreachable");
      }),
    });
    const refreshing = refreshKeyTree(context);
    stopLoop(context);
    refresh.finish();
    await refreshing;
    expect(params.onError).not.toHaveBeenCalled();
  });

  it("runs no cycle after a refresh that succeeds once the loop stopped", async () => {
    const refresh = deferred();
    const { context, cloudSync } = setup({ onRefreshNeeded: jest.fn(() => refresh.promise) });
    const refreshing = refreshKeyTree(context);
    stopLoop(context);
    refresh.finish();
    await refreshing;
    await runCycle(context);
    expect(cloudSync.pull).not.toHaveBeenCalled();
  });
});

describe("reportLoopError", () => {
  it("hands the error to onError", () => {
    const error = new Error("boom");
    const { context, params } = setup();
    reportLoopError(context, error);
    expect(params.onError).toHaveBeenCalledWith(error);
  });

  it("reports nothing once the loop stopped", () => {
    const { context, params } = setup();
    stopLoop(context);
    reportLoopError(context, new Error("late"));
    expect(params.onError).not.toHaveBeenCalled();
  });

  it("logs the error without onError", () => {
    const error = new Error("boom");
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => undefined);
    const { context } = setup({ onError: undefined });
    reportLoopError(context, error);
    expect(consoleError).toHaveBeenCalledWith(error);
    consoleError.mockRestore();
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
