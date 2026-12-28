import type { UpdateEvent } from "@shared/cloud-sync";
import {
  createCloudSyncCallContext,
  destroyWithGuard,
  runWithSignal,
  saveUnderSignal,
  saveUnlessDeletionSuperseded,
} from "../cloudSync/keyRingCloudSync.internals";

type Doc = { value: string };

function deferred() {
  const call: { finish: () => void; promise: Promise<void> } = {
    finish: () => undefined,
    promise: Promise.resolve(),
  };
  call.promise = new Promise<void>(resolve => {
    call.finish = resolve;
  });
  return call;
}

describe("createCloudSyncCallContext", () => {
  it("starts with no call in flight", () => {
    expect(createCloudSyncCallContext()).toEqual({
      callInFlight: false,
      signalInFlight: undefined,
    });
  });
});

describe("runWithSignal", () => {
  it("holds the signal while the call runs and releases it after", async () => {
    const context = createCloudSyncCallContext();
    const signal = new AbortController().signal;
    const call = deferred();

    const running = runWithSignal(context, signal, () => call.promise);
    expect(context).toEqual({ callInFlight: true, signalInFlight: signal });

    call.finish();
    await running;
    expect(context).toEqual({ callInFlight: false, signalInFlight: undefined });
  });

  it("releases the signal when the call throws, and rethrows", async () => {
    const context = createCloudSyncCallContext();
    const failure = new Error("down");

    await expect(
      runWithSignal(context, new AbortController().signal, async () => {
        throw failure;
      }),
    ).rejects.toBe(failure);

    expect(context).toEqual({ callInFlight: false, signalInFlight: undefined });
  });

  it("rejects a second call while the first is in flight, and keeps the signal of the first", async () => {
    const context = createCloudSyncCallContext();
    const first = new AbortController().signal;
    const firstCall = deferred();
    const secondCall = jest.fn(async () => undefined);

    const running = runWithSignal(context, first, () => firstCall.promise);
    await expect(runWithSignal(context, new AbortController().signal, secondCall)).rejects.toThrow(
      "locked",
    );

    expect(secondCall).not.toHaveBeenCalled();
    expect(context).toEqual({ callInFlight: true, signalInFlight: first });
    firstCall.finish();
    await running;
    expect(context.callInFlight).toBe(false);
  });

  it("rejects a second call that starts as the first settles, before it is released", async () => {
    const context = createCloudSyncCallContext();
    const firstCall = deferred();
    const secondCall = jest.fn(async () => undefined);

    const running = runWithSignal(context, undefined, () => firstCall.promise);
    firstCall.finish();
    await expect(runWithSignal(context, undefined, secondCall)).rejects.toThrow("locked");
    await running;

    expect(secondCall).not.toHaveBeenCalled();
  });

  it("runs a call without a signal", async () => {
    const context = createCloudSyncCallContext();
    await runWithSignal(context, undefined, async () => {
      expect(context).toEqual({ callInFlight: true, signalInFlight: undefined });
    });
  });
});

describe("saveUnderSignal", () => {
  const event = { type: "pushed-data", data: { value: "doc" }, version: 2 } as const;

  it("saves the event under the signal of the call in flight", async () => {
    const context = createCloudSyncCallContext();
    const signal = new AbortController().signal;
    const save = jest.fn(async () => {});
    await runWithSignal(context, signal, () => saveUnderSignal<Doc>(context, save, event));
    expect(save).toHaveBeenCalledWith(event, { signal });
  });

  it("saves under no signal when no call holds one", async () => {
    const context = createCloudSyncCallContext();
    const save = jest.fn(async () => {});
    await saveUnderSignal<Doc>(context, save, event);
    expect(save).toHaveBeenCalledWith(event, { signal: undefined });
  });

  it("saves nothing when the signal aborted", async () => {
    const context = createCloudSyncCallContext();
    const controller = new AbortController();
    const save = jest.fn(async () => {});
    await runWithSignal(context, controller.signal, async () => {
      controller.abort();
      await saveUnderSignal<Doc>(context, save, event);
    });
    expect(save).not.toHaveBeenCalled();
  });
});

const deletion: UpdateEvent<Doc> = { type: "deleted-data" };
const pushed: UpdateEvent<Doc> = { type: "pushed-data", data: { value: "a" }, version: 2 };
const superseded = () => false;

describe("saveUnlessDeletionSuperseded", () => {
  it("should save every update when no deletion runs", async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const context = createCloudSyncCallContext();

    await saveUnlessDeletionSuperseded(context, deletion, save);
    await saveUnlessDeletionSuperseded(context, pushed, save);

    expect(save).toHaveBeenCalledTimes(2);
  });

  it("should skip the deletion of a superseded destroy, and only that update", async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const context = { ...createCloudSyncCallContext(), deletionGuard: superseded };

    await saveUnlessDeletionSuperseded(context, deletion, save);
    await saveUnlessDeletionSuperseded(context, pushed, save);

    expect(save).toHaveBeenCalledTimes(1);
  });

  it("should save the deletion of a destroy that is still current", async () => {
    const save = jest.fn().mockResolvedValue(undefined);
    const context = { ...createCloudSyncCallContext(), deletionGuard: () => true };

    await saveUnlessDeletionSuperseded(context, deletion, save);

    expect(save).toHaveBeenCalledTimes(1);
  });
});

describe("destroyWithGuard", () => {
  it("should hold the guard while the deletion runs, then drop it", async () => {
    const context = createCloudSyncCallContext();
    let duringRun: unknown;

    await destroyWithGuard(context, superseded, async () => {
      duringRun = context.deletionGuard;
    });

    expect(duringRun).toBe(superseded);
    expect(context.deletionGuard).toBeUndefined();
  });

  it("should drop the guard when the deletion fails", async () => {
    const context = createCloudSyncCallContext();

    await expect(
      destroyWithGuard(context, superseded, () => Promise.reject(new Error("down"))),
    ).rejects.toThrow("down");

    expect(context.deletionGuard).toBeUndefined();
  });

  it("should keep the guard of the deletion in flight when runWithSignal rejects a second call", async () => {
    const context = createCloudSyncCallContext();
    const call = deferred();
    const first = runWithSignal(context, undefined, () =>
      destroyWithGuard(context, superseded, () => call.promise),
    );

    await expect(
      runWithSignal(context, undefined, () =>
        destroyWithGuard(
          context,
          () => true,
          () => Promise.resolve(),
        ),
      ),
    ).rejects.toThrow("locked");

    expect(context.deletionGuard).toBe(superseded);
    call.finish();
    await first;
    expect(context.deletionGuard).toBeUndefined();
  });
});
