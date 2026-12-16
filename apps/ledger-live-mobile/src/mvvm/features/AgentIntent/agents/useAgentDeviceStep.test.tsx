import React from "react";
import { lastValueFrom, tap, toArray, type Subscription } from "rxjs";
import { AGENT_LEDGER_SYNC_MIN_VERSION } from "@features/platform-agent-intent";
import type { Intent } from "@features/platform-device-intent";
import type { LedgerSyncJobState, TrustchainSession } from "@features/platform-intent-wallet-sync";
import type { TrustchainSDKContext } from "@ledgerhq/ledger-key-ring-protocol/types";
import { DeviceFlowFailureType, type DeviceFlowFailure } from "@ledgerhq/live-dmk-shared";
import { act, render, screen } from "@tests/test-renderer";
import { appConfig } from "~/setup";
import { buildDeviceConnection } from "../../WalletSync/deviceIntents/__tests__/ledgerSyncIntentTestKit";
import { LedgerSyncDeviceIntentExecutorLWM } from "../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM";
import {
  type DeviceStepProgress,
  type RunOnDevice,
  useAgentDeviceStep,
} from "./useAgentDeviceStep";

const mockSdkContexts: TrustchainSDKContext[] = [];

jest.mock("@ledgerhq/ledger-key-ring-protocol/index", () => ({
  ...jest.requireActual("@ledgerhq/ledger-key-ring-protocol/index"),
  getSdk: (_isMock: boolean, context: TrustchainSDKContext) => {
    mockSdkContexts.push(context);
    return { getOrCreateTrustchain: jest.fn() };
  },
}));

jest.mock("../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM", () => ({
  LedgerSyncDeviceIntentExecutorLWM: jest.fn(() => null),
}));

jest.mock("../../WalletSync/hooks/useInstanceName", () => ({
  useInstanceName: () => "Mobile instance",
}));

const CONNECTION = buildDeviceConnection("session-1");

function namedError(name: string): Error {
  const error = new Error(name);
  error.name = name;
  return error;
}

function renderDeviceStep() {
  const step: { current?: ReturnType<typeof useAgentDeviceStep> } = {};
  function Harness() {
    step.current = useAgentDeviceStep();
    return step.current.deviceStep;
  }
  render(<Harness />);
  const runOnDevice: RunOnDevice = work => {
    if (!step.current) throw new Error("The hook did not render");
    return step.current.runOnDevice(work);
  };
  return { step, runOnDevice };
}

function executorProps() {
  const props = jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mock.calls.at(-1)?.[0];
  if (!props) throw new Error("No device step was shown");
  return props;
}

function runJob<Input, Result>(intent: Intent<LedgerSyncJobState, Input, undefined, Result>) {
  return lastValueFrom(
    intent
      .job({
        deviceConnectionResult: CONNECTION,
        deviceExtractedContext: {} as never,
        input: intent.input,
        onResult: result => intent.onResult?.(result),
      })
      .pipe(
        tap(jobState => intent.onJobStateChanged?.(jobState)),
        toArray(),
      ),
  );
}

function deferred<T>() {
  const settlers: ((value: T) => void)[] = [];
  const promise = new Promise<T>(settle => {
    settlers.push(settle);
  });
  return { promise, resolve: (value: T) => settlers.forEach(settle => settle(value)) };
}

function startOnDevice<T>(
  work: (session: TrustchainSession, progress: DeviceStepProgress) => Promise<T>,
) {
  const rendered = renderDeviceStep();
  const started: { result?: Promise<T> } = {};
  act(() => {
    started.result = rendered.runOnDevice(work);
  });
  const { result } = started;
  if (!result) throw new Error("The device step did not start");
  result.catch(() => undefined);
  return { ...rendered, result, props: executorProps() };
}

