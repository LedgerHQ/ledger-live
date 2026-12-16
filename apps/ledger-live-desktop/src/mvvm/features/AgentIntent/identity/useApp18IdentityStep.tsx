import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AGENT_INTENT_IDENTITY_KEY,
  readPersistedAgentIntentIdentity,
  readPersistedAgentIntentIdentityState,
} from "@domain/entity-agent-intent-identity";
import { createIntent } from "@features/platform-device-intent";
import {
  app18ResultOrder,
  App18IdentityMockUnsupportedError,
  app18SeedGuard,
  createApp18Sdk,
  createIdentityStore,
  ledgerSyncRootIdFor,
  sharedApp18IdentityRunner,
  type App18IdentityStepState,
  persistedHoldingPending,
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
import type {
  MemberCredentials,
  TrustchainResult,
  WithDevice,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { withDevice } from "@ledgerhq/live-common/hw/deviceAccess";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import { useSelector, useStore } from "LLD/hooks/redux";
import { currentWriteGeneration, persistAgentIntentIdentity } from "~/renderer/storage";
import { ledgerKeyRingSessionSelector } from "~/setup/ledgerKeyRing";
import { useInstanceName } from "../../WalletSync/hooks/useInstanceName";
import { useTrustchainSdkSetup } from "../../WalletSync/hooks/useTrustchainSdk";
import { addMemberIntentLWDDefinition } from "../../WalletSync/deviceIntents/addMemberIntent/intentLWDDefinition";

/**
 * The App-18 identity of this instance: `start` restores it, or adds this instance to the
 * trustchain of the device seed. The app's `App18IdentityStepHost` mounts the device step.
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
    const keyRing = ledgerKeyRingSessionSelector(store.getState());
    if (isMockEnv || keyRing === null) {
      const error = keyRing
        ? new App18IdentityMockUnsupportedError()
        : new Error("The app config session is not set yet");
      setState({ status: "failed", error });
      return;
    }
    const { agentIntentEnvironment, trustchainApiBaseUrl } = keyRing;
    const createSdk = (withDeviceOf: WithDevice) =>
      createApp18Sdk({
        name,
        apiBaseUrl: trustchainApiBaseUrl,
        createSdk: context => getSdk(false, context, withDeviceOf),
      });
    const createSessionSdk: CreateSessionSdk = ({ dmk, sessionId }) =>
      createSdk(sessionWithDevice(() => new DmkCompatTransport(dmk, sessionId)));
    // A hard reset during the run must not bring its identity back into the new app.json.
    const generation = currentWriteGeneration();
    const assertNotReset = () => {
      if (currentWriteGeneration() !== generation) {
        throw new Error("The database was reset during the Agent Intent identity step");
      }
    };
    // What the DB middleware stores, not the store state Redux DevTools may have replaced.
    const persist = (memberCredentials: MemberCredentials) =>
      persistAgentIntentIdentity(
        () =>
          persistedHoldingPending(
            readPersistedAgentIntentIdentity(store.dispatch),
            agentIntentEnvironment,
            memberCredentials,
          ),
        generation,
      );

    await runner.start({
      dependencies: {
        // Decides from what the DB middleware stores, as `persist` does.
        store: createIdentityStore(
          {
            // The reset first: the DB middleware does not answer while a reset clears app.json.
            getState: () => {
              assertNotReset();
              return {
                [AGENT_INTENT_IDENTITY_KEY]: readPersistedAgentIntentIdentityState(store.dispatch),
              };
            },
            dispatch: action => {
              assertNotReset();
              return store.dispatch(action);
            },
          },
          agentIntentEnvironment,
        ),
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
          addMemberIntentLWDDefinition,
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

  const cancel = useCallback(() => runner.cancel(), [runner]);
  return { state, start, cancel };
}
