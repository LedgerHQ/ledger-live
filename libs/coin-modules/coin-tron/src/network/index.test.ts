import { InvalidTransactionError } from "@ledgerhq/coin-module-framework/errors";
import type { Logger } from "@ledgerhq/coin-module-framework/config";
import network from "@ledgerhq/live-network";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../config";
import { TronTransactionExpired } from "../types/errors";
import { decode58Check, encode58Check } from "./format";
import {
  broadcastHexTron,
  broadcastTron,
  claimRewardTronTransaction,
  craftStandardTransaction,
  craftTrc20Transaction,
  defaultFetchParams,
  fetchTronAccount,
  fetchTronAccountOrEmpty,
  fetchTronAccountOrFail,
  fetchTronAccountTxs,
  fetchTronAccountTxsEndpointPage,
  fetchTronAccountTxsPage,
  fetchTronContract,
  findBlock,
  freezeTronTransaction,
  getAccountName,
  getBlock,
  getBlockWithTransactions,
  getChainParameters,
  getContractUserEnergyRatioConsumption,
  getCurrentBandwidthPrice,
  getDatedTrc20Balance,
  getDatedTrxBalance,
  getDelegatedResource,
  getEnergyStakeTotals,
  getLastBlock,
  getNextVotingDate,
  getTransactionById,
  getTransactionInfoByBlockNum,
  getTransactionInfoById,
  getTronAccountNetwork,
  getTronSuperRepresentativeData,
  getTronSuperRepresentatives,
  getUnwithdrawnReward,
  hydrateSuperRepresentatives,
  legacyUnfreezeTronTransaction,
  post,
  triggerConstantContract,
  unDelegateResourceTransaction,
  unfreezeTronTransaction,
  voteTronSuperRepresentatives,
  withdrawExpireUnfreezeTronTransaction,
} from ".";

jest.mock("@ledgerhq/live-network/network");

jest.mock("@ledgerhq/coin-module-framework/promises", () => {
  const actual = jest.requireActual("@ledgerhq/coin-module-framework/promises");
  return {
    ...actual,
    retry: function retryWithoutBackoffDelay(f: () => Promise<unknown>, options: object) {
      return actual.retry(f, { ...options, interval: 0 });
    },
  };
});

jest.mock("tronweb", () => {
  const extendExpiration = jest.fn((tx, extension: number) => ({
    ...tx,
    raw_data: { ...tx.raw_data, expiration: tx.raw_data.expiration + extension * 1000 },
  }));
  return {
    TronWeb: jest.fn().mockImplementation(() => ({
      transactionBuilder: { extendExpiration },
    })),
    providers: { HttpProvider: jest.fn() },
    __extendExpiration: extendExpiration,
  };
});

const mockedNetwork = network as jest.MockedFunction<typeof network>;

const TRON_BASE_URL = "https://tron-test.example.com";

const mockConfig = {
  status: { type: "active" },
  explorer: { url: TRON_BASE_URL },
} as TronCoinConfig;

const mockLogger: Logger = jest.fn();

const senderBase58 = "TQ7pF3NTDL2Tjz5rdJ6ECjQWjaWHpLZJMH";
const recipientBase58 = "TAVrrARNdnjHgCGMQYeQV7hv4PSu7mVsMj";
const senderHex = "4105cc125604448afeb6867eb688efb7e80411d57a";
const recipientHex = "419b3281a60ab7a44f351ef2896c653f134972ad22";

function mockResponse<T>(data: T) {
  return { data, status: 200 } as never;
}

beforeEach(() => {
  mockedNetwork.mockReset();
});

describe("post / fetch error handling", () => {
  it("throws the JSON-serialized Error when the POST response contains an object 'Error'", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ Error: { message: "boom" } }));
    await expect(post(mockLogger, mockConfig, "/wallet/anything", {})).rejects.toThrow(
      new Error('{"message":"boom"}'),
    );
  });

  it("throws the raw Error when the POST response contains a string 'Error'", async () => {
    const tronError =
      "class org.tron.core.exception.ContractValidateException : Cannot transfer TRX to yourself.";
    mockedNetwork.mockResolvedValueOnce(mockResponse({ Error: tronError }));
    await expect(post(mockLogger, mockConfig, "/wallet/anything", {})).rejects.toThrow(
      new Error(tronError),
    );
  });

  it("throws the raw Error when the GET response contains a string 'Error'", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ Error: "get-boom: invalid address" }));
    await expect(fetchTronAccount(mockLogger, mockConfig, senderBase58)).rejects.toThrow(
      new Error("get-boom: invalid address"),
    );
  });

  it("returns [] on GET errors from fetch", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ Error: { message: "get-boom" } }));
    await expect(fetchTronAccount(mockLogger, mockConfig, senderBase58)).rejects.toThrow(
      /get-boom/,
    );
  });
});

describe("post timeout and retry", () => {
  const timeoutError = Object.assign(new Error("timeout of 60000ms exceeded"), {
    code: "ECONNABORTED",
  });
  const httpError = (status: number) => Object.assign(new Error(`API HTTP ${status}`), { status });

  it("passes live-network's GET timeout to every POST", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));
    await post(mockLogger, mockConfig, "/wallet/getblock", {});
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({ method: "POST", timeout: 60_000 }),
    );
  });

  it("fails a getblock POST that never answers after the timeout and retries", async () => {
    mockedNetwork.mockRejectedValue(timeoutError);
    await expect(getBlock(mockLogger, mockConfig, 1)).rejects.toThrow(timeoutError.message);
    expect(mockedNetwork).toHaveBeenCalledTimes(3);
  });

  it.each([408, 429, 500, 503])(
    "retries a non-broadcast POST failing with %s, then returns the answer",
    async status => {
      mockedNetwork
        .mockRejectedValueOnce(httpError(status))
        .mockResolvedValueOnce(mockResponse({ ok: true }));
      await expect(post(mockLogger, mockConfig, "/wallet/getcontract", {})).resolves.toEqual({
        ok: true,
      });
      expect(mockedNetwork).toHaveBeenCalledTimes(2);
    },
  );

  it("reports a transient failure that persists through every retry", async () => {
    mockedNetwork.mockRejectedValue(httpError(502));
    await expect(post(mockLogger, mockConfig, "/wallet/getcontract", {})).rejects.toThrow(
      "API HTTP 502",
    );
    expect(mockedNetwork).toHaveBeenCalledTimes(3);
  });

  it("does not retry a non-retryable client error", async () => {
    mockedNetwork.mockRejectedValue(httpError(400));
    await expect(post(mockLogger, mockConfig, "/wallet/getcontract", {})).rejects.toThrow(
      "API HTTP 400",
    );
    expect(mockedNetwork).toHaveBeenCalledTimes(1);
  });

  it("does not retry a 200 answer carrying a TronGrid Error", async () => {
    mockedNetwork.mockResolvedValue(mockResponse({ Error: "boom" }));
    await expect(post(mockLogger, mockConfig, "/wallet/getcontract", {})).rejects.toThrow("boom");
    expect(mockedNetwork).toHaveBeenCalledTimes(1);
  });

  it.each(["/wallet/broadcasttransaction", "/wallet/broadcasthex"])(
    "sends %s once, with the timeout, even when it times out",
    async endPoint => {
      mockedNetwork.mockRejectedValue(timeoutError);
      await expect(post(mockLogger, mockConfig, endPoint, {})).rejects.toThrow(
        timeoutError.message,
      );
      expect(mockedNetwork).toHaveBeenCalledTimes(1);
      expect(mockedNetwork).toHaveBeenCalledWith(expect.objectContaining({ timeout: 60_000 }));
    },
  );

  it("sends broadcastTron and broadcastHexTron once on a 5xx", async () => {
    mockedNetwork.mockRejectedValue(httpError(503));
    await expect(
      broadcastTron(mockLogger, mockConfig, { raw_data: {}, signature: [] } as never),
    ).rejects.toThrow("API HTTP 503");
    await expect(broadcastHexTron(mockLogger, mockConfig, "0a")).rejects.toThrow("API HTTP 503");
    expect(mockedNetwork).toHaveBeenCalledTimes(2);
    expect(mockedNetwork).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ url: `${TRON_BASE_URL}/wallet/broadcasttransaction` }),
    );
    expect(mockedNetwork).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ url: `${TRON_BASE_URL}/wallet/broadcasthex` }),
    );
  });
});

