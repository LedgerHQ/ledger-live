import { MULTIVERSX_STAKING_POOL, PROTOCOL_REWARD_SENDER } from "../../constants";
import { STAKING_PROVIDER } from "../../test/fixtures";
import { listOperations } from "./listOperations";
import type { MultiversXNetworkApi } from "../../network/api";
import type { MultiversXTransactionOperation } from "../../types";

const ADDR = "erd1spyavw0956vq68xj8y4tenjpq2wd5a9p2c6j8gsz7ztyrnpxrruqzu66jx";

const TX_STUB = {
  txHash: "abc123",
  sender: ADDR,
  receiver: "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l",
  value: "1000000000000000000",
  fee: "50000000000000",
  round: 100,
  timestamp: 1700000000,
  gasLimit: 50000,
  status: "success",
  mode: "send" as const,
};

function makeApi(overrides: Partial<MultiversXNetworkApi> = {}): MultiversXNetworkApi {
  return {
    getHistory: jest.fn().mockResolvedValue([TX_STUB]),
    getESDTTokensForAddress: jest.fn().mockResolvedValue([]),
    getESDTTransactionsForAddress: jest.fn().mockResolvedValue([]),
    getRound: jest.fn().mockResolvedValue({ round: 0, timestamp: 0 }),
    ...overrides,
  } as unknown as MultiversXNetworkApi;
}

const TOKEN_SENDER = "erd1sender";
const RELAYER = "erd1relayer";

const TOKEN_TX_STUB = {
  ...TX_STUB,
  txHash: "token-tx",
  sender: TOKEN_SENDER,
  receiver: ADDR,
  value: "0",
  action: { category: "esdtNft", name: "transfer" },
};

function makeTransfer(
  sender: string,
  receiver: string,
  value: string,
): MultiversXTransactionOperation {
  return { action: "transfer", type: "egld", sender, receiver, value };
}

function makeStakingTx(name: string, operations: MultiversXTransactionOperation[]) {
  return {
    ...TX_STUB,
    receiver: STAKING_PROVIDER,
    value: "0",
    action: { category: "stake", name },
    operations,
  };
}

function makeApiWithToken(tx: object): MultiversXNetworkApi {
  return makeApi({
    getHistory: jest.fn().mockResolvedValue([tx]),
    getESDTTokensForAddress: jest.fn().mockResolvedValue([{ identifier: "MEX-455c57" }]),
    getESDTTransactionsForAddress: jest.fn().mockResolvedValue([{ ...tx, transfer: "esdt" }]),
  });
}

async function getFirstOperation(tx: object) {
  const api = makeApi({ getHistory: jest.fn().mockResolvedValue([tx]) });
  const page = await listOperations(api, ADDR, { minHeight: 0 });
  return page.items[0];
}

async function getFeesPayers(tx: object) {
  const page = await listOperations(makeApiWithToken(tx), ADDR, { minHeight: 0 });
  return page.items.map(op => op.tx.feesPayer);
}

