import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { hasPendingOperationType } from "@ledgerhq/live-common/families/polkadot/logic";
import { usePolkadotStakingProgress } from "@ledgerhq/live-common/families/polkadot/react";
import type { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import type { AccountDelegationsProps } from "@features/flow-account-detail-delegations";
import { delegationAmountCell } from "LLD/features/AccountDetail/utils/delegationAmountCell";
import { useDispatch, useSelector } from "LLD/hooks/redux";
import { openModal } from "~/renderer/actions/modals";
import { useDiscreetMode } from "~/renderer/components/Discreet";
import { useAccountUnit } from "~/renderer/hooks/useAccountUnit";
import { fromNow } from "~/renderer/hooks/useDateFormatter";
import { localeSelector } from "~/renderer/reducers/settings";

const REBOND = "rebond";
const WITHDRAW = "withdraw";

const noop = () => undefined;

export const usePolkadotUnbondingsViewModel = (
  account: PolkadotAccount,
): AccountDelegationsProps | undefined => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const discreet = useDiscreetMode();
  const locale = useSelector(localeSelector);
  const unit = useAccountUnit(account);
  const staking = usePolkadotStakingProgress(account.currency);
  const { unlockedBalance } = account.polkadotResources;
  const unlockings = account.polkadotResources.unlockings ?? [];

  const onSelectHeaderAction = useCallback(
    (actionId: string) => {
      if (actionId === REBOND) dispatch(openModal("MODAL_POLKADOT_REBOND", { account }));
      if (actionId === WITHDRAW) {
        dispatch(
          openModal("MODAL_POLKADOT_SIMPLE_OPERATION", { mode: "withdrawUnbonded", account }),
        );
      }
    },
    [account, dispatch],
  );

  if (unlockings.length === 0) return undefined;

  const electionOpen = staking?.electionClosed === false;
  const electionReason = electionOpen ? t("polkadot.nomination.electionOpenTooltip") : undefined;
  const hasUnlocked = unlockedBalance.gt(0);
  const isWithdrawPending = hasPendingOperationType(account, "WITHDRAW_UNBONDED");
  const withdrawDisabledReason = () => {
    if (electionOpen) return electionReason;
    if (!hasUnlocked) return t("polkadot.unlockings.noUnlockedWarning");
    return isWithdrawPending ? t("polkadot.unlockings.withdrawPending") : undefined;
  };

  const now = new Date();
  const unbonded = hasUnlocked ? [{ amount: unlockedBalance, completionDate: undefined }] : [];
  const pending = unlockings.filter(({ completionDate }) => now < completionDate);

  return {
    title: t("polkadot.unlockings.header"),
    validatorColumnLabel: t("delegation.status"),
    columns: [
      { id: "amount", label: t("delegation.amount") },
      { id: "completionDate", label: t("delegation.completionDate") },
    ],
    rows: [...unbonded, ...pending].map(({ amount, completionDate }) => ({
      id: completionDate ? `unbonding-${completionDate.getTime()}` : "unbonded",
      validator: {
        name: t(completionDate ? "polkadot.unlockingBalance" : "polkadot.unlockedBalance"),
      },
      cells: {
        amount: delegationAmountCell(unit, amount),
        completionDate: { value: completionDate ? fromNow(completionDate) : "-" },
      },
      actions: [],
    })),
    headerActions: [
      { id: REBOND, label: t("polkadot.unlockings.rebond"), disabledReason: electionReason },
      {
        id: WITHDRAW,
        label: t("polkadot.unlockings.withdrawUnbonded", {
          amount: formatCurrencyUnit(unit, unlockedBalance, {
            showCode: true,
            discreet,
            locale,
          }),
        }),
        disabledReason: withdrawDisabledReason(),
      },
    ],
    footer: {
      title: t("polkadot.unlockings.headerTooltip"),
      description: t("polkadot.unlockings.withdrawTooltip"),
    },
    discreet,
    onSelectRowAction: noop,
    onSelectHeaderAction,
    onStartDelegating: noop,
    testID: "account-detail-polkadot-unbondings",
  };
};
