import React, { useCallback, useEffect, useState } from "react";
import { BackHandler } from "react-native";
import { createIntent } from "@features/platform-device-intent";
import { AGENT_LEDGER_SYNC_MIN_VERSION, createApp18Sdk } from "@features/platform-agent-intent";
import {
  createLedgerSyncResultOrder,
  sessionWithDevice,
  type TrustchainSession,
  type TrustchainSessionIntent,
} from "@features/platform-intent-wallet-sync";
import { getSdk } from "@ledgerhq/ledger-key-ring-protocol/index";
import { DmkCompatTransport } from "@ledgerhq/live-dmk-shared";
import { useSelector } from "~/context/hooks";
import { isModalLockedSelector } from "~/reducers/appstate";
import { appConfig } from "~/setup";
import { useInstanceName } from "../../WalletSync/hooks/useInstanceName";
import { LedgerSyncDeviceIntentExecutorLWM } from "../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM";
import { trustchainSessionIntentLWMDefinition } from "../deviceIntents/trustchainSession/intentLWMDefinition";

export type RunOnDevice = <T>(work: (session: TrustchainSession) => Promise<T>) => Promise<T>;

type DeviceRun = Readonly<{ intent: TrustchainSessionIntent; cancel: () => void }>;

export function useAgentDeviceStep(): Readonly<{
  runOnDevice: RunOnDevice;
  deviceStep: React.ReactElement | null;
}> {
  const name = useInstanceName();
  const isLocked = useSelector(isModalLockedSelector);
  const [run, setRun] = useState<DeviceRun>();

  const runOnDevice = useCallback<RunOnDevice>(
    work =>
      new Promise((resolve, reject) => {
        let refusal: Error | undefined;
        const end = () => setRun(current => (current?.intent === intent ? undefined : current));
        const intent = createIntent(
          trustchainSessionIntentLWMDefinition,
          {
            createSessionSdk: ({ dmk, sessionId }) =>
              createApp18Sdk({
                name,
                apiBaseUrl: appConfig.trustchainApiBaseUrl,
                createSdk: context =>
                  getSdk(
                    false,
                    context,
                    sessionWithDevice(() => new DmkCompatTransport(dmk, sessionId)),
                  ),
              }),
            resultOrder: createLedgerSyncResultOrder(),
            run: async session => resolve(await work(session)),
          },
          {
            onJobStateChanged: jobState => {
              if (jobState.type === "device-rejected") refusal = jobState.error;
              if (jobState.type === "failed") reject(jobState.error);
              if (jobState.type === "failed" || jobState.type === "completed") end();
            },
          },
        );
        setRun({
          intent,
          cancel: () => {
            reject(refusal ?? new Error("The device step was closed"));
            end();
          },
        });
      }),
    [name],
  );

  useEffect(() => {
    if (!run) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!isLocked) run.cancel();
      return true;
    });
    return () => subscription.remove();
  }, [isLocked, run]);

  const deviceStep = run ? (
    <LedgerSyncDeviceIntentExecutorLWM
      key={run.intent.uuid}
      intent={run.intent}
      minVersion={AGENT_LEDGER_SYNC_MIN_VERSION}
      onUserCancel={run.cancel}
    />
  ) : null;

  return { runOnDevice, deviceStep };
}