describe("findBlock", () => {
  it("returns null when TronGrid answers {} for a block not produced yet", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));
    await expect(findBlock(mockLogger, mockConfig, 999_999_999)).resolves.toBeNull();
  });

  it("propagates a transport failure", async () => {
    mockedNetwork.mockRejectedValue(new Error("network down"));
    await expect(findBlock(mockLogger, mockConfig, 1)).rejects.toThrow("network down");
  });

  it("getBlock rejects with a clear error on a block not produced yet", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));
    await expect(getBlock(mockLogger, mockConfig, 999_999_999)).rejects.toThrow(
      "Block 999999999 not found",
    );
  });
});

describe("freeze / unfreeze / withdraw / unDelegate / legacyUnfreeze", () => {
  it("freezeTronTransaction posts to freezebalancev2", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ raw_data: {} }));
    await freezeTronTransaction(
      mockLogger,
      mockConfig,
      senderBase58,
      new BigNumber(1000),
      "BANDWIDTH",
    );
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "POST",
        url: expect.stringContaining("/wallet/freezebalancev2"),
        data: expect.objectContaining({ frozen_balance: 1000, resource: "BANDWIDTH" }),
      }),
    );
  });

  it("unfreezeTronTransaction posts to unfreezebalancev2", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ raw_data: {} }));
    await unfreezeTronTransaction(
      mockLogger,
      mockConfig,
      senderBase58,
      new BigNumber(500),
      "ENERGY",
    );
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining("/wallet/unfreezebalancev2"),
        data: expect.objectContaining({ unfreeze_balance: 500, resource: "ENERGY" }),
      }),
    );
  });

  it("withdrawExpireUnfreezeTronTransaction posts to withdrawexpireunfreeze", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ raw_data: {} }));
    await withdrawExpireUnfreezeTronTransaction(mockLogger, mockConfig, senderBase58);
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining("/wallet/withdrawexpireunfreeze") }),
    );
  });

  it("unDelegateResourceTransaction posts to undelegateresource", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ raw_data: {} }));
    await unDelegateResourceTransaction(mockLogger, mockConfig, {
      ownerAddress: senderBase58,
      receiverAddress: recipientBase58,
      amount: new BigNumber(1000),
      resource: "BANDWIDTH",
    });
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining("/wallet/undelegateresource") }),
    );
  });

  it("legacyUnfreezeTronTransaction with recipient", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ raw_data: {} }));
    await legacyUnfreezeTronTransaction(mockLogger, mockConfig, {
      ownerAddress: senderBase58,
      resource: "ENERGY",
      receiverAddress: recipientBase58,
    });
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ receiver_address: expect.any(String) }),
      }),
    );
  });

  it("legacyUnfreezeTronTransaction without recipient", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ raw_data: {} }));
    await legacyUnfreezeTronTransaction(mockLogger, mockConfig, {
      ownerAddress: senderBase58,
      resource: "ENERGY",
      receiverAddress: undefined,
    });
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ receiver_address: undefined }),
      }),
    );
  });
});

describe("getDelegatedResource", () => {
  it("returns BANDWIDTH amount when resource=BANDWIDTH", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        delegatedResource: [
          { frozen_balance_for_bandwidth: 100, frozen_balance_for_energy: 0 },
          { frozen_balance_for_bandwidth: 50, frozen_balance_for_energy: 200 },
        ],
      }),
    );
    const result = await getDelegatedResource(
      mockLogger,
      mockConfig,
      senderBase58,
      recipientBase58,
      "BANDWIDTH",
    );
    expect(result.toNumber()).toBe(150);
  });

  it("returns ENERGY amount when resource=ENERGY", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        delegatedResource: [
          { frozen_balance_for_bandwidth: 100, frozen_balance_for_energy: 50 },
          { frozen_balance_for_bandwidth: 0, frozen_balance_for_energy: 75 },
        ],
      }),
    );
    const result = await getDelegatedResource(
      mockLogger,
      mockConfig,
      senderBase58,
      recipientBase58,
      "ENERGY",
    );
    expect(result.toNumber()).toBe(125);
  });

  it("returns 0 when no delegatedResource is present", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));
    const result = await getDelegatedResource(
      mockLogger,
      mockConfig,
      senderBase58,
      recipientBase58,
      "BANDWIDTH",
    );
    expect(result.toNumber()).toBe(0);
  });
});

describe("craftTrc20Transaction", () => {
  it("uses custom fees when provided", async () => {
    const expirationInFuture = Date.now() + 10 * 60 * 1000;
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ transaction: { raw_data: { expiration: expirationInFuture } } }),
    );
    await craftTrc20Transaction(
      mockLogger,
      mockConfig,
      "TF5Bn4cJCT6GVeUgyCN4rBhDg42KBrpAjg",
      recipientHex,
      senderHex,
      new BigNumber(100),
      99_999,
    );
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ fee_limit: 99_999 }),
      }),
    );
  });

  it("uses zero fee_limit when custom fees are 0", async () => {
    const expirationInFuture = Date.now() + 10 * 60 * 1000;
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ transaction: { raw_data: { expiration: expirationInFuture } } }),
    );
    await craftTrc20Transaction(
      mockLogger,
      mockConfig,
      "TF5Bn4cJCT6GVeUgyCN4rBhDg42KBrpAjg",
      recipientHex,
      senderHex,
      new BigNumber(100),
      0,
    );
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ fee_limit: 0 }),
      }),
    );
  });

  it("uses DEFAULT_TRC20_FEES_LIMIT when no custom fees are provided", async () => {
    const expirationInFuture = Date.now() + 10 * 60 * 1000;
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ transaction: { raw_data: { expiration: expirationInFuture } } }),
    );
    await craftTrc20Transaction(
      mockLogger,
      mockConfig,
      "TF5Bn4cJCT6GVeUgyCN4rBhDg42KBrpAjg",
      recipientHex,
      senderHex,
      new BigNumber(100),
    );
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ fee_limit: 50_000_000 }),
      }),
    );
  });
});

describe("craftStandardTransaction", () => {
  it("uses /wallet/transferasset when isTransferAsset is true (and includes hex memo)", async () => {
    const expirationInFuture = Date.now() + 10 * 60 * 1000;
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ raw_data: { expiration: expirationInFuture } }),
    );
    await craftStandardTransaction(mockLogger, mockConfig, {
      tokenAddress: "1002000",
      recipientAddress: recipientHex,
      senderAddress: senderHex,
      amount: new BigNumber(100),
      isTransferAsset: true,
      memo: "memo",
    });
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining("/wallet/transferasset"),
        data: expect.objectContaining({
          asset_name: Buffer.from("1002000").toString("hex"),
          extra_data: Buffer.from("memo").toString("hex"),
        }),
      }),
    );
  });

  it("uses /wallet/createtransaction when isTransferAsset is false", async () => {
    const expirationInFuture = Date.now() + 10 * 60 * 1000;
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ raw_data: { expiration: expirationInFuture } }),
    );
    await craftStandardTransaction(mockLogger, mockConfig, {
      tokenAddress: undefined,
      recipientAddress: recipientHex,
      senderAddress: senderHex,
      amount: new BigNumber(50),
      isTransferAsset: false,
    });
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining("/wallet/createtransaction") }),
    );
  });
});

