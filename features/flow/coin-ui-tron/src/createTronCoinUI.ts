import type { AccountUUID } from "@domain/entity-account";
import type { CoinUI, CoinUIAccountProps } from "@features/platform-coin-ui";
import { createAccountDetailBalanceSummary } from "./AccountDetailBalanceSummary/createAccountDetailBalanceSummary";
import { createAccountDetailDelegations } from "./AccountDetailDelegations/createAccountDetailDelegations";
import type { TronCoinUIHost } from "./host";
import { receiveAddressConfig } from "./receiveAddressConfig";
import { useOpenTronStaking } from "./tronStaking";
import type { TronBalanceSummary, TronStakingIntent, TronVotes } from "./types";
import { useAccountActions } from "./useAccountActions";
import { useTronBalanceSummary } from "./useTronBalanceSummary";
import { useTronVotes } from "./useTronVotes";

export type TronCoinUI = CoinUI & {
  /** View models the legacy desktop views (still in the app) read, without Account. */
  useTronBalanceSummary(
    props: CoinUIAccountProps,
    options?: { discreet?: boolean },
  ): TronBalanceSummary | null;
  useTronVotes(props: CoinUIAccountProps): TronVotes | null;
  useOpenStaking(): (accountUUID: AccountUUID, intent: TronStakingIntent) => void;
};

export function createTronCoinUI(host: TronCoinUIHost): TronCoinUI {
  return {
    accountDetail: {
      BalanceSummary: createAccountDetailBalanceSummary(),
      Delegations: createAccountDetailDelegations(host),
    },
    accountActions: { useAccountActions },
    receive: { addressConfig: receiveAddressConfig },
    useTronBalanceSummary,
    useTronVotes: props => useTronVotes(host, props),
    useOpenStaking: useOpenTronStaking,
  };
}
