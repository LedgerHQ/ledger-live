import type { AnyAccountId } from "@ledgerhq/types-live";
import { track } from "@shared/analytics";
import { useNavigation } from "@react-navigation/core";
import { useCallback } from "react";
import { useTheme } from "styled-components/native";
import { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { NetworkBasedAddAccountNavigator } from "../AddAccount/types";
import { AddAccountContexts } from "../AddAccount/enums";
import { AccountLikeEnhanced } from "../ScanDeviceAccounts/types";
import useAnalytics from "LLM/hooks/useAnalytics";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { useReceiveRoute } from "LLM/features/Receive/hooks/useReceiveRoute";

export type Props = BaseComposite<
  StackNavigatorProps<NetworkBasedAddAccountNavigator, ScreenName.AddAccountsSuccess>
>;
export default function useAddAccountSuccessViewModel({ route }: Props) {
  const { currency, accountsToAdd, context, onCloseNavigation, addAccountFlow } =
    route.params || {};
  const { colors, space } = useTheme();
  const navigation = useNavigation();
  const { analyticsMetadata } = useAnalytics(context, undefined, addAccountFlow);

  const keyExtractor = useCallback((item: AccountLikeEnhanced) => item?.id, []);

  const statusColor = colors.neutral.c100;

  const getReceiveRoute = useReceiveRoute();
  const goToAccounts = useCallback(
    (accountId: AnyAccountId) => () => {
      if (context === AddAccountContexts.AddAccounts) {
        navigation.navigate(ScreenName.Account, {
          accountId,
        });
      } else {
        navigation.navigate(
          ...getReceiveRoute({
            ...route.params,
            accountId,
          }),
        );
      }

      const clickMetadata = analyticsMetadata[ScreenName.AddAccountsSuccess]?.onSelectAccount;
      if (clickMetadata) track(clickMetadata.eventName, clickMetadata.payload);
    },
    [getReceiveRoute, navigation, route.params, context, analyticsMetadata],
  );

  return {
    space,
    currency,
    accountsToAdd,
    statusColor,
    goToAccounts,
    keyExtractor,
    onCloseNavigation,
    addAccountFlow: addAccountFlow ?? LEGACY_ADD_ACCOUNT_FLOW,
  };
}