describe("extendExpiration (via craftStandardTransaction)", () => {
  it("throws InvalidTransactionError if the node returns an expired transaction", async () => {
    const pastExpiration = Date.now() - 60 * 60 * 1000;
    mockedNetwork.mockResolvedValueOnce(mockResponse({ raw_data: { expiration: pastExpiration } }));
    await expect(
      craftStandardTransaction(mockLogger, mockConfig, {
        tokenAddress: undefined,
        recipientAddress: recipientHex,
        senderAddress: senderHex,
        amount: new BigNumber(1),
        isTransferAsset: false,
      }),
    ).rejects.toThrow(InvalidTransactionError);
  });
});

describe("broadcastTron", () => {
  it("returns the txid on success", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ result: true, txid: "abc" }));
    await expect(
      broadcastTron(mockLogger, mockConfig, { signature: ["sig"] } as never),
    ).resolves.toBe("abc");
  });

  it("throws TronTransactionExpired when code is TRANSACTION_EXPIRATION_ERROR", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        result: false,
        txid: "abc",
        code: "TRANSACTION_EXPIRATION_ERROR",
        message: "expired",
      }),
    );
    await expect(
      broadcastTron(mockLogger, mockConfig, { signature: ["sig"] } as never),
    ).rejects.toBeInstanceOf(TronTransactionExpired);
  });

  it("throws a generic error when result is not true and code is something else", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ result: false, txid: "abc", code: "OTHER", message: "msg" }),
    );
    await expect(
      broadcastTron(mockLogger, mockConfig, { signature: ["sig"] } as never),
    ).rejects.toThrow("OTHER: msg");
  });
});

describe("broadcastHexTron", () => {
  it("returns the txid on success", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ result: true, txid: "hex-tx" }));
    await expect(broadcastHexTron(mockLogger, mockConfig, "raw")).resolves.toBe("hex-tx");
  });

  it("reports the code and the reason the node gives when it rejects the transaction", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ result: false, txid: "hex-tx", code: "BAD", message: "balance too low" }),
    );
    await expect(broadcastHexTron(mockLogger, mockConfig, "raw")).rejects.toThrow(
      "Broadcast failed due to BAD: balance too low",
    );
  });
});

describe("fetchTronAccount", () => {
  it("returns parsed data on success", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ data: [{ address: senderHex }] }));
    const result = await fetchTronAccount(mockLogger, mockConfig, senderBase58);
    expect(result).toEqual([{ address: senderHex }]);
  });

  it("propagates network errors instead of reporting an inactive account", async () => {
    mockedNetwork.mockRejectedValueOnce(new Error("network"));
    await expect(fetchTronAccount(mockLogger, mockConfig, senderBase58)).rejects.toThrow("network");
  });

  it("fetchTronAccountOrEmpty matches fetchTronAccount behavior", async () => {
    mockedNetwork.mockRejectedValueOnce(new Error("network"));
    await expect(fetchTronAccountOrEmpty(mockLogger, mockConfig, senderBase58)).rejects.toThrow(
      "network",
    );
  });
});

describe("fetchTronAccountOrFail", () => {
  it("returns parsed data on success", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ data: [{ address: senderHex }] }));
    const result = await fetchTronAccountOrFail(mockLogger, mockConfig, senderBase58);
    expect(result).toEqual([{ address: senderHex }]);
  });

  it("propagates GET errors from fetch", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ Error: { message: "get-boom" } }));
    await expect(fetchTronAccountOrFail(mockLogger, mockConfig, senderBase58)).rejects.toThrow(
      "get-boom",
    );
  });

  it("propagates network errors", async () => {
    mockedNetwork.mockRejectedValueOnce(new Error("network"));
    await expect(fetchTronAccountOrFail(mockLogger, mockConfig, senderBase58)).rejects.toThrow(
      "network",
    );
  });
});

describe("getLastBlock / getBlock / getBlockWithTransactions / getTransactionInfoByBlockNum", () => {
  it("getLastBlock returns a block including its time", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        blockID: "hash",
        block_header: { raw_data: { number: 10, timestamp: 1739540559000 } },
      }),
    );
    const block = await getLastBlock(mockLogger, mockConfig);
    expect(block).toEqual({ height: 10, hash: "hash", time: new Date(1739540559000) });
  });

  it("getLastBlock returns a block without time when timestamp is missing", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ blockID: "h2", block_header: { raw_data: { number: 11 } } }),
    );
    const block = await getLastBlock(mockLogger, mockConfig);
    expect(block.time).toBeUndefined();
  });

  it("getBlock sends POST with detail:false", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        blockID: "h",
        block_header: { raw_data: { number: 42, timestamp: 1000 } },
      }),
    );
    const block = await getBlock(mockLogger, mockConfig, 42);
    expect(block).toEqual({ height: 42, hash: "h", time: new Date(1000) });
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "POST",
        url: expect.stringContaining("/wallet/getblock"),
        data: { id_or_num: "42", detail: false },
      }),
    );
  });

  it("getBlockWithTransactions sends POST with detail:true", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        blockID: "h",
        block_header: { raw_data: { number: 42, timestamp: 1000 } },
        transactions: [],
      }),
    );
    await getBlockWithTransactions(mockLogger, mockConfig, 42);
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({ data: { id_or_num: "42", detail: true } }),
    );
  });

  it("getTransactionInfoByBlockNum forwards num in body", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse([{ id: "tx1" }]));
    const result = await getTransactionInfoByBlockNum(mockLogger, mockConfig, 5);
    expect(result).toEqual([{ id: "tx1" }]);
    expect(mockedNetwork).toHaveBeenCalledWith(expect.objectContaining({ data: { num: 5 } }));
  });

  it("getTransactionInfoById returns the receipt of a known transaction", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ id: "tx1", contract_address: "41ab" }));

    await expect(getTransactionInfoById(mockLogger, mockConfig, "tx1")).resolves.toEqual({
      id: "tx1",
      contract_address: "41ab",
    });
    expect(mockedNetwork).toHaveBeenCalledWith(expect.objectContaining({ data: { value: "tx1" } }));
  });

  it("getTransactionInfoById returns undefined for the empty body of an unknown transaction", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));

    await expect(
      getTransactionInfoById(mockLogger, mockConfig, "unknown"),
    ).resolves.toBeUndefined();
  });

  it("getTransactionById returns a known transaction", async () => {
    const tx = { txID: "tx1", raw_data: { contract: [] }, ret: [{ contractRet: "SUCCESS" }] };
    mockedNetwork.mockResolvedValueOnce(mockResponse(tx));

    await expect(getTransactionById(mockLogger, mockConfig, "tx1")).resolves.toEqual(tx);
    expect(mockedNetwork).toHaveBeenCalledWith(expect.objectContaining({ data: { value: "tx1" } }));
  });

  it("getTransactionById returns undefined for the empty body of an unknown transaction", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));

    await expect(getTransactionById(mockLogger, mockConfig, "unknown")).resolves.toBeUndefined();
  });

  it.each([
    ["head", "/wallet/"],
    ["finalized", "/walletsolidity/"],
  ] as const)("reads %s state from %s", async (state, path) => {
    mockedNetwork.mockResolvedValue(
      mockResponse({ id: "tx1", txID: "tx1", block_header: { raw_data: { number: 1 } } }),
    );

    await getTransactionById(mockLogger, mockConfig, "tx1", state);
    await getTransactionInfoById(mockLogger, mockConfig, "tx1", state);
    await getLastBlock(mockLogger, mockConfig, state);

    expect(mockedNetwork.mock.calls.map(([{ url }]) => url)).toEqual([
      expect.stringContaining(`${path}gettransactionbyid`),
      expect.stringContaining(`${path}gettransactioninfobyid`),
      expect.stringContaining(`${path}getnowblock`),
    ]);
  });
});

