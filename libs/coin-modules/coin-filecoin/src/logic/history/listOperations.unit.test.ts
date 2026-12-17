import { fetchTxs, fetchERC20Transactions } from "../../network/api";
import { convertAddressFilToEth } from "../../network/addresses";
import { ERC20Transfer, TransactionResponse } from "../../types";
import { listOperations, REPLAY_WINDOW_BLOCKS } from "./listOperations";

jest.mock("../../network/api");
jest.mock("../../network/addresses", () => ({
  convertAddressFilToEth: jest.fn(),
}));
jest.mock("@ledgerhq/logs");

const mockedFetchTxs = fetchTxs as jest.MockedFunction<typeof fetchTxs>;
const mockedFetchERC20 = fetchERC20Transactions as jest.MockedFunction<
  typeof fetchERC20Transactions
>;
const mockedConvertToEth = convertAddressFilToEth as jest.MockedFunction<
  typeof convertAddressFilToEth
>;

const ADDRESS = "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za";

const makeNativeTx = (overrides = {}) => ({
  hash: "nativehash1",
  to: "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y",
  from: ADDRESS,
  amount: "1000000000000000000",
  fee_data: {
    TotalCost: "150000000000",
    MinerFee: { MinerAddress: "", Amount: "" },
    OverEstimationBurnFee: { BurnAddress: "", Amount: "" },
    BurnFee: { BurnAddress: "", Amount: "" },
  },
  status: "Ok",
  type: "transfer",
  timestamp: 1700000000,
  height: 3_000_000,
  ...overrides,
});

