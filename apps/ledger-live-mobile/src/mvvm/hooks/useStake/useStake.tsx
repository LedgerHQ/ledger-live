import { useCallback, useContext, useMemo } from "react";
import { getEarnDepositParams } from "@features/flow-stake-position";
import { liveAppContext as remoteLiveAppContext } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { LiveAppRegistry } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/types";
import { liveAppContext as localLiveAppProviderContext } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { LiveAppManifest, Loadable } from "@ledgerhq/live-common/platform/types";
import { getDappNetworkChainId } from "@ledgerhq/live-common/platform/dapp";
import { appendQueryParamsToManifestURL } from "@ledgerhq/live-common/wallet-api/utils/appendQueryParamsToManifestURL";
import type {
  Account,
  AccountLike,
  AnyAccountId,
  TokenAccount,
  WalletApiAccountId,
} from "@ledgerhq/types-live";
import {
  getAccountCurrency,
  getAccountSpendableBalance,
  isTokenAccount,
} from "@ledgerhq/ledger-wallet-framework/account/helpers";
import { accountToWalletAPIAccount } from "@ledgerhq/live-common/wallet-api/converters";
import { NavigatorName, ScreenName } from "~/const";
import { type WalletState } from "~/reducers/wallet";
import { deriveAccountIdForManifest } from "@ledgerhq/live-common/wallet-api/utils/deriveAccountIdForManifest";
import { useVersionedStakePrograms } from "./useVersionedStakePrograms";

import { EarnLiveAppNavigatorParamList } from "~/components/RootNavigator/types/EarnLiveAppNavigator";

const getRemoteLiveAppManifestById = (
  appId: string,
  liveAppRegistry: Loadable<LiveAppRegistry>,
) => {
  if (!liveAppRegistry.value || !appId) {
    return undefined;
  }

  return (
    liveAppRegistry.value.liveAppFilteredById[appId] || liveAppRegistry.value.liveAppById[appId]
  );
};

function getEarnRouteWithoutManifest(
  appDetails: Parameters<typeof getEarnDepositParams>[0],
  walletAccountId: WalletApiAccountId,
  ledgerAccountId: AnyAccountId,
  currencyId: string,
  cryptoAssetId?: string,
) {
  const earnParams = getEarnDepositParams(appDetails);
  if (!earnParams) {
    console.warn(
      `useStake(): No platformId (${appDetails?.platform}) or manifest found for currency ${currencyId}. Use useStakeDrawer or StakeFlow.`,
    );
    return null;
  }

  return {
    screen: NavigatorName.Earn as const,
    params: {
      screen: ScreenName.Earn as const,
      platform: "earn" as const,
      params: {
        ...earnParams,
        ...(cryptoAssetId ? { cryptoAssetId } : {}),
        accountId: walletAccountId,
        walletAccountId,
        ledgerAccountId,
      },
    },
  };
}

