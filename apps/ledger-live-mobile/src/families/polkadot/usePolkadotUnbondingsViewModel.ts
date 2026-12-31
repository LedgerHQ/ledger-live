import { useCallback } from "react";
import { formatCurrencyUnit } from "@ledgerhq/live-common/currencies/index";
import { hasPendingOperationType } from "@ledgerhq/live-common/families/polkadot/logic";
import { usePolkadotStakingProgress } from "@ledgerhq/live-common/families/polkadot/react";
import type { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import type { AccountDelegationsProps } from "@features/flow-account-detail-delegations";
import { formatDateFromNow } from "LLM/features/AccountDetail/utils/formatDateFromNow";
import { useAccountUnit } from "LLM/hooks/useAccountUnit";
import { NavigatorName, ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import { useSelector } from "~/context/hooks";
import { discreetModeSelector } from "~/reducers/settings";
import { usePolkadotNavigation } from "./usePolkadotNavigation";

const WITHDRAW = "withdraw";

const noop = () => undefined;

export const usePolkadotUnbondingsViewModel = (
  account: PolkadotAccount,
): AccountDelegationsProps | undefined => {
  const { t } = useTranslation();
  const discreet = useSelector(discreetModeSelector);
  const unit = useAccountUnit(account);
  const staking = usePolkadotStakingProgress(account.currency);
  const { navigateTo } = usePolkadotNavigation(account);
  const { unlockedBalance } = account.polkadotResources;
  const unlockings = account.polkadotResources.unlockings ?? [];

  const onRebond = useCallback(() => {
    navigateTo(NavigatorName.PolkadotRebondFlow, ScreenName.PolkadotRebondAmount);
  }, [navigateTo]);

  const onSelectRowAction = useCallback(() => {
    navigateTo(
      NavigatorName.PolkadotSimpleOperationFlow,
      ScreenName.PolkadotSimpleOperationStarted,
      { mode: "withdrawUnbonded" },
    );
  }, [navigateTo]);

  if (unlockings.length === 0) return undefined;

  const electionOpen = staking?.electionClosed === false;
  const electionReason = electionOpen ? t("polkadot.info.electionOpen.description") : undefined;
  const hasUnlocked = unlockedBalance.gt(0);
  const withdrawDisabledReason = () => {
    if (electionOpen) return electionReason;
    return hasPendingOperationType(account, "WITHDRAW_UNBONDED")
      ? t("polkadot.unlockings.withdrawPending")
      : undefined;
  };

  const now = new Date();
  const unbonded = hasUnlocked ? [{ amount: unlockedBalance, completionDate: undefined }] : [];
  const pending = unlockings.filter(({ completionDate }) => now < completionDate);

  return {
    title: t("polkadot.unlockings.header"),
    columns: [
      { id: "amount", label: t("delegation.amount") },
      { id: "completionDate", label: t("delegation.completionDate") },
    ],
    rows: [...unbonded, ...pending].map(({ amount, completionDate }) => ({
      id: completionDate ? `unbonding-${completionDate.getTime()}` : "unbonded",
      validator: {
        name: t(completionDate ? "polkadot.unlockingBalance" : "polkadot.unlockedBalance"),
        description: completionDate ? formatDateFromNow(t, completionDate.valueOf()) : undefined,
      },
      cells: {
        amount: {
          value: formatCurrencyUnit(unit, amount, { showCode: true }),
          sensitive: true,
        },
        ...(completionDate
          ? { completionDate: { value: formatDateFromNow(t, completionDate.valueOf()) } }
          : {}),
      },
      actions: completionDate
        ? []
        : [
            {
              id: WITHDRAW,
              label: t("polkadot.unlockings.withdrawUnbonded"),
              disabledReason: withdrawDisabledReason(),
            },
          ],
    })),
    headerActions: [
      { id: "rebond", label: t("polkadot.unlockings.rebond"), disabledReason: electionReason },
    ],
    discreet,
    onSelectRowAction,
    onSelectHeaderAction: onRebond,
    onStartDelegating: noop,
    testID: "account-detail-polkadot-unbondings",
  };
};
