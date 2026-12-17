import type { Logger } from "@ledgerhq/coin-module-framework/config";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../../config";
import {
  getEnergyStakeTotals,
  getLastBlock,
  getTransactionById,
  getTransactionInfoById,
  isTransactionUnknown,
  type ChainState,
} from "../../network";
import { decode58Check } from "../../network/format";
import { tradeInfo } from "../../network/tronify";
import type { BlockTransactionAPI, TransactionInfoTronAPI } from "../../network/types";
import { TRC20_TRANSFER_EVENT_TOPIC } from "../../network/utils";
import {
  readRentDelivery,
  readRentPayment,
  readRentSettlement,
  type RentDeliveryTerms,
  type RentToDeliver,
} from "../rentDelivery";

jest.mock("../../network", () => ({
  getEnergyStakeTotals: jest.fn(),
  getLastBlock: jest.fn(),
  getTransactionById: jest.fn(),
  getTransactionInfoById: jest.fn(),
  isTransactionUnknown: jest.fn(),
}));

jest.mock("../../network/tronify", () => ({ tradeInfo: jest.fn() }));

const mockTradeInfo = jest.mocked(tradeInfo);
const mockTotals = jest.mocked(getEnergyStakeTotals);

const logger: Logger = jest.fn();
const config = {} as TronCoinConfig;

const ACCOUNT = "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM";
const ACCOUNT_HEX = "41484d54851263295961c3650e11e55f009425a4e7";
const PAYEE_HEX = "4129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe";
const USDT_HEX = decode58Check("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t");
const OTHER_HEX = "416b68919c445e4180ba53c31bdd6f5ac08da0910b";

const PAYMENT_ID = "d512620457fe402aff8d103ad990782850a9617f58fc2c7d222c719b78efbb3d";
// Made on mainnet for a 15,000 energy order on 2026-12-10, with the network totals of 2026-12-16.
const DELEGATION_ID = "e0a4346e1191fbbbbb3497d86fdfd335411c09bd3276ad26a5e46ac2f39061d4";
const DELEGATED_SUN = 1_538_000_000;
const TOTALS = { limit: new BigNumber(180_000_000_000), weight: new BigNumber(18_585_927_287) };
const PAID_AMOUNT = 1_535_000;
const PAYMENT_HEIGHT = 88_725_579;
const PAYMENT_TIME = 1_796_851_335_000;
const ORDER_TIME = PAYMENT_TIME - 27_000;
const PAYMENT_EXPIRY = PAYMENT_TIME + 5 * 60_000;

const DAY_MS = 24 * 60 * 60 * 1000;

const rentPaidIn = (
  payCoin: "USDT" | "TRX",
  terms: Partial<RentDeliveryTerms> = {},
): RentToDeliver => ({
  orderId: "order-1",
  payerAddress: ACCOUNT,
  receiverAddress: ACCOUNT,
  paymentTxId: PAYMENT_ID,
  terms: {
    orderedAt: ORDER_TIME,
    paymentExpiresAt: PAYMENT_EXPIRY,
    expectedEnergy: 15_000n,
    rentalSeconds: 600,
    payment: { payCoin, payee: PAYEE_HEX, amount: BigInt(PAID_AMOUNT) },
    ...terms,
  },
});

type ChainTransaction = { tx: BlockTransactionAPI; info: TransactionInfoTronAPI };

const transaction = (
  txID: string,
  type: string,
  value: Record<string, unknown>,
  {
    contractRet = "SUCCESS",
    blockNumber = PAYMENT_HEIGHT,
    ...info
  }: { contractRet?: string } & Partial<TransactionInfoTronAPI> = {},
): ChainTransaction => ({
  tx: {
    txID,
    raw_data_hex: "",
    raw_data: { contract: [{ type, parameter: { value, type_url: "" } }] },
    ret: [{ contractRet }],
  } as unknown as BlockTransactionAPI,
  info: { id: txID, blockNumber, blockTimeStamp: PAYMENT_TIME, ...info },
});