export function useStake() {
  const featureFlag = useVersionedStakePrograms();
  const enabledCurrencies = useMemo(
    () => featureFlag?.params?.list || [],
    [featureFlag?.params?.list],
  );

  const redirects = useMemo(
    () => new Map(Object.entries(featureFlag?.params?.redirects || {})),
    [featureFlag?.params?.redirects],
  );

  const partnerSupportedAssets = useMemo(() => Array.from(redirects.keys()), [redirects]);

  const remoteLiveAppRegistry: Loadable<LiveAppRegistry> = useContext(remoteLiveAppContext).state;

  const getLocalLiveAppManifestById = useContext(
    localLiveAppProviderContext,
  ).getLocalLiveAppManifestById;

  const getManifest = useCallback(
    (platformId: string) => {
      const localManifest = getLocalLiveAppManifestById(platformId);
      const remoteManifest = getRemoteLiveAppManifestById(platformId, remoteLiveAppRegistry);
      const manifest: LiveAppManifest | undefined = localManifest || remoteManifest;
      return manifest;
    },
    [getLocalLiveAppManifestById, remoteLiveAppRegistry],
  );

  const getPartnerForCurrency = useCallback(
    (currencyId: string) => redirects.get(currencyId) ?? null,
    [redirects],
  );

  const getCanStakeUsingPlatformApp = useCallback(
    (currencyId: string) => (!currencyId ? false : redirects.has(currencyId)),
    [redirects],
  );

  const getCanStakeUsingLedgerLive = useCallback(
    (currencyId: string) => (!currencyId ? false : enabledCurrencies.includes(currencyId)),
    [enabledCurrencies],
  );

  const getCanStakeCurrency = useCallback(
    (currencyId: string) =>
      getCanStakeUsingPlatformApp(currencyId) || getCanStakeUsingLedgerLive(currencyId),
    [getCanStakeUsingLedgerLive, getCanStakeUsingPlatformApp],
  );

  /** @returns Base navigator route params to third party platform app, or to Earn dashboard deposit flow.
   * Returns null if not available for provided account or currency.*/
  const getRouteParamsForPlatformApp: (
    account: Account | TokenAccount | AccountLike,
    walletState: WalletState,
    parentAccount?: Account,
    cryptoAssetId?: string,
  ) =>
    | {
        screen: NavigatorName.Earn;
        params: {
          screen: ScreenName.Earn;
          platform: "earn";
          params: EarnLiveAppNavigatorParamList | Record<string, unknown>;
        };
      }
    | {
        navigator: NavigatorName.NoFundsFlow;
        screen: ScreenName.PlatformApp | ScreenName.NoFunds;
        params: Record<string, unknown>;
      }
    | {
        screen: ScreenName.PlatformApp;
        params: Record<string, unknown>;
      }
    | null = useCallback(
    (
      account: Account | TokenAccount | AccountLike,
      walletState: WalletState,
      parentAccount?: Account,
      cryptoAssetId?: string,
    ) => {
      const walletApiAccount = accountToWalletAPIAccount(
        walletState.accountNames,
        account,
        parentAccount,
      );
      const parentWalletApiAccountId = parentAccount
        ? accountToWalletAPIAccount(walletState.accountNames, parentAccount)?.id
        : null;

      if (getAccountSpendableBalance(account).isZero()) {
        return {
          navigator: NavigatorName.NoFundsFlow,
          screen: ScreenName.NoFunds,
          params: {
            account,
            parentAccount,
          },
        };
      }
      const depositCurrencyId = getAccountCurrency(account)?.id;

      if (!depositCurrencyId) {
        return null;
      }

      const appDetails = getPartnerForCurrency(depositCurrencyId);
      const platformId = appDetails?.platform;
      const manifest = !platformId ? null : getManifest(platformId);

      if (!platformId || !manifest) {
        return getEarnRouteWithoutManifest(
          appDetails,
          walletApiAccount.id,
          account.id,
          depositCurrencyId,
          cryptoAssetId,
        );
      }

      const customPartnerParams = appDetails?.queryParams ?? {};

      const earningsAccountId = isTokenAccount(account) ? account.parentId : account.id;

      /** For some providers, we also need to pass the address of the specific asset being deposited: asset_id={chain_id}_{contract_address} */
      const tokenContractAddress = isTokenAccount(account) ? account.token.contractAddress : null;
      const earningsAccountChainId = getDappNetworkChainId(
        manifest,
        isTokenAccount(account) ? account.token.parentCurrencyId : account.currency.id,
      );
      const asset_id =
        earningsAccountChainId && tokenContractAddress
          ? `${earningsAccountChainId}_${tokenContractAddress}`
          : null;

      const accountIdForManifestVersion = deriveAccountIdForManifest(
        earningsAccountId,
        walletApiAccount.id,
        manifest,
      );

      const customDappURL = appendQueryParamsToManifestURL(manifest, {
        ...customPartnerParams,
        ...(asset_id ? { asset_id } : {}),
        accountId: accountIdForManifestVersion,
        ...(cryptoAssetId ? { cryptoAssetId } : {}),
      })?.toString();

      const isEarnManifest = ["earn", "earn-stg", "earn-prd-eks"].includes(manifest.id);
      if (isEarnManifest) {
        // Earn live app uses a different navigator
        return {
          screen: NavigatorName.Earn,
          params: {
            screen: ScreenName.Earn,
            platform: "earn",
            params: {
              ...customPartnerParams,
              platform: manifest.id,
              name: manifest.name,
              accountId: accountIdForManifestVersion,
              parentAccountId: parentWalletApiAccountId,
              ledgerAccountId: account.id,
              walletAccountId: walletApiAccount.id,
              customDappURL: customDappURL ?? undefined,
              ...(cryptoAssetId ? { cryptoAssetId } : {}),
            },
          },
        };
      }

      return {
        screen: ScreenName.PlatformApp,
        params: {
          ...customPartnerParams,
          platform: manifest.id,
          name: manifest.name,
          accountId: accountIdForManifestVersion,
          ledgerAccountId: account.id,
          walletAccountId: walletApiAccount.id,
          customDappURL: customDappURL ?? undefined,
        },
      };
    },
    [getPartnerForCurrency, getManifest],
  );

  return {
    enabledCurrencies,
    partnerSupportedAssets,
    getCanStakeCurrency,
    getCanStakeUsingPlatformApp,
    getCanStakeUsingLedgerLive,
    getRouteParamsForPlatformApp,
  };
}
