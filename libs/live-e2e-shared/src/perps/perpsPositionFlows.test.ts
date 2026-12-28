import assert from "node:assert/strict";
import test from "node:test";
import type { Account } from "../enum/Account";
import type { PerpsOrder, PerpsPosition } from "./perpsApi";
import { HIP3_MARKETS } from "./perpsMarkets";
import {
  closePerpsLeftovers,
  closePerpsPositionsOpenedByTest,
  openPerpsPositionThroughDriver,
  readPerpsMarketsInUse,
  type PerpsPositionDriver,
} from "./perpsPositionFlows";

const ADDRESS = "0x30Fb429E206729962c548b9a8d7E79095cC7E0E2";
const account = { accountPath: "44'/60'/0'/0/0" } as Account;
const GOLD = "hyperliquid-xyz-xyz:gold-usdc";
const SILVER = "hyperliquid-xyz-xyz:silver-usdc";
const BTC = "hyperliquid-btc-usdc";

const position = (marketId: string): PerpsPosition => ({
  providerId: "hyperliquid",
  marketId,
  side: "long",
  size: "1",
});
const order = (marketId: string): PerpsOrder => ({
  providerId: "hyperliquid",
  marketId,
  cancelArgs: {},
});

/** Closing empties a market, unless `failedCloses` rejects it first. */
function fakeDriver({
  positions = [] as string[],
  orders = [] as string[],
  failedCloses = 0,
  stuck = false,
  readsBeforeOutage = Infinity,
} = {}) {
  const open = { positions: new Set(positions), orders: new Set(orders) };
  const closed: string[][] = [];
  const closeArgs: Parameters<PerpsPositionDriver["closePerpsMarkets"]>[0][] = [];
  let readsLeft = readsBeforeOutage;
  const opened: Parameters<PerpsPositionDriver["openPerpsPosition"]>[0][] = [];
  const relaunched: string[] = [];
  let failuresLeft = failedCloses;
  const driver: PerpsPositionDriver = {
    api: {
      getPositions: async () => {
        if (readsLeft-- <= 0) throw new Error("API down");
        return [...open.positions].map(position);
      },
      getOrders: async () => [...open.orders].map(order),
      getMarketSymbol: async marketId => marketId.split(":").pop() ?? marketId,
    },
    closePerpsMarkets: async args => {
      closeArgs.push(args);
      const { marketIds } = args;
      closed.push(marketIds);
      if (failuresLeft-- > 0) throw new Error("device stuck");
      if (stuck) return;
      for (const marketId of marketIds) {
        open.positions.delete(marketId);
        open.orders.delete(marketId);
      }
    },
    openPerpsPosition: async args => {
      opened.push(args);
      open.positions.add(args.order.marketId);
    },
  };
  const relaunchSpeculos = async (appName: string) => {
    relaunched.push(appName);
    return { port: 40_000 + relaunched.length };
  };
  return { driver, relaunchSpeculos, closed, closeArgs, opened, relaunched };
}

test("reads markets with a position or only an open order", async () => {
  const { driver } = fakeDriver({ positions: [GOLD], orders: [GOLD, SILVER] });
  assert.deepEqual(await readPerpsMarketsInUse(ADDRESS, driver), [
    { marketId: GOLD, symbol: "gold-usdc" },
    { marketId: SILVER, symbol: "silver-usdc" },
  ]);
});

test("opens the group's setup market on a Hyperliquid Speculos", async () => {
  const fake = fakeDriver();
  const opened = await openPerpsPositionThroughDriver({
    account,
    address: ADDRESS,
    market: HIP3_MARKETS,
    side: "long",
    ...fake,
  });
  assert.equal(opened.marketId, HIP3_MARKETS.setupMarketId);
  assert.deepEqual(fake.opened, [
    {
      address: ADDRESS,
      speculosApiPort: 40_001,
      derivationPath: account.accountPath,
      order: { marketId: HIP3_MARKETS.setupMarketId, side: "long", marginUsd: 5, leverage: 3 },
    },
  ]);
  assert.deepEqual(fake.relaunched, ["Hyperliquid"]);
});

test("closes only the markets the test opened, orders included", async () => {
  const fake = fakeDriver({ positions: [BTC, GOLD], orders: [SILVER] });
  await closePerpsPositionsOpenedByTest({
    account,
    address: ADDRESS,
    marketsAtStart: [{ marketId: BTC, symbol: "BTC" }],
    ...fake,
  });
  assert.deepEqual(fake.closed, [[GOLD, SILVER]]);
  assert.deepEqual(fake.relaunched, ["Hyperliquid"]);
});

test("starts no Speculos when the test opened nothing", async () => {
  const fake = fakeDriver({ positions: [BTC] });
  await closePerpsPositionsOpenedByTest({
    account,
    address: ADDRESS,
    marketsAtStart: [{ marketId: BTC, symbol: "BTC" }],
    ...fake,
  });
  assert.deepEqual(fake.closed, []);
  assert.deepEqual(fake.relaunched, []);
});

test("retries on a fresh Speculos after a failed close", async () => {
  const fake = fakeDriver({ positions: [GOLD], failedCloses: 1 });
  await closePerpsPositionsOpenedByTest({ account, address: ADDRESS, marketsAtStart: [], ...fake });
  assert.deepEqual(
    fake.closeArgs,
    [40_001, 40_002].map(speculosApiPort => ({
      address: ADDRESS,
      marketIds: [GOLD],
      speculosApiPort,
      derivationPath: account.accountPath,
    })),
  );
  assert.deepEqual(fake.relaunched, ["Hyperliquid", "Hyperliquid"]);
});

test("fails when a market is still open after every attempt", async () => {
  const fake = fakeDriver({ positions: [GOLD], stuck: true });
  await assert.rejects(
    closePerpsPositionsOpenedByTest({ account, address: ADDRESS, marketsAtStart: [], ...fake }),
    /still open on hyperliquid-xyz-xyz:gold-usdc/,
  );
});

test("fails when the cleanup cannot be verified", async () => {
  const fake = fakeDriver({ positions: [GOLD], stuck: true, readsBeforeOutage: 2 });
  await assert.rejects(
    closePerpsPositionsOpenedByTest({ account, address: ADDRESS, marketsAtStart: [], ...fake }),
    /Could not verify the Perps cleanup/,
  );
});

test("closes leftovers without restoring an app when none is given", async () => {
  const fake = fakeDriver({ positions: [GOLD] });
  await closePerpsLeftovers({ account, address: ADDRESS, market: HIP3_MARKETS, ...fake });
  assert.deepEqual(fake.closed, [[GOLD]]);
  assert.deepEqual(fake.relaunched, ["Hyperliquid"]);
});

test("closes leftovers of the group only, then restores the app", async () => {
  const fake = fakeDriver({ positions: [BTC, GOLD] });
  await closePerpsLeftovers({
    account,
    address: ADDRESS,
    market: HIP3_MARKETS,
    restoreApp: "Ethereum",
    ...fake,
  });
  assert.deepEqual(fake.closed, [[GOLD]]);
  assert.deepEqual(fake.relaunched, ["Hyperliquid", "Ethereum"]);
});

test("keeps the app's Speculos when there are no leftovers", async () => {
  const fake = fakeDriver({ positions: [BTC] });
  await closePerpsLeftovers({
    account,
    address: ADDRESS,
    market: HIP3_MARKETS,
    restoreApp: "Ethereum",
    ...fake,
  });
  assert.deepEqual(fake.relaunched, []);
});
