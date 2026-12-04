import React, { useCallback, useMemo, useState } from "react";
import { createIntent } from "@features/platform-device-intent";
import {
  AGENT_LEDGER_SYNC_MIN_VERSION,
  App18IdentityMockUnsupportedError,
  createApp18IdentityRunner,
  createApp18Sdk,
  createIdentityStore,
  ledgerSyncRootIdFor,
  type App18IdentityStepState,
} from "@features/platform-agent-intent";
import {
  createLedgerSyncResultOrder,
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
import { getEnv } from "@shared/env";
import { useSelector, useStore } from "LLD/hooks/redux";
import { flushPendingWrites } from "~/renderer/storage";
import { ledgerKeyRingSessionSelector } from "~/setup/ledgerKeyRing";
import { useInstanceName } from "../../WalletSync/hooks/useInstanceName";
import { useTrustchainSdkSetup } from "../../WalletSync/hooks/useTrustchainSdk";
import { addMemberIntentLWDDefinition } from "../../WalletSync/deviceIntents/addMemberIntent/intentLWDDefinition";
import { LedgerSyncDeviceIntentExecutorLWD } from "../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWD";

// App-18 runs are not Ledger Sync runs: a late Ledger Sync result must not drop an App-18 one.
const app18ResultOrder = createLedgerSyncResultOrder();

/**
 * The App-18 identity of this instance: `start` restores it, or adds this instance to the
 * trustchain of the device seed, and `element` is the device step to mount meanwhile.
 */
export function useApp18IdentityStep() {
  const store = useStore();
  const ledgerSyncApiBaseUrl = useTrustchainSdkSetup().context.apiBaseUrl;
  const ledgerSyncTrustchain = useSelector(trustchainSelector);
  const name = useInstanceName();
  const [state, setState] = useState<App18IdentityStepState<AddMemberIntent>>({ status: "idle" });
  const runner = useMemo(() => createApp18IdentityRunner<AddMemberIntent>(setState), []);

  const start = useCallback(async () => {
    const keyRing = ledgerKeyRingSessionSelector(store.getState());
    if (getEnv("MOCK") || keyRing === null) {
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

    await runner.start({
      dependencies: {
        store: createIdentityStore(store, agentIntentEnvironment),
        trustchain: createSdk(withDevice),
        persist: flushPendingWrites,
      },
      options: {
        ledgerSyncRootId: ledgerSyncRootIdFor({
          trustchainApiBaseUrl,
          ledgerSync: { apiBaseUrl: ledgerSyncApiBaseUrl, trustchain: ledgerSyncTrustchain },
        }),
      },
      createDeviceStep: ({ memberCredentials }, { deliver, fail }) =>
        createIntent<AddMemberJobState, AddMemberIntentInput, undefined, TrustchainResult>(
          addMemberIntentLWDDefinition,
          { memberCredentials, createSessionSdk, resultOrder: app18ResultOrder },
          {
            onResult: deliver,
            onJobStateChanged: jobState => {
              if (jobState.type === "failed") fail(jobState.error);
            },
          },
        ),
    });
  }, [store, runner, name, ledgerSyncApiBaseUrl, ledgerSyncTrustchain]);

  const cancel = useCallback(() => runner.cancel(), [runner]);

  const element =
    state.status === "device-step" ? (
      <LedgerSyncDeviceIntentExecutorLWD
        key={state.step.uuid}
        intent={state.step}
        minVersion={AGENT_LEDGER_SYNC_MIN_VERSION}
        onUserCancel={cancel}
      />
    ) : null;

  return { state, start, cancel, element };
}