describe("fetchTronAccountTxs / fetchTronAccountTxsPage", () => {
  beforeEach(() => {
    // The internal-transactions endpoint is requested last: unless a test queues its page, empty.
    mockedNetwork.mockResolvedValue(mockResponse({ data: [], meta: {} }));
  });

  const validNativeTx = {
    ret: [{ contractRet: "SUCCESS", fee: 0 }],
    signature: ["sig"],
    txID: "tx-native",
    net_usage: 0,
    raw_data_hex: "",
    net_fee: 0,
    energy_usage: 0,
    block_timestamp: 1717419792000,
    blockNumber: 100,
    energy_fee: 0,
    energy_usage_total: 0,
    raw_data: {
      contract: [
        {
          parameter: {
            value: {
              owner_address: senderHex,
              to_address: recipientHex,
              amount: 1000,
            },
            type_url: "type.googleapis.com/protocol.TransferContract",
          },
          type: "TransferContract",
        },
      ],
      ref_block_bytes: "00",
      ref_block_hash: "00",
      expiration: 0,
      timestamp: 0,
    },
    internal_transactions: [],
  };

  const successfulSmartContract = {
    ...validNativeTx,
    txID: "tx-smart-success",
    ret: [{ contractRet: "SUCCESS", fee: 0 }],
    raw_data: {
      ...validNativeTx.raw_data,
      contract: [
        {
          parameter: {
            value: { owner_address: senderHex, contract_address: recipientHex, data: "" },
            type_url: "type.googleapis.com/protocol.TriggerSmartContract",
          },
          type: "TriggerSmartContract",
        },
      ],
    },
  };

  const malformedTx = { ...validNativeTx, txID: "malformed", tx_id: "malformed" };

  const validTrc20Tx = {
    transaction_id: "tx-trc20",
    token_info: {
      symbol: "USDT",
      address: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t",
      decimals: 6,
      name: "Tether USD",
    },
    block_timestamp: 1717419792000,
    from: senderBase58,
    to: recipientBase58,
    detail: {
      ret: [{ contractRet: "SUCCESS", fee: 0 }],
      blockNumber: 200,
      raw_data: {
        contract: [
          {
            parameter: {
              value: { owner_address: senderHex, contract_address: recipientHex },
              type_url: "type.googleapis.com/protocol.TriggerSmartContract",
            },
            type: "TriggerSmartContract",
          },
        ],
      },
    },
    type: "Transfer",
    value: "1000",
  };

  it("fetchTronAccountTxsPage keeps a failed TriggerSmartContract native tx when not in TRC20 set", async () => {
    const failedSmart = {
      ...successfulSmartContract,
      txID: "tx-smart-failed",
      ret: [{ contractRet: "REVERT", fee: 0 }],
    };
    mockedNetwork
      .mockResolvedValueOnce(mockResponse({ data: [failedSmart], meta: {} }))
      .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }));

    const result = await fetchTronAccountTxsPage(mockLogger, mockConfig, senderBase58, {
      limit: 100,
      minTimestamp: 0,
      order: "desc",
    });

    expect(result.native.txs.map(t => t.txID)).toEqual(["tx-smart-failed"]);
  });

  it("fetchTronAccountTxsPage falls back to [] when data field is missing on native page", async () => {
    mockedNetwork
      .mockResolvedValueOnce(mockResponse({ meta: {} }))
      .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }));
    const result = await fetchTronAccountTxsPage(mockLogger, mockConfig, senderBase58, {
      limit: 100,
      minTimestamp: 0,
      order: "desc",
    });
    expect(result.native.txs).toEqual([]);
  });

  it("fetchTronAccountTxsPage drops malformed native records and values successful calls at their call value", async () => {
    mockedNetwork
      .mockResolvedValueOnce(
        mockResponse({ data: [validNativeTx, malformedTx, successfulSmartContract], meta: {} }),
      )
      .mockResolvedValueOnce(
        mockResponse({
          data: [{ ...validTrc20Tx, transaction_id: "tx-smart-success" }],
          meta: { links: { next: "https://api.trongrid.io/next" } },
        }),
      );

    const result = await fetchTronAccountTxsPage(mockLogger, mockConfig, senderBase58, {
      limit: 100,
      minTimestamp: 0,
      order: "desc",
    });

    expect(result.native.txs.map(t => t.txID)).toEqual(["tx-native", "tx-smart-success"]);
    expect(result.native.txs[1]).toMatchObject({
      isCallValue: true,
      to: encode58Check(recipientHex),
      value: new BigNumber(0),
      tokenType: undefined,
    });
    expect(result.native.rawTimestamps).toHaveLength(3);
    expect(result.native.next).toBeUndefined();
    expect(result.trc20.txs.map(t => t.txID)).toEqual(["tx-smart-success"]);
    expect(result.trc20.next).toBe(`${TRON_BASE_URL}/next`);
  });

  // Regression — tx 4d8f740330ec0c2158cd29db807c98b2c8ba11f7217e645d5c4421106138a399, a TRC20
  // deployed and minted to its victim in one transaction. TronGrid has no `token_info` for a
  // contract created in that very transaction, and a `CreateSmartContract` has no
  // `contract_address` parameter either, so the token address exists only in the receipt's log.
  describe("TRC20 minted by a contract creation", () => {
    const txID = "4d8f740330ec0c2158cd29db807c98b2c8ba11f7217e645d5c4421106138a399";
    const deployerBase58 = "TKR49PGYukacpKXwLYSWdup63napXQeXCE";
    const deployerHex = "41679c8dd7488038252f935ca3465fbc94d29a940f";
    const zeroAddressBase58 = "T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb";
    const trc20Base58 = "TCsam7uH3NbYLpKMCAayquN4Qwm3q717qu";
    const trc20Hex = "411fd80baee7c53e92e69447ff8c48d6b3a008572f";

    const constructorMintTrc20Tx = {
      transaction_id: txID,
      token_info: {},
      block_timestamp: 1786503237000,
      from: zeroAddressBase58,
      to: deployerBase58,
      detail: {
        ret: [{ contractRet: "SUCCESS", fee: 57131600 }],
        txID,
        blockNumber: 85277401,
        raw_data: {
          contract: [
            {
              parameter: {
                value: {
                  owner_address: deployerHex,
                  new_contract: { name: "Token", origin_address: deployerHex },
                },
                type_url: "type.googleapis.com/protocol.CreateSmartContract",
              },
              type: "CreateSmartContract",
            },
          ],
        },
      },
      type: "Transfer",
      value: "100000000000000000000000000000000",
    };

    const transactionInfo = {
      id: txID,
      fee: 57131600,
      blockNumber: 85277401,
      contract_address: trc20Hex,
      receipt: { result: "SUCCESS" },
      log: [
        {
          address: "1fd80baee7c53e92e69447ff8c48d6b3a008572f",
          topics: [
            "ddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
            "0000000000000000000000000000000000000000000000000000000000000000",
            "000000000000000000000000679c8dd7488038252f935ca3465fbc94d29a940f",
          ],
          data: "00000000000000000000000000000000000004ee2d6d415b85acef8100000000",
        },
      ],
    };

    function mockConstructorMintPage(info: object = transactionInfo) {
      mockedNetwork
        .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }))
        .mockResolvedValueOnce(mockResponse({ data: [constructorMintTrc20Tx], meta: {} }))
        .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }))
        .mockResolvedValueOnce(mockResponse(info));
    }

    it("recovers the token address from the transaction's Transfer log", async () => {
      mockConstructorMintPage();

      const result = await fetchTronAccountTxsPage(mockLogger, mockConfig, deployerBase58, {
        limit: 100,
        minTimestamp: 0,
        order: "asc",
      });

      expect(result.trc20.txs).toHaveLength(1);
      expect(result.trc20.txs[0]).toMatchObject({
        txID,
        tokenType: "trc20",
        tokenAddress: trc20Base58,
        tokenId: trc20Base58,
      });
      expect(mockedNetwork).toHaveBeenCalledWith(
        expect.objectContaining({
          method: "POST",
          url: `${TRON_BASE_URL}/wallet/gettransactioninfobyid`,
          data: { value: txID },
        }),
      );
    });

    // The receipt's `contract_address` is the contract the transaction created or called, which is
    // not necessarily the token that moved — labelling with it would name the wrong token for a
    // deployment that transfers some other one. `logic/getBlock` reads the same transactions under
    // the same rule, so both endpoints report a token transfer only on unambiguous log evidence.
    // A transaction can approve one token and transfer another between the same two parties; the
    // approval's owner/spender say nothing about which token moved.
    it("ignores an Approval of another token when resolving the transfer", async () => {
      const approvalOfAnotherToken = {
        address: "a614f803b6fd780986a42c78ec9c7f77e6ded13c",
        topics: [
          "8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925",
          ...transactionInfo.log[0].topics.slice(1),
        ],
        data: transactionInfo.log[0].data,
      };
      mockConstructorMintPage({
        ...transactionInfo,
        log: [approvalOfAnotherToken, transactionInfo.log[0]],
      });

      const result = await fetchTronAccountTxsPage(mockLogger, mockConfig, deployerBase58, {
        limit: 100,
        minTimestamp: 0,
        order: "asc",
      });

      expect(result.trc20.txs[0].tokenAddress).toBe(trc20Base58);
    });

    it("leaves the token address unset when only an Approval names a token", async () => {
      const approvalOnly = {
        ...transactionInfo.log[0],
        topics: [
          "8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925",
          ...transactionInfo.log[0].topics.slice(1),
        ],
      };
      mockConstructorMintPage({ ...transactionInfo, log: [approvalOnly] });

      const result = await fetchTronAccountTxsPage(mockLogger, mockConfig, deployerBase58, {
        limit: 100,
        minTimestamp: 0,
        order: "asc",
      });

      expect(result.trc20.txs[0].tokenAddress).toBeUndefined();
    });

    it("leaves the token address unset when the logs do not name one token", async () => {
      const otherTokenLog = {
        ...transactionInfo.log[0],
        address: "a614f803b6fd780986a42c78ec9c7f77e6ded13c",
      };
      mockConstructorMintPage({ ...transactionInfo, log: [transactionInfo.log[0], otherTokenLog] });

      const result = await fetchTronAccountTxsPage(mockLogger, mockConfig, deployerBase58, {
        limit: 100,
        minTimestamp: 0,
        order: "asc",
      });

      expect(result.trc20.txs[0].tokenAddress).toBeUndefined();
    });

    it("does not fall back to the created contract address when the receipt has no logs", async () => {
      mockConstructorMintPage({ ...transactionInfo, log: [] });

      const result = await fetchTronAccountTxsPage(mockLogger, mockConfig, deployerBase58, {
        limit: 100,
        minTimestamp: 0,
        order: "asc",
      });

      expect(result.trc20.txs[0].tokenAddress).toBeUndefined();
    });

    it("leaves the token address unset when the receipt cannot be read", async () => {
      mockedNetwork
        .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }))
        .mockResolvedValueOnce(mockResponse({ data: [constructorMintTrc20Tx], meta: {} }))
        .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }))
        .mockRejectedValueOnce(new Error("trongrid is down"));

      const result = await fetchTronAccountTxsPage(mockLogger, mockConfig, deployerBase58, {
        limit: 100,
        minTimestamp: 0,
        order: "asc",
      });

      expect(result.trc20.txs[0].tokenAddress).toBeUndefined();
    });

    it("does not look up a receipt when the token address is already known", async () => {
      mockedNetwork
        .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }))
        .mockResolvedValueOnce(mockResponse({ data: [validTrc20Tx], meta: {} }));

      await fetchTronAccountTxsPage(mockLogger, mockConfig, senderBase58, {
        limit: 100,
        minTimestamp: 0,
        order: "asc",
      });

      expect(mockedNetwork).toHaveBeenCalledTimes(3);
    });
  });

  it("fetchTronAccountTxsPage forwards maxTimestamp param when provided", async () => {
    mockedNetwork
      .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }))
      .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }));
    await fetchTronAccountTxsPage(mockLogger, mockConfig, senderBase58, {
      limit: 10,
      minTimestamp: 0,
      order: "asc",
      maxTimestamp: 999,
    });
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringMatching(/max_timestamp=999/),
      }),
    );
  });

  it("fetchTronAccountTxsPage reads the account's internal transactions with the same query", async () => {
    await fetchTronAccountTxsPage(mockLogger, mockConfig, senderBase58, {
      limit: 10,
      minTimestamp: 5,
      order: "asc",
      maxTimestamp: 999,
    });

    expect(mockedNetwork).toHaveBeenCalledWith({
      url: `${TRON_BASE_URL}/v1/accounts/${senderBase58}/internal-transactions?limit=10&min_timestamp=5&max_timestamp=999&order_by=block_timestamp,asc`,
    });
  });

  const internalRecord = (
    txID: string,
    block_timestamp: number,
    rejected = false,
    note = "call",
  ) => ({
    internal_tx_id: `${txID}-internal`,
    tx_id: txID,
    from_address: recipientHex,
    to_address: senderHex,
    block_timestamp,
    data: { note, rejected, call_value: { _: 5 } },
  });

  it("fetchTronAccountTxsEndpointPage lists the transactions of the internal-transactions page", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        data: [
          internalRecord("a", 3000),
          internalRecord("b", 2000, true),
          internalRecord("c", 1000),
        ],
        meta: { links: { next: "https://api.trongrid.io/v1/page-3" } },
      }),
    );

    const page = await fetchTronAccountTxsEndpointPage(
      mockLogger,
      mockConfig,
      "internal",
      `${TRON_BASE_URL}/v1/page-2`,
    );

    expect(page).toEqual({
      rawTimestamps: [3000, 2000, 1000],
      txs: [],
      internalTransferTxs: [
        { txID: "a", date: new Date(3000) },
        { txID: "c", date: new Date(1000) },
      ],
      next: `${TRON_BASE_URL}/v1/page-3`,
    });
  });

  it("fetchTronAccountTxsEndpointPage skips internal transactions that send no value to their receiver", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        data: [
          internalRecord("call", 6000),
          internalRecord("create", 5000, false, "create"),
          internalRecord("suicide", 4000, false, "suicide"),
          internalRecord("delegate", 3000, false, "delegateResourceOfENERGY"),
          internalRecord("freeze", 2000, false, "freezeBalanceV2ForBANDWIDTH"),
          internalRecord("reward", 1000, false, "withdrawReward"),
        ],
        meta: {},
      }),
    );

    const page = await fetchTronAccountTxsEndpointPage(
      mockLogger,
      mockConfig,
      "internal",
      `${TRON_BASE_URL}/v1/page-1`,
    );

    expect(page.internalTransferTxs?.map(tx => tx.txID)).toEqual(["call", "create", "suicide"]);
  });

  it("fetchTronAccountTxsEndpointPage moves only TronGrid's own next links to the configured host", async () => {
    const nextOf = async (next: string) => {
      mockedNetwork.mockResolvedValueOnce(mockResponse({ data: [], meta: { links: { next } } }));
      const page = await fetchTronAccountTxsEndpointPage(
        mockLogger,
        mockConfig,
        "internal",
        `${TRON_BASE_URL}/v1/page-1`,
      );
      return page.next;
    };

    expect(await nextOf("https://api.trongrid.io/v1/page-2")).toBe(`${TRON_BASE_URL}/v1/page-2`);
    expect(await nextOf("https://api.shasta.trongrid.io/v1/page-2")).toBe(
      `${TRON_BASE_URL}/v1/page-2`,
    );
    expect(await nextOf("https://apiXtrongrid.io/v1/page-2")).toBe(
      "https://apiXtrongrid.io/v1/page-2",
    );
    expect(await nextOf("https://api.trongrid.io:443/v1/page-2")).toBe(
      `${TRON_BASE_URL}/v1/page-2`,
    );
    expect(await nextOf("https://api.trongrid.io.example.org/v1/page-2")).toBe(
      "https://api.trongrid.io.example.org/v1/page-2",
    );
    expect(await nextOf("https://api..trongrid.io/v1/page-2")).toBe(
      "https://api..trongrid.io/v1/page-2",
    );
  });

  it("fetchTronAccountTxsEndpointPage reads the page a next link points to, per endpoint", async () => {
    mockedNetwork
      .mockResolvedValueOnce(
        mockResponse({
          data: [validTrc20Tx],
          meta: { links: { next: "https://api.trongrid.io/v1/page-3" } },
        }),
      )
      .mockResolvedValueOnce(mockResponse({ data: [validNativeTx], meta: {} }));

    const trc20 = await fetchTronAccountTxsEndpointPage(
      mockLogger,
      mockConfig,
      "trc20",
      `${TRON_BASE_URL}/v1/page-2`,
    );
    const native = await fetchTronAccountTxsEndpointPage(
      mockLogger,
      mockConfig,
      "native",
      `${TRON_BASE_URL}/v1/page-2`,
    );

    expect(trc20).toMatchObject({
      rawTimestamps: [validTrc20Tx.block_timestamp],
      txs: [{ txID: "tx-trc20", tokenType: "trc20" }],
      next: `${TRON_BASE_URL}/v1/page-3`,
    });
    expect(native).toMatchObject({
      rawTimestamps: [validNativeTx.block_timestamp],
      txs: [{ txID: "tx-native" }],
      next: undefined,
    });
  });

  it("fetchTronAccountTxs follows native pagination via meta.links.next", async () => {
    mockedNetwork
      .mockResolvedValueOnce(
        mockResponse({
          data: [validNativeTx],
          meta: { links: { next: `${TRON_BASE_URL}/v1/accounts/x/transactions?page=2` } },
        }),
      )
      .mockResolvedValueOnce(mockResponse({ data: [validNativeTx], meta: {} }))
      .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }));

    const results = await fetchTronAccountTxs(
      mockLogger,
      mockConfig,
      senderBase58,
      () => true,
      defaultFetchParams,
    );
    expect(results).toHaveLength(2);
  });

  it("fetchTronAccountTxs respects hintGlobalLimit to limit page size", async () => {
    mockedNetwork
      .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }))
      .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }));

    await fetchTronAccountTxs(mockLogger, mockConfig, senderBase58, () => true, {
      ...defaultFetchParams,
      hintGlobalLimit: 7,
    });

    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringMatching(/limit=7/) }),
    );
  });

  it("fetchTronAccountTxs retries when TRC20 results are invalid and merges them", async () => {
    const trc20WithoutRet = JSON.parse(JSON.stringify(validTrc20Tx));
    trc20WithoutRet.detail.ret = undefined;

    mockedNetwork
      .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }))
      .mockResolvedValueOnce(mockResponse({ data: [trc20WithoutRet], meta: {} }))
      .mockResolvedValueOnce(mockResponse({ data: [validTrc20Tx], meta: {} }));

    const results = await fetchTronAccountTxs(
      mockLogger,
      mockConfig,
      senderBase58,
      () => true,
      defaultFetchParams,
    );
    expect(results.map(r => r.txID)).toContain("tx-trc20");
  });

  it("fetchTronAccountTxs gives up after several invalid TRC20 retries", async () => {
    const trc20WithoutRet = JSON.parse(JSON.stringify(validTrc20Tx));
    trc20WithoutRet.detail.ret = undefined;

    mockedNetwork
      .mockResolvedValueOnce(mockResponse({ data: [], meta: {} }))
      .mockResolvedValue(mockResponse({ data: [trc20WithoutRet], meta: {} }));

    await expect(
      fetchTronAccountTxs(mockLogger, mockConfig, senderBase58, () => true, defaultFetchParams),
    ).rejects.toThrow(/couldn't fetch trc20/);
  });
});

