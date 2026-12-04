import { useCallback, useRef, useState } from "react";
import BigNumber from "bignumber.js";
import { useNavigation, type ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { useRemoteLiveAppManifest } from "@ledgerhq/live-common/platform/providers/RemoteLiveAppProvider/index";
import { useLocalLiveAppManifest } from "@ledgerhq/live-common/wallet-api/LocalLiveAppProvider/index";
import { accountsSlice, type AccountUUID } from "@domain/entity-account";
import { selectAccountAssetBalance } from "@domain/entity-account-balance";
import {
  CryptoOrTokenCurrencyIdSchema,
  type CryptoOrTokenCurrencyId,
} from "@domain/entity-currency";
import {
  findCryptoCurrencyById,
  getAddressExplorer,
  getDefaultExplorerView,
} from "@domain/entity-currency-crypto";
import type { Unit } from "@domain/entity-currency-unit";
import { ACCOUNT_DETAIL_PAGES } from "@features/flow-account-detail";
import { useAccountData } from "@features/platform-account-data";
import { RECEIVE_SOURCES } from "@features/flow-receive";
import {
  EMPTY_FIGURE,
  type CoinUIHost,
  type CoinUINavigationIntent,
} from "@features/platform-coin-ui";
import { useOpenStakeDrawer } from "LLM/features/Stake";
import { useReceiveRoute } from "LLM/features/Receive/hooks/useReceiveRoute";
import { useNewSendFlowFeature } from "LLM/features/Send/hooks/useNewSendFlowFeature";
import { useStake } from "LLM/hooks/useStake/useStake";
import { NavigatorName, ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { useSelector, useStore } from "~/context/hooks";
import { getStakeLabelLocaleBased } from "~/helpers/getStakeLabelLocaleBased";
import { accountSelector } from "~/reducers/accounts";
import { currencySettingsDefaults } from "~/helpers/CurrencySettingsDefaults";
import { discreetModeSelector, localeSelector } from "~/reducers/settings";
import type { State } from "~/reducers/types";

const { selectAccountLegacyId } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

const useLegacyAccountReader = () => {
  const store = useStore();
  return useCallback(
    (accountUUID: AccountUUID) => {
      const state = store.getState();
      const legacyId = selectAccountLegacyId(state, accountUUID);
      return legacyId ? accountSelector(state, { accountId: legacyId }) : undefined;
    },
    [store],
  );
};

type CurrenciesSettings = State["settings"]["currenciesSettings"];

const resolveNativeUnit = (
  assetId: CryptoOrTokenCurrencyId,
  currenciesSettings: CurrenciesSettings,
): Unit | undefined => {
  const currency = findCryptoCurrencyById(assetId);
  if (!currency) return undefined;
  return currenciesSettings[currency.ticker]?.unit ?? currencySettingsDefaults(currency).unit;
};

const useTokenUnits = () => {
  const [units, setUnits] = useState<Partial<Record<string, Unit>>>({});
  const requested = useRef(new Set<string>());

  const request = useCallback((assetId: CryptoOrTokenCurrencyId) => {
    if (requested.current.has(assetId)) return;
    requested.current.add(assetId);
    getCryptoAssetsStore()
      .findTokenById(assetId)
      .then(token => {
        const unit = token?.units[0];
        if (unit) setUnits(previous => ({ ...previous, [assetId]: unit }));
      })
      .catch(() => requested.current.delete(assetId));
  }, []);

  return { units, request };
};

const useFormatAmount: CoinUIHost["useFormatAmount"] = () => {
  const locale = useSelector(localeSelector);
  const currenciesSettings = useSelector(state => state.settings.currenciesSettings);
  const { units: tokenUnits, request: requestTokenUnit } = useTokenUnits();

  return useCallback(
    (assetId, amount, { discreet = false, showCode = false } = {}) => {
      const nativeUnit = resolveNativeUnit(assetId, currenciesSettings);
      if (!nativeUnit) requestTokenUnit(assetId);
      const unit = nativeUnit ?? tokenUnits[assetId];
      if (!unit) return EMPTY_FIGURE;
      return formatCurrencyUnit(unit, BigNumber(amount), { showCode, discreet, locale });
    },
    [locale, currenciesSettings, tokenUnits, requestTokenUnit],
  );
};

const useDiscreetMode: CoinUIHost["useDiscreetMode"] = () => useSelector(discreetModeSelector);

const useEarnLabel: CoinUIHost["useEarnLabel"] = () => {
  const { t } = useTranslation();
  return t(getStakeLabelLocaleBased());
};

const useAddressExplorerUrl: CoinUIHost["useAddressExplorerUrl"] = accountUUID => {
  const currency = useSelector(state => {
    const legacyId = selectAccountLegacyId(state, accountUUID);
    return legacyId ? accountSelector(state, { accountId: legacyId })?.currency : undefined;
  });
  return useCallback(
    (address: string) => {
      const explorerView = currency && getDefaultExplorerView(currency);
      return explorerView && getAddressExplorer(explorerView, address);
    },
    [currency],
  );
};

const useCanEarn: CoinUIHost["useCanEarn"] = accountUUID => {
  const { getCanStakeCurrency } = useStake();
  useAccountData("balance", accountUUID);
  const nativeAssetId = useSelector(state => {
    const legacyId = selectAccountLegacyId(state, accountUUID);
    const currencyId = legacyId && accountSelector(state, { accountId: legacyId })?.currency.id;
    const parsed = CryptoOrTokenCurrencyIdSchema.safeParse(currencyId);
    return parsed.success ? parsed.data : undefined;
  });
  const spendableBalance = useSelector(state =>
    nativeAssetId
      ? selectAccountAssetBalance(state, accountUUID, nativeAssetId)?.spendableBalance
      : undefined,
  );
  return (
    nativeAssetId !== undefined &&
    getCanStakeCurrency(nativeAssetId) &&
    spendableBalance !== undefined &&
    BigInt(spendableBalance) > BigInt(0)
  );
};

const STAKEKIT_APP_ID = "stakekit";

const useCoinUINavigate: CoinUIHost["useNavigate"] = () => {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase, string, ScreenName>>();
  const readLegacyAccount = useLegacyAccountReader();
  const { openStakeForAccount } = useOpenStakeDrawer({
    sourceScreenName: ACCOUNT_DETAIL_PAGES.account,
  });
  const remoteManifest = useRemoteLiveAppManifest(STAKEKIT_APP_ID);
  const localManifest = useLocalLiveAppManifest(STAKEKIT_APP_ID);
  const stakekitManifest = remoteManifest || localManifest;
  const getReceiveRoute = useReceiveRoute();
  const { isEnabledForFamily } = useNewSendFlowFeature();

  return useCallback(
    (intent: CoinUINavigationIntent) => {
      const account = readLegacyAccount(intent.accountUUID);
      if (!account) return;
      const tokenAccount =
        "tokenId" in intent && intent.tokenId
          ? account.subAccounts?.find(({ token }) => token.id === intent.tokenId)
          : undefined;

      switch (intent.type) {
        case "earn":
          void openStakeForAccount(account);
          return;
        case "earnProvider":
          if (!stakekitManifest) return;
          navigation.navigate(ScreenName.PlatformApp, {
            platform: stakekitManifest.id,
            name: stakekitManifest.name,
            accountId: account.id,
            yieldId: intent.yieldId,
            pendingaction: intent.pendingAction,
          });
          return;
        case "receive":
          if (intent.tokenId && !tokenAccount) return;
          navigation.navigate(
            ...getReceiveRoute({
              accountId: tokenAccount?.id ?? account.id,
              parentId: tokenAccount ? account.id : undefined,
              currency: tokenAccount?.token ?? account.currency,
              source: RECEIVE_SOURCES.accountPage,
            }),
          );
          return;
        case "send":
          if (intent.tokenId && !tokenAccount) return;
          if (isEnabledForFamily(account.currency.family, account.currency.id)) {
            navigation.navigate(NavigatorName.SendFlow, {
              params: { account: tokenAccount ?? account, parentAccount: tokenAccount && account },
            });
            return;
          }
          navigation.navigate(NavigatorName.SendFunds, {
            screen: ScreenName.SendSelectRecipient,
            params: {
              accountId: tokenAccount?.id ?? account.id,
              parentId: tokenAccount && account.id,
            },
          });
          return;
      }
    },
    [
      readLegacyAccount,
      openStakeForAccount,
      stakekitManifest,
      navigation,
      getReceiveRoute,
      isEnabledForFamily,
    ],
  );
};

export const coinUIHost: CoinUIHost = {
  useFormatAmount,
  useDiscreetMode,
  useEarnLabel,
  useAddressExplorerUrl,
  useCanEarn,
  useNavigate: useCoinUINavigate,
};
