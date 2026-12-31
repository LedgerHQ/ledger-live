import { useCallback } from "react";
import { useInitialDepositLabel } from "../../copy/useInitialDepositLabel";
import { useStakePositionDetailsCopy } from "../../copy/useStakePositionLabels";
import { initialOf } from "../../logic/display";
import { toHttpsImageUrl } from "../../logic/imageUrl";
import type { StakePositionNotice } from "../../types";
import type { StakePositionDetailsProps } from "./StakePositionDetails.types";
import type {
  StakePositionDetailsViewProps,
  StakePositionNoticeAppearance,
} from "./StakePositionDetailsView.types";

const NOTICE_APPEARANCE = {
  missingAuthority: "warning",
  updating: "info",
} as const satisfies Record<StakePositionNotice, StakePositionNoticeAppearance>;

export function useStakePositionDetailsViewModel({
  ticker,
  status,
  totalRewards,
  rewardsHeadline,
  currentBalance,
  initialDepositCrypto,
  initialDepositFiat,
  apy,
  apyAppearance,
  validator,
  accountName,
  accountIcon,
  exitAction,
  isExitActionPending,
  notice,
  showEarnMore,
  onEarnMore,
  showReactivate,
  onReactivate,
  onSelectExitAction,
  testID,
}: StakePositionDetailsProps): StakePositionDetailsViewProps {
  const copy = useStakePositionDetailsCopy({ ticker, status, exitAction, notice, apy });
  const initialDepositLabel = useInitialDepositLabel();

  const selectExitAction = useCallback(() => {
    if (exitAction !== null) onSelectExitAction(exitAction);
  }, [exitAction, onSelectExitAction]);

  return {
    labels: copy.labels,
    rewards: totalRewards && { amount: totalRewards, headline: rewardsHeadline },
    balance: currentBalance,
    initialDeposit:
      initialDepositLabel === undefined || initialDepositCrypto === undefined
        ? undefined
        : {
            label: initialDepositLabel,
            amount: { crypto: initialDepositCrypto, fiat: initialDepositFiat },
          },
    apyBadge: copy.apyBadge,
    apyAppearance,
    status: copy.state,
    account: accountName ? { name: accountName, icon: accountIcon } : undefined,
    validator: validator && {
      name: validator.name,
      imageUrl: toHttpsImageUrl(validator.imageUrl),
      initial: initialOf(validator.name),
    },
    // A deactivating position has no exit to offer: its button says so, disabled.
    exitAction:
      copy.exitAction === null
        ? null
        : {
            label: copy.exitAction,
            isPending: isExitActionPending,
            isDisabled: exitAction === null || isExitActionPending,
          },
    notice:
      notice === null || copy.notice === null
        ? null
        : { text: copy.notice, appearance: NOTICE_APPEARANCE[notice] },
    showEarnMore,
    onEarnMore,
    onReactivate: showReactivate ? onReactivate : undefined,
    onSelectExitAction: selectExitAction,
    testID,
  };
}
