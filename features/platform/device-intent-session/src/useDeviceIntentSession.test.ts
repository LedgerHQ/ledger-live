/**
 * @jest-environment jsdom
 */
import { act, renderHook, waitFor } from "@testing-library/react";
import { EMPTY } from "rxjs";
import type { Intent } from "@features/platform-device-intent";
import {
  useDeviceIntentSession,
  type DeviceIntentSessionEvent,
  type DeviceIntentSessionOutcomes,
} from "./useDeviceIntentSession";

type JobState = { type: "verifying" } | { type: "verified" } | { type: "mismatch" };
type JobResult = "verified" | "mismatch" | "refused";
type Outcome = "verified" | "mismatch" | "dismissed" | "setupFailed";
type SetupInput = { appName: string };
type TestIntent = Intent<JobState, undefined, undefined, JobResult>;

const SETUP_INPUT: SetupInput = { appName: "Ethereum" };

const RESULT_OUTCOMES: Partial<Record<JobResult, Outcome>> = {
  verified: "verified",
  mismatch: "mismatch",
};

function makeIntent(
  uuid: string,
  onResult?: (result: JobResult) => void,
  job: TestIntent["job"] = () => EMPTY,
): TestIntent {
  return {
    label: "test-intent",
    requiresConnectedDevice: true,
    delegateDeviceLockStateHandlingToExecutor: true,
    job,
    component: () => null,
    uuid,
    input: undefined,
    onResult,
  };
}

function intentReportingTo(onResult?: (result: JobResult) => void) {
  const reportedByAttempt: Array<(result: JobResult) => void> = [];
  return {
    intent: makeIntent("test-intent-uuid", onResult, params => {
      reportedByAttempt.push(params.onResult);
      return EMPTY;
    }),
    reportedByAttempt,
  };
}

function resultFrom(reportedByAttempt: Array<(result: JobResult) => void>, attempt: number) {
  const reportResult = reportedByAttempt[attempt];
  if (reportResult === undefined) throw new Error(`attempt ${attempt} received no result callback`);
  return reportResult;
}

const intent = makeIntent("test-intent-uuid");

const outcomes: DeviceIntentSessionOutcomes<JobState, JobResult, Outcome> = {
  fromResult: result => RESULT_OUTCOMES[result],
  fromUserCancel: lastJobState => (lastJobState?.type === "mismatch" ? "mismatch" : "dismissed"),
  setupFailed: "setupFailed",
};

type HookProps = Readonly<{
  buildSetupInput: () => Promise<SetupInput>;
  intent: TestIntent;
}>;

function deferredSetupInput() {
  const deferred: { resolve?: (input: SetupInput) => void } = {};
  return {
    buildSetupInput: () =>
      new Promise<SetupInput>(resolve => {
        deferred.resolve = resolve;
      }),
    resolve: (input: SetupInput) => deferred.resolve?.(input),
  };
}

function setup({
  buildSetupInput = () => Promise.resolve(SETUP_INPUT),
  intent: hostIntent = intent,
}: Partial<HookProps> = {}) {
  const onExit = jest.fn<void, [Outcome]>();
  const onTrack = jest.fn<void, [DeviceIntentSessionEvent<JobState>]>();
  const onReady = jest.fn();
  const hook = renderHook(
    (props: HookProps) =>
      useDeviceIntentSession({
        ...props,
        intentComponentExtraProps: undefined,
        outcomes,
        onExit,
        onTrack,
        onReady,
      }),
    { initialProps: { buildSetupInput, intent: hostIntent } },
  );
  return { ...hook, onExit, onTrack, onReady };
}

async function renderReady(options?: Partial<HookProps>) {
  const rendered = setup(options);
  await waitFor(() => expect(rendered.result.current).toBeDefined());
  return rendered;
}

function executorProps(result: ReturnType<typeof setup>["result"]) {
  if (result.current === undefined) throw new Error("session is not ready");
  return result.current;
}

function startJob(result: ReturnType<typeof setup>["result"]) {
  act(() => {
    executorProps(result).intent.job({
      deviceConnectionResult: undefined as never,
      deviceExtractedContext: undefined as never,
      input: undefined,
      onResult: () => undefined,
    });
  });
}

