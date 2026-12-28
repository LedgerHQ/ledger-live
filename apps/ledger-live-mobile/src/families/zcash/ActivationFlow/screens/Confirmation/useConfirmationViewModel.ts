import { useCallback } from "react";
import { track } from "@shared/analytics";
import type { ZcashAccount } from "@ledgerhq/coin-zcash/types";
import { useTranslation } from "~/context/Locale";
import { useDispatch } from "~/context/hooks";
import { updateAccountWithUpdater } from "~/actions/accounts";
import { ScreenName } from "~/const";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { buildActivatedPrivateInfo } from "../../activation";
import { useActivationFlow } from "../../ActivationFlowContext";
import type { ZcashActivationFlowParamList } from "../../types";
import {
  markPrivateBalanceEnabled,
  ZCASH_PRIVATE_BALANCE_ENABLED,
} from "../../../zcashActivationTracking";

export const CONFIRMATION_LEARN_MORE_URL = "https://support.ledger.com/article/115005177269-zd";

export type ConfirmationProps = StackNavigatorProps<
  ZcashActivationFlowParamList,
  ScreenName.ZcashActivationConfirmation
>;

export function useConfirmationViewModel({ navigation, route }: ConfirmationProps) {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const { accountId } = route.params;
  const { ufvk, birthday, shieldedAddress, syncFromZero } = useActivationFlow();

  const onEnable = useCallback(
    (startSyncNow: boolean) => {
      dispatch(
        updateAccountWithUpdater({
          accountId,
          updater: account => ({
            ...account,
            privateInfo: buildActivatedPrivateInfo((account as ZcashAccount).privateInfo, {
              ufvk,
              birthday,
              shieldedAddress,
              startSyncNow,
            }),
          }),
        }),
      );
      track(ZCASH_PRIVATE_BALANCE_ENABLED, {
        flow: "exportUfvk",
        currency: "zcash",
        syncFromZero,
        startSyncNow,
      });
      markPrivateBalanceEnabled(accountId);
      navigation.getParent()?.goBack();
    },
    [dispatch, accountId, ufvk, birthday, shieldedAddress, syncFromZero, navigation],
  );

  return {
    t,
    learnMoreUrl: CONFIRMATION_LEARN_MORE_URL,
    onLater: useCallback(() => onEnable(false), [onEnable]),
    onStartSync: useCallback(() => onEnable(true), [onEnable]),
    trackScreen: {
      category: "Export ZCash key",
      name: "Step Confirmation Success",
      flow: "exportUfvk",
      currency: "zcash",
    },
  };
}

export type ConfirmationViewModel = ReturnType<typeof useConfirmationViewModel>;