describe("fetchTronContract / getContractUserEnergyRatioConsumption", () => {
  it("returns undefined when contract response is empty", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));
    await expect(fetchTronContract(mockLogger, mockConfig, senderBase58)).resolves.toBeUndefined();
  });

  it("returns the contract data when non-empty", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ consume_user_resource_percent: 30 }));
    await expect(fetchTronContract(mockLogger, mockConfig, senderBase58)).resolves.toEqual({
      consume_user_resource_percent: 30,
    });
  });

  it("propagates errors instead of reporting no contract", async () => {
    mockedNetwork.mockRejectedValue(new Error("nope"));
    await expect(fetchTronContract(mockLogger, mockConfig, senderBase58)).rejects.toThrow("nope");
  });

  it("getContractUserEnergyRatioConsumption returns the percent when present", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ consume_user_resource_percent: 30 }));
    await expect(
      getContractUserEnergyRatioConsumption(mockLogger, mockConfig, senderBase58),
    ).resolves.toBe(30);
  });

  it("getContractUserEnergyRatioConsumption returns 0 when contract is empty", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));
    await expect(
      getContractUserEnergyRatioConsumption(mockLogger, mockConfig, senderBase58),
    ).resolves.toBe(0);
  });
});

describe("getTronAccountNetwork", () => {
  it("returns parsed network info from a fully populated response", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        freeNetUsed: 1,
        freeNetLimit: 2,
        NetUsed: 3,
        NetLimit: 4,
        EnergyUsed: 5,
        EnergyLimit: 6,
      }),
    );
    const ni = await getTronAccountNetwork(mockLogger, mockConfig, senderBase58);
    expect(ni.freeNetUsed.toNumber()).toBe(1);
    expect(ni.freeNetLimit.toNumber()).toBe(2);
    expect(ni.netUsed.toNumber()).toBe(3);
    expect(ni.netLimit.toNumber()).toBe(4);
    expect(ni.energyUsed.toNumber()).toBe(5);
    expect(ni.energyLimit.toNumber()).toBe(6);
  });

  it("defaults every missing field to 0", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));
    const ni = await getTronAccountNetwork(mockLogger, mockConfig, senderBase58);
    expect(ni.freeNetUsed.toNumber()).toBe(0);
    expect(ni.freeNetLimit.toNumber()).toBe(0);
    expect(ni.netUsed.toNumber()).toBe(0);
    expect(ni.netLimit.toNumber()).toBe(0);
    expect(ni.energyUsed.toNumber()).toBe(0);
    expect(ni.energyLimit.toNumber()).toBe(0);
  });
});

