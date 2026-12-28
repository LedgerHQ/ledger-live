import { AppInfos } from "../enum/AppInfos";
import type { Account } from "../enum/Account";
import type { SpeculosDevice } from "../speculos";
import { PerpsApi } from "./perpsApi";
import { closePerpsMarkets, openPerpsPosition } from "./perpsFlow";
import type { PerpsMarketGroup, PerpsOrderSide, ProviderPosition } from "./perpsMarkets";

// Notional of 15 USD passes the live app's order minimum.
export const ORDER_MARGIN_USD = 5;
export const ORDER_LEVERAGE = 3;

export type RelaunchSpeculos = (appName: string) => Promise<Pick<SpeculosDevice, "port">>;

/** The Perps API and signing flows; tests pass fakes. */
export type PerpsPositionDriver = {
  api: Pick<PerpsApi, "getPositions" | "getOrders" | "getMarketSymbol">;
  closePerpsMarkets: typeof closePerpsMarkets;
  openPerpsPosition: typeof openPerpsPosition;
};

export type PerpsAccount = { account: Account; address: string; driver?: PerpsPositionDriver };

const realDriver = (): PerpsPositionDriver => ({
  api: new PerpsApi(),
  closePerpsMarkets,
  openPerpsPosition,
});

// Opens through the API, so UI bugs cannot block setup.
export async function openPerpsPositionThroughDriver({
  account,
  address,
  market,
  side,
  relaunchSpeculos,
  driver = realDriver(),
}: PerpsAccount & {
  market: PerpsMarketGroup;
  side: PerpsOrderSide;
  relaunchSpeculos: RelaunchSpeculos;
}): Promise<ProviderPosition> {
  const device = await relaunchSpeculos(AppInfos.HYPERLIQUID.name);
  const marketId = market.setupMarketId;
  await driver.openPerpsPosition({
    address,
    speculosApiPort: device.port,
    derivationPath: account.accountPath,
    order: { marketId, side, marginUsd: ORDER_MARGIN_USD, leverage: ORDER_LEVERAGE },
  });
  return { marketId, symbol: await driver.api.getMarketSymbol(marketId) };
}

async function marketsInUse(api: PerpsPositionDriver["api"], address: string): Promise<string[]> {
  const [positions, orders] = await Promise.all([
    api.getPositions(address),
    api.getOrders(address),
  ]);
  return [...new Set([...positions, ...orders].map(({ marketId }) => marketId))];
}

// Markets with a position or an open order.
export async function readPerpsMarketsInUse(
  address: string,
  { api }: Pick<PerpsPositionDriver, "api"> = realDriver(),
): Promise<ProviderPosition[]> {
  const marketIds = await marketsInUse(api, address);
  return Promise.all(
    marketIds.map(async marketId => ({ marketId, symbol: await api.getMarketSymbol(marketId) })),
  );
}

const CLEANUP_ATTEMPTS = 2;

export type PerpsCleanupOptions = PerpsAccount & { relaunchSpeculos: RelaunchSpeculos };

// Retries with a fresh Speculos, then checks the API independently.
async function closePerpsMarketsMatching(
  { account, address, relaunchSpeculos, driver = realDriver() }: PerpsCleanupOptions,
  isTarget: (marketId: string) => boolean,
): Promise<boolean> {
  const targets = async () => (await marketsInUse(driver.api, address)).filter(isTarget);
  let closed = false;
  let lastError: unknown;
  for (let attempt = 1; attempt <= CLEANUP_ATTEMPTS; attempt++) {
    try {
      const marketIds = await targets();
      if (marketIds.length === 0) return closed;
      closed = true;
      const device = await relaunchSpeculos(AppInfos.HYPERLIQUID.name);
      await driver.closePerpsMarkets({
        address,
        marketIds,
        speculosApiPort: device.port,
        derivationPath: account.accountPath,
      });
    } catch (error) {
      lastError = error;
      console.warn(`Perps cleanup attempt ${attempt} failed: ${String(error)}`);
    }
  }
  let left: string[];
  try {
    left = await targets();
  } catch (error) {
    throw new Error("Could not verify the Perps cleanup", { cause: error });
  }
  if (left.length > 0) {
    throw new Error(`Perps positions or orders still open on ${left.join(", ")}`, {
      cause: lastError,
    });
  }
  return closed;
}

// Under the account lock, any group position is a leftover.
export async function closePerpsLeftovers({
  market,
  restoreApp,
  ...options
}: PerpsCleanupOptions & { market: PerpsMarketGroup; restoreApp?: string }) {
  const closed = await closePerpsMarketsMatching(options, marketId =>
    market.marketId.test(marketId),
  );
  if (closed && restoreApp) await options.relaunchSpeculos(restoreApp);
}

// Closes markets the test opened, through the API and Speculos.
export async function closePerpsPositionsOpenedByTest({
  marketsAtStart,
  ...options
}: PerpsCleanupOptions & { marketsAtStart: ProviderPosition[] }) {
  const known = new Set(marketsAtStart.map(({ marketId }) => marketId));
  await closePerpsMarketsMatching(options, marketId => !known.has(marketId));
}
