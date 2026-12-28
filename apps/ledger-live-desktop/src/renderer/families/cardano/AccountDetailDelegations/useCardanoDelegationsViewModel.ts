import { useCallback } from "react";
import { track } from "@shared/analytics";
import { useTranslation } from "react-i18next";
import { shortAddressPreview } from "@ledgerhq/live-common/account/index";
import { getClaimRewardAction } from "@ledgerhq/live-common/families/cardano/drep";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import type { AccountDelegationsProps } from "@features/flow-account-detail-delegations";
import { delegationAmountCell } from "LLD/features/AccountDetail/utils/delegationAmountCell";
import { useDispatch } from "LLD/hooks/redux";
import { urls } from "~/config/urls";
import { openModal } from "~/renderer/actions/modals";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { openURL } from "~/renderer/linking";
import { CLAIM_PROPERTIES } from "../claimAnalytics";

const REDELEGATE = "redelegate";
const UNDELEGATE = "undelegate";

type RowActionId = typeof REDELEGATE | typeof UNDELEGATE;
type HeaderActionId = "claim";

const CLAIM_DISABLED_REASONS = {
  pending: "cardano.claimRewards.pending",
  noRewards: "cardano.claimRewards.noRewards",
  available: undefined,
} as const;

export const useCardanoDelegationsViewModel = (
  account: CardanoAccount,
): AccountDelegationsProps => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const discreet = useDiscreetMode();
  const unit = useAccountUnit(account);
  const delegation = account.cardanoResources.delegation;

  const onSelectRowAction = useCallback(
    (_rowId: string, actionId: string) => {
      if (actionId === REDELEGATE) dispatch(openModal("MODAL_CARDANO_DELEGATE", { account }));
      if (actionId === UNDELEGATE) dispatch(openModal("MODAL_CARDANO_UNDELEGATE", { account }));
    },
    [account, dispatch],
  );

  const onStartDelegating = useCallback(() => {
    dispatch(openModal("MODAL_CARDANO_REWARDS_INFO", { account }));
  }, [account, dispatch]);

  const onSelectHeaderAction = useCallback(
    (actionId: string) => {
      if (actionId !== ("claim" satisfies HeaderActionId)) return;
      track("button_clicked2", {
        ...CLAIM_PROPERTIES,
        page: "Page Account",
        button: "claim rewards",
      });
      dispatch(openModal("MODAL_CARDANO_UNDELEGATE", { account, kind: "claimRewards" }));
    },
    [account, dispatch],
  );

  const claimAction = getClaimRewardAction(account);
  const claimDisabledReason =
    claimAction === "hidden" ? undefined : CLAIM_DISABLED_REASONS[claimAction];
  const headerActions: AccountDelegationsProps["headerActions"] =
    claimAction === "hidden"
      ? []
      : [
          {
            id: "claim" satisfies HeaderActionId,
            label: t("cardano.claimRewards.title"),
            disabledReason: claimDisabledReason && t(claimDisabledReason),
          },
        ];

  const rows: AccountDelegationsProps["rows"] = delegation?.poolId
    ? [
        {
          id: delegation.poolId,
          validator: {
            name: delegation.ticker
              ? `${delegation.ticker} - ${delegation.name}`
              : shortAddressPreview(delegation.poolId),
          },
          cells: {
            amount: delegationAmountCell(unit, account.balance),
            rewards: delegationAmountCell(unit, delegation.rewards),
          },
          actions: [
            {
              id: REDELEGATE satisfies RowActionId,
              label: t("cardano.delegation.changeDelegation"),
            },
            {
              id: UNDELEGATE satisfies RowActionId,
              label: t("delegation.contextMenu.stopDelegation"),
            },
          ],
        },
      ]
    : [];

  return {
    title: t("delegation.header"),
    validatorColumnLabel: t("cardano.delegation.pool"),
    columns: [
      { id: "amount", label: t("delegation.amount") },
      { id: "rewards", label: t("delegation.rewards") },
    ],
    rows,
    headerActions,
    emptyState: {
      description: t("delegation.delegationEarn", { name: account.currency.name }),
      learnMoreLabel: t("delegation.howItWorks"),
      actionLabel: t("delegation.title"),
    },
    discreet,
    rowActionsLabel: t("common.manage"),
    onSelectRowAction,
    onSelectHeaderAction,
    onStartDelegating,
    onLearnMore: () => openURL(urls.cardanoStakingRewards),
    testID: "account-detail-cardano-delegations",
  };
};