describe("getEnergyStakeTotals", () => {
  it("returns the network's energy and the stake that shares it", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ TotalEnergyLimit: 180000000000, TotalEnergyWeight: 18585927287 }),
    );

    const totals = await getEnergyStakeTotals(mockLogger, mockConfig, senderBase58);

    expect(totals?.limit.toNumber()).toBe(180000000000);
    expect(totals?.weight.toNumber()).toBe(18585927287);
  });

  it.each([{}, { TotalEnergyLimit: 180000000000 }, { TotalEnergyLimit: 1, TotalEnergyWeight: 0 }])(
    "returns nothing for the incomplete answer %j",
    async answer => {
      mockedNetwork.mockResolvedValueOnce(mockResponse(answer));

      await expect(
        getEnergyStakeTotals(mockLogger, mockConfig, senderBase58),
      ).resolves.toBeUndefined();
    },
  );
});

describe("getCurrentBandwidthPrice", () => {
  it("reads the price on every call, so a cached one is never used", async () => {
    const priced = (value: number) =>
      mockResponse({ chainParameter: [{ key: "getTransactionFee", value }] });
    mockedNetwork.mockResolvedValueOnce(priced(1000)).mockResolvedValueOnce(priced(1500));

    await expect(getCurrentBandwidthPrice(mockLogger, mockConfig)).resolves.toBe(1000);
    await expect(getCurrentBandwidthPrice(mockLogger, mockConfig)).resolves.toBe(1500);
  });

  it.each([{}, { chainParameter: [] }, { chainParameter: [{ key: "getTransactionFee" }] }])(
    "gives no fallback price for the incomplete answer %j",
    async answer => {
      mockedNetwork.mockResolvedValueOnce(mockResponse(answer));

      await expect(getCurrentBandwidthPrice(mockLogger, mockConfig)).resolves.toBeUndefined();
    },
  );
});

