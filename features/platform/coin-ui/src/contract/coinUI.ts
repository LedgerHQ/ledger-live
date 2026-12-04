import type { CoinUIAccountActions } from "./accountActions";
import type { CoinUIAccountDetail } from "./accountDetail";
import type { CoinUIReceive } from "./receive";

/** The surfaces a family fills, each with the slots it needs. Add a slot when a family moves it. */
export type CoinUI = {
  accountDetail?: CoinUIAccountDetail;
  accountActions?: CoinUIAccountActions;
  receive?: CoinUIReceive;
};

export type CoinUILoaders = Readonly<Record<string, () => Promise<CoinUI>>>;
