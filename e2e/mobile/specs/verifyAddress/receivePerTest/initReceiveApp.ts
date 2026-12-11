import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import { liveDataOnEachApp } from "@e2e/utils/seedAccounts";

const account = Account.ETH_1;

const RECEIVE_INIT_OPTIONS = {
  speculosApp: account.currency.speculosApp,
  cliCommandsOnApp: liveDataOnEachApp([
    account,
    Account.ETH_2,
    Account.ETH_3,
    Account.OP_1,
    Account.XRP_1,
    Account.XRP_2,
  ]),
  featureFlags: {
    noah: {
      enabled: true,
    },
  },
};

export async function initReceiveApp() {
  await app.init(RECEIVE_INIT_OPTIONS);
  await app.mainNavigation.waitForWallet40Ready();
}
