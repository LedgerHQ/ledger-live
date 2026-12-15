import type { AccountOperation } from "@ledgerhq/account-module-framework";
import type { AssetInfo } from "@ledgerhq/coin-module-framework/api/types";
import { toAccountOperationsPage } from "./toAccountModuleOperations";

const SUBJECT = "0xabc";
const USDT = "ethereum/erc20/usd_tether__erc20_";
const USDT_CONTRACT = "0xdac17f958d2ee523a2206206994597c13d831ec7";
const USDT_ASSET: AssetInfo = { type: "erc20", assetReference: USDT_CONTRACT };

const operation = (overrides: Partial<AccountOperation> = {}): AccountOperation => ({
  id: "0xhash-OUT",
  hash: "0xhash",
  type: "OUT",
  value: 12n,
  fee: 2n,
  asset: { type: "native" },
  senders: [SUBJECT],
  recipients: ["0xdef"],
  block: { height: 100, hash: "0xblock", time: new Date("2026-01-01T00:00:00.000Z") },
  date: new Date("2026-01-01T00:00:00.000Z"),
  failed: false,
  ...overrides,
});

const resolveTokenId = async (asset: AssetInfo) =>
  "assetReference" in asset && asset.assetReference === USDT_CONTRACT ? USDT : undefined;

const map = (
  items: AccountOperation[],
  {
    next,
    blacklist = [],
    filterAsset,
    tokens = resolveTokenId,
  }: {
    next?: string;
    blacklist?: string[];
    filterAsset?: string;
    tokens?: typeof resolveTokenId | null;
  } = {},
) =>
  toAccountOperationsPage(
    "ethereum",
    { items, ...(next ? { next } : {}) },
    tokens ?? undefined,
    new Set(blacklist),
    filterAsset,
  );

describe("toAccountOperationsPage", () => {
  it("maps a native operation with the value and fee the account module charged", async () => {
    const page = await map([operation()]);

    expect(page).toEqual({
      operations: [
        {
          id: "ethereum-0xhash-OUT",
          hash: "0xhash",
          type: "OUT",
          assetId: "ethereum",
          value: "12",
          fee: "2",
          senders: [SUBJECT],
          recipients: ["0xdef"],
          confirmed: true,
          date: "2026-01-01T00:00:00.000Z",
          hasFailed: false,
        },
      ],
    });
  });

  it("never answers a negative value or fee", async () => {
    const page = await map([operation({ value: -5n, fee: -1n })]);

    expect(page.operations[0]).toMatchObject({ value: "0", fee: "0" });
  });

  it("puts a token operation after the FEES operation of its transaction, pointing at it", async () => {
    const page = await map([
      operation({ id: "0xhash-erc20-0-OUT", asset: USDT_ASSET, value: 7n, fee: 0n }),
      operation({ id: "0xhash-FEES", type: "FEES", value: 2n, fee: 2n }),
    ]);

    expect(page.operations).toMatchObject([
      { id: "ethereum-0xhash-FEES", type: "FEES", assetId: "ethereum", value: "2" },
      {
        id: `${USDT}-0xhash-erc20-0-OUT`,
        assetId: USDT,
        value: "7",
        fee: "0",
        parentId: "ethereum-0xhash-FEES",
      },
    ]);
  });

  it("gives no parent to a token operation whose transaction has no native operation", async () => {
    const page = await map([
      operation({ id: "0xhash-erc20-0-IN", type: "IN", asset: USDT_ASSET, value: 7n, fee: 0n }),
    ]);

    expect(page.operations).toMatchObject([{ assetId: USDT, parentId: undefined }]);
  });

  it("gives no parent role to an internal native operation", async () => {
    const page = await map([
      operation({ id: "0xhash-internal", type: "IN", details: { internal: true } }),
      operation({ id: "0xhash-erc20-0-IN", type: "IN", asset: USDT_ASSET, value: 7n, fee: 0n }),
    ]);

    expect(page.operations.map(({ parentId }) => parentId)).toEqual([undefined, undefined]);
  });

  it("leaves out the NFT operations and the failed incoming ones", async () => {
    const page = await map([
      operation({ id: "nft-in", hash: "0x1", type: "NFT_IN" as AccountOperation["type"] }),
      operation({ id: "nft-out", hash: "0x2", details: { ledgerOpType: "NFT_OUT" } }),
      operation({ id: "failed-in", hash: "0x3", type: "IN", failed: true }),
      operation({ id: "failed-out", hash: "0x4", failed: true }),
    ]);

    expect(page.operations.map(({ id }) => id)).toEqual(["ethereum-failed-out"]);
  });

  it("leaves out the tokens it cannot resolve and the blacklisted ones", async () => {
    const unknownToken: AssetInfo = { type: "erc20", assetReference: "0xunknown" };
    const page = await map(
      [
        operation({ id: "unknown", hash: "0x1", asset: unknownToken }),
        operation({ id: "usdt", hash: "0x2", asset: USDT_ASSET }),
        operation({ id: "native", hash: "0x3" }),
      ],
      { blacklist: [USDT] },
    );

    expect(page.operations.map(({ id }) => id)).toEqual(["ethereum-native"]);
  });

  it("leaves a page holding tokens to the next source when no resolver is given", async () => {
    await expect(map([operation({ asset: USDT_ASSET })], { tokens: null })).rejects.toMatchObject({
      name: "AccountDataNotServedError",
    });
  });

  it("answers native pages without a resolver", async () => {
    await expect(map([operation()], { tokens: null })).resolves.toMatchObject({
      operations: [{ assetId: "ethereum" }],
    });
  });

  it("lists the pending transactions first, then the newest", async () => {
    const page = await map([
      operation({ id: "old", hash: "0x1", date: new Date("2026-01-01T00:00:00.000Z") }),
      operation({ id: "new", hash: "0x2", date: new Date("2026-01-03T00:00:00.000Z") }),
      operation({
        id: "pending",
        hash: "0x3",
        block: null,
        date: new Date("2026-01-02T00:00:00.000Z"),
      }),
    ]);

    expect(page.operations.map(({ id, confirmed }) => ({ id, confirmed }))).toEqual([
      { id: "ethereum-pending", confirmed: false },
      { id: "ethereum-new", confirmed: true },
      { id: "ethereum-old", confirmed: true },
    ]);
  });

  it("lists an operation once when the page repeats it", async () => {
    const page = await map([operation(), operation()]);

    expect(page.operations).toHaveLength(1);
  });

  it("keeps the asset asked for and the cursor of the next page", async () => {
    const page = await map(
      [
        operation({ id: "0xhash-erc20-0-OUT", asset: USDT_ASSET, value: 7n, fee: 0n }),
        operation({ id: "0xhash-FEES", type: "FEES" }),
      ],
      { next: "cursor-2", filterAsset: USDT },
    );

    expect(page).toMatchObject({ operations: [{ assetId: USDT }], nextCursor: "cursor-2" });
    expect(page.operations).toHaveLength(1);
  });
});
