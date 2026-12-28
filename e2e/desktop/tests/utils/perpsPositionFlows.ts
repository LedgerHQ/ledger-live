import { accountLockKey } from "@ledgerhq/live-e2e-shared/exclusiveLock";
import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import type {
  PerpsMarketGroup,
  PerpsOrderSide,
  ProviderPosition,
} from "@ledgerhq/live-e2e-shared/perps/perpsMarkets";
import * as shared from "@ledgerhq/live-e2e-shared/perps/perpsPositionFlows";
import type { Application } from "tests/page";
import { getSavedAccountAddress } from "tests/utils/userdata";
import { exclusiveLockFor } from "tests/utils/exclusiveLock";

export {
  ORDER_LEVERAGE,
  ORDER_MARGIN_USD,
} from "@ledgerhq/live-e2e-shared/perps/perpsPositionFlows";

// Real broadcast, overriding any host value.
export const PERPS_REAL_BROADCAST_ENV = { DISABLE_TRANSACTION_BROADCAST: "0" };

// No settle wait: Hyperliquid nonces are not sequential.
export const perpsAccountLock = (account: Account) =>
  exclusiveLockFor({ sharedResources: [{ lockKey: accountLockKey(account) }] });

export async function openPerpsFromPortfolio(app: Application) {
  await app.portfolio.clickPerpsEntryPoint();
  await app.perps.expectFundedAccountBalance();
}

type PerpsAccount = { account: Account; userdataFile: string };
type CleanupOptions = PerpsAccount & { relaunchSpeculos: shared.RelaunchSpeculos };

async function withAddress<T extends PerpsAccount>({ userdataFile, ...rest }: T) {
  return { ...rest, address: await getSavedAccountAddress(userdataFile, rest.account) };
}

export async function openPerpsPositionThroughDriver(
  options: CleanupOptions & { market: PerpsMarketGroup; side: PerpsOrderSide },
): Promise<ProviderPosition> {
  return shared.openPerpsPositionThroughDriver(await withAddress(options));
}

export async function readPerpsMarketsInUse({ account, userdataFile }: PerpsAccount) {
  return shared.readPerpsMarketsInUse(await getSavedAccountAddress(userdataFile, account));
}

export async function closePerpsLeftovers(
  options: CleanupOptions & { market: PerpsMarketGroup; restoreApp: string },
) {
  await shared.closePerpsLeftovers(await withAddress(options));
}

export async function closePerpsPositionsOpenedByTest(
  options: CleanupOptions & { marketsAtStart: ProviderPosition[] },
) {
  await shared.closePerpsPositionsOpenedByTest(await withAddress(options));
}
