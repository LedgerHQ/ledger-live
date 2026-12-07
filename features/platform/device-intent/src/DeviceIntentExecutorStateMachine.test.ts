import { of, NEVER, Subject, throwError, Observable } from "rxjs";
import {
  DefaultDeviceIntentExecutorStateMachine,
  type StateMachineListeners,
} from "./DeviceIntentExecutorStateMachine";
import type { Intent, Job } from "./core";
import { ReinitializeDuringExecutionError, SetIntentDuringExecutionError } from "./errors";
import type { ExecutorState } from "./executor";
import {
  makeExtractedContext,
  makeIntent as makeBaseIntent,
  makeConnectionResult,
  flushMicrotasks,
  makeControllableDeviceInitializer,
  type ControllableDeviceInitializer,
} from "./__tests__/test-utils";

// ---- Test helpers ----

type TestJobState = { step: "running" } | { step: "done" };

const makeIntent = (job: Job<unknown, unknown> = () => NEVER) => makeBaseIntent({ job });

function makeListeners(): StateMachineListeners<unknown, unknown, unknown> & {
  executorStates: ExecutorState[];
  deviceInitializerJobStates: unknown[];
  jobStates: unknown[];
  jobCompletes: Intent<unknown, unknown, unknown>[];
  jobErrors: Array<{ intent: Intent<unknown, unknown, unknown>; error: unknown }>;
} {
  const executorStates: ExecutorState[] = [];
  const deviceInitializerJobStates: unknown[] = [];
  const jobStates: unknown[] = [];
  const jobCompletes: Intent<unknown, unknown, unknown>[] = [];
  const jobErrors: Array<{ intent: Intent<unknown, unknown, unknown>; error: unknown }> = [];
  return {
    executorStates,
    deviceInitializerJobStates,
    jobStates,
    jobCompletes,
    jobErrors,
    onExecutorStateChanged: jest.fn((state: ExecutorState) => {
      executorStates.push(state);
    }),
    onDeviceInitializerJobStateChanged: jest.fn((jobState: unknown) => {
      deviceInitializerJobStates.push(jobState);
    }),
    onIntentJobStateChanged: jest.fn(
      (_intent: Intent<unknown, unknown, unknown>, jobState: unknown) => {
        jobStates.push(jobState);
      },
    ),
    onIntentJobComplete: jest.fn((intent: Intent<unknown, unknown, unknown>) => {
      jobCompletes.push(intent);
    }),
    onIntentJobError: jest.fn((intent: Intent<unknown, unknown, unknown>, error: unknown) => {
      jobErrors.push({ intent, error });
    }),
  };
}

const deviceInitializers = new WeakMap<object, ControllableDeviceInitializer>();

function constructSM<JobState, Input, ExtraProps, Result = undefined>(
  params: Omit<
    ConstructorParameters<
      typeof DefaultDeviceIntentExecutorStateMachine<JobState, Input, ExtraProps, Result>
    >[0],
    "runDeviceInitializer"
  >,
) {
  const deviceInitializer = makeControllableDeviceInitializer();
  const sm = new DefaultDeviceIntentExecutorStateMachine<JobState, Input, ExtraProps, Result>({
    ...params,
    runDeviceInitializer: deviceInitializer.runner,
  });
  deviceInitializers.set(sm, deviceInitializer);
  return sm;
}

function deviceInitializerOf(sm: object): ControllableDeviceInitializer {
  return deviceInitializers.get(sm)!;
}

function initializeDevice(sm: object, extractedContext = makeExtractedContext()) {
  deviceInitializerOf(sm).succeed(extractedContext);
}

function createSM(
  overrides: {
    job?: Job<unknown, unknown>;
    intent?: Intent<unknown, unknown, unknown>;
    listeners?: ReturnType<typeof makeListeners>;
  } = {},
) {
  const listeners = overrides.listeners ?? makeListeners();
  const intent = overrides.intent ?? makeIntent(overrides.job);
  const sm = constructSM({
    deviceConnectionParams: { acceptedDeviceModelIds: [] },
    intent,
    listeners,
  });
  sm.start();
  return { sm, listeners };
}

function driveToExecution(
  sm: DefaultDeviceIntentExecutorStateMachine<unknown, unknown, unknown>,
  connectionResult = makeConnectionResult(),
  extractedContext = makeExtractedContext(),
) {
  sm.deviceConnected(connectionResult);
  initializeDevice(sm, extractedContext);
}

