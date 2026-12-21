import { getEnv } from "@shared/env";
import type { KeyRingRuntime } from "@features/platform-key-ring";
import { useKeyRingRuntime } from "@features/platform-ledger-sync";
import type { RotationReencryptionConfig } from "@features/platform-wallet-sync";
import { useStore } from "LLD/hooks/redux";
import { walletSelector } from "~/renderer/reducers/wallet";
import { useInstanceName } from "./useInstanceName";
import { useWalletSyncBackends } from "./useWalletSyncBackends";

export type KeyRingClientSetup = RotationReencryptionConfig &
  Readonly<{
    isMockEnv: boolean;
    instanceName: string;
    trustchainApiBaseUrl: string;
    runtime: KeyRingRuntime;
  }>;

/** What the key ring client of this app is built with, read at each render. */
export function useKeyRingClientSetup(): KeyRingClientSetup {
  const { trustchainApiBaseUrl, cloudSyncApiBaseUrl } = useWalletSyncBackends();
  const instanceName = useInstanceName();
  const isMockEnv = !!getEnv("MOCK");
  const store = useStore();
  const runtime = useKeyRingRuntime();

  return {
    isMockEnv,
    instanceName,
    trustchainApiBaseUrl,
    cloudSyncApiBaseUrl,
    getCurrentWSState: () => walletSelector(store.getState()).walletSync.walletSyncState,
    runtime,
  };
}
