import type { CantonOnboardResult } from "@ledgerhq/coin-canton/types";
import { isCantonAccount } from "@ledgerhq/coin-canton/bridge/serialization";
import { addAccountsAction } from "@ledgerhq/live-common/account/addAccounts";
import type { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { Account } from "@ledgerhq/types-live";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { useCallback } from "react";
import type { Dispatch } from "redux";
import { NavigatorName, ScreenName } from "~/const";
import {
  restoreNavigationSnapshot as restoreNavigationSnapshotImpl,
  type NavigationSnapshot,
} from "../../../utils/navigationSnapshot";
import type { OnboardScreenViewModelParams } from "../types";

interface UseOnboardingNavigationParams extends OnboardScreenViewModelParams {
  accountsToAdd: Account[];
  accountToOnboard?: Account;
  cryptoCurrency: CryptoOrTokenCurrency;
  dispatch: Dispatch;
  existingAccounts: Account[];
  restoreNavigationSnapshot?: (
    navigation: NavigationProp<ParamListBase>,
    snapshot: NavigationSnapshot | undefined,
  ) => void;
}

export function useOnboardingNavigation({
  navigation,
  route,
  accountsToAdd,
  accountToOnboard,
  cryptoCurrency,
  dispatch,
  existingAccounts,
  restoreNavigationSnapshot = restoreNavigationSnapshotImpl,
}: UseOnboardingNavigationParams) {
  const {
    isReonboarding = false,
    accountToReonboard,
    restoreState,
    addAccountFlow,
    renamings: routeRenamings,
  } = route.params ?? {};

  const navigateToSuccess = useCallback(() => {
    navigation.getParent()?.navigate(NavigatorName.AddAccounts, {
      screen: ScreenName.AddAccountsSuccess,
      params: {
        accountsToAdd,
        currency: cryptoCurrency,
        ...(addAccountFlow ? { addAccountFlow } : {}),
      },
    });
  }, [navigation, accountsToAdd, cryptoCurrency, addAccountFlow]);

  const finishOnboarding = useCallback(
    (onboardResult: CantonOnboardResult) => {
      const accountsToDispatch =
        isReonboarding && accountToReonboard
          ? [
              {
                ...accountToReonboard,
                ...onboardResult.account,
                id: accountToReonboard.id,
              },
            ]
          : (() => {
              // Already-onboarded Canton accounts are importable even when unfunded (used=false). LIVE-32985
              const importableAccounts = accountsToAdd.filter(
                account =>
                  account.used || (isCantonAccount(account) && account.cantonResources.isOnboarded),
              );
              const completedAccount = onboardResult.account;

              const accounts = [...importableAccounts];
              if (completedAccount) {
                accounts.push(completedAccount);
              }

              return accounts;
            })();

      const renamings: Record<string, string> = {};
      if (!isReonboarding && routeRenamings) {
        for (const account of accountsToDispatch) {
          const name = routeRenamings[account.id];
          if (name) renamings[account.id] = name;
        }
        const onboardedFrom = accountToOnboard ?? accountsToAdd.find(account => !account.used);
        if (onboardResult.account && onboardedFrom && routeRenamings[onboardedFrom.id]) {
          renamings[onboardResult.account.id] = routeRenamings[onboardedFrom.id];
        }
      }

      dispatch(
        addAccountsAction({
          existingAccounts,
          scannedAccounts: accountsToDispatch,
          selectedIds: accountsToDispatch.map(account => account.id),
          renamings,
        }),
      );

      if (isReonboarding) {
        if (restoreState) {
          restoreNavigationSnapshot(navigation, restoreState);
        } else {
          navigation.goBack();
        }
      } else {
        navigateToSuccess();
      }
    },
    [
      isReonboarding,
      accountToReonboard,
      accountsToAdd,
      accountToOnboard,
      routeRenamings,
      dispatch,
      existingAccounts,
      restoreState,
      navigation,
      navigateToSuccess,
      restoreNavigationSnapshot,
    ],
  );

  return {
    navigateToSuccess,
    finishOnboarding,
  };
}