const trxPayment = (
  value: Record<string, unknown> = {},
  overrides: { contractRet?: string } & Partial<TransactionInfoTronAPI> = {},
) =>
  transaction(
    PAYMENT_ID,
    "TransferContract",
    { owner_address: ACCOUNT_HEX, to_address: PAYEE_HEX, amount: PAID_AMOUNT, ...value },
    { fee: 267_000, ...overrides },
  );

const word = (hex: string) => hex.padStart(64, "0");
const transferLog = ({ contract = USDT_HEX, to = PAYEE_HEX, amount = PAID_AMOUNT } = {}) => ({
  address: contract.slice(2),
  topics: [TRC20_TRANSFER_EVENT_TOPIC, word(ACCOUNT_HEX.slice(2)), word(to.slice(2))],
  data: word(amount.toString(16)),
});

const usdtPayment = (overrides: Partial<TransactionInfoTronAPI> = {}) =>
  transaction(
    PAYMENT_ID,
    "TriggerSmartContract",
    { owner_address: ACCOUNT_HEX, contract_address: USDT_HEX },
    { receipt: { result: "SUCCESS" }, log: [transferLog()], ...overrides },
  );

const delegation = (
  txID: string = DELEGATION_ID,
  value: Record<string, unknown> = {},
  overrides: { contractRet?: string } & Partial<TransactionInfoTronAPI> = {},
) =>
  transaction(
    txID,
    "DelegateResourceContract",
    {
      owner_address: OTHER_HEX,
      receiver_address: ACCOUNT_HEX,
      resource: "ENERGY",
      balance: DELEGATED_SUN,
      ...value,
    },
    { blockNumber: PAYMENT_HEIGHT + 1, ...overrides },
  );

function givenChain(head: ChainTransaction[], finalized: ChainTransaction[] = []): void {
  const chain: Record<ChainState, ChainTransaction[]> = { head, finalized };
  const find = (txId: string, state: ChainState = "head") =>
    chain[state].find(({ tx }) => tx.txID === txId);
  jest
    .mocked(getTransactionById)
    .mockImplementation(async (_logger, _config, txId, state) => find(txId, state)?.tx);
  jest
    .mocked(getTransactionInfoById)
    .mockImplementation(async (_logger, _config, txId, state) => find(txId, state)?.info);
  jest
    .mocked(isTransactionUnknown)
    .mockImplementation(async (_logger, _config, txId, state) => !find(txId, state));
}

const givenOrder = (pledgeHashes: (string | undefined)[], overrides = {}) =>
  mockTradeInfo.mockResolvedValue({
    orderId: "order-1",
    pledgeNum: 15_000,
    orderStatus: "complete",
    pledgeTxIds: pledgeHashes.map(pledgeHash => ({ pledgeHash })),
    ...overrides,
  });

beforeEach(() => {
  jest.resetAllMocks();
  mockTotals.mockResolvedValue(TOTALS);
  givenOrder([DELEGATION_ID]);
});

