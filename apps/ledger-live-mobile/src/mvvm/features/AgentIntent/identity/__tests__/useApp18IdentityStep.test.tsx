import React from "react";
import { firstValueFrom, tap, toArray } from "rxjs";
import {
  importAgentIntentIdentity,
  selectAgentIntentIdentityRecord,
  selectPersistedAgentIntentIdentity,
} from "@domain/entity-agent-intent-identity";
import type { AddMemberIntent } from "@features/platform-intent-wallet-sync";
import {
  AGENT_LEDGER_SYNC_MIN_VERSION,
  agentIntentEnvironmentOfSession,
  App18IdentityMockUnsupportedError,
} from "@features/platform-agent-intent";
import {
  TrustchainResultType,
  type GetOrCreateTrustchainCallbacks,
  type MemberCredentials,
  type Trustchain,
  type TrustchainSDKContext,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { getEnv, setEnv } from "@shared/env";
import { act, render, renderHook, waitFor } from "@tests/test-renderer";
import { saveAgentIntentIdentity } from "~/db";
import { appConfig, appConfigSession } from "~/setup";
import { buildDeviceConnection } from "../../../WalletSync/deviceIntents/__tests__/ledgerSyncIntentTestKit";
import { LedgerSyncDeviceIntentExecutorLWM } from "../../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM";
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
      restoreTrustchain: (trustchain: Trustchain) => Promise.resolve(trustchain),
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

jest.mock("../../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM", () => ({
  LedgerSyncDeviceIntentExecutorLWM: jest.fn(() => null),
}));

jest.mock("../../../WalletSync/hooks/useInstanceName", () => ({
  useInstanceName: () => "Mobile instance",
}));

async function renderStep() {
  const rendered = renderHook(() => useApp18IdentityStep());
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
function runJob(intent: AddMemberIntent) {
  return firstValueFrom(
    intent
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
      .pipe(
        tap(jobState => intent.onJobStateChanged?.(jobState)),
        toArray(),
      ),
  );
}

const storedRecord = (rendered: Rendered) =>
  selectAgentIntentIdentityRecord(rendered.store.getState(), ENVIRONMENT);

describe("useApp18IdentityStep", () => {
  beforeEach(() => {
    jest.clearAllMocks();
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
    expect(saveAgentIntentIdentity).toHaveBeenCalledTimes(1);
    expect(saveAgentIntentIdentity).toHaveBeenCalledWith(
      selectPersistedAgentIntentIdentity(rendered.store.getState()),
    );
    render(<>{rendered.result.current.element}</>);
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
    expect(rendered.result.current.element).toBeNull();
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

  it("should still store a result the device delivers after a cancel", async () => {
    const rendered = await renderStep();
    const { intent, started } = await startToDeviceStep(rendered);

    await act(async () => {
      rendered.result.current.cancel();
      await started;
    });
    expect(rendered.result.current.state).toEqual({ status: "idle" });
    expect(rendered.result.current.element).toBeNull();

    await act(async () => {
      intent.onResult?.({ type: TrustchainResultType.created, trustchain: TRUSTCHAIN });
      await rendered.result.current.start();
    });

    expect(storedRecord(rendered)?.trustchain).toEqual(TRUSTCHAIN);
    expect(rendered.result.current.state).toMatchObject({ status: "ready" });
  });

  it("should refuse the mock SDK, whose keys an identity cannot store", async () => {
    const mock = getEnv("MOCK");
    setEnv("MOCK", "1");
    try {
      const rendered = await renderStep();

      await act(() => rendered.result.current.start());

      expect(rendered.result.current.state).toEqual({
        status: "failed",
        error: new App18IdentityMockUnsupportedError(),
      });
      expect(storedRecord(rendered)).toBeUndefined();
    } finally {
      setEnv("MOCK", mock);
    }
  });
});
