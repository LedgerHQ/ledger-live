import { useCallback } from "react";
import { useModularDrawerController } from "../ModularDrawer";
import { CryptoOrTokenCurrency } from "@domain/entity-currency";
import type { AssetCategory } from "@domain/api-aggregated-assets";
import { NavigatorName, ScreenName } from "~/const";
import { useNavigation } from "@react-navigation/native";
import { AccountLike, Account } from "@ledgerhq/types-live";
import { getAccountCurrency } from "@ledgerhq/live-common/account/index";
import { RootNavigation } from "~/components/RootNavigator/types/helpers";
import { setOriginFlow } from "~/analytics/originFlow";
import { HOOKS_TRACKING_LOCATIONS } from "~/analytics/hooks/variables";
import { useReceiveNoahEntry } from "../Noah/useNoahEntryPoint";
import { useReceiveOptionsDrawerController } from "./useReceiveOptionsDrawerController";
import { useReceiveRoute } from "./hooks/useReceiveRoute";

/**
 * Kept for the receive verify-address step, not wired yet (PayTab has its own copy).
 * @public
 */
export { VerifyAddressExecutorLWM } from "./verifyAddressIntent/VerifyAddressExecutorLWM";

type Props = {
  currency?: CryptoOrTokenCurrency;
  /**
   * Pre-selection list of ledger currency ids forwarded to the Modular Drawer.
   * When non-empty, takes priority over `currency` to pre-select every network
   * of a multi-network asset (e.g. USDC on Ethereum + Polygon + Base).
   */
  currencyIds?: string[];
  /**
   * DADA asset categories to filter the drawer server-side (e.g. Stablecoins).
   * Unlike `currencyIds`, the full category catalog stays browsable instead of
   * pre-selecting a fixed set of ledger ids.
   */
  categories?: AssetCategory[];
  sourceScreenName: string;
  navigationOverride?: RootNavigation;
  hideBackButton?: boolean;
  fromMenu?: boolean;
};
export function useOpenReceiveDrawer({
  currency,
  currencyIds,
  categories,
  sourceScreenName,
  navigationOverride,
  hideBackButton,
  fromMenu,
}: Props) {
  const defaultNavigation = useNavigation();
  const { openDrawer } = useModularDrawerController();
  const { openDrawer: openReceiveOptionsDrawer } = useReceiveOptionsDrawerController();

  const { showNoahMenu } = useReceiveNoahEntry({
    currency: currency,
    fromMenu: fromMenu,
  });

  const getReceiveRoute = useReceiveRoute();
  const openReceiveConfirmation = useCallback(
    (account: AccountLike, parentAccount?: Account) => {
      const accountCurrency = getAccountCurrency(account);

      const confirmationParams = {
        parentId: parentAccount?.id,
        currency: accountCurrency,
        accountId: (account.type !== "Account" && account?.parentId) || account.id,
      };

      // Onboarding (navigationOverride) keeps the legacy receive screen: its success step reads that
      // screen's outcome. Every other entry goes through the receive route rule.
      if (navigationOverride) {
        navigationOverride.navigate(NavigatorName.BaseOnboarding, {
          screen: NavigatorName.ReceiveFunds,
          params: {
            screen: ScreenName.ReceiveConfirmation,
            params: confirmationParams,
          },
        });
      } else {
        defaultNavigation.navigate(
          ...getReceiveRoute({
            ...confirmationParams,
            hideBackButton: hideBackButton ?? true,
            source: sourceScreenName,
          }),
        );
      }
    },
    [defaultNavigation, navigationOverride, hideBackButton, getReceiveRoute, sourceScreenName],
  );

  const handleOnclick = useCallback(
    (fromReceiveOptionsDrawer: boolean = false) => {
      setOriginFlow(HOOKS_TRACKING_LOCATIONS.receiveFlow);
      if (showNoahMenu && !fromReceiveOptionsDrawer) {
        openReceiveOptionsDrawer({
          currency: currency,
          currencyIds: currencyIds,
          sourceScreenName: sourceScreenName,
          fromMenu: fromMenu,
        });
      } else {
        const hasCurrencyIds = !!currencyIds?.length;
        const currencies = hasCurrencyIds ? currencyIds : currency ? [currency.id] : [];
        return openDrawer({
          currencies,
          categories,
          flow: "receive_flow",
          source: sourceScreenName,
          areCurrenciesFiltered: hasCurrencyIds || !!currency,
          enableAccountSelection: true,
          onAccountSelected: openReceiveConfirmation,
        });
      }
    },
    [
      currency,
      currencyIds,
      categories,
      openDrawer,
      sourceScreenName,
      openReceiveConfirmation,
      showNoahMenu,
      openReceiveOptionsDrawer,
      fromMenu,
    ],
  );

  const openReceiveForAccount = useCallback(
    (account: AccountLike, parentAccount?: Account) => {
      setOriginFlow(HOOKS_TRACKING_LOCATIONS.receiveFlow);
      openReceiveConfirmation(account, parentAccount);
    },
    [openReceiveConfirmation],
  );

  return {
    handleOpenReceiveDrawer: handleOnclick,
    openReceiveForAccount,
  };
}
