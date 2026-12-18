import { useCallback } from "react";
import { useNavigation } from "@react-navigation/native";
import { AssetCategory } from "@domain/api-aggregated-assets";
import { toReceiveTarget } from "@features/flow-receive";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import { useModularDrawerController } from "LLM/features/ModularDrawer";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import { NavigatorName, ScreenName } from "~/const";
import { useStore } from "~/context/hooks";

const REQUEST_SOURCE = "pay";
const REQUEST_CATEGORIES: AssetCategory[] = [AssetCategory.Stablecoins];

export type UsePayTabRequestReceive = Readonly<{
  open: () => void;
}>;

/**
 * Request: a stablecoin account, then the receive address screen on it, whatever `newReceiveFlow`
 * says. An account the account model does not know yet opens the legacy receive screen.
 */
export function usePayTabRequestReceive(): UsePayTabRequestReceive {
  const { navigate } = useNavigation<StackNavigatorNavigation<BaseNavigatorStackParamList>>();
  const { openDrawer } = useModularDrawerController();
  const store = useStore();

  const open = useCallback(() => {
    openDrawer({
      categories: REQUEST_CATEGORIES,
      flow: ModularDrawerLocation.RECEIVE_FLOW,
      source: REQUEST_SOURCE,
      enableAccountSelection: true,
      onAccountAssetSelected: ({ accountId, parentId, currency }) => {
        const target = toReceiveTarget(store.getState().accountEntries, accountId, currency.id);

        if (!target) {
          navigate(NavigatorName.ReceiveFunds, {
            screen: ScreenName.ReceiveConfirmation,
            params: { accountId, parentId, currency },
          });
          return;
        }
        navigate(NavigatorName.Receive, { screen: ScreenName.ReceiveAddress, params: target });
      },
    });
  }, [openDrawer, navigate, store]);

  return { open };
}