describe("getDatedTrxBalance", () => {
  it("returns the liquid balance with the time the node gives for it", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ balance: 12_345_678, latest_opration_time: 1_796_851_308_000 }),
    );

    const { balance, asOf } = await getDatedTrxBalance(mockLogger, mockConfig, senderBase58);

    expect(balance.toNumber()).toBe(12_345_678);
    expect(asOf).toBe(1_796_851_308_000);
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `${TRON_BASE_URL}/wallet/getaccount`,
        data: { address: decode58Check(senderBase58) },
      }),
    );
  });

  it("reads an account the node doesn't know as empty and undated", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));

    const { balance, asOf } = await getDatedTrxBalance(mockLogger, mockConfig, senderBase58);

    expect(balance.toNumber()).toBe(0);
    expect(asOf).toBeUndefined();
  });
});

describe("getDatedTrc20Balance", () => {
  const HEAD_TIME = 1_796_851_308_000;
  const read = () => getDatedTrc20Balance(mockLogger, mockConfig, senderBase58, recipientBase58);

  it("returns the balance with the time of the head block it was read at", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        result: { result: true },
        constant_result: [(20_000_000).toString(16).padStart(64, "0")],
        transaction: { raw_data: { expiration: HEAD_TIME + 60_000 } },
      }),
    );

    const { balance, asOf } = await read();

    expect(balance.toNumber()).toBe(20_000_000);
    expect(asOf).toBe(HEAD_TIME);
  });

  it("leaves the balance undated when the reply has no expiration", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ result: { result: true }, constant_result: ["0".repeat(64)] }),
    );

    await expect(read()).resolves.toMatchObject({ asOf: undefined });
  });

  it.each([[undefined], [[]], [[""]]])(
    "rejects the result %j rather than read it as an empty balance",
    async constant_result => {
      mockedNetwork.mockResolvedValueOnce(
        mockResponse({ result: { result: true }, constant_result }),
      );

      await expect(read()).rejects.toThrow(/Unreadable balance/);
    },
  );
});

describe("getAccountName", () => {
  it("returns the ascii name when present", async () => {
    const accountName = Buffer.from("MyAccount").toString("hex");
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({ data: [{ address: senderHex, account_name: accountName }] }),
    );
    await expect(getAccountName(mockLogger, mockConfig, senderBase58)).resolves.toBe("MyAccount");
  });

  it("returns undefined when no account is returned", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ data: [] }));
    await expect(getAccountName(mockLogger, mockConfig, senderBase58)).resolves.toBeUndefined();
  });

  it("returns undefined when account has no name", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ data: [{ address: senderHex }] }));
    await expect(getAccountName(mockLogger, mockConfig, senderBase58)).resolves.toBeUndefined();
  });
});