describe("useAgentDeviceStep", () => {
  beforeEach(() => {
    jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mockReset().mockReturnValue(null);
    mockSdkContexts.length = 0;
  });

  it("should run the work on the App-18 SDK of one device session and give its result", async () => {
    const { step, result, props } = startOnDevice(
      async session => `${session.deviceId}:${session.connection.sessionId}`,
    );

    expect(props.minVersion).toBe(AGENT_LEDGER_SYNC_MIN_VERSION);
    await act(() => runJob(props.intent));

    await expect(result).resolves.toBe("compat-1:session-1");
    expect(mockSdkContexts).toEqual([
      { applicationId: 18, name: "Mobile instance", apiBaseUrl: appConfig.trustchainApiBaseUrl },
    ]);
    expect(step.current?.deviceStep).toBeNull();
  });

  it("should show the removal progress in the device sheet, rendered apart from the hook, while its task runs", async () => {
    const removalStarted = deferred<void>();
    const removal = deferred<string>();
    const nextStepStarted = deferred<void>();
    const nextStep = deferred<void>();
    const { result, props } = startOnDevice(async (_session, progress) => {
      const removed = await progress.during("removing-account-access", () => {
        removalStarted.resolve();
        return removal.promise;
      });
      nextStepStarted.resolve();
      await nextStep.promise;
      return removed;
    });
    const DeviceSheetContent = props.intent.component;
    render(
      <DeviceSheetContent
        jobState={{ type: "processing" }}
        extraProps={undefined}
        onClose={jest.fn()}
      />,
    );
    let job: Promise<unknown> = Promise.resolve();

    await act(async () => {
      job = runJob(props.intent);
      await removalStarted.promise;
    });
    expect(screen.getByText("Removing account access")).toBeVisible();

    await act(async () => {
      removal.resolve("removed");
      await nextStepStarted.promise;
    });
    expect(screen.queryByText("Removing account access")).toBeNull();

    await act(async () => {
      nextStep.resolve();
      await job;
    });
    await expect(result).resolves.toBe("removed");
  });

  it("should fail with the error of the work and close the device step", async () => {
    const expired = namedError("AgentRequestExpiredError");
    const { step, result, props } = startOnDevice(() => Promise.reject(expired));

    await act(() => runJob(props.intent));

    await expect(result).rejects.toBe(expired);
    expect(step.current?.deviceStep).toBeNull();
  });

  it("should fail with the refusal without waiting for Close, then unmount the closed device sheet", async () => {
    const refused = namedError("UserRefusedOnDevice");
    const { step, result, props } = startOnDevice(() => Promise.reject(refused));
    const { intent } = props;
    let subscription: Subscription | undefined;
    const deviceRejected = new Promise<void>(resolve => {
      subscription = intent
        .job({
          deviceConnectionResult: CONNECTION,
          deviceExtractedContext: {} as never,
          input: intent.input,
          onResult: () => undefined,
        })
        .subscribe(jobState => {
          intent.onJobStateChanged?.(jobState);
          if (jobState.type === "device-rejected") resolve();
        });
    });

    await act(() => deviceRejected);
    subscription?.unsubscribe();

    await expect(result).rejects.toBe(refused);
    const closingProps = executorProps();
    expect(closingProps.isRequestingToBeOpened).toBe(false);

    act(() => closingProps.onDeviceSheetDismissed?.());
    expect(step.current?.deviceStep).toBeNull();

    const shownSheets = jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mock.calls.length;
    act(() => closingProps.onUserCancel(null));
    expect(step.current?.deviceStep).toBeNull();
    expect(jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mock.calls).toHaveLength(shownSheets);
  });

  it("should fail with a refusal when the user closes the device step after refusing to open the app", async () => {
    const work = jest.fn();
    const { step, result, props } = startOnDevice(work);
    const refusedOpeningTheApp: DeviceFlowFailure = {
      failureType: DeviceFlowFailureType.UserRefusedOnDevice,
      countsAsFailure: false,
    };

    act(() => props.onUserCancel(refusedOpeningTheApp));

    await expect(result).rejects.toMatchObject({ name: "UserRefusedOnDevice" });
    expect(work).not.toHaveBeenCalled();
    expect(step.current?.deviceStep).toBeNull();
  });

  it("should fail as closed when the user closes the device step without refusing", async () => {
    const { result, props } = startOnDevice(jest.fn());

    act(() => props.onUserCancel(null));

    await expect(result).rejects.toThrow("The device step was closed");
  });
});
