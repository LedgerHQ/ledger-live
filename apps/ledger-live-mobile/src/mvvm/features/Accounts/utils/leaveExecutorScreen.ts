import {
  CommonActions,
  type NavigationState,
  type NavigatorScreenParams,
  type ParamListBase,
} from "@react-navigation/native";
import { NavigatorName } from "~/const";
import type { StackNavigatorNavigation } from "~/components/RootNavigator/types/helpers";
import type { NetworkBasedAddAccountNavigator } from "../screens/AddAccount/types";

type AddAccountsHost = {
  [NavigatorName.AddAccounts]: NavigatorScreenParams<NetworkBasedAddAccountNavigator>;
};

type ExecutorParentNavigation = {
  getState: () => NavigationState | undefined;
  dispatch: (action: (state: NavigationState) => ReturnType<typeof CommonActions.reset>) => void;
};

type ExecutorNavigation = {
  getParent: <T = StackNavigatorNavigation<ParamListBase>>() => T;
};

type CloseExecutorNavigation = ExecutorNavigation & {
  goBack: () => void;
  isFocused: () => boolean;
  getState: () => { key?: string } | undefined;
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

/** Removes the executor flow without popping a screen opened on top of it. */
export function closeExecutorScreen(navigation: CloseExecutorNavigation) {
  if (navigation.isFocused()) {
    navigation.goBack();
    return;
  }

  const ownStateKey = navigation.getState()?.key;
  const parent = navigation.getParent<ExecutorParentNavigation | undefined>();
  const parentRoutes = parent?.getState()?.routes;
  if (!parent || !parentRoutes || parentRoutes.length <= 1) return;

  const ownRoute =
    (ownStateKey ? parentRoutes.find(route => route.state?.key === ownStateKey) : undefined) ??
    [...parentRoutes].reverse().find(route => route.name === NavigatorName.AddAccounts);
  if (!ownRoute) return;

  const ownRouteKey = ownRoute.key;
  parent.dispatch(state => {
    const ownIndex = state.routes.findIndex(route => route.key === ownRouteKey);
    if (ownIndex === -1 || state.routes.length <= 1) return CommonActions.reset(state);
    const routes = state.routes.filter((_, index) => index !== ownIndex);
    const index =
      ownIndex < state.index ? state.index - 1 : Math.min(state.index, routes.length - 1);
    return CommonActions.reset({ ...state, routes, index });
  });
}
