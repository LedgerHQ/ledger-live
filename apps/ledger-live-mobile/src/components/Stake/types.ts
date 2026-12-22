import type { AnyAccountId, WalletApiAccountId } from "@ledgerhq/types-live";
type StakingDrawerID = "EvmStakingDrawer";

export type StakingDrawerNavigationProps = {
  id: StakingDrawerID;
  props: {
    accountId: AnyAccountId;
    walletApiAccountId: WalletApiAccountId;
    singleProviderRedirectMode?: boolean;
    has32Eth?: boolean;
  };
};