function lastExecutorState(listeners: ReturnType<typeof makeListeners>): ExecutorState | undefined {
  return listeners.executorStates[listeners.executorStates.length - 1];
}

// ---- Tests ----

describe("DeviceIntentExecutorStateMachine", () => {
  describe("SM lifecycle", () => {
    it("GIVEN the machine is constructed WHEN start is called THEN it emits connectingDevice", () => {
      // GIVEN
      const listeners = makeListeners();
      const sm = constructSM({
        deviceConnectionParams: { acceptedDeviceModelIds: [] },
        intent: makeIntent(),
        listeners,
      });

      // WHEN
      sm.start();

      // THEN
      expect(listeners.onExecutorStateChanged).toHaveBeenCalledWith({ type: "connectingDevice" });
      expect(lastExecutorState(listeners)).toEqual({ type: "connectingDevice" });
      sm.stop();
    });

    it("GIVEN the machine is constructed WHEN start has not been called THEN it does not emit connectingDevice", () => {
      // GIVEN
      const listeners = makeListeners();

      // WHEN
      const sm = constructSM({
        deviceConnectionParams: { acceptedDeviceModelIds: [] },
        intent: makeIntent(),
        listeners,
      });

      // THEN
      expect(listeners.onExecutorStateChanged).not.toHaveBeenCalled();
      sm.stop();
    });

    it("GIVEN the machine has already started WHEN start is called again THEN it throws", () => {
      // GIVEN
      const { sm } = createSM();

      // WHEN
      const startAgain = () => sm.start();

      // THEN
      expect(startAgain).toThrow("DeviceIntentExecutorStateMachine has already been started");
      sm.stop();
    });
  });

  describe("GIVEN the machine is in deviceConnection state", () => {
    it("WHEN DEVICE_CONNECTED is received THEN it transitions to initializingDeviceContext", () => {
      const { sm, listeners } = createSM();
      sm.deviceConnected(makeConnectionResult());
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });
      sm.stop();
    });

    it("WHEN DEVICE_CONNECTED is received THEN initializingDeviceContext carries the connectionResult", () => {
      const connectionResult = makeConnectionResult("session-xyz");
      const { sm, listeners } = createSM();
      sm.deviceConnected(connectionResult);
      expect(lastExecutorState(listeners)).toEqual({
        type: "initializingDeviceContext",
        connectionResult,
      });
      sm.stop();
    });
  });

  describe("GIVEN the machine has reached intentExecution", () => {
    it("THEN executingIntent carries both connectionResult and extractedContext", () => {
      const connectionResult = makeConnectionResult();
      const extractedContext = makeExtractedContext();
      const { sm, listeners } = createSM({ job: () => NEVER });
      driveToExecution(sm, connectionResult, extractedContext);
      expect(lastExecutorState(listeners)).toEqual({
        type: "executingIntent",
        connectionResult,
        extractedContext,
      });
      sm.stop();
    });

    it("WHEN the job errors THEN executingIntentError carries connectionResult and extractedContext too", () => {
      const connectionResult = makeConnectionResult();
      const extractedContext = makeExtractedContext();
      const jobError = new Error("job failed");
      const intent = makeIntent(() => throwError(() => jobError));
      const { sm, listeners } = createSM({ intent });
      driveToExecution(sm, connectionResult, extractedContext);
      expect(lastExecutorState(listeners)).toEqual({
        type: "executingIntentError",
        error: jobError,
        connectionResult,
        extractedContext,
      });
      sm.stop();
    });
  });

  describe("GIVEN the machine is in deviceDisconnected state", () => {
    it("WHEN RETRY is received THEN it transitions back to connectingDevice", () => {
      const { sm, listeners } = createSM();
      const connectionResult = makeConnectionResult();
      sm.deviceConnected(connectionResult);
      sm.deviceDisconnected();
      expect(lastExecutorState(listeners)).toEqual({
        type: "deviceDisconnected",
        device: connectionResult.connectedDevice,
      });

      sm.retry();
      expect(lastExecutorState(listeners)).toEqual({ type: "connectingDevice" });
      sm.stop();
    });
  });

  describe("GIVEN the machine is in deviceInitialization state", () => {
    it("THEN the device initializer job runs with the connection result", () => {
      // GIVEN
      const { sm } = createSM({ job: () => NEVER });
      const connectionResult = makeConnectionResult();

      // WHEN
      sm.deviceConnected(connectionResult);

      // THEN
      expect(deviceInitializerOf(sm).runs).toHaveLength(1);
      expect(deviceInitializerOf(sm).runs[0].params.deviceConnectionResult).toBe(connectionResult);
      sm.stop();
    });

    it("WHEN the device initializer job emits THEN the listener receives its state", () => {
      // GIVEN
      const { sm, listeners } = createSM({ job: () => NEVER });
      sm.deviceConnected(makeConnectionResult());

      // WHEN
      deviceInitializerOf(sm).emit({ step: "opening app" });

      // THEN
      expect(listeners.deviceInitializerJobStates).toEqual([{ step: "opening app" }]);
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });
      sm.stop();
    });

    it("WHEN the device initializer job reports the context THEN it transitions to executingIntent with it and stops the job", () => {
      // GIVEN
      const { sm, listeners } = createSM({ job: () => NEVER });
      const connectionResult = makeConnectionResult();
      const extractedContext = makeExtractedContext();
      sm.deviceConnected(connectionResult);

      // WHEN
      initializeDevice(sm, extractedContext);

      // THEN
      expect(lastExecutorState(listeners)).toEqual({
        type: "executingIntent",
        connectionResult,
        extractedContext,
      });
      expect(deviceInitializerOf(sm).runs[0].isStopped()).toBe(true);
      sm.stop();
    });

    it("WHEN the device initializer job completes without a context THEN it stays in initializingDeviceContext", () => {
      // GIVEN
      const { sm, listeners } = createSM({ job: () => NEVER });
      sm.deviceConnected(makeConnectionResult());

      // WHEN
      deviceInitializerOf(sm).runs[0].subscriber.complete();

      // THEN
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });
      sm.stop();
    });

    it("WHEN the device initializer job fails with a disconnection error THEN deviceDisconnected should carry the error", () => {
      // GIVEN
      const { sm, listeners } = createSM();
      const connectionResult = makeConnectionResult();
      const disconnectionError = { _tag: "SendApduEmptyResponseError" };
      sm.deviceConnected(connectionResult);

      // WHEN
      deviceInitializerOf(sm).fail(disconnectionError);

      // THEN
      expect(lastExecutorState(listeners)).toEqual({
        type: "deviceDisconnected",
        device: connectionResult.connectedDevice,
        error: disconnectionError,
      });
      sm.stop();
    });

    it("WHEN the device initializer job fails with another error THEN it transitions to invalidOperation with it", () => {
      // GIVEN
      const { sm, listeners } = createSM();
      const error = new Error("boom");
      sm.deviceConnected(makeConnectionResult());

      // WHEN
      deviceInitializerOf(sm).fail(error);

      // THEN
      expect(lastExecutorState(listeners)).toEqual({ type: "invalidOperation", error });
      sm.stop();
    });

    it("WHEN REINITIALIZE is received THEN it stops the device initializer job and runs it again", () => {
      // GIVEN
      const { sm, listeners } = createSM({ job: () => NEVER });
      sm.deviceConnected(makeConnectionResult());

      // WHEN
      sm.reinitialize();

      // THEN
      expect(deviceInitializerOf(sm).runs).toHaveLength(2);
      expect(deviceInitializerOf(sm).runs[0].isStopped()).toBe(true);
      expect(deviceInitializerOf(sm).runs[1].isStopped()).toBe(false);
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });
      sm.stop();
    });

    it("WHEN DEVICE_DISCONNECTED is received THEN it transitions to deviceDisconnected", () => {
      const { sm, listeners } = createSM();
      const connectionResult = makeConnectionResult();
      sm.deviceConnected(connectionResult);
      sm.deviceDisconnected();
      expect(lastExecutorState(listeners)).toEqual({
        type: "deviceDisconnected",
        device: connectionResult.connectedDevice,
      });
      sm.stop();
    });

    it("WHEN SET_INTENT is received THEN it stays in initializingDeviceContext without extra listener call", () => {
      const { sm, listeners } = createSM({ job: () => NEVER });
      sm.deviceConnected(makeConnectionResult());
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });
      const callCountBefore = (listeners.onExecutorStateChanged as jest.Mock).mock.calls.length;

      const newIntent = makeIntent(() => NEVER);
      sm.setIntent(newIntent);

      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });
      const callCountAfter = (listeners.onExecutorStateChanged as jest.Mock).mock.calls.length;
      expect(callCountAfter).toBe(callCountBefore);
      sm.stop();
    });
  });

  describe("GIVEN the machine is in intentExecution state", () => {
    it("THEN the job receives the correct parameters", () => {
      // GIVEN
      const connectionResult = makeConnectionResult();
      const extractedContext = makeExtractedContext();
      const jobInput = { amount: 42 };
      const jobSpy = jest.fn(() => of("done"));
      const intent: Intent<unknown, unknown, unknown> = {
        ...makeIntent(),
        job: jobSpy,
        input: jobInput,
      };
      const { sm } = createSM({ intent });

      // WHEN
      driveToExecution(sm, connectionResult, extractedContext);

      // THEN
      expect(jobSpy).toHaveBeenCalledWith({
        deviceConnectionResult: connectionResult,
        deviceExtractedContext: extractedContext,
        input: jobInput,
        onResult: expect.any(Function),
      });
      sm.stop();
    });

    it("WHEN the job emits values THEN onIntentJobStateChanged is called for each emission", async () => {
      const subject = new Subject<TestJobState>();
      const { sm, listeners } = createSM({ job: () => subject.asObservable() });
      driveToExecution(sm);
      expect(lastExecutorState(listeners)).toMatchObject({ type: "executingIntent" });

      subject.next({ step: "running" });
      await flushMicrotasks();
      expect(listeners.jobStates).toContainEqual({ step: "running" });

      subject.next({ step: "done" });
      await flushMicrotasks();
      expect(listeners.jobStates).toContainEqual({ step: "done" });

      sm.stop();
    });

    it("WHEN the job observable completes THEN onIntentJobComplete is called and it transitions to idle", async () => {
      const subject = new Subject<TestJobState>();
      const intent = makeIntent(() => subject.asObservable());
      const { sm, listeners } = createSM({ intent });
      driveToExecution(sm);

      subject.next({ step: "done" });
      subject.complete();
      await flushMicrotasks();

      expect(listeners.onIntentJobComplete).toHaveBeenCalledWith(intent);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });
      sm.stop();
    });

    it("WHEN the job completes synchronously THEN it transitions to idle", () => {
      const intent = makeIntent(() => of({ step: "done" as const }));
      const { sm, listeners } = createSM({ intent });
      driveToExecution(sm);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });
      expect(listeners.onIntentJobComplete).toHaveBeenCalledWith(intent);
      sm.stop();
    });

    it("WHEN the job observable errors THEN onIntentJobError is called and it transitions to executingIntentError", () => {
      const jobError = new Error("job failed");
      const intent = makeIntent(() => throwError(() => jobError));
      const { sm, listeners } = createSM({ intent });
      driveToExecution(sm);
      expect(lastExecutorState(listeners)).toMatchObject({
        type: "executingIntentError",
        error: jobError,
      });
      expect(listeners.onIntentJobError).toHaveBeenCalledWith(intent, jobError);
      sm.stop();
    });

    it("WHEN the job observable errors with a device disconnect THEN it transitions to deviceDisconnected with the error", () => {
      const jobError = { _tag: "DeviceDisconnectedWhileSendingError" };
      const intent = makeIntent(() => throwError(() => jobError));
      const connectionResult = makeConnectionResult();
      const { sm, listeners } = createSM({ intent });
      driveToExecution(sm, connectionResult);

      expect(lastExecutorState(listeners)).toEqual({
        type: "deviceDisconnected",
        device: connectionResult.connectedDevice,
        error: jobError,
      });
      expect(listeners.onIntentJobError).toHaveBeenCalledWith(intent, jobError);
      sm.stop();
    });

    it("WHEN DEVICE_DISCONNECTED is received THEN it transitions to deviceDisconnected", () => {
      const { sm, listeners } = createSM({ job: () => NEVER });
      const connectionResult = makeConnectionResult();
      driveToExecution(sm, connectionResult);
      sm.deviceDisconnected();
      expect(lastExecutorState(listeners)).toEqual({
        type: "deviceDisconnected",
        device: connectionResult.connectedDevice,
      });
      sm.stop();
    });

    it("WHEN SET_INTENT is received THEN it transitions to invalidOperation", () => {
      const originalIntent = makeIntent(() => NEVER);
      const { sm, listeners } = createSM({ intent: originalIntent });
      driveToExecution(sm);
      const newIntent = makeIntent(() => NEVER);
      sm.setIntent(newIntent);
      expect(lastExecutorState(listeners)).toEqual({
        type: "invalidOperation",
        error: expect.any(SetIntentDuringExecutionError),
      });
      sm.stop();
    });

    it("WHEN REINITIALIZE is received THEN it transitions to invalidOperation", () => {
      const originalIntent = makeIntent(() => NEVER);
      const { sm, listeners } = createSM({ intent: originalIntent });
      driveToExecution(sm);
      sm.reinitialize();
      expect(lastExecutorState(listeners)).toEqual({
        type: "invalidOperation",
        error: expect.any(ReinitializeDuringExecutionError),
      });
      sm.stop();
    });

    it("WHEN STOP_INTENT is received THEN it transitions to idle", () => {
      const { sm, listeners } = createSM({ job: () => NEVER });
      driveToExecution(sm);
      sm.stopIntent();
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });
      sm.stop();
    });

    it("WHEN DEVICE_DISCONNECTED is received THEN the job observable is auto-cancelled", async () => {
      let subscribed = false;
      let unsubscribed = false;
      const job = () =>
        new Observable<TestJobState>(() => {
          subscribed = true;
          return () => {
            unsubscribed = true;
          };
        });
      const { sm } = createSM({ job });
      driveToExecution(sm);
      await flushMicrotasks();
      expect(subscribed).toBe(true);
      expect(unsubscribed).toBe(false);

      sm.deviceDisconnected();
      await flushMicrotasks();
      expect(unsubscribed).toBe(true);
      sm.stop();
    });

    it("WHEN STOP_INTENT is received THEN the job observable is auto-cancelled", async () => {
      let subscribed = false;
      let unsubscribed = false;
      const job = () =>
        new Observable<TestJobState>(() => {
          subscribed = true;
          return () => {
            unsubscribed = true;
          };
        });
      const { sm } = createSM({ job });
      driveToExecution(sm);
      await flushMicrotasks();
      expect(subscribed).toBe(true);
      expect(unsubscribed).toBe(false);

      sm.stopIntent();
      await flushMicrotasks();
      expect(unsubscribed).toBe(true);
      sm.stop();
    });

    it("WHEN SET_INTENT is received THEN the job observable is auto-cancelled", async () => {
      let subscribed = false;
      let unsubscribed = false;
      const job = () =>
        new Observable<TestJobState>(() => {
          subscribed = true;
          return () => {
            unsubscribed = true;
          };
        });
      const { sm } = createSM({ job });
      driveToExecution(sm);
      await flushMicrotasks();
      expect(subscribed).toBe(true);
      expect(unsubscribed).toBe(false);

      sm.setIntent(makeIntent(() => NEVER));
      await flushMicrotasks();
      expect(unsubscribed).toBe(true);
      sm.stop();
    });

    it("WHEN REINITIALIZE is received THEN the job observable is auto-cancelled", async () => {
      let subscribed = false;
      let unsubscribed = false;
      const job = () =>
        new Observable<TestJobState>(() => {
          subscribed = true;
          return () => {
            unsubscribed = true;
          };
        });
      const { sm } = createSM({ job });
      driveToExecution(sm);
      await flushMicrotasks();
      expect(subscribed).toBe(true);
      expect(unsubscribed).toBe(false);

      sm.reinitialize();
      await flushMicrotasks();
      expect(unsubscribed).toBe(true);
      sm.stop();
    });
  });

  describe("GIVEN the machine is in intentError state", () => {
    it("WHEN RETRY is received THEN it re-invokes the job and transitions to executingIntent", () => {
      let callCount = 0;
      const jobFn = () => {
        callCount++;
        if (callCount === 1) return throwError(() => new Error("fail"));
        return NEVER;
      };
      const { sm, listeners } = createSM({ job: jobFn });
      driveToExecution(sm);
      expect(lastExecutorState(listeners)?.type).toBe("executingIntentError");
      expect(callCount).toBe(1);

      sm.retry();
      expect(lastExecutorState(listeners)).toMatchObject({ type: "executingIntent" });
      expect(callCount).toBe(2);
      sm.stop();
    });

    it("WHEN SET_INTENT is received THEN it runs the new intent's job and transitions to executingIntent", () => {
      const newJobSpy = jest.fn(() => NEVER);
      const { sm, listeners } = createSM({ job: () => throwError(() => new Error("fail")) });
      driveToExecution(sm);
      expect(lastExecutorState(listeners)?.type).toBe("executingIntentError");

      const newIntent = makeIntent(newJobSpy);
      sm.setIntent(newIntent);
      expect(lastExecutorState(listeners)).toMatchObject({ type: "executingIntent" });
      expect(newJobSpy).toHaveBeenCalled();
      sm.stop();
    });

    it("WHEN REINITIALIZE is received THEN it transitions to initializingDeviceContext", () => {
      const { sm, listeners } = createSM({ job: () => throwError(() => new Error("fail")) });
      driveToExecution(sm);
      expect(lastExecutorState(listeners)?.type).toBe("executingIntentError");

      sm.reinitialize();
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });
      sm.stop();
    });

    it("WHEN DEVICE_DISCONNECTED is received THEN it transitions to deviceDisconnected", () => {
      const connectionResult = makeConnectionResult();
      const { sm, listeners } = createSM({ job: () => throwError(() => new Error("fail")) });
      driveToExecution(sm, connectionResult);
      expect(lastExecutorState(listeners)?.type).toBe("executingIntentError");

      sm.deviceDisconnected();
      expect(lastExecutorState(listeners)).toEqual({
        type: "deviceDisconnected",
        device: connectionResult.connectedDevice,
      });
      sm.stop();
    });
  });

  describe("GIVEN the machine is in idle state", () => {
    it("WHEN SET_INTENT is received THEN it transitions to executingIntent", () => {
      const { sm, listeners } = createSM({ job: () => of({ step: "done" as const }) });
      driveToExecution(sm);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });

      const newIntent = makeIntent(() => NEVER);
      sm.setIntent(newIntent);
      expect(lastExecutorState(listeners)).toMatchObject({ type: "executingIntent" });
      sm.stop();
    });

    it("WHEN REINITIALIZE is received THEN it transitions to initializingDeviceContext", () => {
      const { sm, listeners } = createSM({ job: () => of({ step: "done" as const }) });
      driveToExecution(sm);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });

      sm.reinitialize();
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });
      sm.stop();
    });

    it("WHEN DEVICE_DISCONNECTED is received THEN it transitions to deviceDisconnected", () => {
      const { sm, listeners } = createSM({ job: () => of({ step: "done" as const }) });
      const connectionResult = makeConnectionResult();
      driveToExecution(sm, connectionResult);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });

      sm.deviceDisconnected();
      expect(lastExecutorState(listeners)).toEqual({
        type: "deviceDisconnected",
        device: connectionResult.connectedDevice,
      });
      sm.stop();
    });
  });

  describe("end-to-end: happy path", () => {
    it("GIVEN a fresh machine WHEN connect, init, execute, complete THEN it goes through all phases to idle", async () => {
      const subject = new Subject<TestJobState>();
      const intent = makeIntent(() => subject.asObservable());
      const { sm, listeners } = createSM({ intent });

      expect(lastExecutorState(listeners)).toEqual({ type: "connectingDevice" });

      sm.deviceConnected(makeConnectionResult());
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });

      initializeDevice(sm, makeExtractedContext());
      expect(lastExecutorState(listeners)).toMatchObject({ type: "executingIntent" });

      subject.next({ step: "running" });
      await flushMicrotasks();
      expect(listeners.onIntentJobStateChanged).toHaveBeenCalledWith(intent, { step: "running" });

      subject.next({ step: "done" });
      await flushMicrotasks();
      expect(listeners.onIntentJobStateChanged).toHaveBeenCalledWith(intent, { step: "done" });

      subject.complete();
      await flushMicrotasks();
      expect(listeners.onIntentJobComplete).toHaveBeenCalledWith(intent);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });

      sm.stop();
    });
  });

  describe("end-to-end: listener state sequence", () => {
    it("GIVEN a synchronous job WHEN driven to completion THEN the executor state sequence is correct", () => {
      const { sm, listeners } = createSM({ job: () => of({ step: "done" as const }) });
      sm.deviceConnected(makeConnectionResult());
      initializeDevice(sm, makeExtractedContext());

      const types = listeners.executorStates.map(s => s.type);
      expect(types).toEqual([
        "connectingDevice",
        "initializingDeviceContext",
        "executingIntent",
        "idle",
      ]);
      sm.stop();
    });
  });

  describe("end-to-end: advanced paths", () => {
    it("GIVEN intent A completes WHEN intent B is set from idle THEN both complete sequentially", () => {
      const intentA = makeIntent(() => of("a-done"));
      const intentB = makeIntent(() => of("b-done"));
      const { sm, listeners } = createSM({ intent: intentA });

      driveToExecution(sm);
      expect(listeners.onIntentJobComplete).toHaveBeenCalledWith(intentA);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });

      sm.setIntent(intentB);
      expect(listeners.onIntentJobComplete).toHaveBeenCalledWith(intentB);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });

      const types = listeners.executorStates.map(s => s.type);
      expect(types).toEqual([
        "connectingDevice",
        "initializingDeviceContext",
        "executingIntent",
        "idle",
        "executingIntent",
        "idle",
      ]);
      sm.stop();
    });

    it("GIVEN idle after intent A WHEN device initialization params change then intent B is set during init THEN intent B executes after re-initialization", () => {
      const intentA = makeIntent(() => of("a-done"));
      const intentB = makeIntent(() => of("b-done"));
      const { sm, listeners } = createSM({ intent: intentA });

      driveToExecution(sm);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });
      expect(listeners.onIntentJobComplete).toHaveBeenCalledWith(intentA);

      sm.reinitialize();
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });

      sm.setIntent(intentB);
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });

      initializeDevice(sm, makeExtractedContext());
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });
      expect(listeners.onIntentJobComplete).toHaveBeenCalledWith(intentB);
      sm.stop();
    });

    it("GIVEN executing WHEN device disconnects THEN retry reconnects and re-executes the job", () => {
      let callCount = 0;
      const jobFn = () => {
        callCount++;
        if (callCount === 1) return NEVER;
        return of("recovered");
      };
      const { sm, listeners } = createSM({ job: jobFn });

      const connectionResult = makeConnectionResult();
      driveToExecution(sm, connectionResult);
      expect(lastExecutorState(listeners)).toMatchObject({ type: "executingIntent" });

      sm.deviceDisconnected();
      expect(lastExecutorState(listeners)).toEqual({
        type: "deviceDisconnected",
        device: connectionResult.connectedDevice,
      });

      sm.retry();
      expect(lastExecutorState(listeners)).toEqual({ type: "connectingDevice" });

      sm.deviceConnected(makeConnectionResult("session-2"));
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });

      initializeDevice(sm, makeExtractedContext());
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });
      expect(listeners.onIntentJobComplete).toHaveBeenCalled();
      sm.stop();
    });

    it("GIVEN initializing WHEN intent changes THEN the new intent executes after initialization completes", () => {
      const intentA = makeIntent(() => of("a-done"));
      const intentB = makeIntent(() => of("b-done"));
      const { sm, listeners } = createSM({ intent: intentA });

      sm.deviceConnected(makeConnectionResult());
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });

      sm.setIntent(intentB);
      expect(lastExecutorState(listeners)).toMatchObject({ type: "initializingDeviceContext" });

      initializeDevice(sm, makeExtractedContext());

      expect(listeners.onIntentJobComplete).toHaveBeenCalledWith(intentB);
      expect(listeners.onIntentJobComplete).not.toHaveBeenCalledWith(intentA);
      expect(lastExecutorState(listeners)).toEqual({ type: "idle" });
      sm.stop();
    });
  });

  describe("intent-level listeners", () => {
    it("GIVEN a job reports multiple results WHEN it executes THEN every result is forwarded", () => {
      // GIVEN
      const onResult = jest.fn();
      const intent: Intent<unknown, unknown, unknown, string> = {
        ...makeBaseIntent(),
        job: ({ onResult }) => {
          onResult("first");
          onResult("second");
          return NEVER;
        },
        onResult,
      };
      const listeners: StateMachineListeners<unknown, unknown, unknown, string> = {
        onExecutorStateChanged: jest.fn(),
        onDeviceInitializerJobStateChanged: jest.fn(),
        onIntentJobStateChanged: jest.fn(),
        onIntentJobComplete: jest.fn(),
        onIntentJobError: jest.fn(),
      };
      const sm = constructSM({
        deviceConnectionParams: { acceptedDeviceModelIds: [] },
        intent,
        listeners,
      });
      sm.start();

      // WHEN
      sm.deviceConnected(makeConnectionResult());
      initializeDevice(sm, makeExtractedContext());

      // THEN
      expect(onResult).toHaveBeenCalledTimes(2);
      expect(onResult).toHaveBeenNthCalledWith(1, "first");
      expect(onResult).toHaveBeenNthCalledWith(2, "second");
      sm.stop();
    });

    it("WHEN the job emits THEN intent.onJobStateChanged fires before the executor listener", async () => {
      const callOrder: string[] = [];
      const subject = new Subject<TestJobState>();
      const intent = makeBaseIntent({
        job: () => subject.asObservable(),
        onJobStateChanged: () => callOrder.push("intent"),
      });
      const listeners = makeListeners();
      (listeners.onIntentJobStateChanged as jest.Mock).mockImplementation(() =>
        callOrder.push("executor"),
      );
      const { sm } = createSM({ intent, listeners });
      driveToExecution(sm);

      subject.next({ step: "running" });
      await flushMicrotasks();

      expect(callOrder).toEqual(["intent", "executor"]);
      expect(intent.onJobStateChanged).toBeDefined();
      sm.stop();
    });

    it("WHEN the job completes THEN intent.onJobComplete fires before the executor listener", () => {
      const callOrder: string[] = [];
      const intent = makeBaseIntent({
        job: () => of({ step: "done" as const }),
        onJobComplete: () => callOrder.push("intent"),
      });
      const listeners = makeListeners();
      (listeners.onIntentJobComplete as jest.Mock).mockImplementation(() =>
        callOrder.push("executor"),
      );
      const { sm } = createSM({ intent, listeners });
      driveToExecution(sm);

      expect(callOrder).toEqual(["intent", "executor"]);
      sm.stop();
    });

    it("WHEN the job errors THEN intent.onJobError fires before the executor listener", () => {
      const callOrder: string[] = [];
      const jobError = new Error("boom");
      const intent = makeBaseIntent({
        job: () => throwError(() => jobError),
        onJobError: () => callOrder.push("intent"),
      });
      const listeners = makeListeners();
      (listeners.onIntentJobError as jest.Mock).mockImplementation(() =>
        callOrder.push("executor"),
      );
      const { sm } = createSM({ intent, listeners });
      driveToExecution(sm);

      expect(callOrder).toEqual(["intent", "executor"]);
      sm.stop();
    });

    it("WHEN no intent-level listeners are set THEN only executor listeners fire without error", async () => {
      const subject = new Subject<TestJobState>();
      const intent = makeBaseIntent({ job: () => subject.asObservable() });
      expect(intent.onJobStateChanged).toBeUndefined();
      expect(intent.onJobComplete).toBeUndefined();
      expect(intent.onJobError).toBeUndefined();

      const { sm, listeners } = createSM({ intent });
      driveToExecution(sm);

      subject.next({ step: "running" });
      await flushMicrotasks();
      expect(listeners.onIntentJobStateChanged).toHaveBeenCalled();

      subject.complete();
      await flushMicrotasks();
      expect(listeners.onIntentJobComplete).toHaveBeenCalledWith(intent);
      sm.stop();
    });

    it("WHEN intent.onJobStateChanged is set THEN it receives the jobState value", async () => {
      const onJobStateChanged = jest.fn();
      const subject = new Subject<TestJobState>();
      const intent = makeBaseIntent({
        job: () => subject.asObservable(),
        onJobStateChanged,
      });
      const { sm } = createSM({ intent });
      driveToExecution(sm);

      subject.next({ step: "running" });
      await flushMicrotasks();
      expect(onJobStateChanged).toHaveBeenCalledWith({ step: "running" });

      subject.next({ step: "done" });
      await flushMicrotasks();
      expect(onJobStateChanged).toHaveBeenCalledWith({ step: "done" });
      sm.stop();
    });

    it("WHEN intent.onJobError is set THEN it receives the error value", () => {
      const onJobError = jest.fn();
      const jobError = new Error("fail");
      const intent = makeBaseIntent({
        job: () => throwError(() => jobError),
        onJobError,
      });
      const { sm } = createSM({ intent });
      driveToExecution(sm);
      expect(onJobError).toHaveBeenCalledWith(jobError);
      sm.stop();
    });
  });
});
