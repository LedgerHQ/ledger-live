import { walletSyncUpdate } from "@domain/entity-wallet-sync";
import { remoteAccountsSynced } from "@domain/entity-account";
import { track } from "@shared/analytics";
import { useCallback } from "react";
import { useDispatch } from "~/context/hooks";
import {
  MemberCredentials,
  Trustchain,
  TrustchainSDK,
} from "@ledgerhq/ledger-key-ring-protocol/types";
import { setTrustchain, resetTrustchainStore } from "@ledgerhq/ledger-key-ring-protocol/store";
import { log } from "@ledgerhq/logs";
import { AnalyticsEvents } from "LLM/features/WalletSync/Analytics/enums";

export function useOnTrustchainRefreshNeeded(
  trustchainSdk: TrustchainSDK,
  memberCredentials: MemberCredentials | null,
): (trustchain: Trustchain) => Promise<void> {
  const dispatch = useDispatch();
  const onTrustchainRefreshNeeded = useCallback(
    async (trustchain: Trustchain) => {
      try {
        if (!memberCredentials) return;
        log("walletsync", "onTrustchainRefreshNeeded " + trustchain.rootId);
        const newTrustchain = await trustchainSdk.restoreTrustchain(trustchain, memberCredentials);
        dispatch(setTrustchain(newTrustchain));
      } catch (e) {
        const eName = (e as { name?: string })?.name;
        if (eName === "TrustchainEjected" || eName === "TrustchainNotAllowed") {
          dispatch(resetTrustchainStore());
          dispatch(remoteAccountsSynced([]));
          dispatch(walletSyncUpdate({ data: null, version: 0 }));
          track(AnalyticsEvents.LedgerSyncDeactivated);
        }
      }
    },
    [dispatch, trustchainSdk, memberCredentials],
  );
  return onTrustchainRefreshNeeded;
}
