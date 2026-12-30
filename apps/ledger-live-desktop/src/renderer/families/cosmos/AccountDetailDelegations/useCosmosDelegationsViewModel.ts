import { useCallback } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useCosmosFamilyMappedDelegations } from "@ledgerhq/live-common/families/cosmos/react";
import {
  canDelegate,
  canRedelegate,
  canUndelegate,
  getRedelegationCompletionDate,
} from "@ledgerhq/live-common/families/cosmos/logic";
import type {
  CosmosAccount,
  CosmosMappedDelegation,
} from "@ledgerhq/live-common/families/cosmos/types";
import type { StakingAccount } from "@ledgerhq/types-live";
import type {
  AccountDelegationsProps,
  DelegationRow,
} from "@features/flow-account-detail-delegations";
import { delegationAmountCell } from "LLD/features/AccountDetail/utils/delegationAmountCell";
import { useDispatch } from "LLD/hooks/redux";
import { urls } from "~/config/urls";
import { openModal } from "~/renderer/actions/modals";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { fromNow } from "~/renderer/hooks/useDateFormatter";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { getAccountUrl } from "~/renderer/utils";
import { useCosmosValidatorLink } from "./useCosmosValidatorLink";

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
  const claim = delegation.pendingRewards.gt(0)
    ? [{ id: CLAIM, label: t("cosmos.delegation.reward") }]
    : [];
  if (isCroAccount) return claim;

  const redelegationDate = getRedelegationCompletionDate(account, delegation);
  const redelegateDisabledReason = () =>
    redelegationDate
      ? t("cosmos.delegation.redelegateAvailableDate", { date: fromNow(redelegationDate) })
      : t("cosmos.delegation.redelegateMaxReached");

  return [
    {
      id: REDELEGATE,
      label: t("cosmos.delegation.redelegate"),
      disabledReason: canRedelegate(account, delegation) ? undefined : redelegateDisabledReason(),
    },
    {
      id: UNDELEGATE,
      label: t("cosmos.delegation.undelegate"),
      disabledReason: canUndelegate(account)
        ? undefined
        : t("cosmos.delegation.undelegateMaxReached"),
    },
    ...claim,
  ];
};

export const useCosmosDelegationsViewModel = (
  account: CosmosAccount & StakingAccount,
): AccountDelegationsProps => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const discreet = useDiscreetMode();
  const unit = useAccountUnit(account);
  const delegations = useCosmosFamilyMappedDelegations(account);
  const stakingUrl = useLocalizedUrl(urls.stakingCosmos);
  const onOpenValidator = useCosmosValidatorLink(account);
  const isCroAccount = account.currency.id === "crypto_org";

  const goToStakekit = useCallback(() => {
    navigate("/platform/stakekit", {
      state: {
        yieldId: CRONOS_YIELD_ID,
        accountId: account.id,
        returnTo: getAccountUrl(account.id),
      },
    });
  }, [account.id, navigate]);

  const onSelectRowAction = useCallback(
    (validatorAddress: string, actionId: string) => {
      if (isCroAccount) return goToStakekit();
      const params = { account, validatorAddress };
      if (actionId === REDELEGATE) {
        dispatch(
          openModal("MODAL_COSMOS_REDELEGATE", { ...params, validatorDstAddress: undefined }),
        );
      }
      if (actionId === UNDELEGATE) dispatch(openModal("MODAL_COSMOS_UNDELEGATE", params));
      if (actionId === CLAIM) dispatch(openModal("MODAL_COSMOS_CLAIM_REWARDS", params));
    },
    [account, dispatch, goToStakekit, isCroAccount],
  );

  const onSelectHeaderAction = useCallback(
    (actionId: string) => {
      if (isCroAccount) return goToStakekit();
      if (actionId === DELEGATE) dispatch(openModal("MODAL_COSMOS_DELEGATE", { account }));
      if (actionId === CLAIM) dispatch(openModal("MODAL_COSMOS_CLAIM_REWARDS", { account }));
    },
    [account, dispatch, goToStakekit, isCroAccount],
  );

  const onStartDelegating = useCallback(() => {
    if (isCroAccount) return goToStakekit();
    dispatch(openModal("MODAL_COSMOS_REWARDS_INFO", { account }));
  }, [account, dispatch, goToStakekit, isCroAccount]);

  const delegationEnabled = canDelegate(account);
  const hasDelegations = delegations.length > 0;
  const hasRewards = account.stakingResources.pendingRewardsBalance.gt(0);

  const headerActions: HeaderAction[] = [];
  if (hasDelegations) {
    headerActions.push({
      id: DELEGATE,
      label: t("cosmos.delegation.delegate"),
      disabledReason: delegationEnabled ? undefined : t("cosmos.delegation.minSafeWarning"),
    });
  }
  if (hasDelegations || hasRewards) {
    headerActions.push({
      id: CLAIM,
      label: t("cosmos.delegation.claimRewards"),
      disabledReason: hasRewards ? undefined : t("cosmos.delegation.noRewards"),
    });
  }

  const emptyDescription = t("cosmos.delegation.emptyState.description", {
    name: account.currency.name,
    currencyTicker: account.currency.ticker,
  });

  return {
    title: t("cosmos.delegation.header"),
    validatorColumnLabel: t("delegation.validator"),
    statusColumnLabel: t("delegation.status"),
    columns: [
      { id: "delegated", label: t("delegation.delegated") },
      { id: "rewards", label: t("delegation.rewards") },
    ],
    rows: delegations.map(delegation => {
      const isBonded = delegation.status === "bonded";
      return {
        id: delegation.validatorAddress,
        validator: { name: delegation.validator?.name ?? delegation.validatorAddress },
        status: {
          label: t(isBonded ? "cosmos.delegation.active" : "cosmos.delegation.inactive"),
          appearance: isBonded ? "success" : "error",
          tooltip: t(
            isBonded ? "cosmos.delegation.activeTooltip" : "cosmos.delegation.inactiveTooltip",
          ),
        },
        cells: {
          delegated: delegationAmountCell(unit, delegation.amount),
          rewards: delegationAmountCell(unit, delegation.pendingRewards),
        },
        actions: buildRowActions(t, account, delegation, isCroAccount),
      };
    }),
    headerActions,
    emptyState: {
      description: delegationEnabled
        ? emptyDescription
        : `${emptyDescription} ${t("cosmos.delegation.notEnoughToDelegate")}`,
      learnMoreLabel: t("cosmos.delegation.emptyState.info"),
      actionLabel: t("cosmos.delegation.emptyState.delegation"),
      actionDisabled: !delegationEnabled,
    },
    discreet,
    rowActionsLabel: t("common.manage"),
    onOpenValidator,
    onSelectRowAction,
    onSelectHeaderAction,
    onStartDelegating,
    onLearnMore: () => openURL(stakingUrl),
    testID: "account-detail-cosmos-delegations",
  };
};