describe("listOperations", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedFetchERC20.mockResolvedValue({ txs: [] });
  });

  it("OUT value is the amount, with the fee in tx.fees", async () => {
    mockedFetchTxs.mockResolvedValueOnce({
      txs: [makeNativeTx()],
      metadata: { limit: 50, offset: 0 },
    });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });

    const outOp = result.items.find(op => op.type === "OUT");
    expect(outOp?.value).toBe(1_000_000_000_000_000_000n);
    expect(outOp?.tx.fees).toBe(150_000_000_000n);
    expect(outOp?.tx.feesAsset).toEqual({ type: "native" });
  });

  it("a zero-value outgoing message is a FEES operation of value 0", async () => {
    mockedFetchTxs.mockResolvedValueOnce({
      txs: [makeNativeTx({ amount: "0" })],
      metadata: { limit: 50, offset: 0 },
    });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe("FEES");
    expect(result.items[0].value).toBe(0n);
    expect(result.items[0].tx.fees).toBe(150_000_000_000n);
    expect(result.items[0].tx.feesAsset).toEqual({ type: "native" });
  });

  it("next is undefined when both streams are empty", async () => {
    mockedFetchTxs.mockResolvedValueOnce({ txs: [], metadata: { limit: 50, offset: 0 } });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });
    expect(result.next).toBeUndefined();
  });

  it("next is defined when native stream has full page", async () => {
    const fullPage = Array.from({ length: 50 }, (_, i) =>
      makeNativeTx({ hash: `hash${i}`, timestamp: 1700000000 - i }),
    );
    mockedFetchTxs.mockResolvedValueOnce({
      txs: fullPage,
      metadata: { limit: 50, offset: 0 },
    });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [] });

    const result = await listOperations(ADDRESS, { minHeight: 0, limit: 50 });
    expect(typeof result.next).toBe("string");
  });

  it("IN operation value excludes fees", async () => {
    const inTx = makeNativeTx({
      from: "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y",
      to: ADDRESS,
    });
    mockedFetchTxs.mockResolvedValueOnce({
      txs: [inTx],
      metadata: { limit: 50, offset: 0 },
    });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });
    const inOp = result.items.find(op => op.type === "IN")!;
    // IN value = amount only (no fee added)
    expect(inOp.value).toBe(1_000_000_000_000_000_000n);
    expect(inOp.tx.feesAsset).toEqual({ type: "native" });
  });

  it("recovers from malformed cursor JSON", async () => {
    mockedFetchTxs.mockResolvedValueOnce({
      txs: [makeNativeTx()],
      metadata: { limit: 50, offset: 0 },
    });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [] });

    const result = await listOperations(ADDRESS, {
      minHeight: 100,
      cursor: "NOT-VALID-JSON",
    });

    // Should fall back to the default cursor (offset 0)
    expect(result.items.length).toBeGreaterThan(0);
  });

  it("maps ERC-20 transfers into token operations", async () => {
    const ethAddr = "0xabc0000000000000000000000000000000000001";
    mockedConvertToEth.mockReturnValue(ethAddr);

    const tokenTx: ERC20Transfer = {
      id: "erc20-1",
      height: 3_100_000,
      type: "transfer",
      status: "Ok",
      from: "0x0000000000000000000000000000000000000002",
      to: ethAddr,
      amount: "5000000000000000000",
      contract_address: "0xCONTRACTaddress0000000000000000000000AA",
      timestamp: 1700001000,
      tx_hash: "0xtokenhash1",
    };

    mockedFetchTxs.mockResolvedValueOnce({ txs: [], metadata: { limit: 50, offset: 0 } });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [tokenTx] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });

    const tokenOps = result.items.filter(op => op.asset.type === "erc20");
    expect(tokenOps).toHaveLength(1);
    const tokenOp = tokenOps[0];
    expect(tokenOp.type).toBe("IN");
    expect(tokenOp.value).toBe(5_000_000_000_000_000_000n);
    expect(tokenOp.asset).toEqual({
      type: "erc20",
      assetReference: "0xcontractaddress0000000000000000000000aa",
      assetOwner: ADDRESS,
    });
    expect(tokenOp.details).toEqual({
      ledgerOpType: "IN",
      assetAmount: "5000000000000000000",
      assetSenders: [tokenTx.from],
      assetRecipients: [ethAddr],
    });
    expect(tokenOp.tx.hash).toBe("0xtokenhash1");
    expect(tokenOp.tx.feesAsset).toEqual({ type: "native" });
  });

  it("reports the native fee asset on a sent ERC-20 transfer", async () => {
    const ethAddr = "0xabc0000000000000000000000000000000000001";
    mockedConvertToEth.mockReturnValue(ethAddr);

    const tokenTx: ERC20Transfer = {
      id: "erc20-2",
      height: 3_100_001,
      type: "transfer",
      status: "Ok",
      from: ethAddr,
      to: "0x0000000000000000000000000000000000000002",
      amount: "5000000000000000000",
      contract_address: "0xCONTRACTaddress0000000000000000000000AA",
      timestamp: 1700001000,
      tx_hash: "0xtokenhash2",
    };

    mockedFetchTxs.mockResolvedValueOnce({ txs: [], metadata: { limit: 50, offset: 0 } });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [tokenTx] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });

    const [tokenOp] = result.items.filter(op => op.asset.type === "erc20");
    expect(tokenOp.type).toBe("OUT");
    expect(tokenOp.tx.feesAsset).toEqual({ type: "native" });
  });

  it("gracefully handles undefined txs from API", async () => {
    mockedFetchTxs.mockResolvedValueOnce({
      txs: undefined as unknown as TransactionResponse[],
      metadata: { limit: 50, offset: 0 },
    });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });
    expect(result.items).toEqual([]);
    expect(result.next).toBeUndefined();
  });

  it("queries an f4 account with its 0x form", async () => {
    const ethAddr = "0xabc0000000000000000000000000000000000001";
    mockedConvertToEth.mockReturnValue(ethAddr);
    mockedFetchTxs.mockResolvedValueOnce({ txs: [], metadata: { limit: 50, offset: 0 } });

    await listOperations(ADDRESS, { minHeight: 0 });

    expect(mockedFetchERC20).toHaveBeenCalledWith(ethAddr, 0, 0, 50);
  });

  it("serves the token operations of an f1 account, queried with the FIL address", async () => {
    mockedConvertToEth.mockImplementation(() => {
      throw new Error("not convertible");
    });
    const other = "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y";
    const tokenTx: ERC20Transfer = {
      id: "erc20-3",
      height: 3_100_002,
      type: "transfer",
      status: "Ok",
      from: ADDRESS,
      to: other,
      amount: "9",
      contract_address: "0xCONTRACTaddress0000000000000000000000AA",
      timestamp: 1700001000,
      tx_hash: "0xtokenhash3",
    };
    mockedFetchTxs.mockResolvedValueOnce({ txs: [], metadata: { limit: 50, offset: 0 } });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [tokenTx] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });

    expect(mockedFetchERC20).toHaveBeenCalledWith(ADDRESS, 0, 0, 50);
    const [op] = result.items.filter(o => o.asset.type === "erc20");
    expect(op.type).toBe("OUT");
    expect(op.asset).toMatchObject({ assetOwner: ADDRESS });
    expect(op.details).toMatchObject({ ledgerOpType: "OUT", assetAmount: "9" });
  });

  it("does not mark token operations internal, so the token amount never counts as FIL", async () => {
    const tokenTx: ERC20Transfer = {
      id: "erc20-4",
      height: 3_100_003,
      type: "transfer",
      status: "Ok",
      from: ADDRESS,
      to: "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y",
      amount: "7",
      contract_address: "0xcontractaddress0000000000000000000000aa",
      timestamp: 1700002000,
      tx_hash: "0xtokenhash4",
    };
    mockedFetchTxs.mockResolvedValueOnce({ txs: [], metadata: { limit: 50, offset: 0 } });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [tokenTx] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });

    const tokenOps = result.items.filter(o => o.asset.type === "erc20");
    expect(tokenOps).not.toHaveLength(0);
    for (const op of tokenOps) expect(op.details).not.toHaveProperty("internal");
  });

  it("yields one OUT and one IN for a token self-transfer, with distinct details", async () => {
    const ethAddr = "0xabc0000000000000000000000000000000000001";
    mockedConvertToEth.mockReturnValue(ethAddr);
    const tokenTx: ERC20Transfer = {
      id: "erc20-4",
      height: 3_100_003,
      type: "transfer",
      status: "Ok",
      from: ethAddr,
      to: ethAddr.toUpperCase().replace("0X", "0x"),
      amount: "3",
      contract_address: "0xCONTRACTaddress0000000000000000000000AA",
      timestamp: 1700001000,
      tx_hash: "0xtokenhash4",
    };
    mockedFetchTxs.mockResolvedValueOnce({ txs: [], metadata: { limit: 50, offset: 0 } });
    mockedFetchERC20.mockResolvedValueOnce({ txs: [tokenTx] });

    const result = await listOperations(ADDRESS, { minHeight: 0 });

    const ops = result.items.filter(o => o.asset.type === "erc20");
    expect(ops.map(o => o.type).sort()).toEqual(["IN", "OUT"]);
    expect(ops.map(o => (o.details as { ledgerOpType: string }).ledgerOpType).sort()).toEqual([
      "IN",
      "OUT",
    ]);
    expect(new Set(ops.map(o => o.id)).size).toBe(2);
  });
  describe("replay window", () => {
    beforeEach(() => {
      mockedFetchTxs.mockResolvedValue({ txs: [], metadata: { limit: 50, offset: 0 } });
    });

    it("reads both streams from the window below minHeight", async () => {
      await listOperations(ADDRESS, { minHeight: 5_000 });

      const from = 5_000 - REPLAY_WINDOW_BLOCKS;
      expect(mockedFetchTxs).toHaveBeenCalledWith(ADDRESS, from, 0, 50);
      expect(mockedFetchERC20).toHaveBeenCalledWith(ADDRESS, from, 0, 50);
    });

    it("starts at genesis when the window reaches past it", async () => {
      await listOperations(ADDRESS, { minHeight: REPLAY_WINDOW_BLOCKS - 1 });

      expect(mockedFetchTxs).toHaveBeenCalledWith(ADDRESS, 0, 0, 50);
    });

    it("keeps the window start in the cursor of the next page", async () => {
      mockedFetchTxs.mockResolvedValueOnce({
        txs: [makeNativeTx()],
        metadata: { limit: 1, offset: 0 },
      });

      const result = await listOperations(ADDRESS, { minHeight: 5_000, limit: 1 });

      expect(JSON.parse(result.next!)).toEqual({
        nativeOffset: 1,
        tokenOffset: 0,
        fromHeight: 5_000 - REPLAY_WINDOW_BLOCKS,
      });
    });
  });
});
