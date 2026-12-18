import { AccountDataNotServedError } from "@domain/api-account-data";
import type { AssetInfo, Balance } from "@ledgerhq/coin-module-framework/api/types";
import { toAccountBalances } from "./toAccountBalances";

const USDT: AssetInfo = { type: "erc20", assetReference: "0xusdt" };
const SPAM: AssetInfo = { type: "erc20", assetReference: "0xspam" };
const UNLISTED: AssetInfo = { type: "erc20", assetReference: "0xunlisted" };
const native = (value: bigint, locked?: bigint): Balance => ({
  value,
  asset: { type: "native" },
  ...(locked === undefined ? {} : { locked }),
});

const ids: Record<string, string> = {
  "0xusdt": "ethereum/erc20/usdt",
  "0xspam": "ethereum/erc20/spam",
};
const getTokenId = async (asset: AssetInfo) =>
  "assetReference" in asset ? ids[String(asset.assetReference)] : undefined;

describe("toAccountBalances", () => {
  it("returns the native row with its locked part taken off the spendable balance", async () => {
    await expect(
      toAccountBalances("ethereum", [native(1_000n, 400n)], {}, new Set()),
    ).resolves.toEqual([{ assetId: "ethereum", balance: "1000", spendableBalance: "600" }]);
  });

  it("keeps only the first native entry unless the module partitions its native balance", async () => {
    const balances = [native(100n, 10n), native(50n, 50n)];
    await expect(toAccountBalances("tezos", balances, {}, new Set())).resolves.toEqual([
      { assetId: "tezos", balance: "100", spendableBalance: "90" },
    ]);
    await expect(
      toAccountBalances("tezos", balances, { partitionsNativeBalance: true }, new Set()),
    ).resolves.toEqual([{ assetId: "tezos", balance: "150", spendableBalance: "90" }]);
  });

  it("clamps a negative value and a locked part above the value to zero", async () => {
    await expect(toAccountBalances("ethereum", [native(10n, 30n)], {}, new Set())).resolves.toEqual(
      [{ assetId: "ethereum", balance: "10", spendableBalance: "0" }],
    );
    await expect(toAccountBalances("ethereum", [native(-5n)], {}, new Set())).resolves.toEqual([
      { assetId: "ethereum", balance: "0", spendableBalance: "0" },
    ]);
  });

  it("lists resolved tokens after the native row, without blacklisted or unlisted ones", async () => {
    const balances = [
      native(1n),
      { value: 7n, asset: USDT, locked: 2n },
      { value: 3n, asset: SPAM },
      { value: 4n, asset: UNLISTED },
    ];
    await expect(
      toAccountBalances("ethereum", balances, { getTokenId }, new Set(["ethereum/erc20/spam"])),
    ).resolves.toEqual([
      { assetId: "ethereum", balance: "1", spendableBalance: "1" },
      { assetId: "ethereum/erc20/usdt", balance: "7", spendableBalance: "5" },
    ]);
  });

  it("returns a zero native row when the module lists no native entry", async () => {
    await expect(
      toAccountBalances("ethereum", [{ value: 7n, asset: USDT }], { getTokenId }, new Set()),
    ).resolves.toEqual([
      { assetId: "ethereum", balance: "0", spendableBalance: "0" },
      { assetId: "ethereum/erc20/usdt", balance: "7", spendableBalance: "7" },
    ]);
  });

  it("does not serve token balances without a token resolver", async () => {
    await expect(
      toAccountBalances("ethereum", [native(1n), { value: 7n, asset: USDT }], {}, new Set()),
    ).rejects.toBeInstanceOf(AccountDataNotServedError);
  });
});
