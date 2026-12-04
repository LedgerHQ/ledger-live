import React from "react";
import type { Account } from "@ledgerhq/types-live";
import type { CoinUI, CoinUIAction } from "@features/platform-coin-ui";
import type { LLDCoinFamily, ManageAction } from "../types";
import { fromCoinUI, hookFromCoinUI } from "./coinUIGlue";

type LegacyCoinUISlots = Pick<
  LLDCoinFamily<Account, never, never, never>,
  | "AccountDetailBalanceSummary"
  | "AccountDetailDelegations"
  | "AccountSubHeader"
  | "StakeBanner"
  | "PendingTransferProposals"
  | "tokenList"
  | "accountHeaderManageActions"
  | "receiveAddressConfig"
>;

type AddTokenButtonSlot = NonNullable<
  NonNullable<NonNullable<CoinUI["accountDetail"]>["tokenList"]>["AddTokenButton"]
>;

type CoinUIIcon = NonNullable<CoinUIAction["icon"]>;

const legacyIcons = new WeakMap<CoinUIIcon, ManageAction["icon"]>();

const EmptyIcon: ManageAction["icon"] = () => <></>;

const toLegacyIcon = (Icon: CoinUIAction["icon"]): ManageAction["icon"] => {
  if (!Icon) return EmptyIcon;
  const cached = legacyIcons.get(Icon);
  if (cached) return cached;
  const legacyIcon = ({ size }: { size: number }) => <Icon size={size} />;
  legacyIcons.set(Icon, legacyIcon);
  return legacyIcon;
};

const toManageAction = ({
  id,
  label,
  icon,
  onPress,
  disabled,
  disabledReason,
  testID,
  tracking,
}: CoinUIAction): ManageAction => ({
  key: id,
  label,
  onClick: onPress,
  ...(tracking && { event: tracking.event, eventProperties: tracking.properties }),
  icon: toLegacyIcon(icon),
  disabled,
  tooltip: disabledReason,
  accountActionsTestId: testID,
});

const toLegacyAddTokenButton = (AddTokenButton: AddTokenButtonSlot) => {
  const CoinUIAddTokenButton = fromCoinUI(AddTokenButton);
  function LegacyAddTokenButton({ account, onClick }: { account: Account; onClick: () => void }) {
    return <CoinUIAddTokenButton account={account} onPress={onClick} />;
  }
  return LegacyAddTokenButton;
};

/** The legacy slots a coin UI fills; `BalanceHeader` and the send-capability actions have none yet. */
export function toLegacyFamily({
  accountDetail,
  accountActions,
  receive,
}: CoinUI): LegacyCoinUISlots {
  const {
    BalanceSummary,
    Delegations,
    SubHeader,
    EarnBanner,
    PendingTransferProposals,
    tokenList,
  } = accountDetail ?? {};
  const useAccountActions = accountActions?.useAccountActions;
  const AddTokenButton = tokenList?.AddTokenButton;
  const ReceiveButton = AddTokenButton && toLegacyAddTokenButton(AddTokenButton);

  return {
    AccountDetailBalanceSummary: BalanceSummary && fromCoinUI(BalanceSummary),
    AccountDetailDelegations: Delegations && fromCoinUI(Delegations),
    AccountSubHeader: SubHeader && fromCoinUI(SubHeader),
    StakeBanner: EarnBanner && fromCoinUI(EarnBanner),
    PendingTransferProposals: PendingTransferProposals && fromCoinUI(PendingTransferProposals),
    tokenList: tokenList && {
      hasSpecificTokenWording: tokenList.hasSpecificTokenWording,
      ReceiveButton,
    },
    accountHeaderManageActions:
      useAccountActions &&
      hookFromCoinUI(coinUIProps => useAccountActions(coinUIProps).map(toManageAction)),
    receiveAddressConfig: receive?.addressConfig,
  };
}
