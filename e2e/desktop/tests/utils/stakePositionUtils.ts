import type { Account } from "@ledgerhq/live-e2e-shared/enum/Account";
import type { Application } from "tests/page";
import type { StoreAccount, StoreStakingPosition } from "tests/utils/redux";

/** An active stake of an account, as the app holds it. */
export type ActiveSolanaStakePosition = {
  /** The address of the stake account. */
  positionId: string;
  unit: StoreAccount["unit"];
  /** The locale the app formats amounts with. */
  locale: string;
};

/** Activated, not deactivating, and the account holds the authority that deactivates it. */
const isActiveStake = ({ positionId, status, canStake }: StoreStakingPosition) =>
  !!positionId && status === "bonded" && canStake === true;

const describePositions = (positions: StoreStakingPosition[]) =>
  positions
    .map(({ positionId, status, canStake }) =>
      canStake ? `${positionId} ${status}` : `${positionId} ${status} without stake authority`,
    )
    .join(", ") || "none";

/**
 * Opens the accounts list and reads the first active stake of the account once the sync is over.
 * Stake account addresses are random, so no test data can name one: the seed must hold it on mainnet.
 */
export async function readActiveSolanaStakePosition(
  app: Application,
  account: Account,
): Promise<ActiveSolanaStakePosition> {
  await app.mainNavigation.openTargetFromMainNavigation("accounts");
  await app.layout.waitForSyncButtonToBeEnabled();

  const storeAccount = (await app.redux.getAccounts()).find(
    ({ currencyId, index }) => currencyId === account.currency.id && index === account.index,
  );
  if (!storeAccount) {
    throw new Error(`${account.accountName} is not in the wallet: its CLI seeding did not add it`);
  }
  const positions = storeAccount.stakingPositions;
  const position = positions.find(isActiveStake);
  if (!position?.positionId) {
    throw new Error(
      `Blocked: ${account.accountName} (${storeAccount.freshAddress}) holds no active stake it can ` +
        `deactivate (positions: ${describePositions(positions)}). The QA seed must keep an ` +
        "activated, not deactivating, stake account delegated from it on Solana mainnet.",
    );
  }
  return {
    positionId: position.positionId,
    unit: storeAccount.unit,
    locale: await app.redux.getLocale(),
  };
}
