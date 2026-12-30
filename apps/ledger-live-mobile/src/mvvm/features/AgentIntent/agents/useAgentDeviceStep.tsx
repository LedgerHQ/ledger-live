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
import {
  DeviceFlowFailureType,
  DmkCompatTransport,
  type DeviceFlowFailure,
} from "@ledgerhq/live-dmk-shared";
import { useSelector } from "~/context/hooks";
import { isModalLockedSelector } from "~/reducers/appstate";
import { appConfig } from "~/setup";
import { useInstanceName } from "../../WalletSync/hooks/useInstanceName";
import { LedgerSyncDeviceIntentExecutorLWM } from "../../WalletSync/deviceIntents/LedgerSyncDeviceIntentExecutorLWM";
import { createTrustchainSessionIntentLWMDefinition } from "../deviceIntents/trustchainSession/intentLWMDefinition";
import {
  createTrustchainSessionActivityStore,
  type TrustchainSessionActivity,
} from "../deviceIntents/trustchainSession/sessionActivity";

export type DeviceStepProgress = Readonly<{
  during: <T>(activity: TrustchainSessionActivity, task: () => Promise<T>) => Promise<T>;
  show: (activity: TrustchainSessionActivity | undefined) => void;
}>;

export type RunOnDevice = <T>(
  work: (session: TrustchainSession, progress: DeviceStepProgress) => Promise<T>,
) => Promise<T>;

type DeviceRun = Readonly<{
  intent: TrustchainSessionIntent;
  isOpen: boolean;
  cancel: (closedFailure: DeviceFlowFailure | null) => void;
  end: () => void;
}>;

function refusalOf(closedFailure: DeviceFlowFailure | null): Error | undefined {
  if (closedFailure?.failureType !== DeviceFlowFailureType.UserRefusedOnDevice) return undefined;
  return Object.assign(new Error("Refused on the device"), { name: "UserRefusedOnDevice" });
}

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
        const end = () => setRun(current => (current?.intent === intent ? undefined : current));
        const close = () =>
          setRun(current => (current?.intent === intent ? { ...current, isOpen: false } : current));
        const activity = createTrustchainSessionActivityStore();
        const progress: DeviceStepProgress = {
          during: async (shownActivity, task) => {
            activity.show(shownActivity);
            try {
              return await task();
            } finally {
              activity.show(undefined);
            }
          },
          show: activity.show,
        };
        const intent = createIntent(
          createTrustchainSessionIntentLWMDefinition(activity),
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
            run: async session => resolve(await work(session, progress)),
          },
          {
            onJobStateChanged: jobState => {
              if (jobState.type === "device-rejected" || jobState.type === "failed") {
                reject(jobState.error);
              }
              // A sheet unmounted while it still opens never leaves the screen, so it closes first.
              if (
                jobState.type === "device-rejected" ||
                jobState.type === "failed" ||
                jobState.type === "completed"
              ) {
                close();
              }
            },
          },
        );
        setRun({
          intent,
          isOpen: true,
          cancel: closedFailure => {
            reject(refusalOf(closedFailure) ?? new Error("The device step was closed"));
            // The sheet also reports the close asked for above; it unmounts once it is dismissed.
            setRun(current => (current?.intent === intent && current.isOpen ? undefined : current));
          },
          end,
        });
      }),
    [name],
  );

  useEffect(() => {
    if (!run) return;
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      if (!isLocked) run.cancel(null);
      return true;
    });
    return () => subscription.remove();
  }, [isLocked, run]);

  const deviceStep = run ? (
    <LedgerSyncDeviceIntentExecutorLWM
      key={run.intent.uuid}
      intent={run.intent}
      minVersion={AGENT_LEDGER_SYNC_MIN_VERSION}
      isRequestingToBeOpened={run.isOpen}
      onDeviceSheetDismissed={run.isOpen ? undefined : run.end}
      onUserCancel={run.cancel}
    />
  ) : null;

  return { runOnDevice, deviceStep };
}
