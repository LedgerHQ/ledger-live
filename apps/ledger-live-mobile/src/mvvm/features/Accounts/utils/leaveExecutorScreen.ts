import type { NavigatorScreenParams, ParamListBase } from "@react-navigation/native";
import { NavigatorName } from "~/const";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { NetworkBasedAddAccountNavigator } from "../screens/AddAccount/types";

type AddAccountsHost = {
  [NavigatorName.AddAccounts]: NavigatorScreenParams<NetworkBasedAddAccountNavigator>;
};

type ExecutorNavigation = {
  getParent: <T = StackNavigatorNavigation<ParamListBase>>() => T;
};

/** Replaces the whole flow, so later screens do not stay in the transparent modal the executor uses. */
export function leaveExecutorScreen(
  navigation: ExecutorNavigation,
  next: NavigatorScreenParams<NetworkBasedAddAccountNavigator>,
) {
  navigation
    .getParent<StackNavigatorNavigation<AddAccountsHost> | undefined>()
    ?.replace(NavigatorName.AddAccounts, next);
}
