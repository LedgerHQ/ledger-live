import React, { useCallback, useEffect, useMemo, useState } from "react";
import { selectPersistedAgentIntentIdentity } from "@domain/entity-agent-intent-identity";
import { createIntent } from "@features/platform-device-intent";
import {
  AGENT_LEDGER_SYNC_MIN_VERSION,
  app18ResultOrder,
  agentIntentEnvironmentOfSession,
  App18IdentityMockUnsupportedError,
  app18SeedGuard,
  createApp18Sdk,
  createIdentityStore,
  ledgerSyncRootIdFor,
  restoreApp18Identity,
  sharedApp18IdentityRunner,
  type App18IdentityStepState,
} from "@features/platform-agent-intent";
import {
  sessionWithDevice,
  type AddMemberIntent,
  type AddMemberIntentInput,
  type AddMemberJobState,
  type CreateSessionSdk,
} from "@features/platform-intent-wallet-sync";
import { getSdk } from "@ledgerhq/ledger-key-ring-protocol/index";
import { trustchainSelector } from "@ledgerhq/ledger-key-ring-protocol/store";
import type { TrustchainResult, WithDevice } from "@ledgerhq/ledger-key-ring-protocol/types";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import { useSelector, useStore } from "~/context/hooks";
import { saveAgentIntentIdentity } from "~/db";
import { appConfig, appConfigSession } from "~/setup";
import { useInstanceName } from "../../WalletSync/hooks/useInstanceName";
import { useTrustchainSdkSetup } from "../../WalletSync/hooks/useTrustchainSdk";
import { addMemberIntentLWMDefinition } from "../../WalletSync/deviceIntents/addMemberIntent/intentLWMDefinition";
import { LedgerSyncDeviceIntentExecutorLWM } from "../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM";

/**
 * The App-18 identity of this instance: `start` restores it, or adds this instance to the
 * trustchain of the device seed, and `element` is the device step to mount meanwhile.
 */
export function useApp18IdentityStep() {
  const store = useStore();
  const { context: ledgerSyncContext, isMockEnv } = useTrustchainSdkSetup();
  const ledgerSyncApiBaseUrl = ledgerSyncContext.apiBaseUrl;
  const ledgerSyncTrustchain = useSelector(trustchainSelector);
  const name = useInstanceName();
  // One runner per store: a remount must not start a second queue of runs. The last unmount
  // cancels the run, which settles, and a later device result is still stored.
  const runner = useMemo(() => sharedApp18IdentityRunner<AddMemberIntent>(store), [store]);
  const [state, setState] = useState<App18IdentityStepState<AddMemberIntent>>(runner.getState);
  useEffect(() => {
    setState(runner.getState());
    return runner.subscribe(setState);
  }, [runner]);

  const start = useCallback(async () => {
    if (isMockEnv) {
      setState({ status: "failed", error: new App18IdentityMockUnsupportedError() });
      return;
    }
    const { trustchainApiBaseUrl } = appConfig;
    const createSdk = (withDeviceOf: WithDevice) =>
      createApp18Sdk({
        name,
        apiBaseUrl: trustchainApiBaseUrl,
        createSdk: context => getSdk(false, context, withDeviceOf),
      });
    const createSessionSdk: CreateSessionSdk = ({ dmk, sessionId }) =>
      createSdk(sessionWithDevice(() => new DmkCompatTransport(dmk, sessionId)));
    // DBSave writes after the next render: the device step needs the pending credentials on disk.
    const persist = () =>
      saveAgentIntentIdentity(selectPersistedAgentIntentIdentity(store.getState()));

    await runner.start({
      dependencies: {
        store: createIdentityStore(store, agentIntentEnvironmentOfSession(appConfigSession)),
        trustchain: createSdk(withDevice),
        persist,
      },
      options: {
        ledgerSyncRootId: ledgerSyncRootIdFor({
          trustchainApiBaseUrl,
          ledgerSync: { apiBaseUrl: ledgerSyncApiBaseUrl, trustchain: ledgerSyncTrustchain },
        }),
      },
      createDeviceStep: (deviceStep, { deliver, fail }) =>
        createIntent<AddMemberJobState, AddMemberIntentInput, undefined, TrustchainResult>(
          addMemberIntentLWMDefinition,
          {
            memberCredentials: deviceStep.memberCredentials,
            createSessionSdk,
            resultOrder: app18ResultOrder,
            onInitialResponse: app18SeedGuard(deviceStep),
          },
          {
            onResult: deliver,
            onJobStateChanged: jobState => {
              if (jobState.type === "failed") fail(jobState.error);
            },
          },
        ),
    });
  }, [store, runner, isMockEnv, name, ledgerSyncApiBaseUrl, ledgerSyncTrustchain]);

  const restore = useCallback(async () => {
    if (isMockEnv) return undefined;
    const { trustchainApiBaseUrl } = appConfig;
    return restoreApp18Identity(
      {
        store: createIdentityStore(store, agentIntentEnvironmentOfSession(appConfigSession)),
        trustchain: createApp18Sdk({
          name,
          apiBaseUrl: trustchainApiBaseUrl,
          createSdk: context => getSdk(false, context, withDevice),
        }),
      },
      {
        ledgerSyncRootId: ledgerSyncRootIdFor({
          trustchainApiBaseUrl,
          ledgerSync: { apiBaseUrl: ledgerSyncApiBaseUrl, trustchain: ledgerSyncTrustchain },
        }),
      },
    );
  }, [store, isMockEnv, name, ledgerSyncApiBaseUrl, ledgerSyncTrustchain]);

  const cancel = useCallback(() => runner.cancel(), [runner]);
  // A sheet closing after the step settled must not reset its result.
  const cancelDeviceStep = useCallback(() => runner.cancelDeviceStep(), [runner]);

  const element =
    state.status === "device-step" ? (
      <LedgerSyncDeviceIntentExecutorLWM
        key={state.step.uuid}
        intent={state.step}
        minVersion={AGENT_LEDGER_SYNC_MIN_VERSION}
        onUserCancel={cancelDeviceStep}
      />
    ) : null;

  return { state, start, restore, cancel, element };
}
