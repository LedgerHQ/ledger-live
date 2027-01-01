import { useCallback } from "react";
import { Linking } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import BigNumber from "bignumber.js";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { useCosmosFamilyMappedDelegations } from "@ledgerhq/live-common/families/cosmos/react";
import {
  canDelegate,
  canRedelegate,
  canUndelegate,
  getRedelegation,
  getRedelegationCompletionDate,
} from "@ledgerhq/live-common/families/cosmos/logic";
import { getAccountBannerState } from "@ledgerhq/live-common/families/cosmos/banner";
import type {
  CosmosAccount,
  CosmosMappedDelegation,
  Transaction,
} from "@ledgerhq/live-common/families/cosmos/types";
import useBridgeTransaction from "@ledgerhq/live-common/bridge/useBridgeTransaction";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import type { StakingAccount } from "@ledgerhq/types-live";
import type {
  AccountDelegationsProps,
  DelegationRow,
} from "@features/flow-account-detail-delegations";
import { formatDateFromNow } from "LLM/features/AccountDetail/utils/formatDateFromNow";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import { useStake } from "LLM/hooks/useStake/useStake";
import { NavigatorName, ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { discreetModeSelector, localeSelector } from "~/reducers/settings";
import { useAccountName } from "~/reducers/wallet";
import { urls } from "~/utils/urls";
import { useCosmosValidatorLink } from "./useCosmosValidatorLink";
import { getAccountBannerProps } from "./utils";

const CRONOS_YIELD_ID = "cronos-cro-native-staking";
const REDELEGATE = "redelegate";
const UNDELEGATE = "undelegate";
const CLAIM = "claim";
const DELEGATE = "delegate";

type Translate = ReturnType<typeof useTranslation>["t"];
type HeaderAction = NonNullable<AccountDelegationsProps["headerActions"]>[number];

const buildRowActions = (
  t: Translate,
  account: CosmosAccount,
  delegation: CosmosMappedDelegation,
  isCroAccount: boolean,
): DelegationRow["actions"] => {
  const claim = {
    id: CLAIM,
    label: t("delegation.actions.collectRewards"),
    disabledReason: delegation.pendingRewards.gt(0) ? undefined : t("cosmos.delegation.noRewards"),
  };
  if (isCroAccount) return [claim];

  const redelegationDate = getRedelegationCompletionDate(account, delegation);
  const redelegateDisabledReason = () =>
    redelegationDate
      ? t("cosmos.delegation.redelegateAvailableDate", {
          date: formatDateFromNow(t, redelegationDate.valueOf()),
        })
      : t("cosmos.delegation.redelegateMaxReached");

  return [
    {
      id: REDELEGATE,
      label: t("delegation.actions.redelegate"),
      disabledReason: canRedelegate(account, delegation) ? undefined : redelegateDisabledReason(),
    },
    claim,
    {
      id: UNDELEGATE,
      label: t("delegation.actions.undelegate"),
      disabledReason: canUndelegate(account)
        ? undefined
        : t("cosmos.delegation.undelegateMaxReached"),
    },
  ];
};

export const useCosmosDelegationsViewModel = (
  account: CosmosAccount & StakingAccount,
): AccountDelegationsProps => {
  const { t } = useTranslation();
  const navigation = useNavigation<NativeStackNavigationProp<Record<string, object | undefined>>>();
  const route = useRoute();
  const discreet = useSelector(discreetModeSelector);
  const locale = useSelector(localeSelector);
  const unit = useAccountUnit(account);
  const accountName = useAccountName(account);
  const delegations = useCosmosFamilyMappedDelegations(account);
  const onOpenValidator = useCosmosValidatorLink(account);
  const { getCanStakeCurrency } = useStake();
  const bridge = useAccountBridge<Transaction>(account, undefined);
  const { transaction } = useBridgeTransaction(bridge, () => ({
    account,
    transaction: bridge.updateTransaction(bridge.createTransaction(account), {
      mode: "redelegate",
    }),
  }));
  const isCroAccount = account.currency.id === "crypto_org";

  const navigateTo = useCallback(
    (navigator: string, screen: string, params?: object) => {
      navigation.navigate(navigator, { screen, params: { ...params, accountId: account.id } });
    },
    [account.id, navigation],
  );

  const goToStakekit = useCallback(
    () =>
      navigateTo(NavigatorName.Base, ScreenName.PlatformApp, {
        platform: "stakekit",
        name: "StakeKit",
        yieldId: CRONOS_YIELD_ID,
      }),
    [navigateTo],
  );

  const onStartDelegating = useCallback(() => {
    if (isCroAccount) return goToStakekit();
    navigateTo(
      NavigatorName.CosmosDelegationFlow,
      delegations.length === 0
        ? ScreenName.CosmosDelegationValidator
        : ScreenName.CosmosDelegationStarted,
      { source: route },
    );
  }, [delegations.length, goToStakekit, isCroAccount, navigateTo, route]);

  const onSelectHeaderAction = useCallback(
    (actionId: string) => {
      if (actionId === DELEGATE) return onStartDelegating();
      if (isCroAccount) return goToStakekit();
      navigateTo(NavigatorName.CosmosClaimRewardsFlow, ScreenName.CosmosClaimRewardsValidator);
    },
    [goToStakekit, isCroAccount, navigateTo, onStartDelegating],
  );

  const onSelectRowAction = useCallback(
    (validatorAddress: string, actionId: string) => {
      const delegation = delegations.find(item => item.validatorAddress === validatorAddress);
      if (!delegation) return;
      if (isCroAccount) return goToStakekit();
      if (actionId === REDELEGATE) {
        navigateTo(NavigatorName.CosmosRedelegationFlow, ScreenName.CosmosRedelegationValidator, {
          source: route,
          validatorName: delegation.validator?.name,
          validatorSrcAddress: validatorAddress,
        });
      }
      if (actionId === UNDELEGATE) {
        navigateTo(NavigatorName.CosmosUndelegationFlow, ScreenName.CosmosUndelegationAmount, {
          delegation,
        });
      }
      if (actionId === CLAIM) {
        navigateTo(NavigatorName.CosmosClaimRewardsFlow, ScreenName.CosmosClaimRewardsMethod, {
          validator: delegation.validator,
          value: delegation.pendingRewards,
        });
      }
    },
    [delegations, goToStakekit, isCroAccount, navigateTo, route],
  );

  const banner = getAccountBannerState(account);
  const showBanner = banner.redelegate && getCanStakeCurrency(account.currency.id);

  const onSelectFooterAction = () => {
    const { validatorSrcAddress, ledgerValidator } = banner;
    const worstValidator = delegations.find(
      delegation => delegation.validatorAddress === validatorSrcAddress,
    );
    navigateTo(NavigatorName.CosmosRedelegationFlow, ScreenName.CosmosDefaultRedelegationAmount, {
      source: route,
      validatorSrcAddress,
      transaction: { ...transaction, valAddress: validatorSrcAddress },
      validatorName: ledgerValidator?.name,
      validatorSrc: worstValidator?.validator,
      validator: ledgerValidator,
      max: worstValidator?.amount,
      nextScreen: ScreenName.CosmosRedelegationSelectDevice,
    });
  };

  const buildFooter = (): AccountDelegationsProps["footer"] => {
    if (!showBanner) return undefined;
    const { description, cta } = getAccountBannerProps(banner, { t }, account);
    return {
      title: t("cosmos.delegation.redelegateBannerTitle"),
      description,
      actionLabel: cta,
    };
  };

  const totalRewards = delegations.reduce(
    (sum, { pendingRewards }) => sum.plus(pendingRewards),
    new BigNumber(0),
  );
  const hasDelegations = delegations.length > 0;
  const hasRewards = totalRewards.gt(0);

  const headerActions: HeaderAction[] = [];
  if (hasDelegations) {
    headerActions.push({
      id: DELEGATE,
      label: t("account.delegation.addDelegation"),
      disabledReason: canDelegate(account)
        ? undefined
        : t("cosmos.info.delegationUnavailable.description"),
    });
  }
  if (hasDelegations || hasRewards) {
    headerActions.push({
      id: CLAIM,
      label: hasRewards
        ? t("cosmos.delegation.claimAvailableRewards", {
            amount: formatCurrencyUnit(unit, totalRewards, {
              showCode: true,
              discreet,
              locale,
            }),
          })
        : t("cosmos.delegation.claimRewards"),
      disabledReason: hasRewards ? undefined : t("cosmos.delegation.noRewards"),
    });
  }

  return {
    title: t("account.delegation.sectionLabel"),
    columns: [
      { id: "delegated", label: t("cosmos.delegation.Amount") },
      { id: "rewards", label: t("cosmos.delegation.drawer.rewards") },
      { id: "account", label: t("delegation.delegatedAccount") },
      { id: "redelegatedFrom", label: t("cosmos.delegation.drawer.redelegatedFrom") },
      { id: "redelegationDate", label: t("cosmos.delegation.drawer.completionDate") },
    ],
    rows: delegations.map(delegation => {
      const isBonded = delegation.status === "bonded";
      const redelegation = getRedelegation(account, delegation);
      return {
        id: delegation.validatorAddress,
        validator: { name: delegation.validator?.name ?? delegation.validatorAddress },
        status: {
          label: t(
            isBonded ? "cosmos.delegation.drawer.active" : "cosmos.delegation.drawer.inactive",
          ),
          appearance: isBonded ? "success" : "error",
        },
        details: delegation.validatorAddress,
        cells: {
          delegated: { value: delegation.formattedAmount, sensitive: true },
          rewards: { value: delegation.formattedPendingRewards, sensitive: true },
          account: { value: accountName },
          ...(redelegation
            ? {
                redelegatedFrom: { value: redelegation.validatorSrcAddress },
                redelegationDate: {
                  value: formatDateFromNow(t, redelegation.completionDate.valueOf()),
                },
              }
            : {}),
        },
        actions: buildRowActions(t, account, delegation, isCroAccount),
      };
    }),
    headerActions,
    emptyState: {
      description: t("cosmos.delegation.delegationEarn", {
        name: account.currency.name,
        ticker: account.currency.ticker,
      }),
      learnMoreLabel: t("cosmos.delegation.info"),
      actionLabel: t("account.delegation.info.cta"),
    },
    footer: buildFooter(),
    discreet,
    rowActionsLabel: t("common.seeMore"),
    openValidatorLabel: t("delegation.validator"),
    onOpenValidator,
    onSelectRowAction,
    onSelectHeaderAction,
    onStartDelegating,
    onSelectFooterAction,
    onLearnMore: () => Linking.openURL(urls.cosmosStaking),
    testID: "account-detail-cosmos-delegations",
  };
};
