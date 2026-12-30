import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AGENT_INTENT_IDENTITY_KEY,
  readPersistedAgentIntentIdentity,
  readPersistedAgentIntentIdentityState,
} from "@domain/entity-agent-intent-identity";
import { createIntent } from "@features/platform-device-intent";
import {
  app18ResultOrder,
  agentIntentEnvironmentOfSession,
  App18IdentityMockUnsupportedError,
  app18SeedGuard,
  createApp18Sdk,
  createIdentityStore,
  ledgerSyncRootIdFor,
  sharedApp18IdentityRunner,
  type App18IdentityStepState,
  type ResolveApp18IdentityOptions,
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
import { useSelector, useStore } from "~/context/hooks";
import { saveAgentIntentIdentity } from "~/db";
import { appConfig, appConfigSession } from "~/setup";
import { useInstanceName } from "../../WalletSync/hooks/useInstanceName";
import { useTrustchainSdkSetup } from "../../WalletSync/hooks/useTrustchainSdk";
import { addMemberIntentLWMDefinition } from "../../WalletSync/deviceIntents/addMemberIntent/intentLWMDefinition";

type StartOptions = Pick<ResolveApp18IdentityOptions, "replaceStored">;

/**
 * The App-18 identity of this instance: `start` restores it, or adds this instance to the
 * trustchain of the device seed, always the latter with `replaceStored`. The app's
 * `App18IdentityStepHost` mounts the device step.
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

  const start = useCallback(
    async ({ replaceStored }: StartOptions = {}) => {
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
      // The store middleware already wrote each change; written again so a failure stops the device
      // step, which must never add a key that is not on disk. What the middleware stores, not the
      // store state Redux DevTools may have replaced.
      const environment = agentIntentEnvironmentOfSession(appConfigSession);
      const persist = (memberCredentials: MemberCredentials) =>
        Promise.resolve().then(() =>
          saveAgentIntentIdentity(
            persistedHoldingPending(
              readPersistedAgentIntentIdentity(store.dispatch),
              environment,
              memberCredentials,
            ),
          ),
        );

      await runner.start({
        dependencies: {
          // Decides from what the middleware stores, as `persist` does.
          store: createIdentityStore(
            {
              getState: () => ({
                [AGENT_INTENT_IDENTITY_KEY]: readPersistedAgentIntentIdentityState(store.dispatch),
              }),
              dispatch: store.dispatch,
            },
            environment,
          ),
          trustchain: createSdk(withDevice),
          persist,
        },
        options: {
          replaceStored,
          ledgerSyncRootId: ledgerSyncRootIdFor({
            trustchainApiBaseUrl,
            ledgerSync: { apiBaseUrl: ledgerSyncApiBaseUrl, trustchain: ledgerSyncTrustchain },
          }),
        },
        createDeviceStep: (deviceStep, { deliver, fail }) => {
          const intent = createIntent<
            AddMemberJobState,
            AddMemberIntentInput,
            undefined,
            TrustchainResult
          >(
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
                if (jobState.type === "device-rejected") runner.cancelDeviceStep(intent);
                if (jobState.type === "failed") fail(jobState.error);
              },
            },
          );
          return intent;
        },
      });
    },
    [store, runner, isMockEnv, name, ledgerSyncApiBaseUrl, ledgerSyncTrustchain],
  );

  const cancel = useCallback(() => runner.cancel(), [runner]);
  return { state, getState: runner.getState, start, cancel };
}
