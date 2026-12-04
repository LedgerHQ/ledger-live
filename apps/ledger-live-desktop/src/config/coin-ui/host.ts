import { useCallback, useRef, useState } from "react";
import BigNumber from "bignumber.js";
import { useNavigate } from "react-router";
import { getCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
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
import { useAccountData } from "@features/platform-account-data";
import {
  EMPTY_FIGURE,
  type CoinUIHost,
  type CoinUINavigationIntent,
} from "@features/platform-coin-ui";
import { openReceiveFlow } from "LLD/features/Receive";
import { useOpenSendFlow } from "LLD/features/Send/hooks/useOpenSendFlow";
import { useDispatch, useSelector, useStore } from "LLD/hooks/redux";
import { useNavigateToStakeForAccount } from "LLD/hooks/useNavigateToStakeForAccount";
import { useStake } from "LLD/hooks/useStake";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import { useGetStakeLabelLocaleBased } from "~/renderer/hooks/useGetStakeLabelLocaleBased";
import type { State } from "~/renderer/reducers";
import { accountSelector } from "~/renderer/reducers/accounts";
import { currencySettingsDefaults, localeSelector } from "~/renderer/reducers/settings";
import { getAccountUrl } from "~/renderer/utils";

const STAKEKIT_PATH = "/platform/stakekit";

const { selectAccountLegacyId } = accountsSlice.getSelectors(
  (state: State) => state.accountEntries,
);

const useLegacyAccountReader = () => {
  const store = useStore();
  return useCallback(
    (accountUUID: AccountUUID) => {
      const state = store.getState();
      const legacyId = selectAccountLegacyId(state, accountUUID);
      const account = legacyId ? accountSelector(state, { accountId: legacyId }) : undefined;
      return legacyId && account ? { legacyId, account } : undefined;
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
      return formatCurrencyUnit(unit, BigNumber(amount), {
        disableRounding: true,
        alwaysShowSign: false,
        showCode,
        discreet,
        locale,
      });
    },
    [locale, currenciesSettings, tokenUnits, requestTokenUnit],
  );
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

const currentPathname = () => window.location.hash.slice(1).split(/[?#]/)[0] || "/";

const useCoinUINavigate: CoinUIHost["useNavigate"] = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const openSendFlow = useOpenSendFlow();
  const { navigateToStakeForAccount } = useNavigateToStakeForAccount();
  const readLegacyAccount = useLegacyAccountReader();

  return useCallback(
    (intent: CoinUINavigationIntent) => {
      const legacy = readLegacyAccount(intent.accountUUID);
      if (!legacy) return;
      const { account, legacyId } = legacy;
      const tokenAccount =
        "tokenId" in intent && intent.tokenId
          ? account.subAccounts?.find(({ token }) => token.id === intent.tokenId)
          : undefined;

      switch (intent.type) {
        case "earn":
          navigateToStakeForAccount(account, undefined, {
            source: intent.source,
            returnTo: currentPathname(),
          });
          return;
        case "earnProvider":
          navigate(STAKEKIT_PATH, {
            state: {
              yieldId: intent.yieldId,
              pendingaction: intent.pendingAction,
              accountId: legacyId,
              returnTo: getAccountUrl(legacyId),
            },
          });
          return;
        case "receive":
          if (intent.tokenId && !tokenAccount) return;
          void dispatch(
            openReceiveFlow(
              tokenAccount ? { account: tokenAccount, parentAccount: account } : { account },
            ),
          );
          return;
        case "send":
          if (intent.tokenId && !tokenAccount) return;
          openSendFlow(
            tokenAccount ? { account: tokenAccount, parentAccount: account } : { account },
          );
          return;
      }
    },
    [readLegacyAccount, navigate, dispatch, openSendFlow, navigateToStakeForAccount],
  );
};

export const coinUIHost: CoinUIHost = {
  useFormatAmount,
  useDiscreetMode,
  useEarnLabel: useGetStakeLabelLocaleBased,
  useAddressExplorerUrl,
  useCanEarn,
  useNavigate: useCoinUINavigate,
};
