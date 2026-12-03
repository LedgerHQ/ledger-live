import { useCallback } from "react";
import type { AccountHeroActionId } from "@features/flow-account-detail-hero";
import {
  ACCOUNT_DETAIL_EVENTS,
  ACCOUNT_DETAIL_PAGES,
  quickActionClickedProps,
} from "@features/flow-account-detail";
import { track } from "@shared/analytics";
import { useDispatch } from "LLD/hooks/redux";
import { useOpenSendFlow } from "LLD/features/Send/hooks/useOpenSendFlow";
import { importLLDCoinFamily } from "~/renderer/families";
import { useLegacyAccount, useLegacyAssetAccount } from "../../hooks/legacy/useLegacyAccount";
import type { AccountDetailTarget } from "../../types";
import { getAccountTrackingFacts } from "../../utils/accountTracking";
import type { AccountAsset, AccountAssetsByAction } from "./types";
import { useInvestActions } from "./useInvestActions";
import type { PickAccountAsset } from "./usePickAccountAsset";

import { openReceiveFlow } from "LLD/features/Receive";
export function useAccountHeroActions(
  target: AccountDetailTarget,
  assets: readonly AccountAsset[],
  byAction: AccountAssetsByAction,
  pickAsset: PickAccountAsset,
): (id: AccountHeroActionId) => void {
  const { accountUUID, currency } = target;
  const dispatch = useDispatch();
  const openSendFlow = useOpenSendFlow();
  const legacyAccount = useLegacyAccount(accountUUID);
  const legacyAssetAccount = useLegacyAssetAccount(accountUUID);
  const onInvest = useInvestActions({ target, byAction, pickAsset });

  const openSend = useCallback(
    (asset: AccountAsset) => {
      const legacy = legacyAssetAccount(asset.account.assetId);
      if (!legacy) return;
      openSendFlow({
        account: legacy.account,
        parentAccount: legacy.parentAccount,
        source: ACCOUNT_DETAIL_PAGES.account,
      });
    },
    [legacyAssetAccount, openSendFlow],
  );

  return useCallback(
    (id: AccountHeroActionId) => {
      track(
        ACCOUNT_DETAIL_EVENTS.buttonClicked,
        quickActionClickedProps(getAccountTrackingFacts(target), id),
      );
      switch (id) {
        case "receive":
          if (legacyAccount) {
            dispatch(
              openReceiveFlow({ account: legacyAccount, sourcePage: ACCOUNT_DETAIL_PAGES.account }),
            );
          }
          return;
        case "send":
          void importLLDCoinFamily(currency.family).then(({ isTransferDisabled }) =>
            pickAsset(
              assets.filter(asset => {
                const legacy = legacyAssetAccount(asset.account.assetId);
                return !legacy || !isTransferDisabled?.(legacy.account, legacy.parentAccount);
              }),
              openSend,
              id,
            ),
          );
          return;
        case "buy":
        case "sell":
        case "earn":
          onInvest(id);
          return;
        default:
          return;
      }
    },
    [
      target,
      currency.family,
      assets,
      dispatch,
      legacyAccount,
      legacyAssetAccount,
      onInvest,
      openSend,
      pickAsset,
    ],
  );
}
