import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";

/**
 * Seeds each account on its own coin app, from the generated userdata when it has the account.
 * The global `liveDataCommand` is used because an imported one misses the Speculos port in its env.
 */
export const liveDataOnEachApp = (accounts: Account[]) =>
  accounts.map(account => ({ app: account.currency.speculosApp, cmd: liveDataCommand(account) }));

/** Ethereum 1 holds over 6 stablecoins and other tokens; Polygon 1 holds DAI too. */
export const WALLET_WITH_MANY_STABLECOINS = {
  cliCommandsOnApp: liveDataOnEachApp([
    Account.ETH_1,
    Account.BTC_NATIVE_SEGWIT_1,
    Account.POL_1,
    Account.BSC_1,
  ]),
  appState: { payCard: { hasSeenFeatureTour: true, hasSeenLoginIntro: true } },
};
