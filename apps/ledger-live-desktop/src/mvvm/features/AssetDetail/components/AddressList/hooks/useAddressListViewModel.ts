import { useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import type { Account, AccountLike, DistributionItem, AccountId } from "@ledgerhq/types-live";
import { getAccountCurrency } from "@ledgerhq/live-common/account/helpers";
import { ModularDrawerLocation } from "@ledgerhq/live-common/modularDrawer/enums";
import { setTrackingSource, track } from "@shared/analytics";
import { useSortByFiatValue } from "@features/platform-market-countervalues";
import { counterValueCurrencySelector } from "~/renderer/reducers/settings";
import { useSelector } from "LLD/hooks/redux";
import { accountsSelector } from "~/renderer/reducers/accounts";
import { getAccountUrl } from "~/renderer/utils/accountUrl";
import { ACCOUNTS_SIDEBAR_PATH } from "LLD/components/SideBar/utils";
import { useOpenAssetFlow } from "LLD/features/ModularDialog/hooks/useOpenAssetFlow";
import { MAD_SOURCE_PAGES } from "LLD/features/ModularDialog/analytics/modularDialog.types";
import { buildMainAccountByIdMap } from "@ledgerhq/asset-aggregation/assetDistribution/index";
import { ASSET_DETAIL_TRACKING_PAGE_NAME } from "LLD/features/AssetDetail/constants";
import { buildNavigationBackState } from "LLD/utils/navigationBackPath";
import {
  accountChainPageKey,
  assetChainPageKey,
  useAssetAccountChainNavigate,
} from "LLD/utils/assetAccountChain";
import { useReceiveNetworkLedgerIds } from "LLD/features/AssetDetail/hooks/useReceiveNetworkLedgerIds";
import { MAX_ADDRESSES_PREVIEW } from "../constants";

const getAccountFiatEntry = (account: AccountLike) => ({
  currency: getAccountCurrency(account),
  value: account.balance,
});

export function useAddressListViewModel(distributionItem: DistributionItem) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const navigateInChain = useAssetAccountChainNavigate();
  const { pathname: assetDetailPath } = useLocation();
  const { "*": routeAssetId = "" } = useParams<{ "*": string }>();
  const counterValueCurrency = useSelector(counterValueCurrencySelector);
  const nestedAccounts = useSelector(accountsSelector);

  const accountById = useMemo(() => buildMainAccountByIdMap(nestedAccounts), [nestedAccounts]);

  const lookupParentAccount = (id: AccountId): Account | undefined | null =>
    accountById.get(id) ?? null;

  const sortedAccounts = useSortByFiatValue(
    distributionItem.accounts,
    getAccountFiatEntry,
    counterValueCurrency,
  );

  const addressCount = sortedAccounts.length;
  const shouldShowSeeAll = addressCount > MAX_ADDRESSES_PREVIEW;
  const previewAccounts = useMemo(
    () => (shouldShowSeeAll ? sortedAccounts.slice(0, MAX_ADDRESSES_PREVIEW) : sortedAccounts),
    [shouldShowSeeAll, sortedAccounts],
  );

  const [isAllAddressesDialogOpen, setIsAllAddressesDialogOpen] = useState(false);

  const onSeeAll = () => {
    track("button_clicked", {
      button: "see_all_addresses",
      currency: distributionItem.currency.id,
      page: ASSET_DETAIL_TRACKING_PAGE_NAME,
    });
    setIsAllAddressesDialogOpen(true);
  };

  const onAllAddressesDialogOpenChange = (open: boolean) => {
    setIsAllAddressesDialogOpen(open);
  };

  const { openAddAccountFlow, openAssetFlow } = useOpenAssetFlow(
    { location: ModularDrawerLocation.ADD_ACCOUNT },
    MAD_SOURCE_PAGES.ASSET_DETAIL,
  );

  // Resolve the asset's full multi-network list so the add-account flow can offer
  // every network (e.g. ETH on Ethereum/Base/Arbitrum/Optimism), mirroring mobile.
  const networkLedgerIds = useReceiveNetworkLedgerIds({
    metaCurrencyId: distributionItem.metaCurrencyId,
    marketApiId: distributionItem.marketId,
    ticker: distributionItem.currency.ticker,
    currencyId: distributionItem.currency.id,
    fallbackLedgerIds: [],
  });

  const onAddAddress = () => {
    track("button_clicked", {
      button: "add_account",
      currency: distributionItem.currency.id,
      page: ASSET_DETAIL_TRACKING_PAGE_NAME,
    });
    if (networkLedgerIds.length > 1) {
      openAssetFlow(undefined, networkLedgerIds);
    } else {
      openAddAccountFlow(distributionItem.currency);
    }
  };

  const onAccountClick = (account: AccountLike, parentAccount?: Account | null) => {
    const mainAccount =
      account.type === "TokenAccount"
        ? (parentAccount ?? lookupParentAccount(account.parentId))
        : account;
    setTrackingSource(ASSET_DETAIL_TRACKING_PAGE_NAME);
    track("button_clicked", {
      button: "Account",
      currency: distributionItem.currency.id,
      chain: mainAccount ? getAccountCurrency(mainAccount).id : getAccountCurrency(account).id,
      page: ASSET_DETAIL_TRACKING_PAGE_NAME,
    });
    if (account.type === "TokenAccount" && !parentAccount) {
      navigate(ACCOUNTS_SIDEBAR_PATH);
      return;
    }
    navigateInChain(
      getAccountUrl(account.id, account.type === "TokenAccount" ? parentAccount?.id : undefined),
      {
        from: assetChainPageKey(routeAssetId),
        to: accountChainPageKey(account.type === "TokenAccount" ? account.parentId : account.id),
        state: buildNavigationBackState("accountBackPath", assetDetailPath).state,
      },
    );
  };

  const assetTicker = distributionItem.currency.ticker;

  return {
    previewAccounts,
    sortedAccounts,
    lookupParentAccount,
    onAddAddress,
    onAccountClick,
    sectionTitle: t("assetDetails.addresses"),
    sectionActionLabel: t("assetDetails.add"),
    addressCount,
    shouldShowSeeAll,
    onSeeAll,
    allAddressesDialog: {
      open: isAllAddressesDialogOpen,
      title: t("assetDetails.addressesDialog.title"),
      description: t("assetDetails.addressesDialog.description", { ticker: assetTicker }),
      onOpenChange: onAllAddressesDialogOpenChange,
    },
  };
}