describe("readRentPayment", () => {
  it("is paid once the exact TRX transfer is on chain, with what it burned", async () => {
    givenChain([trxPayment()]);

    await expect(readRentPayment(logger, config, rentPaidIn("TRX"))).resolves.toEqual({
      status: "paid",
      blockHeight: PAYMENT_HEIGHT,
      blockTime: PAYMENT_TIME,
      fee: 267_000n,
    });
  });

  it("is paid once the USDT transfer event is on chain", async () => {
    givenChain([usdtPayment()]);

    await expect(readRentPayment(logger, config, rentPaidIn("USDT"))).resolves.toMatchObject({
      status: "paid",
      fee: 0n,
    });
  });

  it.each([
    ["the payment isn't on chain", "TRX" as const, []],
    ["another payee was paid", "TRX" as const, [trxPayment({ to_address: OTHER_HEX })]],
    ["another payer paid", "TRX" as const, [trxPayment({ owner_address: OTHER_HEX })]],
    ["another amount was paid", "TRX" as const, [trxPayment({ amount: PAID_AMOUNT - 1 })]],
    ["the receipt names another transaction", "TRX" as const, [trxPayment({}, { id: "ab" })]],
    ["the receipt has no block", "TRX" as const, [trxPayment({}, { blockNumber: null as never })]],
    [
      "the USDT receipt says nothing of the result",
      "USDT" as const,
      [usdtPayment({ receipt: {} })],
    ],
    ["the USDT payment moved no token", "USDT" as const, [usdtPayment({ log: [] })]],
    [
      "another token was moved",
      "USDT" as const,
      [usdtPayment({ log: [transferLog({ contract: OTHER_HEX })] })],
    ],
    [
      "another amount of USDT was moved",
      "USDT" as const,
      [usdtPayment({ log: [transferLog({ amount: PAID_AMOUNT - 1 })] })],
    ],
    [
      "USDT went to another payee",
      "USDT" as const,
      [usdtPayment({ log: [transferLog({ to: OTHER_HEX })] })],
    ],
  ])("is unknown when %s", async (_label, payCoin, head) => {
    givenChain(head);

    await expect(readRentPayment(logger, config, rentPaidIn(payCoin))).resolves.toEqual({
      status: "unknown",
    });
  });

  it("is unknown while the node gives no result for it", async () => {
    const pending = trxPayment();
    givenChain([{ ...pending, tx: { ...pending.tx, ret: undefined } }]);

    await expect(readRentPayment(logger, config, rentPaidIn("TRX"))).resolves.toEqual({
      status: "unknown",
    });
  });

  it("is failed only once its failure is finalized", async () => {
    const reverted = trxPayment({}, { contractRet: "OUT_OF_ENERGY" });
    givenChain([reverted]);
    await expect(readRentPayment(logger, config, rentPaidIn("TRX"))).resolves.toEqual({
      status: "unknown",
    });

    givenChain([reverted], [reverted]);
    await expect(readRentPayment(logger, config, rentPaidIn("TRX"))).resolves.toEqual({
      status: "failed",
    });
  });
});

