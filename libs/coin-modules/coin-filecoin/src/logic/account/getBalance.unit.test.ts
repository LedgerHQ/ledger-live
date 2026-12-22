import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import type { TokenCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import {
  fetchBalances,
  fetchERC20TokenBalance,
  fetchERC20TransactionsWithPages,
} from "../../network/api";
import { ERC20Transfer } from "../../types";
import { getBalance } from "./getBalance";

jest.mock("../../network/api");
jest.mock("@ledgerhq/logs");
// f410f addresses map to a fake 0x form; any other address has none (f1).
jest.mock("../../network/addresses", () => ({
  convertAddressFilToEth: (addr: string) => {
    if (addr.startsWith("f410f")) return "0x" + addr.slice(5);
    throw new Error("not convertible");
  },
}));

const KNOWN_A = "0xaaaa000000000000000000000000000000000001";
const KNOWN_B = "0xbbbb000000000000000000000000000000000002";
const UNKNOWN = "0xcccc000000000000000000000000000000000003";
const knownTokens = new Set([KNOWN_A, KNOWN_B]);

setCryptoAssetsStore({
  findTokenById: async () => undefined,
  findTokenByAddressInCurrency: async (address: string) =>
    knownTokens.has(address.toLowerCase())
      ? ({ contractAddress: address, id: `filecoin/erc20/${address}` } as unknown as TokenCurrency)
      : undefined,
  getTokensSyncHash: async () => "",
});

const F1 = "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za";
const F4 = "f410fkkld55ioe7qg24wvt7fu6pbknb56ht7ptloy";

const transfer = (contract: string): ERC20Transfer => ({
  id: "t",
  height: 1,
  type: "transfer",
  status: "Ok",
  from: "0x01",
  to: "0x02",
  amount: "1",
  contract_address: contract,
  timestamp: 1,
  tx_hash: "0xh",
});

const mockedFetchBalances = fetchBalances as jest.MockedFunction<typeof fetchBalances>;
const mockedFetchTransfers = fetchERC20TransactionsWithPages as jest.MockedFunction<
  typeof fetchERC20TransactionsWithPages
>;
const mockedFetchERC20Balance = fetchERC20TokenBalance as jest.MockedFunction<
  typeof fetchERC20TokenBalance
>;

describe("getBalance", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockedFetchTransfers.mockResolvedValue([]);
  });

  it("returns native balance entry from API response", async () => {
    mockedFetchBalances.mockResolvedValueOnce({
      total_balance: "5000000000000000000",
      spendable_balance: "4000000000000000000",
      locked_balance: "1000000000000000000",
    });

    const result = await getBalance("f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za");

    expect(result).toHaveLength(1);
    expect(result[0].asset).toEqual({ type: "native" });
    expect(result[0].value).toBe(5_000_000_000_000_000_000n);
    expect(result[0].locked).toBe(1_000_000_000_000_000_000n);
  });

  it("uses 0n as locked_balance fallback when field is absent", async () => {
    mockedFetchBalances.mockResolvedValueOnce({
      total_balance: "1000",
      spendable_balance: "1000",
      locked_balance: undefined as unknown as string,
    });

    const result = await getBalance("f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za");
    expect(result[0].locked).toBe(0n);
  });

  it("locks what is not spendable when locked_balance is absent, as the legacy sync shows it", async () => {
    mockedFetchBalances.mockResolvedValueOnce({
      total_balance: "5000",
      spendable_balance: "4000",
    });

    const result = await getBalance("f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za");
    expect(result[0].value).toBe(5000n);
    expect(result[0].locked).toBe(1000n);
  });

  it("does not call fetchERC20TokenBalance when the history is empty", async () => {
    mockedFetchBalances.mockResolvedValueOnce({
      total_balance: "0",
      spendable_balance: "0",
      locked_balance: "0",
    });

    await getBalance("f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za");
    expect(mockedFetchERC20Balance).not.toHaveBeenCalled();
  });

  it("returns one entry per distinct known contract, lowercase, owned by the address", async () => {
    mockedFetchBalances.mockResolvedValueOnce({
      total_balance: "100",
      spendable_balance: "100",
      locked_balance: "0",
    });
    mockedFetchTransfers.mockResolvedValueOnce([
      transfer(KNOWN_A.toUpperCase().replace("0X", "0x")),
      transfer(KNOWN_A),
      transfer(KNOWN_B),
    ]);
    mockedFetchERC20Balance.mockResolvedValueOnce("0");
    mockedFetchERC20Balance.mockResolvedValueOnce("42");

    const result = await getBalance(F4);

    expect(mockedFetchTransfers).toHaveBeenCalledWith("0x" + F4.slice(5), 0);
    expect(result[0].asset).toEqual({ type: "native" });
    expect(result.slice(1)).toEqual([
      { value: 0n, asset: { type: "erc20", assetReference: KNOWN_A, assetOwner: F4 } },
      { value: 42n, asset: { type: "erc20", assetReference: KNOWN_B, assetOwner: F4 } },
    ]);
    expect(mockedFetchERC20Balance).toHaveBeenCalledTimes(2);
  });

  it("skips a contract the token registry does not know", async () => {
    mockedFetchBalances.mockResolvedValueOnce({
      total_balance: "100",
      spendable_balance: "100",
      locked_balance: "0",
    });
    mockedFetchTransfers.mockResolvedValueOnce([transfer(UNKNOWN)]);

    const result = await getBalance(F4);

    expect(result).toHaveLength(1);
    expect(mockedFetchERC20Balance).not.toHaveBeenCalled();
  });

  it("serves the tokens of an f1 account, querying with the FIL address", async () => {
    mockedFetchBalances.mockResolvedValueOnce({
      total_balance: "100",
      spendable_balance: "100",
      locked_balance: "0",
    });
    mockedFetchTransfers.mockResolvedValueOnce([transfer(KNOWN_A)]);
    mockedFetchERC20Balance.mockResolvedValueOnce("7");

    const result = await getBalance(F1);

    expect(mockedFetchTransfers).toHaveBeenCalledWith(F1, 0);
    expect(mockedFetchERC20Balance).toHaveBeenCalledWith(F1, KNOWN_A);
    expect(result).toHaveLength(2);
    expect(result[1]).toEqual({
      value: 7n,
      asset: { type: "erc20", assetReference: KNOWN_A, assetOwner: F1 },
    });
  });

  it("rejects when a token balance read fails, rather than reporting a zero balance", async () => {
    mockedFetchBalances.mockResolvedValueOnce({
      total_balance: "100",
      spendable_balance: "100",
      locked_balance: "0",
    });
    mockedFetchTransfers.mockResolvedValueOnce([transfer(KNOWN_A)]);
    const failure = new Error("503 Service Unavailable");
    mockedFetchERC20Balance.mockRejectedValueOnce(failure);

    await expect(getBalance(F4)).rejects.toBe(failure);
  });
});
