import { useMemo } from "react";
import { getEnv } from "@shared/env";
import type { KeyRingClientConfig } from "@features/platform-key-ring";
import type { RotationReencryptionConfig } from "@features/platform-wallet-sync";
import { useKeyRingRuntime } from "@features/platform-ledger-sync";
import { useStore } from "~/context/hooks";
import { walletSelector } from "~/reducers/wallet";
import { useInstanceName } from "./useInstanceName";
import { useLedgerSyncBackends } from "./useLedgerSyncBackends";

export type KeyRingClientSetup = Omit<KeyRingClientConfig, "deviceBridge"> &
  RotationReencryptionConfig;

/** What the key ring client of this app is built with, whichever device bridge it uses. */
export function useKeyRingClientSetup(): KeyRingClientSetup {
  const { keyRingApiBaseUrl, cloudSyncApiBaseUrl } = useLedgerSyncBackends();
  const mock = !!getEnv("MOCK");
  const instanceName = useInstanceName();
  const runtime = useKeyRingRuntime();
  const store = useStore();

  return useMemo(
    () => ({
      mock,
      instanceName,
      apiBaseUrl: keyRingApiBaseUrl,
      runtime,
      cloudSyncApiBaseUrl,
      getCurrentWSState: () => walletSelector(store.getState()).walletSync.walletSyncState,
    }),
    [mock, instanceName, keyRingApiBaseUrl, runtime, cloudSyncApiBaseUrl, store],
  );
}