describe("useDeviceIntentSession", () => {
  it("returns no executor props until the setup input is built", async () => {
    const setupInput = deferredSetupInput();
    const { result, onReady } = setup({ buildSetupInput: setupInput.buildSetupInput });

    expect(result.current).toBeUndefined();
    expect(onReady).not.toHaveBeenCalled();

    await act(async () => setupInput.resolve(SETUP_INPUT));

    expect(result.current).toBeDefined();
    expect(onReady).toHaveBeenCalledTimes(1);
  });

  it("maps the setup input, intent and defaults to the executor props", async () => {
    const { result } = await renderReady();

    expect(result.current).toEqual({
      enabled: true,
      deviceConnectionParams: { acceptedDeviceModelIds: [] },
      deviceInitializationInput: SETUP_INPUT,
      intent: expect.objectContaining({ uuid: "test-intent-uuid" }),
      intentComponentExtraProps: undefined,
      onIntentJobStateChanged: expect.any(Function),
      onIntentJobComplete: expect.any(Function),
      onIntentJobError: expect.any(Function),
      onUserCancel: expect.any(Function),
    });
  });

  it("keeps the mount-time intent and setup input when the host passes new ones", async () => {
    const buildSetupInput = jest.fn(() => Promise.resolve(SETUP_INPUT));
    const { result, rerender } = await renderReady({ buildSetupInput });
    const propsBefore = result.current;

    rerender({
      buildSetupInput: () => Promise.resolve({ appName: "Bitcoin" }),
      intent: makeIntent("other-intent-uuid"),
    });

    expect(buildSetupInput).toHaveBeenCalledTimes(1);
    expect(result.current).toBe(propsBefore);
  });

  it("forwards each reported result to the intent's own onResult", async () => {
    const onResult = jest.fn<void, [JobResult]>();
    const { result } = await renderReady({ intent: makeIntent("test-intent-uuid", onResult) });

    act(() => executorProps(result).intent.onResult?.("refused"));

    expect(onResult).toHaveBeenCalledWith("refused");
  });

  it("waits for the job to complete before exiting with the outcome of its result", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).intent.onResult?.("verified"));

    expect(onExit).not.toHaveBeenCalled();

    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith("verified");
  });

  it("exits with the last mapped result when the job reports more than one", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).intent.onResult?.("mismatch"));
    act(() => executorProps(result).intent.onResult?.("verified"));
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith("verified");
  });

  it("keeps the session open when a later result callback throws", async () => {
    let callbackCount = 0;
    const onResult = jest.fn<void, [JobResult]>(() => {
      callbackCount += 1;
      if (callbackCount === 2) throw new Error("host failed");
    });
    const { intent: hostIntent, reportedByAttempt } = intentReportingTo(onResult);
    const { result, onExit } = await renderReady({ intent: hostIntent });

    startJob(result);
    const reportResult = resultFrom(reportedByAttempt, 0);
    act(() => reportResult("verified"));
    expect(() => reportResult("mismatch")).toThrow("host failed");
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onResult).toHaveBeenCalledTimes(2);
    expect(onExit).not.toHaveBeenCalled();
  });

  it("keeps the session open when a previous attempt reports after the job restarts", async () => {
    const onResult = jest.fn<void, [JobResult]>();
    const { intent: hostIntent, reportedByAttempt } = intentReportingTo(onResult);
    const { result, onExit } = await renderReady({ intent: hostIntent });

    startJob(result);
    const reportPreviousAttempt = resultFrom(reportedByAttempt, 0);
    act(() => reportPreviousAttempt("verified"));
    startJob(result);
    act(() => reportPreviousAttempt("verified"));
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onResult).toHaveBeenCalledTimes(2);
    expect(onExit).not.toHaveBeenCalled();
  });

  it("exits with the current attempt's result when a previous attempt reports again", async () => {
    const onResult = jest.fn<void, [JobResult]>();
    const { intent: hostIntent, reportedByAttempt } = intentReportingTo(onResult);
    const { result, onExit } = await renderReady({ intent: hostIntent });

    startJob(result);
    const reportPreviousAttempt = resultFrom(reportedByAttempt, 0);
    act(() => reportPreviousAttempt("verified"));
    startJob(result);
    const reportCurrentAttempt = resultFrom(reportedByAttempt, 1);
    act(() => reportCurrentAttempt("mismatch"));
    act(() => reportPreviousAttempt("verified"));
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onResult).toHaveBeenNthCalledWith(1, "verified");
    expect(onResult).toHaveBeenNthCalledWith(2, "mismatch");
    expect(onResult).toHaveBeenNthCalledWith(3, "verified");
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith("mismatch");
  });

  it("keeps the session open when the intent's onResult throws and the job then completes", async () => {
    const onResult = jest.fn<void, [JobResult]>(() => {
      throw new Error("host failed");
    });
    const { result, onExit } = await renderReady({
      intent: makeIntent("test-intent-uuid", onResult),
    });

    expect(() => executorProps(result).intent.onResult?.("verified")).toThrow("host failed");
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onResult).toHaveBeenCalledWith("verified");
    expect(onExit).not.toHaveBeenCalled();
  });

  it("stays open when a reconnect completes after a disconnect dropped the previous result", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).intent.onResult?.("verified"));
    startJob(result);
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onExit).not.toHaveBeenCalled();
  });

  it("exits with the result reported after the job restarts", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).intent.onResult?.("verified"));
    startJob(result);
    act(() => executorProps(result).intent.onResult?.("mismatch"));
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith("mismatch");
  });

  it("stays open when a retry completes after the job errored on a reported result", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).intent.onResult?.("verified"));
    act(() => executorProps(result).onIntentJobError?.(new Error("disconnected")));
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onExit).not.toHaveBeenCalled();
  });

  it("exits with the result reported after a job error", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).intent.onResult?.("verified"));
    act(() => executorProps(result).onIntentJobError?.(new Error("disconnected")));
    act(() => executorProps(result).intent.onResult?.("mismatch"));
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith("mismatch");
  });

  it("keeps the session open when the job completes on a result that maps to no outcome", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).intent.onResult?.("refused"));
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onExit).not.toHaveBeenCalled();
  });

  it("exits with the outcome of the last job state when the user cancels", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).onIntentJobStateChanged?.({ type: "mismatch" }));
    act(() => executorProps(result).onUserCancel());

    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith("mismatch");
  });

  it("exits as dismissed when the user cancels before the job emits", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).onUserCancel());

    expect(onExit).toHaveBeenCalledWith("dismissed");
  });

  it("exits once even when the job completes and the user then cancels", async () => {
    const { result, onExit } = await renderReady();

    act(() => executorProps(result).intent.onResult?.("verified"));
    act(() => executorProps(result).onIntentJobComplete?.());
    act(() => executorProps(result).onUserCancel());

    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it("ignores job states, results and completion after the session exited", async () => {
    const onResult = jest.fn<void, [JobResult]>();
    const { result, onExit, onTrack } = await renderReady({
      intent: makeIntent("test-intent-uuid", onResult),
    });

    act(() => executorProps(result).onUserCancel());
    onTrack.mockClear();
    act(() => executorProps(result).onIntentJobStateChanged?.({ type: "verified" }));
    act(() => executorProps(result).intent.onResult?.("verified"));
    act(() => executorProps(result).onIntentJobComplete?.());

    expect(onTrack).not.toHaveBeenCalled();
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith("dismissed");
    expect(onResult).toHaveBeenCalledWith("verified");
  });

  it("tracks every job state and the user cancellation with the last job state", async () => {
    const { result, onTrack } = await renderReady();

    act(() => executorProps(result).onIntentJobStateChanged?.({ type: "verifying" }));
    act(() => executorProps(result).onIntentJobStateChanged?.({ type: "mismatch" }));
    act(() => executorProps(result).onUserCancel());

    expect(onTrack.mock.calls.map(([event]) => event)).toEqual([
      { type: "jobStateChanged", jobState: { type: "verifying" } },
      { type: "jobStateChanged", jobState: { type: "mismatch" } },
      { type: "userCancelled", lastJobState: { type: "mismatch" } },
    ]);
  });

  it("exits with the setup failure outcome when the setup input cannot be built", async () => {
    const { result, onExit, onReady } = setup({
      buildSetupInput: () => Promise.reject(new Error("no device app")),
    });

    await waitFor(() => expect(onExit).toHaveBeenCalledWith("setupFailed"));

    expect(result.current).toBeUndefined();
    expect(onReady).not.toHaveBeenCalled();
  });

  it("ignores a setup result that resolves after unmount", async () => {
    const setupInput = deferredSetupInput();
    const { unmount, onReady } = setup({ buildSetupInput: setupInput.buildSetupInput });

    unmount();
    await act(async () => setupInput.resolve(SETUP_INPUT));

    expect(onReady).not.toHaveBeenCalled();
  });
});
