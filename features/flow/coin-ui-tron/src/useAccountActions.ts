import { useCoinUIHost, type CoinUIAccountActions } from "@features/platform-coin-ui";
import { StakeIcon } from "./StakeIcon";
import { useDelegateTron } from "./tronStaking";

type UseAccountActions = NonNullable<CoinUIAccountActions["useAccountActions"]>;

/** The stake action of the account header, on the native asset only. */
export const useAccountActions: UseAccountActions = props => {
  const label = useCoinUIHost().useEarnLabel();
  const delegate = useDelegateTron();
  if (!props || props.tokenId) return [];

  return [
    {
      id: "Stake",
      label,
      icon: StakeIcon,
      testID: "stake-button",
      tracking: { event: "button_clicked2", properties: { button: "stake" } },
      onPress: () => delegate(props.accountUUID),
    },
  ];
};
