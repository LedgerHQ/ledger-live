import pages from "@e2e-mobile/pages/pages";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { accountAddressCommand, liveDataCommand } from "@ledgerhq/live-e2e-shared/cliCommandsUtils";
import { Account } from "@ledgerhq/live-e2e-shared/enum/Account";

const account = Account.ETH_1;

const SEEDED_ACCOUNTS = [
  account,
  Account.ETH_2,
  Account.ETH_3,
  Account.OP_1,
  Account.XRP_1,
  Account.XRP_2,
];

export async function initReceiveApp() {
  await InitializationManager.initialize({
    speculosApp: account.currency.speculosApp,
    cliCommandsOnApp: [
      ...SEEDED_ACCOUNTS.map(seeded => ({
        app: seeded.currency.speculosApp,
        cmd: liveDataCommand(seeded),
      })),
      // No address cache covers XRP, so it is read while the XRP app runs
      { app: Account.XRP_2.currency.speculosApp, cmd: accountAddressCommand(Account.XRP_2) },
    ],
    // Firebase turns Optimism on; without it Ethereum has one network and the drawer skips that step
    featureFlags: { noah: { enabled: true }, currencyOptimism: { enabled: true } },
  });
  await pages.mainNavigation.waitForWallet40Ready();
}
