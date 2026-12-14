import { getMainAccount } from "@ledgerhq/live-common/account/index";
import { useAccountBridge } from "@ledgerhq/live-common/bridge/useAccountBridge";
import { useCallback } from "react";
import { useDispatch } from "LLD/hooks/redux";
import { openModal } from "~/renderer/actions/modals";
import IconCoins from "~/renderer/icons/Coins";
import { SolanaFamily } from "./types";
import { useSolanaEarnEntry } from "./useSolanaEarnEntry";
import { useGetStakeLabelLocaleBased } from "~/renderer/hooks/useGetStakeLabelLocaleBased";

const AccountHeaderActions: SolanaFamily["accountHeaderManageActions"] = ({
  account,
  parentAccount,
  source,
  fromAccountPage,
}) => {
  const dispatch = useDispatch();
  const bridge = useAccountBridge(account, parentAccount);
  const label = useGetStakeLabelLocaleBased();
  const mainAccount = getMainAccount(account, parentAccount);
  const { stakingResources } = mainAccount;
  const earnEntry = useSolanaEarnEntry(mainAccount);
  // The native staking handoffs (the stake modal of a deep link or of Earn itself) keep the native
  // flow: sending them back to Earn would loop.
  const startEarning = fromAccountPage ? earnEntry : undefined;

  const onClick = useCallback(() => {
    if (bridge.isAccountEmpty(account)) {
      dispatch(
        openModal("MODAL_NO_FUNDS_STAKE", {
          account,
        }),
      );
    } else if (startEarning) {
      startEarning();
    } else {
      dispatch(
        openModal(
          stakingResources &&
            stakingResources.delegations.length + stakingResources.unbondings.length > 0
            ? "MODAL_SOLANA_DELEGATE"
            : "MODAL_SOLANA_REWARDS_INFO",
          {
            account: mainAccount,
            source,
          },
        ),
      );
    }
  }, [account, bridge, dispatch, source, stakingResources, mainAccount, startEarning]);

  if (account.type === "TokenAccount") {
    return null;
  }

  return [
    {
      key: "Stake",
      onClick: onClick,
      icon: IconCoins,
      label,
      event: "button_clicked2",
      eventProperties: {
        button: "stake",
      },
      accountActionsTestId: "stake-button",
    },
  ];
};

export default AccountHeaderActions;
