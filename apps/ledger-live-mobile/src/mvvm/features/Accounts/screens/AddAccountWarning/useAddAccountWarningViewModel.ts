import type { AnyAccountId } from "@ledgerhq/types-live";
import { track } from "@shared/analytics";
import { BaseComposite, StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { NetworkBasedAddAccountNavigator } from "../AddAccount/types";
import { useTheme } from "styled-components/native";
import { useNavigation } from "@react-navigation/core";
import { useCallback } from "react";
import { AddAccountContexts } from "../AddAccount/enums";
import useAnalytics from "LLM/hooks/useAnalytics";
import { LEGACY_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import { useReceiveRoute } from "LLM/features/Receive/hooks/useReceiveRoute";

export type Props = BaseComposite<
  StackNavigatorProps<NetworkBasedAddAccountNavigator, ScreenName.AddAccountsWarning>
>;

export default function useAddAccountWarningViewModel({ route }: Props) {
  const {
    emptyAccount,
    emptyAccountName,
    cannotAddMessage,
    cannotAddReason,
    currency,
    context,
    onCloseNavigation,
    addAccountFlow,
  } = route.params || {};
  const { colors, space } = useTheme();
  const navigation = useNavigation();
  const { analyticsMetadata } = useAnalytics(context, undefined, addAccountFlow);

  const statusColor = colors.warning.c70;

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

      const clickMetadata = analyticsMetadata[ScreenName.AddAccountsWarning]?.onSelectAccount;
      if (clickMetadata) track(clickMetadata.eventName, clickMetadata.payload);
    },
    [getReceiveRoute, navigation, route.params, context, analyticsMetadata],
  );

  const handleOnCloseWarningScreen = useCallback(() => {
    if (typeof onCloseNavigation === "function") {
      onCloseNavigation();
      return;
    }
    navigation.goBack();
  }, [navigation, onCloseNavigation]);

  return {
    space,
    emptyAccount,
    emptyAccountName,
    cannotAddMessage,
    cannotAddReason,
    currency,
    statusColor,
    goToAccounts,
    handleOnCloseWarningScreen,
    addAccountFlow: addAccountFlow ?? LEGACY_ADD_ACCOUNT_FLOW,
  };
}
