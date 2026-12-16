import { useMemo } from "react";
import { getEnv } from "@shared/env";
import { useFeature } from "@features/platform-feature-flags";
import { readKeyRingRuntime, type KeyRingRuntime } from "@features/platform-key-ring";
import type { RotationReencryptionConfig } from "@features/platform-wallet-sync";
import getWalletSyncEnvironmentParams from "@ledgerhq/live-common/walletSync/getEnvironmentParams";
import { useDispatch, useStore } from "LLD/hooks/redux";
import { walletSelector } from "~/renderer/reducers/wallet";
import { useInstanceName } from "./useInstanceName";

export type KeyRingClientSetup = RotationReencryptionConfig &
  Readonly<{
    isMockEnv: boolean;
    instanceName: string;
    trustchainApiBaseUrl: string;
    runtime: KeyRingRuntime;
  }>;

/** What the key ring client of this app is built with, read at each render. */
export function useKeyRingClientSetup(): KeyRingClientSetup {
  const featureWalletSync = useFeature("lldWalletSync");
  const { trustchainApiBaseUrl, cloudSyncApiBaseUrl } = getWalletSyncEnvironmentParams(
    featureWalletSync?.params?.environment,
  );
  const instanceName = useInstanceName();
  const isMockEnv = !!getEnv("MOCK");
  const store = useStore();
  const dispatch = useDispatch();
  const runtime = useMemo(
    () => dispatch((_dispatch, _getState, extra) => readKeyRingRuntime(extra)),
    [dispatch],
  );

  return {
    isMockEnv,
    instanceName,
    trustchainApiBaseUrl,
    cloudSyncApiBaseUrl,
    getCurrentWSState: () => walletSelector(store.getState()).walletSync.walletSyncState,
    runtime,
  };
}
