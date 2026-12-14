import {
  findOperationDetailsTarget,
  handlers as operationDetailsHandlers,
} from "@features/platform-wallet-api-operation-details";
import { getAccountIdFromWalletAccountId } from "@ledgerhq/live-common/wallet-api/converters";
import type { WalletAPICustomHandlers } from "@ledgerhq/live-common/wallet-api/types";
import { useNavigation } from "@react-navigation/native";
import { useMemo } from "react";
import type { BaseNavigatorStackParamList } from "~/components/RootNavigator/types/BaseNavigator";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { useStore } from "~/context/hooks";
import { flattenAccountsSelector } from "~/reducers/accounts";

export function useOperationDetailsHandlers() {
  const navigation = useNavigation<StackNavigatorNavigation<BaseNavigatorStackParamList>>();
  const store = useStore();

  return useMemo<WalletAPICustomHandlers>(
    () =>
      operationDetailsHandlers({
        uiHooks: {
          "operationDetails.open": request =>
            navigation.navigate(
              ScreenName.OperationDetails,
              // Read at call time: a live app asks right after its broadcast, before any re-render.
              findOperationDetailsTarget(request, {
                accounts: flattenAccountsSelector(store.getState()),
                getAccountIdFromWalletAccountId,
              }),
            ),
        },
      }),
    [navigation, store],
  );
}
