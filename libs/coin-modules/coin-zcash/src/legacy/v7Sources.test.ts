import type { Account as WalletAccount } from "@ledgerhq/wallet-btc/index";
import { classifySourceOutpoints, isV7TransactionHex, resetV7SourceCache } from "./v7Sources";

const V5_HEX = "050000800a27a726b4d0d6c2" + "00".repeat(16);
const V7_HEX = "0700008020a387879230e142" + "00".repeat(16);

const output = (hash: string, index: number) => ({
  output_hash: hash,
  output_index: index,
  value: "1000",
  address: "t1addr",
  block_height: 1,
});

function walletAccountWith(
  utxosByAddress: Record<string, ReturnType<typeof output>[]>,
  hexByTxid: Record<string, string>,
) {
  const getTxHex = jest.fn(async (txid: string) => {
    const hex = hexByTxid[txid];
    if (hex === undefined) throw new Error("not found");
    return hex;
  });
  const walletAccount = {
    xpub: {
      getXpubAddresses: async () => Object.keys(utxosByAddress),
      storage: { getAddressUnspentUtxos: (address: string) => utxosByAddress[address] },
      explorer: { getTxHex },
    },
  } as unknown as WalletAccount;
  return { walletAccount, getTxHex };
}

beforeEach(() => resetV7SourceCache());

describe("isV7TransactionHex", () => {
  it.each([
    ["an overwintered V7 header", V7_HEX, true],
    ["a V7 header without the overwintered flag", "07000000" + "00".repeat(8), true],
    ["a V5 header", V5_HEX, false],
    ["a V6 header", "06000080" + "00".repeat(8), false],
    ["a V8 header", "08000080" + "00".repeat(8), false],
    ["a truncated header", "070000", false],
  ])("reads %s", (_label, hex, expected) => {
    expect(isV7TransactionHex(hex)).toBe(expected);
  });
});

describe("classifySourceOutpoints", () => {
  it("returns every unspent output of a V7 source, on every address", async () => {
    const { walletAccount } = walletAccountWith(
      {
        t1a: [output("v7tx", 0), output("v5tx", 0)],
        t1b: [output("v7tx", 2)],
      },
      { v7tx: V7_HEX, v5tx: V5_HEX },
    );

    expect(await classifySourceOutpoints(walletAccount)).toEqual({
      spendable: [{ hash: "v5tx", outputIndex: 0 }],
      v7Funded: [
        { hash: "v7tx", outputIndex: 0 },
        { hash: "v7tx", outputIndex: 2 },
      ],
      unclassified: [],
    });
  });

  it("reports as unclassified the outputs of a source whose raw bytes cannot be fetched", async () => {
    const { walletAccount } = walletAccountWith(
      { t1a: [output("missing", 0), output("v5tx", 0)] },
      { v5tx: V5_HEX },
    );

    expect(await classifySourceOutpoints(walletAccount)).toEqual({
      spendable: [{ hash: "v5tx", outputIndex: 0 }],
      v7Funded: [],
      unclassified: [{ hash: "missing", outputIndex: 0 }],
    });
  });

  it("fetches each source once across sends", async () => {
    const { walletAccount, getTxHex } = walletAccountWith(
      { t1a: [output("v7tx", 0), output("v7tx", 1)] },
      { v7tx: V7_HEX },
    );

    await classifySourceOutpoints(walletAccount);
    await classifySourceOutpoints(walletAccount);

    expect(getTxHex).toHaveBeenCalledTimes(1);
  });

  it("keeps a source out until it is classified, then reports it as V7-funded", async () => {
    const hexByTxid: Record<string, string> = {};
    const { walletAccount, getTxHex } = walletAccountWith({ t1a: [output("v7tx", 0)] }, hexByTxid);

    expect(await classifySourceOutpoints(walletAccount)).toEqual({
      spendable: [],
      v7Funded: [],
      unclassified: [{ hash: "v7tx", outputIndex: 0 }],
    });
    hexByTxid.v7tx = V7_HEX;

    expect(await classifySourceOutpoints(walletAccount)).toEqual({
      spendable: [],
      v7Funded: [{ hash: "v7tx", outputIndex: 0 }],
      unclassified: [],
    });
    expect(getTxHex).toHaveBeenCalledTimes(2);
  });

  it("forgets only the oldest source once it remembers 2,000", async () => {
    const txids = Array.from({ length: 2_001 }, (_, index) => `tx${index}`);
    const hexByTxid = Object.fromEntries(txids.map(txid => [txid, V5_HEX]));
    const { walletAccount, getTxHex } = walletAccountWith(
      { t1a: txids.map(txid => output(txid, 0)) },
      hexByTxid,
    );

    await classifySourceOutpoints(walletAccount);
    getTxHex.mockClear();
    await classifySourceOutpoints(walletAccount);

    expect(getTxHex.mock.calls).toEqual([["tx0"]]);
  });

  it("handles an address with no unspent outputs", async () => {
    const { walletAccount } = walletAccountWith(
      { t1a: undefined as unknown as ReturnType<typeof output>[] },
      {},
    );

    expect(await classifySourceOutpoints(walletAccount)).toEqual({
      spendable: [],
      v7Funded: [],
      unclassified: [],
    });
  });
});
