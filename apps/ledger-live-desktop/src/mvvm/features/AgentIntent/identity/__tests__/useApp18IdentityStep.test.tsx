import React from "react";
import { firstValueFrom, tap, toArray } from "rxjs";
import {
  AGENT_INTENT_IDENTITY_KEY,
  agentIntentIdentityInitialState,
  importAgentIntentIdentity,
  readPersistedAgentIntentIdentity,
  selectAgentIntentIdentityRecord,
} from "@domain/entity-agent-intent-identity";
import type { AddMemberIntent } from "@features/platform-intent-wallet-sync";
import {
  AGENT_LEDGER_SYNC_MIN_VERSION,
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
import { act, renderHook, waitFor } from "tests/testSetup";
import { db } from "~/renderer/bridge";
import reducers from "~/renderer/reducers";
import { persistAgentIntentIdentity } from "~/renderer/storage";
import { buildDeviceConnection } from "../../../WalletSync/deviceIntents/__tests__/ledgerSyncIntentTestKit";
import { LedgerSyncDeviceIntentExecutorLWD } from "../../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWD";
import { App18IdentityStepHost } from "../App18IdentityStepHost";
import { useApp18IdentityStep } from "../useApp18IdentityStep";

const PROD_TRUSTCHAIN_API = "https://trustchain.api.live.ledger.com";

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

jest.mock("~/renderer/storage", () => ({
  ...jest.requireActual("~/renderer/storage"),
  persistAgentIntentIdentity: jest.fn(() => Promise.resolve()),
}));

jest.mock("../../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWD", () => ({
  LedgerSyncDeviceIntentExecutorLWD: jest.fn(() => null),
}));

const mockSetup = { isMockEnv: false };
jest.mock("../../../WalletSync/hooks/useTrustchainSdk", () => {
  const actual = jest.requireActual("../../../WalletSync/hooks/useTrustchainSdk");
  return {
    ...actual,
    useTrustchainSdkSetup: () => ({
      ...actual.useTrustchainSdkSetup(),
      isMockEnv: mockSetup.isMockEnv,
    }),
  };
});

jest.mock("../../../WalletSync/hooks/useInstanceName", () => ({
  useInstanceName: () => "Desktop instance",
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
  const rendered = renderHook(() => useApp18IdentityStep(), { wrapper: WithStepHost });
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
  selectAgentIntentIdentityRecord(rendered.store.getState(), "production");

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

  it("should write the pending credentials to disk, then mount the device step at the App-18 minimum version", async () => {
    const rendered = await renderStep();

    const { intent } = await startToDeviceStep(rendered);

    expect(storedRecord(rendered)).toEqual({
      memberCredentials: MEMBER_CREDENTIALS,
      trustchain: null,
    });
    expect(jest.mocked(persistAgentIntentIdentity).mock.calls.at(-1)?.[0]()).toEqual({
      production: { memberCredentials: MEMBER_CREDENTIALS, trustchain: null },
    });
    expect(jest.mocked(LedgerSyncDeviceIntentExecutorLWD).mock.calls.at(-1)?.[0]).toMatchObject({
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
      apiBaseUrl: PROD_TRUSTCHAIN_API,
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

  it("should not start the device step while app.json cannot be written", async () => {
    jest.mocked(persistAgentIntentIdentity).mockRejectedValueOnce(new Error("disk full"));
    const rendered = await renderStep();

    await act(() => rendered.result.current.start());

    expect(rendered.result.current.state).toMatchObject({ status: "failed" });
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
    jest.mocked(persistAgentIntentIdentity).mockClear();

    await act(() => rendered.result.current.start());

    expect(rendered.result.current.state).toMatchObject({ status: "ready" });
    expect(persistAgentIntentIdentity).not.toHaveBeenCalled();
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
    jest.mocked(persistAgentIntentIdentity).mockClear();

    await act(() => rendered.result.current.start());

    expect(rendered.result.current.state).toMatchObject({ status: "ready" });
    expect(persistAgentIntentIdentity).not.toHaveBeenCalled();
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

  it("should stop before the device step when the database is reset before the identity is written", async () => {
    const actual = jest.requireActual<typeof import("~/renderer/storage")>("~/renderer/storage");
    jest.mocked(persistAgentIntentIdentity).mockImplementationOnce(async (read, generation) => {
      await actual.resetAll();
      return actual.persistAgentIntentIdentity(read, generation);
    });
    const rendered = await renderStep();

    await act(() => rendered.result.current.start());

    expect(rendered.result.current.state).toMatchObject({ status: "failed" });
    expect(jest.mocked(LedgerSyncDeviceIntentExecutorLWD)).not.toHaveBeenCalled();
    expect(db.setKey).not.toHaveBeenCalledWith("app", "agentIntentIdentity", expect.anything());
  });

  it("should not store a late device result once the database was reset", async () => {
    const actual = jest.requireActual<typeof import("~/renderer/storage")>("~/renderer/storage");
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);
    await act(async () => {
      rendered.result.current.cancel();
      await started;
    });
    await actual.resetAll();

    await act(async () => {
      intent.onResult?.({ type: TrustchainResultType.created, trustchain: TRUSTCHAIN });
      await new Promise(resolve => setTimeout(resolve, 50));
    });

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

  it("should keep the identity a remounted step stored when the earlier mount's run answers late", async () => {
    const first = await renderStep();
    const earlier = await startToDeviceStep(first);
    first.unmount();
    await earlier.started;
    const second = renderHook(() => useApp18IdentityStep(), { store: first.store });
    const later = await startToDeviceStep(second);

    await act(async () => {
      await runJob(later.intent, "session-2");
      await later.started;
    });
    expect(storedRecord(second)?.trustchain).toEqual(TRUSTCHAIN);

    await act(async () => {
      earlier.intent.onResult?.({
        type: TrustchainResultType.created,
        trustchain: { ...TRUSTCHAIN, rootId: "other-root" },
      });
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    expect(storedRecord(second)?.trustchain).toEqual(TRUSTCHAIN);
    expect(second.result.current.state).toMatchObject({ status: "ready" });
  });

  it("should mount one device step for two screens", async () => {
    let mounted = 0;
    jest.mocked(LedgerSyncDeviceIntentExecutorLWD).mockImplementation(() => {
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
      jest.mocked(LedgerSyncDeviceIntentExecutorLWD).mockImplementation(() => null);
    }
  });

  it("should keep the device step when one of two screens leaves", async () => {
    let mounted = 0;
    jest.mocked(LedgerSyncDeviceIntentExecutorLWD).mockImplementation(() => {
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
      jest.mocked(LedgerSyncDeviceIntentExecutorLWD).mockImplementation(() => null);
    }
  });

  it("should close the device step when the last screen leaves, while the host stays", async () => {
    let mounted = 0;
    jest.mocked(LedgerSyncDeviceIntentExecutorLWD).mockImplementation(() => {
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
      const rendered = renderHook(() => undefined, { wrapper: WithStepHost });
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
      jest.mocked(LedgerSyncDeviceIntentExecutorLWD).mockImplementation(() => null);
    }
  });

  it("should keep a newer run's device step when the replaced executor closes", async () => {
    const rendered = await renderStep();
    const first = await startToDeviceStep(rendered);
    const { onUserCancel } =
      jest.mocked(LedgerSyncDeviceIntentExecutorLWD).mock.calls.at(-1)?.[0] ?? {};

    act(() => {
      void rendered.result.current.start();
    });
    await waitFor(() => {
      const { state } = rendered.result.current;
      expect(state.status === "device-step" && state.step !== first.intent).toBe(true);
    });
    act(() => onUserCancel?.());

    expect(rendered.result.current.state).toMatchObject({ status: "device-step" });
    await expect(first.started).resolves.toBeUndefined();
  });

  it("should keep ready when the executor closes after the device step delivered", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);
    const { onUserCancel } =
      jest.mocked(LedgerSyncDeviceIntentExecutorLWD).mock.calls.at(-1)?.[0] ?? {};

    await act(async () => {
      await runJob(intent);
      await started;
    });
    act(() => onUserCancel?.());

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
