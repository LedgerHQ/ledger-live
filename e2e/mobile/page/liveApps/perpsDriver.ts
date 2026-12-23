import { Step } from "jest-allure2-reporter/api";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import type {
  PerpsMarketGroup,
  PerpsOrderSide,
  ProviderPosition,
} from "@ledgerhq/live-e2e-shared/perps/perpsMarkets";
import * as shared from "@ledgerhq/live-e2e-shared/perps/perpsPositionFlows";
import { withRelaunchableSpeculos } from "@e2e/utils/speculosUtils";
import { getLoadedAccountAddress, type RawAccount } from "@e2e/utils/userdata";

type PerpsAccount = { account: Account; loadedAccounts: RawAccount[] };

const address = ({ account, loadedAccounts }: PerpsAccount) =>
  getLoadedAccountAddress(loadedAccounts, account);

/** Host-side Perps setup and cleanup on its own Speculos. */
export default class PerpsDriverPage {
  @Step("Open a Perps position through the driver")
  async openPosition(
    options: PerpsAccount & { market: PerpsMarketGroup; side: PerpsOrderSide },
  ): Promise<ProviderPosition> {
    return withRelaunchableSpeculos(relaunchSpeculos =>
      shared.openPerpsPositionThroughDriver({
        ...options,
        address: address(options),
        relaunchSpeculos,
      }),
    );
  }

  @Step("Read Perps markets in use")
  async readMarketsInUse(options: PerpsAccount): Promise<ProviderPosition[]> {
    return shared.readPerpsMarketsInUse(address(options));
  }

  @Step("Close Perps leftovers")
  async closeLeftovers(options: PerpsAccount & { market: PerpsMarketGroup }) {
    await withRelaunchableSpeculos(relaunchSpeculos =>
      shared.closePerpsLeftovers({ ...options, address: address(options), relaunchSpeculos }),
    );
  }

  @Step("Close Perps positions opened by the test")
  async closePositionsOpenedByTest(options: PerpsAccount & { marketsAtStart: ProviderPosition[] }) {
    await withRelaunchableSpeculos(relaunchSpeculos =>
      shared.closePerpsPositionsOpenedByTest({
        ...options,
        address: address(options),
        relaunchSpeculos,
      }),
    );
  }
}