describe("super representatives", () => {
  it("fetches super representatives from /wallet/listwitnesses on cache miss", async () => {
    await jest.isolateModulesAsync(async () => {
      const mod = require(".") as typeof import(".");
      mockedNetwork.mockResolvedValueOnce(
        mockResponse({
          witnesses: [
            { address: senderHex, voteCount: 50, isJobs: true },
            { address: recipientHex, voteCount: 100 },
            { address: senderHex },
          ],
        }),
      );
      const list = await mod.getTronSuperRepresentatives(mockLogger, mockConfig);
      expect(list.map(w => w.voteCount)).toEqual([100, 50, 0]);
      expect(list[2].isJobs).toBe(false);
      expect(list[1].isJobs).toBe(true);
    });
  });

  it("accountNamesCache resolves through getAccountName on miss", async () => {
    await jest.isolateModulesAsync(async () => {
      const mod = require(".") as typeof import(".");
      const accountName = Buffer.from("CacheName").toString("hex");
      mockedNetwork.mockResolvedValueOnce(
        mockResponse({ data: [{ address: senderHex, account_name: accountName }] }),
      );
      const name = await mod.accountNamesCache(mockLogger, mockConfig, senderBase58);
      expect(name).toBe("CacheName");
    });
  });

  it("accountNamesCache keeps the names of each network apart", async () => {
    await jest.isolateModulesAsync(async () => {
      const mod = require(".") as typeof import(".");
      const nileConfig = { ...mockConfig, explorer: { url: "https://nile.trongrid.io" } };
      mockedNetwork.mockResolvedValueOnce(
        mockResponse({
          data: [{ address: senderHex, account_name: Buffer.from("MainnetName").toString("hex") }],
        }),
      );
      mockedNetwork.mockResolvedValueOnce(
        mockResponse({
          data: [{ address: senderHex, account_name: Buffer.from("NileName").toString("hex") }],
        }),
      );

      const mainnetName = await mod.accountNamesCache(mockLogger, mockConfig, senderBase58);
      const nileName = await mod.accountNamesCache(mockLogger, nileConfig, senderBase58);

      expect(mainnetName).toBe("MainnetName");
      expect(nileName).toBe("NileName");
    });
  });

  it("hydrate + getTronSuperRepresentatives returns the cached list", async () => {
    hydrateSuperRepresentatives(mockLogger, mockConfig, [
      { address: senderBase58, voteCount: 100, isJobs: false } as never,
    ]);
    const list = await getTronSuperRepresentatives(mockLogger, mockConfig);
    expect(list.length).toBeGreaterThan(0);
  });

  it("keeps the cached super representatives of each network apart", async () => {
    const nileConfig = { ...mockConfig, explorer: { url: "https://nile.trongrid.io" } };
    hydrateSuperRepresentatives(mockLogger, mockConfig, [
      { address: senderBase58, voteCount: 100, isJobs: false } as never,
    ]);
    hydrateSuperRepresentatives(mockLogger, nileConfig, [
      { address: recipientBase58, voteCount: 50, isJobs: false } as never,
    ]);

    const mainnetList = await getTronSuperRepresentatives(mockLogger, mockConfig);
    const nileList = await getTronSuperRepresentatives(mockLogger, nileConfig);

    expect(mainnetList.map(w => w.address)).toEqual([senderBase58]);
    expect(nileList.map(w => w.address)).toEqual([recipientBase58]);
  });

  it("getNextVotingDate returns a Date built from the API's num", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ num: 1739540559000 }));
    await expect(getNextVotingDate(mockLogger, mockConfig)).resolves.toEqual(
      new Date(1739540559000),
    );
  });

  it("getTronSuperRepresentativeData applies max and computes totalVotes", async () => {
    hydrateSuperRepresentatives(mockLogger, mockConfig, [
      { address: senderBase58, voteCount: 100, isJobs: false } as never,
      { address: recipientBase58, voteCount: 50, isJobs: false } as never,
    ]);
    mockedNetwork.mockResolvedValueOnce(mockResponse({ num: 1 }));
    const data = await getTronSuperRepresentativeData(mockLogger, mockConfig, 1);
    expect(data.list).toHaveLength(1);
    expect(data.totalVotes).toBe(150);
  });

  it("getTronSuperRepresentativeData returns the full list when max is null", async () => {
    hydrateSuperRepresentatives(mockLogger, mockConfig, [
      { address: senderBase58, voteCount: 100, isJobs: false } as never,
      { address: recipientBase58, voteCount: 50, isJobs: false } as never,
    ]);
    mockedNetwork.mockResolvedValueOnce(mockResponse({ num: 1 }));
    const data = await getTronSuperRepresentativeData(mockLogger, mockConfig, null);
    expect(data.list).toHaveLength(2);
  });
});

describe("voteTronSuperRepresentatives", () => {
  it("forwards encoded addresses and vote counts", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ raw_data: {} }));
    await voteTronSuperRepresentatives(mockLogger, mockConfig, senderBase58, [
      { name: "sr", address: recipientBase58, voteCount: 7 },
    ]);
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        url: expect.stringContaining("/wallet/votewitnessaccount"),
        data: expect.objectContaining({
          votes: [expect.objectContaining({ vote_count: 7 })],
        }),
      }),
    );
  });
});

describe("getUnwithdrawnReward", () => {
  it("returns the BigNumber of reward when present", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ reward: 12345 }));
    const reward = await getUnwithdrawnReward(mockLogger, mockConfig, senderBase58);
    expect(reward.toNumber()).toBe(12345);
  });

  it("returns 0 when reward is missing", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({}));
    const reward = await getUnwithdrawnReward(mockLogger, mockConfig, senderBase58);
    expect(reward.toNumber()).toBe(0);
  });

  it("returns 0 on network error", async () => {
    mockedNetwork.mockRejectedValueOnce(new Error("network"));
    const reward = await getUnwithdrawnReward(mockLogger, mockConfig, senderBase58);
    expect(reward.toNumber()).toBe(0);
  });
});

describe("claimRewardTronTransaction", () => {
  it("POSTs to /wallet/withdrawbalance", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse({ raw_data: {} }));
    await claimRewardTronTransaction(mockLogger, mockConfig, senderBase58);
    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({ url: expect.stringContaining("/wallet/withdrawbalance") }),
    );
  });
});

describe("getChainParameters", () => {
  beforeEach(() => {
    getChainParameters.reset();
  });

  const fullParams = {
    chainParameter: [
      { key: "getEnergyFee", value: 100 },
      { key: "getTransactionFee", value: 1000 },
      { key: "getCreateAccountFee", value: 100_000 },
      { key: "getCreateNewAccountFeeInSystemContract", value: 1_000_000 },
      { key: "getMemoFee", value: 1_000_000 },
      { key: "getMaintenanceTimeInterval", value: 21_600_000 },
    ],
  };

  it("parses the governance-voted parameters used for fee estimation", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse(fullParams));

    const params = await getChainParameters(mockLogger, mockConfig);

    expect(params).toEqual({
      energyFee: 100,
      transactionFee: 1000,
      createAccountFee: 100_000,
      createNewAccountFeeInSystemContract: 1_000_000,
      memoFee: 1_000_000,
    });
  });

  it("falls back to hardcoded values for missing keys", async () => {
    mockedNetwork.mockResolvedValueOnce(
      mockResponse({
        chainParameter: [
          { key: "getTransactionFee", value: 1000 },
          { key: "getCreateAccountFee" }, // value omitted
        ],
      }),
    );

    const params = await getChainParameters(mockLogger, mockConfig);

    expect(params.transactionFee).toBe(1000);
    expect(params.energyFee).toBe(100); // fallback
    expect(params.createAccountFee).toBe(100_000); // fallback
    expect(params.createNewAccountFeeInSystemContract).toBe(1_000_000); // fallback
    expect(params.memoFee).toBe(0); // fallback: absent key ⇒ chain predates TIP-387 ⇒ no memo fee
  });

  it("caches the result across calls (no second HTTP request)", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse(fullParams));

    await getChainParameters(mockLogger, mockConfig);
    await getChainParameters(mockLogger, mockConfig);
    await getChainParameters(mockLogger, mockConfig);

    expect(mockedNetwork).toHaveBeenCalledTimes(1);
  });
});

describe("triggerConstantContract", () => {
  const okResponse = {
    result: { result: true },
    energy_used: 14_170,
    constant_result: ["0".repeat(64)],
  };
  const revertResponse = {
    result: { result: false, code: "REVERT", message: "transfer amount exceeds balance" },
    energy_used: 0,
  };

  it("forwards parameters and returns the parsed response on success", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse(okResponse));

    const response = await triggerConstantContract(mockLogger, mockConfig, {
      ownerAddress: senderHex,
      contractAddress: recipientHex,
      functionSelector: "transfer(address,uint256)",
      parameter: "deadbeef",
    });

    expect(mockedNetwork).toHaveBeenCalledWith(
      expect.objectContaining({
        method: "POST",
        url: expect.stringContaining("/wallet/triggerconstantcontract"),
        data: {
          owner_address: senderHex,
          contract_address: recipientHex,
          function_selector: "transfer(address,uint256)",
          parameter: "deadbeef",
        },
      }),
    );
    expect(response.energy_used).toBe(14_170);
    expect(response.result?.result).toBe(true);
  });

  it("returns the revert payload without throwing (caller decides what to do)", async () => {
    mockedNetwork.mockResolvedValueOnce(mockResponse(revertResponse));

    const response = await triggerConstantContract(mockLogger, mockConfig, {
      ownerAddress: senderHex,
      contractAddress: recipientHex,
      functionSelector: "transfer(address,uint256)",
      parameter: "deadbeef",
    });

    expect(response.result?.result).toBe(false);
    expect(response.result?.code).toBe("REVERT");
  });
});
