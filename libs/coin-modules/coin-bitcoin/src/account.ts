import type { BitcoinAccount } from "./types";
import { perCoinLogic } from "./logic";
import type { CashAddrGetAddressParams } from "./getAddressParams";

function injectGetAddressParams(account: BitcoinAccount): CashAddrGetAddressParams | undefined {
  const perCoin = perCoinLogic[account.currency.id];

  if (perCoin && perCoin.injectGetAddressParams) {
    return perCoin.injectGetAddressParams(account);
  }
}

export default {
  injectGetAddressParams,
};