describe("readRentDelivery", () => {
  const rent = rentPaidIn("TRX");

  it("is delivered by the delegation Tronify lists for the order", async () => {
    givenChain([trxPayment(), delegation()]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toMatchObject({
      payment: { status: "paid" },
      delivered: true,
      delegationIds: [DELEGATION_ID],
    });
  });

  const SECOND_ID = "ab".repeat(32);

  it("adds up the delegations of one order", async () => {
    const half = { balance: DELEGATED_SUN / 2 };
    givenOrder([DELEGATION_ID, SECOND_ID]);
    givenChain([trxPayment(), delegation(DELEGATION_ID, half), delegation(SECOND_ID, half)]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toMatchObject({
      delivered: true,
      delegationIds: [DELEGATION_ID, SECOND_ID],
    });
  });

  it.each([
    [true, "just above", 1_533_339_002],
    [false, "just below", 1_533_339_001],
  ])("has delivered: %s for energy %s 99%% of the order", async (delivered, _label, balance) => {
    givenChain([trxPayment(), delegation(DELEGATION_ID, { balance })]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toMatchObject({ delivered });
  });

  const half = delegation(DELEGATION_ID, { balance: DELEGATED_SUN / 2 });
  it.each([
    [
      "the energy went to another account",
      delegation(DELEGATION_ID, { receiver_address: OTHER_HEX }),
    ],
    ["bandwidth was delegated", delegation(DELEGATION_ID, { resource: undefined })],
    ["the delegation failed", delegation(DELEGATION_ID, {}, { contractRet: "REVERT" })],
    [
      "the delegation is older than the order",
      delegation(DELEGATION_ID, {}, { blockTimeStamp: ORDER_TIME - 3_000 }),
    ],
    [
      "the delegation is in the last block before the order",
      delegation(DELEGATION_ID, {}, { blockTimeStamp: ORDER_TIME }),
    ],
    ["the delegation is too small", half],
    [
      "the listed id is another kind of transaction",
      transaction(DELEGATION_ID, "TransferContract", {}),
    ],
  ])("is not delivered when %s", async (_label, listed) => {
    givenChain([trxPayment(), listed]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toMatchObject({
      delivered: false,
      delegationIds: [],
    });
  });

  it("is delivered by a later block, even a lower one that replaced the order's", async () => {
    const replaced = { blockNumber: PAYMENT_HEIGHT - 10, blockTimeStamp: ORDER_TIME + 3_000 };
    givenChain([trxPayment(), delegation(DELEGATION_ID, {}, replaced)]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toMatchObject({
      delivered: true,
    });
  });

  it("counts a delegation once, however Tronify repeats its id", async () => {
    givenOrder([DELEGATION_ID, DELEGATION_ID.toUpperCase()]);
    givenChain([trxPayment(), half]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toMatchObject({
      delivered: false,
    });
  });

  it("ignores a delegation that proved another payment", async () => {
    givenChain([trxPayment(), delegation()]);

    await expect(
      readRentDelivery(logger, config, rent, { claimedElsewhere: [DELEGATION_ID] }),
    ).resolves.toMatchObject({ delivered: false });
  });

  it("needs the energy of the payment too when the order was paid in USDT", async () => {
    givenOrder([DELEGATION_ID], { pledgeNum: undefined });
    givenChain([usdtPayment(), delegation()]);

    await expect(
      readRentDelivery(logger, config, rentPaidIn("USDT", { expectedEnergy: 79_400n })),
    ).resolves.toMatchObject({ payment: { status: "paid" }, delivered: false });
  });

  it("needs all Tronify says it sold, when that is more than expected", async () => {
    givenOrder([DELEGATION_ID], { pledgeNum: 32_000 });
    givenChain([trxPayment(), delegation()]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toMatchObject({
      delivered: false,
    });
  });

  it.each([
    ["Tronify doesn't know the order", () => mockTradeInfo.mockResolvedValue(undefined)],
    ["Tronify lists no delegation", () => givenOrder([])],
    ["Tronify lists an unreadable id", () => givenOrder([undefined, "0x12"])],
    ["the network totals are missing", () => mockTotals.mockResolvedValue(undefined)],
  ])("is not delivered when %s", async (_label, given) => {
    given();
    givenChain([trxPayment(), delegation()]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toMatchObject({
      delivered: false,
    });
  });

  it("asks Tronify nothing before the payment is on chain", async () => {
    givenChain([delegation()]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toEqual({
      payment: { status: "unknown" },
      delivered: false,
      delegationIds: [],
    });
    expect(mockTradeInfo).not.toHaveBeenCalled();
  });

  it("still tells the payment apart while Tronify can't be read", async () => {
    mockTradeInfo.mockRejectedValue(new Error("Tronify down"));
    givenChain([trxPayment(), delegation()]);

    await expect(readRentDelivery(logger, config, rent)).resolves.toMatchObject({
      payment: { status: "paid" },
      delivered: false,
    });
  });

  describe("proven before", () => {
    const proven = [DELEGATION_ID, SECOND_ID];
    const givenUnreadable = (txId: string) => {
      const read = jest.mocked(getTransactionById).getMockImplementation()!;
      jest
        .mocked(getTransactionById)
        .mockImplementation(async (...args) =>
          args[2] === txId ? Promise.reject(new Error("node down")) : read(...args),
        );
    };
    afterEach(() => expect(mockTradeInfo).not.toHaveBeenCalled());

    it("holds while the chain has its delegations", async () => {
      givenChain([trxPayment(), delegation(), delegation(SECOND_ID)]);

      await expect(readRentDelivery(logger, config, rent, { proven })).resolves.toMatchObject({
        delivered: true,
        delegationIds: proven,
      });
    });

    it.each([
      ["and the others are there", () => {}],
      ["even while another one can't be read", () => givenUnreadable(SECOND_ID)],
    ])("is taken back once a delegation is gone, %s", async (_label, given) => {
      givenChain([trxPayment(), delegation(SECOND_ID)]);
      given();

      await expect(readRentDelivery(logger, config, rent, { proven })).resolves.toMatchObject({
        payment: { status: "paid" },
        delivered: false,
        delegationIds: [],
      });
    });

    it("gives no answer when a delegation can't be read and none is seen gone", async () => {
      givenChain([trxPayment(), delegation(), delegation(SECOND_ID)]);
      givenUnreadable(SECOND_ID);

      await expect(readRentDelivery(logger, config, rent, { proven })).rejects.toThrow("node down");
    });
  });
});

describe("readRentSettlement", () => {
  const rent = rentPaidIn("TRX");
  const settlement = (proofIds: string[] = [], of = rent) =>
    readRentSettlement(logger, config, of, proofIds);
  const finalizedHeadAt = (time: number) =>
    jest
      .mocked(getLastBlock)
      .mockImplementation(async (_logger, _config, state) =>
        state === "finalized"
          ? { height: 1, hash: "", time: new Date(time) }
          : { height: 2, hash: "", time: new Date(time + 365 * DAY_MS) },
      );

  beforeEach(() => {
    givenOrder([], { orderStatus: "wait_sale" });
    finalizedHeadAt(PAYMENT_TIME + 60_000);
  });

  it("says so once the payment's failure is finalized", async () => {
    givenChain([], [trxPayment({}, { contractRet: "REVERT" })]);

    await expect(settlement()).resolves.toBe("paymentFailed");
  });

  it("is settled once the payment and its delegations are finalized", async () => {
    givenChain([], [trxPayment(), delegation()]);

    await expect(settlement([DELEGATION_ID])).resolves.toBe("settled");
  });

  it.each([
    ["the payment is only at the head", [trxPayment(), delegation()], [delegation()]],
    ["the delegation is only at the head", [trxPayment(), delegation()], [trxPayment()]],
    [
      "the finalized delegation failed",
      [trxPayment(), delegation()],
      [trxPayment(), delegation(DELEGATION_ID, {}, { contractRet: "REVERT" })],
    ],
  ])("stays open while %s", async (_label, head, finalized) => {
    givenChain(head, finalized);

    await expect(settlement([DELEGATION_ID])).resolves.toBe("open");
  });

  it("stays open while one of several delegations isn't finalized", async () => {
    givenChain([], [trxPayment(), delegation()]);

    await expect(settlement([DELEGATION_ID, "ab".repeat(32)])).resolves.toBe("open");
  });

  it("stays open when the payment is finalized and nothing proved a delivery yet", async () => {
    givenChain([], [trxPayment(), delegation()]);

    await expect(settlement([])).resolves.toBe("open");
  });

  it.each(["complete", "refund_complete"])(
    "is settled once Tronify closed the paid order as %s",
    async orderStatus => {
      givenOrder([], { orderStatus });
      givenChain([], [trxPayment()]);

      await expect(settlement()).resolves.toBe("settled");
    },
  );

  it.each([
    ["8 days", 600, 8 * DAY_MS],
    ["the rental when it is longer", 30 * 86_400, 30 * DAY_MS],
  ])("is settled %s after the payment, in chain time", async (_label, rentalSeconds, lifetime) => {
    mockTradeInfo.mockRejectedValue(new Error("Tronify down"));
    givenChain([], [trxPayment()]);
    const longRent = rentPaidIn("TRX", { rentalSeconds });

    finalizedHeadAt(PAYMENT_TIME + lifetime - 1);
    await expect(settlement([], longRent)).resolves.toBe("open");

    finalizedHeadAt(PAYMENT_TIME + lifetime);
    await expect(settlement([], longRent)).resolves.toBe("settled");
  });

  it.each([
    ["open", "wait_sale", 0],
    ["settled", "complete", 0],
    ["settled", "wait_sale", 8 * DAY_MS],
  ])(
    "is %s when a delegation can't be read, the order is %s and %d ms passed",
    async (expected, orderStatus, age) => {
      givenChain([], [trxPayment()]);
      givenOrder([], { orderStatus });
      finalizedHeadAt(PAYMENT_TIME + age);
      const findPayment = jest.mocked(getTransactionById).getMockImplementation()!;
      jest.mocked(getTransactionById).mockImplementation(async (...args) => {
        if (args[2] === DELEGATION_ID) throw new Error("node down");
        return findPayment(...args);
      });

      await expect(settlement([DELEGATION_ID])).resolves.toBe(expected);
    },
  );

  describe("of a payment no finalized block shows", () => {
    const TOO_LATE_TO_PAY = PAYMENT_EXPIRY + 10 * 60_000;

    beforeEach(() => {
      givenChain([]);
      givenOrder([], { orderStatus: "timeout" });
      finalizedHeadAt(TOO_LATE_TO_PAY);
    });

    it("is never paid from 10 minutes after the payment's expiry, in chain time", async () => {
      finalizedHeadAt(TOO_LATE_TO_PAY - 1);
      await expect(settlement()).resolves.toBe("open");

      finalizedHeadAt(TOO_LATE_TO_PAY);
      await expect(settlement()).resolves.toBe("neverPaid");
    });

    it.each([
      ["another status", () => givenOrder([], { orderStatus: "wait_sale" })],
      ["no status", () => givenOrder([], { orderStatus: undefined })],
      ["nothing of the order", () => mockTradeInfo.mockResolvedValue(undefined)],
      ["nothing at all", () => mockTradeInfo.mockRejectedValue(new Error("Tronify down"))],
    ])("stays open while Tronify tells %s", async (_label, given) => {
      given();

      await expect(settlement()).resolves.toBe("open");
    });

    it.each(["head", "finalized"] as const)(
      "stays open while the %s knows anything of the payment",
      async state => {
        jest
          .mocked(isTransactionUnknown)
          .mockImplementation(async (_logger, _config, _txId, asked) => asked !== state);

        await expect(settlement()).resolves.toBe("open");
      },
    );

    it("stays open for a payment id no node can look up", async () => {
      await expect(settlement([], { ...rent, paymentTxId: "txA" })).resolves.toBe("open");
    });

    it("stays open while the finalized block has no time", async () => {
      jest.mocked(getLastBlock).mockResolvedValue({ height: 1, hash: "" });

      await expect(settlement()).resolves.toBe("open");
    });

    it("gives no answer while the payment can't be looked up", async () => {
      jest.mocked(isTransactionUnknown).mockRejectedValue(new Error("node down"));

      await expect(settlement()).rejects.toThrow("node down");
    });

    it("looks for the payment and the order only after the finalized block", async () => {
      const reads: string[] = [];
      jest.mocked(getLastBlock).mockImplementation(async () => {
        await Promise.resolve();
        reads.push("block");
        return { height: 1, hash: "", time: new Date(TOO_LATE_TO_PAY) };
      });
      jest.mocked(isTransactionUnknown).mockImplementation(async () => {
        reads.push("payment");
        return true;
      });
      mockTradeInfo.mockImplementation(async () => {
        reads.push("order");
        return { orderId: "order-1", orderStatus: "timeout" };
      });

      await settlement();

      expect(reads[0]).toBe("block");
      expect(reads.slice(1).sort()).toEqual(["order", "payment", "payment"]);
    });

    it.each([
      ["8 days", 600, 8 * DAY_MS],
      ["the rental when it is longer", 30 * 86_400, 30 * DAY_MS],
    ])("is settled %s later, whatever Tronify tells", async (_label, rentalSeconds, lifetime) => {
      mockTradeInfo.mockRejectedValue(new Error("Tronify down"));
      const longRent = rentPaidIn("TRX", { rentalSeconds });

      finalizedHeadAt(TOO_LATE_TO_PAY + lifetime - 1);
      await expect(settlement([], longRent)).resolves.toBe("open");

      finalizedHeadAt(TOO_LATE_TO_PAY + lifetime);
      await expect(settlement([], longRent)).resolves.toBe("settled");
    });
  });
});
