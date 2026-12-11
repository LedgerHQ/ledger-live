import { remoteAccountsSynced } from "@domain/entity-account";
import { v1CloudSyncAuth, v1CloudSyncKey } from "@features/platform-wallet-sync/legacy";
import { useTrustchainSdk } from "./useTrustchainSdk";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import {
  trustchainSelector,
  resetTrustchainStore,
  memberCredentialsSelector,
} from "@ledgerhq/ledger-key-ring-protocol/store";
import { useMutation } from "@tanstack/react-query";
import { setFlow } from "~/renderer/actions/walletSync";
import { Flow, Step } from "~/renderer/reducers/walletSync";
import { QueryKey } from "./type.hooks";
import { useCloudSyncSDK } from "./useWatchWalletSync";
import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import { track } from "@shared/analytics";

export function useDestroyTrustchain() {
  const dispatch = useDispatch();
  const sdk = useTrustchainSdk();
  const cloudSyncSDK = useCloudSyncSDK();
  const trustchain = useSelector(trustchainSelector);
  const memberCredentials = useSelector(memberCredentialsSelector);

  const deleteMutation = useMutation({
    mutationFn: async () => {
      if (!trustchain || !memberCredentials) {
        return;
      }
      await cloudSyncSDK.destroy(
        v1CloudSyncKey(sdk, trustchain),
        v1CloudSyncAuth(sdk, trustchain, memberCredentials),
      );
      await sdk.destroyApplication(trustchain, memberCredentials);
    },
    mutationKey: [QueryKey.destroyTrustchain, trustchain],
    onSuccess: () => {
      dispatch(setFlow({ flow: Flow.ManageBackup, step: Step.BackupDeleted }));
      dispatch(resetTrustchainStore());
      dispatch(remoteAccountsSynced([]));
      track("ledgersync_deactivated");
      dispatch(walletSyncUpdate({ data: null, version: 0 }));
    },
    onError: () => dispatch(setFlow({ flow: Flow.ManageBackup, step: Step.BackupDeletionError })),
  });

  return { deleteMutation };
}