describe("listOperations", () => {
  it("returns native OUT operation for sender", async () => {
    const api = makeApi();
    const result = await listOperations(api, ADDR, { minHeight: 0 });

    expect(result.items).toHaveLength(1);
    const op = result.items[0];
    expect(op.type).toBe("OUT");
    expect(op.tx.hash).toBe("abc123");
    expect(op.asset.type).toBe("native");
  });

  it("OUT value excludes the fee (adapter re-adds it)", async () => {
    const api = makeApi();
    const result = await listOperations(api, ADDR, { minHeight: 0 });

    const op = result.items[0];
    expect(op.type).toBe("OUT");
    // value = tx.value only (1e18), NOT value + fee
    expect(op.value).toBe(1000000000000000000n);
    expect(op.tx.fees).toBe(50000000000000n);
    expect(op.tx.feesAsset).toEqual({ type: "native" });
  });

  it("self-send OUT carries a zero value (only the fee is spent)", async () => {
    const api = makeApi({
      getHistory: jest.fn().mockResolvedValue([{ ...TX_STUB, receiver: ADDR }]),
    });
    const result = await listOperations(api, ADDR, { minHeight: 0 });

    expect(result.items[0].value).toBe(0n);
  });

  it("delegate op value excludes the fee (principal surfaced via details)", async () => {
    const DELEGATE_TX = {
      ...TX_STUB,
      txHash: "deleg01",
      mode: "delegate" as const,
      action: { category: "stake", name: "delegate" },
    };
    const api = makeApi({ getHistory: jest.fn().mockResolvedValue([DELEGATE_TX]) });
    const result = await listOperations(api, ADDR, { minHeight: 0 });

    const op = result.items[0];
    expect(op.type).toBe("DELEGATE");
    expect(op.value).toBe(0n);
  });

  it("ESDT native leg (FEES) carries value 0 even when the API tags it action.category=stake", async () => {
    // Some API responses categorize a token transfer as {category:"stake", name:"transfer"};
    // the sender's native leg is a FEES op whose fee the adapter re-adds, so value must be 0.
    const esdtNativeLeg = {
      ...TX_STUB,
      txHash: "esdt-native-leg",
      transfer: "esdt",
      action: { category: "stake", name: "transfer" },
    };
    const api = makeApi({ getHistory: jest.fn().mockResolvedValue([esdtNativeLeg]) });
    const result = await listOperations(api, ADDR, { minHeight: 0 });

    const op = result.items[0];
    expect(op.type).toBe("FEES");
    expect(op.value).toBe(0n);
  });

  // Pins the fee-exclusion contract with generic-coin-framework's adapter (utils.ts),
  // which re-adds tx.fees to OUT/FEES/DELEGATE/UNDELEGATE ops.
  describe("fee-exclusion contract (adapter re-adds fee for OUT/FEES/DELEGATE/UNDELEGATE)", () => {
    const VALUE = "1000000000000000000";
    const FEE = "50000000000000";
    const base = { ...TX_STUB, value: VALUE, fee: FEE };

    async function opFor(tx: object, queryAddr = ADDR) {
      const api = makeApi({ getHistory: jest.fn().mockResolvedValue([tx]) });
      const result = await listOperations(api, queryAddr, { minHeight: 0 });
      return result.items[0];
    }

    it("OUT excludes the fee (value = tx.value)", async () => {
      const op = await opFor(base);
      expect(op.type).toBe("OUT");
      expect(op.value).toBe(1000000000000000000n);
    });

    it("FEES (ESDT native leg) is zero", async () => {
      const op = await opFor({ ...base, transfer: "esdt" });
      expect(op.type).toBe("FEES");
      expect(op.value).toBe(0n);
    });

    it("DELEGATE excludes the fee (value = 0, principal in details)", async () => {
      const op = await opFor({ ...base, action: { category: "stake", name: "delegate" } });
      expect(op.type).toBe("DELEGATE");
      expect(op.value).toBe(0n);
    });

    it("UNDELEGATE excludes the fee (value = 0)", async () => {
      const op = await opFor({ ...base, action: { category: "stake", name: "unDelegate" } });
      expect(op.type).toBe("UNDELEGATE");
      expect(op.value).toBe(0n);
    });

    it("IN keeps the full received value (adapter does not re-add fee)", async () => {
      const recipient = "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l";
      const op = await opFor({ ...base, sender: ADDR, receiver: recipient }, recipient);
      expect(op.type).toBe("IN");
      expect(op.value).toBe(1000000000000000000n);
    });
  });

  it("returns IN operation for recipient", async () => {
    const recipientAddr = "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l";
    const api = makeApi({
      getHistory: jest
        .fn()
        .mockResolvedValue([{ ...TX_STUB, sender: ADDR, receiver: recipientAddr }]),
    });
    const result = await listOperations(api, recipientAddr, { minHeight: 0 });

    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe("IN");
  });

  it("assigns unique operation ids", async () => {
    const api = makeApi({
      getHistory: jest.fn().mockResolvedValue([TX_STUB, { ...TX_STUB, txHash: "def456" }]),
    });
    const result = await listOperations(api, ADDR, { minHeight: 0 });

    const ids = result.items.map(op => op.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(result.items.length);
  });

  it("falls back to startAt=0 for a non-numeric cursor (no after=NaN)", async () => {
    const getHistory = jest.fn().mockResolvedValue([]);
    const api = makeApi({ getHistory });
    await listOperations(api, ADDR, { cursor: "not-a-number" } as never);

    // getHistory receives a numeric startAt (0), never NaN
    const startAtArg = getHistory.mock.calls[0][1];
    expect(Number.isNaN(startAtArg)).toBe(false);
    expect(startAtArg).toBe(0);
  });

  it("filters out operations below minHeight", async () => {
    const api = makeApi({
      getHistory: jest.fn().mockResolvedValue([
        { ...TX_STUB, txHash: "old", round: 50 },
        { ...TX_STUB, txHash: "new", round: 150 },
      ]),
    });
    const result = await listOperations(api, ADDR, { minHeight: 100 });

    expect(result.items.map(o => o.tx.hash)).toEqual(["new"]);
  });

  describe("resume from minHeight", () => {
    const ROUND_TIMESTAMP = 1700000100;

    it("reads native and token history from the time of the newest stored round", async () => {
      const getRound = jest.fn().mockResolvedValue({
        round: 149,
        timestamp: ROUND_TIMESTAMP,
        timestampMs: 1700000100600,
      });

      const getHistory = jest.fn().mockResolvedValue([]);
      const getESDTTransactionsForAddress = jest.fn().mockResolvedValue([]);

      const api = makeApi({
        getRound,
        getHistory,
        getESDTTransactionsForAddress,
        getESDTTokensForAddress: jest
          .fn()
          .mockResolvedValue([{ identifier: "MEX-455c57" }, { identifier: "USDC-c76f1f" }]),
      });

      await listOperations(api, ADDR, { minHeight: 150 });

      expect(getRound).toHaveBeenCalledTimes(1);
      expect(getRound).toHaveBeenCalledWith(149);
      expect(getHistory).toHaveBeenCalledTimes(1);
      expect(getHistory).toHaveBeenCalledWith(ADDR, ROUND_TIMESTAMP);
      expect(getESDTTransactionsForAddress).toHaveBeenCalledTimes(2);

      expect(getESDTTransactionsForAddress).toHaveBeenCalledWith(
        ADDR,
        "MEX-455c57",
        ROUND_TIMESTAMP,
      );

      expect(getESDTTransactionsForAddress).toHaveBeenCalledWith(
        ADDR,
        "USDC-c76f1f",
        ROUND_TIMESTAMP,
      );
    });

    it("keeps every operation at or above minHeight that shares the boundary second", async () => {
      const api = makeApi({
        getRound: jest.fn().mockResolvedValue({ round: 149, timestamp: ROUND_TIMESTAMP }),
        getHistory: jest.fn().mockImplementation(async (_address: string, after: number) => {
          return [
            { ...TX_STUB, txHash: "stored", round: 149, timestamp: ROUND_TIMESTAMP },
            { ...TX_STUB, txHash: "new-a", round: 150, timestamp: ROUND_TIMESTAMP },
            { ...TX_STUB, txHash: "new-b", round: 150, timestamp: ROUND_TIMESTAMP },
          ].filter(tx => tx.timestamp >= after);
        }),
        getESDTTokensForAddress: jest.fn().mockResolvedValue([{ identifier: "MEX-455c57" }]),
        getESDTTransactionsForAddress: jest
          .fn()
          .mockImplementation(async (_address: string, _token: string, after: number) => {
            return [
              { ...TOKEN_TX_STUB, txHash: "stored-token", round: 149, timestamp: ROUND_TIMESTAMP },
              { ...TOKEN_TX_STUB, txHash: "new-token", round: 150, timestamp: ROUND_TIMESTAMP },
            ].filter(tx => tx.timestamp >= after);
          }),
      });

      const result = await listOperations(api, ADDR, { minHeight: 150 });

      expect(result.items.map(op => op.tx.hash).sort()).toEqual(["new-a", "new-b", "new-token"]);
    });

    it.each([0, 1])(
      "reads the whole history without a round lookup at minHeight %i",
      async minHeight => {
        const getRound = jest.fn();
        const getHistory = jest.fn().mockResolvedValue([]);
        const api = makeApi({ getRound, getHistory });

        await listOperations(api, ADDR, { minHeight });

        expect(getRound).not.toHaveBeenCalled();
        expect(getHistory).toHaveBeenCalledTimes(1);
        expect(getHistory).toHaveBeenCalledWith(ADDR, 0);
      },
    );

    it("reads from the cursor without a round lookup", async () => {
      const getRound = jest.fn();
      const getHistory = jest.fn().mockResolvedValue([]);
      const api = makeApi({ getRound, getHistory });

      await listOperations(api, ADDR, { minHeight: 150, cursor: "1700000500" });

      expect(getRound).not.toHaveBeenCalled();
      expect(getHistory).toHaveBeenCalledTimes(1);
      expect(getHistory).toHaveBeenCalledWith(ADDR, 1700000500);
    });

    it("propagates a round lookup error", async () => {
      const api = makeApi({ getRound: jest.fn().mockRejectedValue(new Error("round down")) });

      await expect(listOperations(api, ADDR, { minHeight: 150 })).rejects.toThrow("round down");
    });
  });

  it("propagates a network error instead of swallowing it", async () => {
    const api = makeApi({
      getHistory: jest.fn().mockRejectedValue(new Error("gateway 500")),
    });
    await expect(listOperations(api, ADDR, { minHeight: 0 })).rejects.toThrow("gateway 500");
  });

  it("propagates a per-token history error", async () => {
    const api = makeApi({
      getESDTTokensForAddress: jest.fn().mockResolvedValue([{ identifier: "USDC-c76f1f" }]),
      getESDTTransactionsForAddress: jest.fn().mockRejectedValue(new Error("token history down")),
    });
    await expect(listOperations(api, ADDR, { minHeight: 0 })).rejects.toThrow("token history down");
  });

  it("decodes the unbonded amount for an unDelegate operation (details.amount)", async () => {
    const UNDELEG = {
      ...TX_STUB,
      txHash: "undeleg1",
      value: "0",
      action: { category: "stake", name: "unDelegate" },
      // base64 of "unDelegate@0de0b6b3a7640000" (1 EGLD in hex)
      data: Buffer.from("unDelegate@0de0b6b3a7640000").toString("base64"),
    };
    const api = makeApi({ getHistory: jest.fn().mockResolvedValue([UNDELEG]) });
    const op = (await listOperations(api, ADDR, { minHeight: 0 })).items[0];

    expect(op.type).toBe("UNDELEGATE");
    expect(op.value).toBe(0n); // fee-excluded
    expect(op.details?.amount).toBe("1000000000000000000");
  });

  it("computes a claimRewards operation value as reward minus fee", async () => {
    const POOL = "erd1qqqqqqqqqqqqqqqpqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqplllst77y4l";
    const CLAIM = {
      ...TX_STUB,
      txHash: "claim1",
      receiver: POOL,
      value: "0",
      fee: "10",
      action: { category: "stake", name: "claimRewards" },
      operations: [
        { action: "transfer", type: "egld", sender: POOL, receiver: ADDR, value: "500" },
      ],
    };
    const api = makeApi({ getHistory: jest.fn().mockResolvedValue([CLAIM]) });
    const op = (await listOperations(api, ADDR, { minHeight: 0 })).items[0];

    expect(op.type).toBe("REWARD");
    expect(op.value).toBe(490n); // 500 reward - 10 fee
  });

  it("reads the matching leg value for an ESDT swap operation", async () => {
    const SWAP = {
      ...TX_STUB,
      txHash: "swap1",
      transfer: "esdt",
      action: {
        name: "swap",
        arguments: {
          transfers: [
            { token: "USDC-c76f1f", value: "100" },
            { token: "WEGLD-bd4d79", value: "200" },
          ],
        },
      },
    };
    const api = makeApi({
      getESDTTokensForAddress: jest.fn().mockResolvedValue([{ identifier: "WEGLD-bd4d79" }]),
      getESDTTransactionsForAddress: jest.fn().mockResolvedValue([SWAP]),
      getHistory: jest.fn().mockResolvedValue([]),
    });
    const esdtOp = (await listOperations(api, ADDR, { minHeight: 0 })).items.find(
      o => o.asset.type === "esdt",
    );
    expect(esdtOp?.value).toBe(200n); // WEGLD leg matches the queried token
  });

  it("returns empty page for account with no history", async () => {
    const api = makeApi({
      getHistory: jest.fn().mockResolvedValue([]),
    });
    const result = await listOperations(api, ADDR, { minHeight: 0 });

    expect(result.items).toHaveLength(0);
    expect(result.next).toBeUndefined();
  });

  it("returns native + ESDT ops merged in chronological order (default desc, honors order)", async () => {
    // native op is older than the ESDT op; without sorting the native op would
    // come first because native ops are appended before ESDT ops.
    const nativeOld = { ...TX_STUB, txHash: "native-old", timestamp: 1000 };
    const esdtNew = {
      ...TX_STUB,
      txHash: "esdt-new",
      timestamp: 2000,
      transfer: "esdt",
      action: {
        name: "transfer",
        arguments: { transfers: [{ token: "USDC-c76f1f", value: "5" }] },
      },
    };
    const opts = {
      getHistory: jest.fn().mockResolvedValue([nativeOld]),
      getESDTTokensForAddress: jest
        .fn()
        .mockResolvedValue([{ identifier: "USDC-c76f1f", balance: "5" }]),
      getESDTTransactionsForAddress: jest.fn().mockResolvedValue([esdtNew]),
    };

    const descResult = await listOperations(makeApi(opts), ADDR, { minHeight: 0 });
    expect(descResult.items.map(o => o.tx.hash)).toEqual(["esdt-new", "native-old"]);

    const ascResult = await listOperations(makeApi(opts), ADDR, {
      minHeight: 0,
      order: "asc",
    } as never);
    expect(ascResult.items.map(o => o.tx.hash)).toEqual(["native-old", "esdt-new"]);
  });

  it("propagates ESDT operations", async () => {
    const ESDT_TX = {
      ...TX_STUB,
      txHash: "esdt001",
      transfer: "esdt",
      tokenIdentifier: "USDC-c76f1f",
      action: {
        category: "stake",
        name: "transfer",
        arguments: { transfers: [{ token: "USDC-c76f1f", value: "100" }] },
      },
    };
    const api = makeApi({
      getESDTTokensForAddress: jest
        .fn()
        .mockResolvedValue([{ identifier: "USDC-c76f1f", name: "USD Coin", balance: "100" }]),
      getESDTTransactionsForAddress: jest.fn().mockResolvedValue([ESDT_TX]),
    });
    const result = await listOperations(api, ADDR, { minHeight: 0 });

    const esdtOps = result.items.filter(op => op.asset.type === "esdt");
    expect(esdtOps).toHaveLength(1);
    expect(esdtOps[0].asset).toMatchObject({ type: "esdt", assetReference: "USDC-c76f1f" });
    expect(esdtOps[0].tx.feesAsset).toEqual({ type: "native" });
  });

  it("charges a token operation the fee of its transaction", async () => {
    const api = makeApi({
      getESDTTokensForAddress: jest.fn().mockResolvedValue([{ identifier: "USDC-c76f1f" }]),
      getESDTTransactionsForAddress: jest
        .fn()
        .mockResolvedValue([{ ...TX_STUB, transfer: "esdt" }]),
      getHistory: jest.fn().mockResolvedValue([]),
    });
    const page = await listOperations(api, ADDR, { minHeight: 0 });

    expect(page.items[0].asset.type).toBe("esdt");
    expect(page.items[0].tx.fees).toBe(50000000000000n);
  });

  describe("withdraw amount", () => {
    it("reads the transfer to the account, not the empty one to the pool that comes first", async () => {
      const tx = makeStakingTx("withdraw", [
        makeTransfer(STAKING_PROVIDER, MULTIVERSX_STAKING_POOL, "0"),
        makeTransfer(MULTIVERSX_STAKING_POOL, STAKING_PROVIDER, "1000"),
        makeTransfer(STAKING_PROVIDER, ADDR, "1000"),
      ]);
      const op = await getFirstOperation(tx);

      expect(op.details?.amount).toBe("1000");
    });

    it("falls back to the transfer to the pool when none goes to the account", async () => {
      const tx = makeStakingTx("reDelegateRewards", [
        makeTransfer(STAKING_PROVIDER, MULTIVERSX_STAKING_POOL, "700"),
      ]);
      const op = await getFirstOperation(tx);

      expect(op.details?.amount).toBe("700");
    });

    it("writes an amount of 1000 EGLD or more in plain digits", async () => {
      const tx = makeStakingTx("withdraw", [
        makeTransfer(STAKING_PROVIDER, ADDR, "1500000000000000000000"),
      ]);
      const op = await getFirstOperation(tx);

      expect(op.details?.amount).toBe("1500000000000000000000");
    });
  });

  it("gives a staking operation its amount and provider as family extra", async () => {
    const withdraw = makeStakingTx("withdraw", [makeTransfer(STAKING_PROVIDER, ADDR, "1000")]);
    const op = await getFirstOperation(withdraw);

    expect(op.details?.familyExtra).toEqual({
      amount: "1000",
      contract: STAKING_PROVIDER,
    });
  });

  it("writes a zero amount for a staking operation, and none for a send", async () => {
    const withdraw = {
      ...TX_STUB,
      value: "0",
      action: { category: "stake", name: "withdraw" },
    };
    const api = makeApi({ getHistory: jest.fn().mockResolvedValue([withdraw, TX_STUB]) });
    const page = await listOperations(api, ADDR, { minHeight: 0 });

    expect(page.items.find(op => op.type === "WITHDRAW_UNBONDED")?.details?.amount).toBe("0");
    const send = page.items.find(op => op.type === "OUT");
    expect(send?.details?.amount).toBeUndefined();
    expect(send?.details?.familyExtra).toBeUndefined();
  });

  describe("nonce", () => {
    it("is the sequence of an operation the account sent", async () => {
      const op = await getFirstOperation({ ...TX_STUB, nonce: 7 });

      expect(op.details?.sequence).toBe(7n);
    });

    it("is left out of an operation the account received", async () => {
      const received = {
        ...TX_STUB,
        sender: "erd1other",
        receiver: ADDR,
        nonce: 7,
      };
      const op = await getFirstOperation(received);

      expect(op.details).toBeUndefined();
    });
  });

  describe("token transfer", () => {
    it("gives the receiver only the token row", async () => {
      const page = await listOperations(makeApiWithToken(TOKEN_TX_STUB), ADDR, { minHeight: 0 });

      expect(page.items.map(op => [op.type, op.asset.type])).toEqual([["IN", "esdt"]]);
    });

    it("gives the sender its native row besides the token row", async () => {
      const sent = { ...TOKEN_TX_STUB, sender: ADDR, receiver: TOKEN_SENDER };
      const page = await listOperations(makeApiWithToken(sent), ADDR, { minHeight: 0 });

      expect(page.items.map(op => op.asset.type).sort()).toEqual(["esdt", "native"]);
    });

    it("keeps the native row of a transfer that carries EGLD", async () => {
      const withEgld = { ...TOKEN_TX_STUB, value: "1000" };
      const page = await listOperations(makeApiWithToken(withEgld), ADDR, { minHeight: 0 });

      expect(page.items.map(op => op.asset.type).sort()).toEqual(["esdt", "native"]);
    });
  });

  describe("fees payer", () => {
    it("is the sender of a transaction", async () => {
      expect(await getFeesPayers(TX_STUB)).toEqual([ADDR, ADDR]);
    });

    it("is the relayer of a relayed transaction", async () => {
      expect(await getFeesPayers({ ...TX_STUB, relayer: RELAYER })).toEqual([RELAYER, RELAYER]);
    });

    it("leaves a relayer's fee out of a claimed reward", async () => {
      const claim = makeStakingTx("claimRewards", [makeTransfer(STAKING_PROVIDER, ADDR, "500")]);
      const op = await getFirstOperation({ ...claim, fee: "10", relayer: RELAYER });

      expect(op.value).toBe(500n);
    });

    it("leaves a relayer's fee out of a withdraw", async () => {
      const withdraw = makeStakingTx("withdraw", [makeTransfer(STAKING_PROVIDER, ADDR, "1000")]);
      const op = await getFirstOperation({ ...withdraw, relayer: RELAYER });

      expect(op.value).toBe(0n);
    });

    it("charges a withdraw the fee the account paid", async () => {
      const withdraw = makeStakingTx("withdraw", [makeTransfer(STAKING_PROVIDER, ADDR, "1000")]);
      const op = await getFirstOperation(withdraw);

      expect(op.value).toBe(50000000000000n);
    });

    it("is nobody for a protocol reward", async () => {
      const reward = { ...TX_STUB, sender: PROTOCOL_REWARD_SENDER };

      expect(await getFeesPayers(reward)).toEqual([undefined, undefined]);
    });
  });
});
