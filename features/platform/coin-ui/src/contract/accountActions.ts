import type { CoinUIAccountProps } from "./account";
import type { CoinUIAction } from "./action";

export type CoinUIAccountActions = {
  useAccountActions?: (props: CoinUIAccountProps | undefined) => readonly CoinUIAction[];
};
