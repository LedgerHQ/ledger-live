import type { CoinUI } from "./coinUI";

const Slot = () => null;
const action = { id: "action", label: "Action", onPress: () => undefined };

/** A coin UI filling every slot of every surface, so a contract change breaks its compilation. */
export const mockFullCoinUI = (): Required<{
  [K in keyof CoinUI]: Required<NonNullable<CoinUI[K]>>;
}> => ({
  accountDetail: {
    BalanceSummary: Slot,
    BalanceHeader: Slot,
    SubHeader: Slot,
    EarnBanner: Slot,
    Delegations: Slot,
    PendingTransferProposals: Slot,
    tokenList: { hasSpecificTokenWording: true, AddTokenButton: Slot },
  },
  accountActions: { useAccountActions: () => [action] },
  receive: { addressConfig: () => ({ isSupported: true, notices: ["utxo"] }) },
});
