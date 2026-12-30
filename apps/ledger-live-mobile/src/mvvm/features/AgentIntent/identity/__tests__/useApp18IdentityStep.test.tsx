import React from "react";
import { BackHandler } from "react-native";
import { firstValueFrom, tap, toArray } from "rxjs";
import {
  AGENT_INTENT_IDENTITY_KEY,
  agentIntentIdentityInitialState,
  importAgentIntentIdentity,
  readPersistedAgentIntentIdentity,
  selectAgentIntentIdentityRecord,
  selectPersistedAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
import type { AddMemberIntent } from "@features/platform-intent-wallet-sync";
import {
  AGENT_LEDGER_SYNC_MIN_VERSION,
  agentIntentEnvironmentOfSession,
  App18IdentityMockUnsupportedError,
} from "@features/platform-agent-intent";
import { setTrustchain } from "@ledgerhq/ledger-key-ring-protocol/store";
import {
  TrustchainResultType,
  type GetOrCreateTrustchainCallbacks,
  type MemberCredentials,
  type Trustchain,
  type TrustchainSDKContext,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { act, renderHook, waitFor } from "@tests/test-renderer";
import { setModalLock } from "~/actions/appstate";
import { saveAgentIntentIdentity } from "~/db";
import reducers from "~/reducers";
import { appConfig, appConfigSession } from "~/setup";
import { buildDeviceConnection } from "../../../WalletSync/deviceIntents/__tests__/ledgerSyncIntentTestKit";
import { LedgerSyncDeviceIntentExecutorLWM } from "../../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM";
import { App18IdentityStepHost } from "../App18IdentityStepHost";
import { useApp18IdentityStep } from "../useApp18IdentityStep";

// A dev build in jest resolves the staging profile.
const ENVIRONMENT = agentIntentEnvironmentOfSession(appConfigSession);

const MEMBER_CREDENTIALS: MemberCredentials = {
  pubkey: `02${"a".repeat(64)}`,
  privatekey: "1".repeat(64),
};

const TRUSTCHAIN: Trustchain = {
  rootId: "app-18-root",
  applicationPath: "m/0'/18'/0'",
  walletSyncEncryptionKey: "key",
};

const backend = {
  contexts: [] as TrustchainSDKContext[],
  restoreTrustchain: jest.fn((trustchain: Trustchain) => Promise.resolve(trustchain)),
  getOrCreateTrustchain: jest.fn<
    Promise<{ type: TrustchainResultType; trustchain: Trustchain }>,
    [string, MemberCredentials, GetOrCreateTrustchainCallbacks?]
  >(),
};

jest.mock("@ledgerhq/ledger-key-ring-protocol/index", () => ({
  ...jest.requireActual("@ledgerhq/ledger-key-ring-protocol/index"),
  getSdk: (_isMock: boolean, context: TrustchainSDKContext) => {
    backend.contexts.push(context);
    return {
      initMemberCredentials: () => Promise.resolve(MEMBER_CREDENTIALS),
      restoreTrustchain: (trustchain: Trustchain) => backend.restoreTrustchain(trustchain),
      getApplicationStream: () =>
        Promise.resolve({
          path: TRUSTCHAIN.applicationPath,
          closed: false,
          members: [{ id: MEMBER_CREDENTIALS.pubkey, name: "instance", permissions: 0x03 }],
        }),
      getOrCreateTrustchain: backend.getOrCreateTrustchain,
    };
  },
}));

jest.mock("~/db", () => ({
  ...jest.requireActual("~/db"),
  saveAgentIntentIdentity: jest.fn(() => Promise.resolve()),
}));

// Ledger Sync on the same backend as the identity, so a known Ledger Sync root is checked.
const mockSetup = { isMockEnv: false };
jest.mock("../../../WalletSync/hooks/useTrustchainSdk", () => ({
  ...jest.requireActual("../../../WalletSync/hooks/useTrustchainSdk"),
  useTrustchainSdkSetup: () => ({
    context: { apiBaseUrl: jest.requireActual("~/setup").appConfig.trustchainApiBaseUrl },
    isMockEnv: mockSetup.isMockEnv,
  }),
}));

jest.mock("../../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM", () => ({
  LedgerSyncDeviceIntentExecutorLWM: jest.fn(() => null),
}));

jest.mock("../../../WalletSync/hooks/useInstanceName", () => ({
  useInstanceName: () => "Mobile instance",
}));

let showSecondScreen = false;

let secondScreen: ReturnType<typeof useApp18IdentityStep> | undefined;

function SecondScreen() {
  secondScreen = useApp18IdentityStep();
  return null;
}

/** The app's step host, mounted at the app root, beside the screen under test. */
function WithStepHost({ children }: { children?: React.ReactNode }) {
  return (
    <>
      {children}
      {showSecondScreen ? <SecondScreen /> : null}
      <App18IdentityStepHost />
    </>
  );
}

async function renderStep() {
  const rendered = renderHook(() => useApp18IdentityStep(), { innerWrapper: WithStepHost });
  // Also lets the app config middleware set the session, a microtask after the store is created.
  await act(async () => {
    rendered.store.dispatch(importAgentIntentIdentity(undefined));
  });
  return rendered;
}

type Rendered = Awaited<ReturnType<typeof renderStep>>;

async function startToDeviceStep(rendered: Rendered) {
  let started: Promise<void> = Promise.resolve();
  act(() => {
    started = rendered.result.current.start();
  });
  await waitFor(() => expect(rendered.result.current.state.status).toBe("device-step"));
  const { state } = rendered.result.current;
  if (state.status !== "device-step") throw new Error(`unexpected ${state.status}`);
  return { intent: state.step, started };
}

/** Runs the add member job as the executor does: on a device session, reporting each job state. */
function runJob(intent: AddMemberIntent, sessionId = "session-1") {
  return firstValueFrom(
    intent
      .job({
        deviceConnectionResult: buildDeviceConnection(sessionId),
        deviceExtractedContext: {
          currentOsVersion: "1.0.0",
          osUpdateAvailable: false,
          currentAppName: "Ledger Sync",
          currentAppVersion: "1.3.0",
        },
        input: intent.input,
        onResult: result => intent.onResult?.(result),
      })
      .pipe(
        tap(jobState => intent.onJobStateChanged?.(jobState)),
        toArray(),
      ),
  );
}

/** Starts the job like the executor; unsubscribing is the executor unmounting. */
function startJob(intent: AddMemberIntent) {
  return intent
    .job({
      deviceConnectionResult: buildDeviceConnection("session-1"),
      deviceExtractedContext: {
        currentOsVersion: "1.0.0",
        osUpdateAvailable: false,
        currentAppName: "Ledger Sync",
        currentAppVersion: "1.3.0",
      },
      input: intent.input,
      onResult: result => intent.onResult?.(result),
    })
    .subscribe(jobState => intent.onJobStateChanged?.(jobState));
}

/** Like a Redux DevTools jump: the store state changes without an action the middlewares see. */
function jumpToEmptyIdentity(rendered: Rendered) {
  const JUMP = "test/devtoolsJump";
  const hydratedEmpty = { ...agentIntentIdentityInitialState, isHydrated: true };
  rendered.store.replaceReducer(((state, action) =>
    action.type === JUMP && state !== undefined
      ? { ...state, [AGENT_INTENT_IDENTITY_KEY]: hydratedEmpty }
      : reducers(state, action)) as typeof reducers);
  act(() => {
    rendered.store.dispatch({ type: JUMP });
  });
}

const storedRecord = (rendered: Rendered) =>
  selectAgentIntentIdentityRecord(rendered.store.getState(), ENVIRONMENT);

describe("useApp18IdentityStep", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    showSecondScreen = false;
    backend.contexts = [];
    backend.getOrCreateTrustchain.mockResolvedValue({
      type: TrustchainResultType.created,
      trustchain: TRUSTCHAIN,
    });
  });

  it("should write the pending credentials to the app storage, then mount the device step at the App-18 minimum version", async () => {
    const rendered = await renderStep();

    const { intent } = await startToDeviceStep(rendered);

    expect(storedRecord(rendered)).toEqual({
      memberCredentials: MEMBER_CREDENTIALS,
      trustchain: null,
    });
    // Once by the store middleware with the pending record, once more by the step before the device.
    const writes = jest.mocked(saveAgentIntentIdentity).mock;
    expect(writes.calls).toEqual([
      [selectPersistedAgentIntentIdentity(rendered.store.getState())],
      [selectPersistedAgentIntentIdentity(rendered.store.getState())],
    ]);
    expect(writes.invocationCallOrder[1]).toBeLessThan(
      jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mock.invocationCallOrder[0],
    );
    expect(jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mock.calls.at(-1)?.[0]).toMatchObject({
      intent,
      minVersion: AGENT_LEDGER_SYNC_MIN_VERSION,
    });
  });

  it("should add this instance as an App-18 member on the device session, then store the identity", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);

    await act(async () => {
      await runJob(intent);
      await started;
    });

    expect(backend.contexts.at(-1)).toMatchObject({
      applicationId: 18,
      apiBaseUrl: appConfig.trustchainApiBaseUrl,
    });
    expect(backend.getOrCreateTrustchain).toHaveBeenCalledWith(
      "compat-1",
      MEMBER_CREDENTIALS,
      expect.objectContaining({ softwareMemberPermissions: 0x03 }),
      undefined,
      undefined,
    );
    expect(rendered.result.current.state).toEqual({
      status: "ready",
      identity: { memberCredentials: MEMBER_CREDENTIALS, trustchain: TRUSTCHAIN },
    });
    expect(storedRecord(rendered)?.trustchain).toEqual(TRUSTCHAIN);
  });

  it("should not start the device step when the write before it fails", async () => {
    jest
      .mocked(saveAgentIntentIdentity)
      .mockImplementationOnce(() => undefined)
      .mockImplementationOnce(() => {
        throw new Error("disk full");
      });
    const rendered = await renderStep();

    await act(() => rendered.result.current.start());

    expect(rendered.result.current.state).toMatchObject({ status: "failed" });
    expect(storedRecord(rendered)).toEqual({
      memberCredentials: MEMBER_CREDENTIALS,
      trustchain: null,
    });
    expect(LedgerSyncDeviceIntentExecutorLWM).not.toHaveBeenCalled();
  });

  it("should not store the pending credentials when the store middleware cannot write them", async () => {
    jest.mocked(saveAgentIntentIdentity).mockImplementationOnce(() => {
      throw new Error("disk full");
    });
    const rendered = await renderStep();

    await act(() => rendered.result.current.start());

    expect(rendered.result.current.state).toMatchObject({ status: "failed" });
    expect(storedRecord(rendered)).toBeUndefined();
    expect(LedgerSyncDeviceIntentExecutorLWM).not.toHaveBeenCalled();
  });

  it("should refuse another seed before the device writes, when Ledger Sync knows the root", async () => {
    const rendered = await renderStep();
    act(() => {
      rendered.store.dispatch(setTrustchain({ ...TRUSTCHAIN, rootId: "ledger-sync-root" }));
    });
    const { intent, started } = await startToDeviceStep(rendered);

    await act(async () => {
      await runJob(intent);
      await started;
    });

    const callbacks = backend.getOrCreateTrustchain.mock.calls.at(-1)?.[2];
    expect(() => callbacks?.onInitialResponse?.({ "other-root": { "m/": ["pubkey"] } })).toThrow(
      "not the Ledger Sync trustchain",
    );
    expect(() =>
      callbacks?.onInitialResponse?.({ "ledger-sync-root": { "m/": ["pubkey"] } }),
    ).not.toThrow();
  });

  it("should restore the stored identity on the next start, without the device", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);
    await act(async () => {
      await runJob(intent);
      await started;
    });
    jest.mocked(saveAgentIntentIdentity).mockClear();

    await act(() => rendered.result.current.start());

    expect(rendered.result.current.state).toMatchObject({ status: "ready" });
    expect(saveAgentIntentIdentity).not.toHaveBeenCalled();
  });

  it("should restore the stored identity while Redux DevTools shows the store without it", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);
    await act(async () => {
      await runJob(intent);
      await started;
    });
    const stored = readPersistedAgentIntentIdentity(rendered.store.dispatch);
    jumpToEmptyIdentity(rendered);
    jest.mocked(saveAgentIntentIdentity).mockClear();

    await act(() => rendered.result.current.start());

    expect(rendered.result.current.state).toMatchObject({ status: "ready" });
    expect(saveAgentIntentIdentity).not.toHaveBeenCalled();
    expect(readPersistedAgentIntentIdentity(rendered.store.dispatch)).toEqual(stored);
  });

  it("should fail when the device step fails, and keep the pending credentials", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);
    const error = new Error("backend unavailable");
    backend.getOrCreateTrustchain.mockRejectedValue(error);

    await act(async () => {
      await runJob(intent);
      await started;
    });

    expect(rendered.result.current.state).toEqual({ status: "failed", error });
    expect(storedRecord(rendered)?.trustchain).toBeNull();
  });

  it("should store a cancelled run's late result when the newer run stored no identity", async () => {
    const rendered = await renderStep();
    const first = await startToDeviceStep(rendered);
    let answerFirst: (value: { type: TrustchainResultType; trustchain: Trustchain }) => void = () =>
      undefined;
    backend.getOrCreateTrustchain.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          answerFirst = resolve;
        }),
    );
    const firstJob = startJob(first.intent);
    await waitFor(() => expect(backend.getOrCreateTrustchain).toHaveBeenCalledTimes(1));
    await act(async () => {
      rendered.result.current.cancel();
      await first.started;
    });
    firstJob.unsubscribe();
    const second = await startToDeviceStep(rendered);
    backend.restoreTrustchain.mockRejectedValueOnce(new Error("backend unavailable"));
    await act(async () => {
      await runJob(second.intent, "session-2");
      await second.started;
    });
    expect(rendered.result.current.state).toMatchObject({ status: "failed" });

    act(() => answerFirst({ type: TrustchainResultType.created, trustchain: TRUSTCHAIN }));

    await waitFor(() => expect(storedRecord(rendered)?.trustchain).toEqual(TRUSTCHAIN));
  });

  it("should store a result a retried job's first attempt delivers late when the retry stored nothing", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);
    let answerFirstAttempt: (value: {
      type: TrustchainResultType;
      trustchain: Trustchain;
    }) => void = () => undefined;
    backend.getOrCreateTrustchain.mockImplementationOnce(
      () =>
        new Promise(resolve => {
          answerFirstAttempt = resolve;
        }),
    );
    const firstAttempt = startJob(intent);
    await waitFor(() => expect(backend.getOrCreateTrustchain).toHaveBeenCalledTimes(1));
    firstAttempt.unsubscribe();
    backend.restoreTrustchain.mockRejectedValueOnce(new Error("backend unavailable"));
    await act(async () => {
      await runJob(intent, "session-2");
      await started;
    });
    expect(rendered.result.current.state).toMatchObject({ status: "failed" });

    act(() => answerFirstAttempt({ type: TrustchainResultType.created, trustchain: TRUSTCHAIN }));

    await waitFor(() => expect(storedRecord(rendered)?.trustchain).toEqual(TRUSTCHAIN));
  });

  it("should mount one device step for two screens", async () => {
    let mounted = 0;
    jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mockImplementation(() => {
      React.useEffect(() => {
        mounted++;
        return () => {
          mounted--;
        };
      }, []);
      return null;
    });
    try {
      showSecondScreen = true;
      const rendered = await renderStep();
      await startToDeviceStep(rendered);
      expect(mounted).toBe(1);
    } finally {
      jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mockImplementation(() => null);
    }
  });

  it("should keep the device step when one of two screens leaves", async () => {
    let mounted = 0;
    jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mockImplementation(() => {
      React.useEffect(() => {
        mounted++;
        return () => {
          mounted--;
        };
      }, []);
      return null;
    });
    try {
      showSecondScreen = true;
      const rendered = await renderStep();
      await startToDeviceStep(rendered);

      showSecondScreen = false;
      rendered.rerender(undefined);

      expect(rendered.result.current.state.status).toBe("device-step");
      expect(mounted).toBe(1);
    } finally {
      jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mockImplementation(() => null);
    }
  });

  it("should close the device step when the last screen leaves, while the host stays", async () => {
    let mounted = 0;
    jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mockImplementation(() => {
      React.useEffect(() => {
        mounted++;
        return () => {
          mounted--;
        };
      }, []);
      return null;
    });
    try {
      showSecondScreen = true;
      const rendered = renderHook(() => undefined, { innerWrapper: WithStepHost });
      await act(async () => {
        rendered.store.dispatch(importAgentIntentIdentity(undefined));
      });
      let started: Promise<void> = Promise.resolve();
      act(() => {
        started = secondScreen?.start() ?? Promise.resolve();
      });
      await waitFor(() => expect(mounted).toBe(1));

      showSecondScreen = false;
      rendered.rerender(undefined);
      await act(async () => {
        await started;
      });

      expect(mounted).toBe(0);
    } finally {
      jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mockImplementation(() => null);
    }
  });

  it("should keep a newer run's device step when the replaced executor closes", async () => {
    const rendered = await renderStep();
    const first = await startToDeviceStep(rendered);
    const { onUserCancel } =
      jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mock.calls.at(-1)?.[0] ?? {};

    act(() => {
      void rendered.result.current.start();
    });
    await waitFor(() => {
      const { state } = rendered.result.current;
      expect(state.status === "device-step" && state.step !== first.intent).toBe(true);
    });
    act(() => onUserCancel?.(null));

    expect(rendered.result.current.state).toMatchObject({ status: "device-step" });
    await expect(first.started).resolves.toBeUndefined();
  });

  it("should keep ready when the executor closes after the device step delivered", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);
    const { onUserCancel } =
      jest.mocked(LedgerSyncDeviceIntentExecutorLWM).mock.calls.at(-1)?.[0] ?? {};

    await act(async () => {
      await runJob(intent);
      await started;
    });
    act(() => onUserCancel?.(null));

    expect(rendered.result.current.state).toMatchObject({ status: "ready" });
  });

  it("should settle the run when the hook unmounts during the device step, and still store a later result", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);

    rendered.unmount();
    await expect(started).resolves.toBeUndefined();
    intent.onResult?.({ type: TrustchainResultType.created, trustchain: TRUSTCHAIN });

    await waitFor(() => expect(storedRecord(rendered)?.trustchain).toEqual(TRUSTCHAIN));
  });

  describe("Android back button", () => {
    const addEventListener = jest.spyOn(BackHandler, "addEventListener");
    const pressBack = () => {
      const [, onBackPress] = addEventListener.mock.calls.at(-1) ?? [];
      let isHandled: boolean | null | undefined;
      act(() => {
        isHandled = onBackPress?.({ type: "hardwareBackPress", timeStamp: 0 });
      });
      return isHandled;
    };

    it("should cancel the device step", async () => {
      const rendered = await renderStep();
      const { started } = await startToDeviceStep(rendered);

      expect(pressBack()).toBe(true);

      await act(() => started);
      expect(rendered.result.current.state.status).toBe("idle");
    });

    it("should do nothing while the modal is locked", async () => {
      const rendered = await renderStep();
      await startToDeviceStep(rendered);
      act(() => {
        rendered.store.dispatch(setModalLock(true));
      });

      expect(pressBack()).toBe(true);

      expect(rendered.result.current.state.status).toBe("device-step");
    });
  });

  it("should still store a result the device delivers after a cancel", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);

    await act(async () => {
      rendered.result.current.cancel();
      await started;
    });
    expect(rendered.result.current.state).toEqual({ status: "idle" });

    await act(async () => {
      intent.onResult?.({ type: TrustchainResultType.created, trustchain: TRUSTCHAIN });
      await rendered.result.current.start();
    });

    expect(storedRecord(rendered)?.trustchain).toEqual(TRUSTCHAIN);
    expect(rendered.result.current.state).toMatchObject({ status: "ready" });
  });

  it("should refuse the mock SDK, whose keys an identity cannot store", async () => {
    mockSetup.isMockEnv = true;
    try {
      const rendered = await renderStep();

      await act(() => rendered.result.current.start());

      expect(rendered.result.current.state).toEqual({
        status: "failed",
        error: new App18IdentityMockUnsupportedError(),
      });
      expect(storedRecord(rendered)).toBeUndefined();
    } finally {
      mockSetup.isMockEnv = false;
    }
  });
});
