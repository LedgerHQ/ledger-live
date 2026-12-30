import type { Logger } from "@ledgerhq/coin-module-framework/config";
import { delay } from "@ledgerhq/coin-module-framework/promises";
import BigNumber from "bignumber.js";
import type { TronCoinConfig } from "../../config";
import {
  fetchTronAccountNativeTxsPage,
  findBlock,
  getCurrentBandwidthPrice,
  getDatedTrc20Balance,
  getDatedTrxBalance,
  getTransactionById,
  getTransactionInfoById,
  getTronAccountNetwork,
  triggerConstantContract,
} from "../../network";
import { encode58Check } from "../../network/format";
import type { BlockTransactionAPI, TransactionInfoTronAPI } from "../../network/types";
import type { TrongridTxInfo } from "../../types";
import {
  checkSponsoredTransfer,
  isBurnApproved,
  type SponsoredTransferApproval,
  type SponsoredTransferToCheck,
} from "../transferPreflight";

jest.mock("../../network", () => ({
  ...jest.requireActual("../../network"),
  fetchTronAccountNativeTxsPage: jest.fn(),
  findBlock: jest.fn(),
  getCurrentBandwidthPrice: jest.fn(),
  getDatedTrc20Balance: jest.fn(),
  getDatedTrxBalance: jest.fn(),
  getTransactionById: jest.fn(),
  getTransactionInfoById: jest.fn(),
  getTronAccountNetwork: jest.fn(),
  triggerConstantContract: jest.fn(),
}));

jest.mock("@ledgerhq/coin-module-framework/promises", () => ({
  ...jest.requireActual("@ledgerhq/coin-module-framework/promises"),
  delay: jest.fn(),
}));

const logger: Logger = jest.fn();
const config = {} as TronCoinConfig;

const ACCOUNT = "TGZWHs5PSSkg5o1jEqBEGoVmKByKqko7NM";
const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const OTHER_CONTRACT = "TF17BgPaZYbz8oxbjhriubPDsA7ArKoLX3";

const PRICE = 1000;
const ENERGY_NEEDED = 14_650;
const TRANSFER_BURN = 350_000n;
const AMOUNT = 1_000_000n;
const PAYMENT_HEIGHT = 88_725_579;
const PAYMENT_TIME = 1_796_851_335_000;
const PREVIOUS_BLOCK_TIME = PAYMENT_TIME - 3000;
const ORDER_TIME = PAYMENT_TIME - 27_000;

// A USDT transfer broadcast on mainnet on 2026-06-05.
const CRAFTED = {
  rawDataHex:
    "0a028ed022087280df3dd121c50c40b0b4cfd1e9335aae01081f12a9010a31747970652e676f6f676c65617069732e636f6d2f70726f746f636f6c2e54726967676572536d617274436f6e747261637412740a1541f71b647cb5b87f7393217111d80a909c2f7e1650121541a614f803b6fd780986a42c78ec9c7f77e6ded13c2244a9059cbb00000000000000000000000029228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe000000000000000000000000000000000000000000000000000000000032c56270b092bac0e933900180c2d72f",
  sender: encode58Check("41f71b647cb5b87f7393217111d80a909c2f7e1650"),
  recipient: encode58Check("4129228e5d382b7a2c2a0dbc05e6d6507f4dbb3bbe"),
  amount: 0x32c562n,
};

const paidInTrx = (
  overrides: Partial<SponsoredTransferApproval> = {},
): SponsoredTransferApproval => ({
  payCoin: "TRX",
  rentApproved: 1_535_000n,
  rentPaid: 1_535_000n,
  networkFees: { rentPayment: 270_000n, transfer: TRANSFER_BURN },
  topUp: { total: 0n, forPayment: 0n },
  payment: { blockHeight: PAYMENT_HEIGHT, blockTime: PAYMENT_TIME, fee: 270_000n },
  ...overrides,
});

/** A 0.8 TRX top-up covers both 0.35 TRX burns. */
const paidInUsdt = (
  overrides: Partial<SponsoredTransferApproval> = {},
): SponsoredTransferApproval => ({
  payCoin: "USDT",
  rentApproved: 1_767_013n,
  rentPaid: 1_767_013n,
  networkFees: { rentPayment: 0n, transfer: 0n },
  topUp: { total: 800_000n, forPayment: 350_000n },
  payment: { blockHeight: PAYMENT_HEIGHT, blockTime: PAYMENT_TIME, fee: 350_000n },
  ...overrides,
});

describe("isBurnApproved", () => {
  const withPaymentFee = (approval: SponsoredTransferApproval, fee: bigint) => ({
    ...approval,
    payment: { ...approval.payment, fee },
  });

  it.each([
    ["TRX: what Review showed", paidInTrx(), 350_000n],
    ["TRX: plus what the payment didn't burn", withPaymentFee(paidInTrx(), 0n), 620_000n],
    ["TRX: plus what the rent cost less", paidInTrx({ rentPaid: 1_435_000n }), 450_000n],
    [
      "TRX: unchanged by a payment above its share",
      withPaymentFee(paidInTrx(), 900_000n),
      350_000n,
    ],
    [
      "TRX: unchanged by a rent above the one approved",
      paidInTrx({ rentPaid: 1_600_000n }),
      350_000n,
    ],
    ["USDT: what the top-up has left", paidInUsdt(), 450_000n],
    [
      "USDT: all the top-up when the payment burned nothing",
      withPaymentFee(paidInUsdt(), 0n),
      800_000n,
    ],
    [
      "USDT: unchanged by a payment above the top-up's share",
      withPaymentFee(paidInUsdt(), 900_000n),
      450_000n,
    ],
    [
      "USDT: a 0.5 TRX top-up and the 0.2 TRX Review showed",
      paidInUsdt({
        networkFees: { rentPayment: 0n, transfer: 200_000n },
        topUp: { total: 500_000n, forPayment: 350_000n },
      }),
      350_000n,
    ],
    [
      "USDT: a 0.2 TRX top-up, all of it for the payment",
      paidInUsdt({
        networkFees: { rentPayment: 150_000n, transfer: 350_000n },
        topUp: { total: 200_000n, forPayment: 200_000n },
      }),
      350_000n,
    ],
  ])("approves up to, and no more than, %s", (_label, approval, limit) => {
    expect(isBurnApproved(limit, approval, approval.topUp.total)).toBe(true);
    expect(isBurnApproved(limit + 1n, approval, approval.topUp.total)).toBe(false);
  });

  it.each([
    ["none of the top-up arrived", 0n, 0n],
    ["only the payment's share arrived", 350_000n, 0n],
    ["half the rest arrived", 575_000n, 225_000n],
    ["more than promised arrived", 2_000_000n, 450_000n],
  ])("counts only the top-up that arrived when %s", (_label, arrived, limit) => {
    const approval = paidInUsdt();

    expect(isBurnApproved(limit, approval, arrived)).toBe(true);
    expect(isBurnApproved(limit + 1n, approval, arrived)).toBe(false);
  });

  it("takes from the user's TRX what the payment burned without the top-up", () => {
    const approval = paidInUsdt({
      networkFees: { rentPayment: 350_000n, transfer: 350_000n },
      topUp: { total: 800_000n, forPayment: 350_000n },
    });

    expect(isBurnApproved(350_000n, approval, 0n)).toBe(true);
    expect(isBurnApproved(350_001n, approval, 0n)).toBe(false);
  });
});

describe("checkSponsoredTransfer", () => {
  let clock: jest.SpyInstance;

  const transferWith = (
    overrides: Partial<SponsoredTransferToCheck> = {},
  ): SponsoredTransferToCheck => ({
    sender: ACCOUNT,
    recipient: ACCOUNT,
    tokenAddress: USDT,
    amount: AMOUNT,
    approval: paidInTrx(),
    otherPending: [],
    orderedAt: ORDER_TIME,
    ...overrides,
  });
  const check = (overrides?: Partial<SponsoredTransferToCheck>) =>
    checkSponsoredTransfer(logger, config, transferWith(overrides));

  const givenResources = ({
    energy = ENERGY_NEEDED,
    freeBandwidth = 0,
    stakedBandwidth = 0,
  } = {}) =>
    jest.mocked(getTronAccountNetwork).mockResolvedValue({
      family: "tron",
      freeNetUsed: new BigNumber(0),
      freeNetLimit: new BigNumber(freeBandwidth),
      netUsed: new BigNumber(0),
      netLimit: new BigNumber(stakedBandwidth),
      energyUsed: new BigNumber(0),
      energyLimit: new BigNumber(energy),
    });
  const givenTrx = (balance: bigint, asOf: number | undefined = PREVIOUS_BLOCK_TIME) =>
    jest
      .mocked(getDatedTrxBalance)
      .mockResolvedValue({ balance: new BigNumber(balance.toString()), asOf });
  const givenToken = (balance: bigint, asOf: number | undefined = PAYMENT_TIME) =>
    jest
      .mocked(getDatedTrc20Balance)
      .mockResolvedValue({ balance: new BigNumber(balance.toString()), asOf });
  const transferIn = (value: bigint, overrides: Partial<TrongridTxInfo> = {}): TrongridTxInfo => ({
    txID: "top-up",
    date: new Date(PAYMENT_TIME),
    type: "TransferContract",
    from: OTHER_CONTRACT,
    to: ACCOUNT,
    value: new BigNumber(value.toString()),
    hasFailed: false,
    ...overrides,
  });
  const givenTransfersIn = (...txs: TrongridTxInfo[]) =>
    jest.mocked(fetchTronAccountNativeTxsPage).mockResolvedValue({ rawTimestamps: [], txs });

  beforeEach(() => {
    jest.resetAllMocks();
    let now = PAYMENT_TIME;
    clock = jest.spyOn(Date, "now").mockImplementation(() => now);
    jest.mocked(delay).mockImplementation(async ms => {
      now += ms;
    });
    jest.mocked(getCurrentBandwidthPrice).mockResolvedValue(PRICE);
    jest.mocked(triggerConstantContract).mockResolvedValue({ energy_used: ENERGY_NEEDED });
    jest
      .mocked(findBlock)
      .mockImplementation(async (_logger, _config, height) =>
        height === PAYMENT_HEIGHT - 1
          ? { height, hash: "", time: new Date(PREVIOUS_BLOCK_TIME) }
          : null,
      );
    givenResources();
    givenTrx(TRANSFER_BURN);
    givenToken(AMOUNT);
    givenTransfersIn(transferIn(800_000n));
  });

  afterEach(() => clock.mockRestore());

  it("is ready with exactly the energy, TRX and token the transfer takes", async () => {
    await expect(check()).resolves.toEqual({ status: "ready", burn: TRANSFER_BURN });
  });

  it.each(["freeBandwidth", "stakedBandwidth"])(
    "burns nothing when %s covers the whole transfer",
    async pool => {
      givenResources({ [pool]: 350 });
      givenTrx(0n);

      await expect(check()).resolves.toEqual({ status: "ready", burn: 0n });
    },
  );

  it("burns for the whole transfer when no pool covers it alone", async () => {
    givenResources({ freeBandwidth: 349, stakedBandwidth: 349 });

    await expect(check()).resolves.toEqual({ status: "ready", burn: TRANSFER_BURN });
  });

  it("sizes the crafted transfer by its bytes", async () => {
    givenToken(CRAFTED.amount);

    await expect(check(CRAFTED)).resolves.toEqual({ status: "ready", burn: 345_000n });
  });

  it.each([
    ["sender", { sender: ACCOUNT }],
    ["recipient", { recipient: ACCOUNT }],
    ["token", { tokenAddress: OTHER_CONTRACT }],
    ["amount", { amount: CRAFTED.amount - 1n }],
  ])("rejects a crafted transfer with another %s than the approved one", async (_label, other) => {
    await expect(check({ ...CRAFTED, ...other })).rejects.toThrow(/isn't the approved one/);
  });

  it("rejects a crafted transfer without any bytes", async () => {
    await expect(check({ rawDataHex: "" })).rejects.toThrow(/isn't the approved one/);
  });

  it("is blocked one energy short, whatever the TRX", async () => {
    givenResources({ energy: ENERGY_NEEDED - 1 });
    givenTrx(1_000_000_000n);

    await expect(check()).resolves.toEqual({ status: "blocked", reason: "energy" });
  });

  it("is blocked when bandwidth got dearer than Review showed", async () => {
    jest.mocked(getCurrentBandwidthPrice).mockResolvedValue(PRICE + 1);
    givenTrx(1_000_000_000n);

    await expect(check()).resolves.toEqual({ status: "blocked", reason: "fee" });
  });

  it("is blocked without a bandwidth price", async () => {
    jest.mocked(getCurrentBandwidthPrice).mockResolvedValue(undefined);

    await expect(check()).resolves.toEqual({ status: "blocked", reason: "unreadable" });
  });

  it("is blocked when the transfer can't be simulated", async () => {
    jest.mocked(triggerConstantContract).mockRejectedValue(new Error("node down"));

    await expect(check()).resolves.toEqual({ status: "blocked", reason: "unreadable" });
  });

  it("names the token when its balance is what fails the simulation", async () => {
    jest.mocked(triggerConstantContract).mockResolvedValue({ result: { result: false } });
    givenToken(AMOUNT - 1n);

    await expect(check()).resolves.toEqual({ status: "blocked", reason: "token" });
  });

  it.each([
    ["trx", () => givenTrx(TRANSFER_BURN - 1n)],
    ["token", () => givenToken(AMOUNT - 1n)],
  ])(
    "is blocked one unit of %s short, without waiting once the payment shows",
    async (reason, given) => {
      given();

      await expect(check()).resolves.toEqual({ status: "blocked", reason });
      expect(delay).not.toHaveBeenCalled();
    },
  );

  describe("with another pending operation", () => {
    const PENDING_ID = "cd".repeat(32);
    const debits = [
      ["trx", { trx: 1n, token: 0n }],
      ["token", { trx: 0n, token: 1n }],
    ] as const;

    const givenIncluded = (info: Partial<TransactionInfoTronAPI>) => {
      jest
        .mocked(getTransactionById)
        .mockResolvedValue({ txID: PENDING_ID } as BlockTransactionAPI);
      jest
        .mocked(getTransactionInfoById)
        .mockResolvedValue({ id: PENDING_ID, ...info } as TransactionInfoTronAPI);
    };

    it.each(debits)("leaves out the %s it still takes", async (reason, debit) => {
      await expect(check({ otherPending: [{ txId: PENDING_ID, ...debit }] })).resolves.toEqual({
        status: "blocked",
        reason,
      });
    });

    it.each(debits)(
      "counts the %s as already taken once a block includes it",
      async (_r, debit) => {
        givenIncluded({ blockNumber: 1, blockTimeStamp: 1 });

        await expect(
          check({ otherPending: [{ txId: PENDING_ID, ...debit }] }),
        ).resolves.toMatchObject({ status: "ready" });
      },
    );

    it.each([
      ["it has no id", undefined, () => givenIncluded({ blockNumber: 1, blockTimeStamp: 1 })],
      ["no block includes it", PENDING_ID, () => givenIncluded({})],
      [
        "its lookup fails",
        PENDING_ID,
        () => jest.mocked(getTransactionById).mockRejectedValue(new Error("node down")),
      ],
    ])("still leaves it out when %s", async (_label, txId, given) => {
      given();

      await expect(check({ otherPending: [{ txId, trx: 1n, token: 0n }] })).resolves.toEqual({
        status: "blocked",
        reason: "trx",
      });
    });
  });

  const STALE = PREVIOUS_BLOCK_TIME - 1;

  it("needs no proof when the balance covers the transfer and the payment too", async () => {
    givenTrx(TRANSFER_BURN + 270_000n + 1_535_000n, STALE);

    await expect(check()).resolves.toMatchObject({ status: "ready" });
    expect(delay).not.toHaveBeenCalled();
    expect(findBlock).not.toHaveBeenCalled();
  });

  it("reads a stale balance again until it includes the payment", async () => {
    const before = TRANSFER_BURN + 1_535_000n;
    givenTrx(TRANSFER_BURN - 1n);
    jest
      .mocked(getDatedTrxBalance)
      .mockResolvedValueOnce({ balance: new BigNumber(before.toString()), asOf: STALE });

    await expect(check()).resolves.toEqual({ status: "blocked", reason: "trx" });
    expect(delay).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["is stale", STALE],
    ["has no date", undefined],
  ])("uses the balance as read after 15 s when it %s", async (_label, asOf) => {
    jest
      .mocked(getDatedTrxBalance)
      .mockResolvedValue({ balance: new BigNumber(TRANSFER_BURN.toString()), asOf });

    await expect(check()).resolves.toMatchObject({ status: "ready" });
    expect(delay).toHaveBeenCalledTimes(5);
  });

  it.each([
    ["ready", TRANSFER_BURN],
    ["blocked", TRANSFER_BURN - 1n],
  ])("is %s by the last balance it read when later reads fail", async (status, balance) => {
    givenTrx(balance, STALE);
    jest
      .mocked(getDatedTrxBalance)
      .mockResolvedValueOnce({ balance: new BigNumber(balance.toString()), asOf: STALE })
      .mockRejectedValue(new Error("node down"));

    await expect(check()).resolves.toMatchObject({ status });
    expect(getDatedTrxBalance).toHaveBeenCalledTimes(5);
  });

  it("needs the first balance", async () => {
    jest.mocked(getDatedTrxBalance).mockRejectedValue(new Error("node down"));

    await expect(check()).rejects.toThrow("node down");
  });

  describe("with a node that stops answering", () => {
    const never = () => new Promise<never>(() => {});
    const elapsed = async (pending: Promise<unknown>) => {
      const startedAt = Date.now();
      let endedAt: number | undefined;
      void pending.then(() => {
        endedAt = Date.now();
      });
      await jest.advanceTimersByTimeAsync(60_000);
      return endedAt === undefined ? undefined : endedAt - startedAt;
    };
    const stale = { balance: new BigNumber(TRANSFER_BURN.toString()), asOf: STALE };
    const after = <T>(ms: number, value: T) =>
      new Promise<T>(resolve => setTimeout(() => resolve(value), ms));

    beforeEach(() => {
      clock.mockRestore();
      jest.useFakeTimers({ now: PAYMENT_TIME });
      jest.mocked(delay).mockImplementation(ms => after(ms, undefined));
    });
    afterEach(() => jest.useRealTimers());

    it("gives a proof lookup that never answers 15 s, and keeps reading the balance", async () => {
      jest.mocked(findBlock).mockImplementation(never);
      givenTrx(TRANSFER_BURN, STALE);
      const checked = check();

      await expect(elapsed(checked)).resolves.toBe(15_000);
      await expect(checked).resolves.toMatchObject({ status: "ready" });
      expect(jest.mocked(getDatedTrxBalance).mock.calls.length).toBeGreaterThan(1);
    });

    it("gives a second read that never answers what is left of the 15 s", async () => {
      jest.mocked(getDatedTrxBalance).mockResolvedValueOnce(stale).mockImplementation(never);
      const checked = check();

      await expect(elapsed(checked)).resolves.toBe(15_000);
      await expect(checked).resolves.toMatchObject({ status: "ready" });
    });

    it("counts the 15 s from the first balance", async () => {
      jest
        .mocked(getDatedTrxBalance)
        .mockImplementationOnce(() => after(7_000, stale))
        .mockResolvedValue(stale);

      await expect(elapsed(check())).resolves.toBe(22_000);
    });

    it.each([
      ["ready", TRANSFER_BURN],
      ["blocked", TRANSFER_BURN - 1n],
    ])("is %s by the last balance when the caller's own time ends first", async (status, trx) => {
      jest.mocked(findBlock).mockImplementation(never);
      jest
        .mocked(getDatedTrxBalance)
        .mockImplementation(() => after(25_000, { ...stale, balance: new BigNumber(`${trx}`) }));
      const checked = check({ answerBy: PAYMENT_TIME + 28_000 });

      await expect(elapsed(checked)).resolves.toBe(28_000);
      await expect(checked).resolves.toMatchObject({ status });
    });
  });

  describe("with the energy on the account and a USDT rent for the bandwidth", () => {
    const approval = paidInUsdt();

    beforeEach(() => {
      givenResources({ energy: ENERGY_NEEDED * 2 });
    });

    it("is blocked while the account has no TRX and no bandwidth", async () => {
      givenTrx(0n);

      await expect(check({ approval })).resolves.toEqual({ status: "blocked", reason: "trx" });
    });

    it("is ready once the top-up the payment left covers the burn", async () => {
      givenTrx(approval.topUp.total - approval.payment.fee);

      await expect(check({ approval })).resolves.toEqual({
        status: "ready",
        burn: TRANSFER_BURN,
      });
    });
  });

  it("counts a USDT rent against the USDT balance only", async () => {
    const approval = paidInUsdt();
    givenToken(AMOUNT + approval.rentPaid - 1n, PAYMENT_TIME - 1);
    givenTrx(TRANSFER_BURN + approval.payment.fee, STALE);

    await expect(check({ approval })).resolves.toMatchObject({ status: "ready" });
    expect(delay).toHaveBeenCalledTimes(5);
  });

  describe("paid in USDT, with a burn only the top-up covers", () => {
    const approval = paidInUsdt();

    it("is ready once the top-up arrived", async () => {
      await expect(check({ approval })).resolves.toEqual({ status: "ready", burn: TRANSFER_BURN });
      expect(fetchTronAccountNativeTxsPage).toHaveBeenCalledWith(logger, config, ACCOUNT, {
        limit: 50,
        minTimestamp: ORDER_TIME,
        order: "asc",
      });
    });

    it("is blocked on the fee while the top-up hasn't arrived", async () => {
      givenTransfersIn();
      givenTrx(1_000_000_000n);

      await expect(check({ approval })).resolves.toEqual({ status: "blocked", reason: "fee" });
    });

    it.each([
      ["a failed transfer", transferIn(800_000n, { hasFailed: true })],
      ["a transfer out", transferIn(800_000n, { from: ACCOUNT, to: OTHER_CONTRACT })],
      ["another contract", transferIn(800_000n, { type: "TriggerSmartContract" })],
    ])("doesn't take %s for the top-up", async (_label, tx) => {
      givenTransfersIn(tx);
      givenTrx(1_000_000_000n);

      await expect(check({ approval })).resolves.toEqual({ status: "blocked", reason: "fee" });
    });

    it("adds up a top-up that came in parts", async () => {
      givenTransfersIn(transferIn(400_000n), transferIn(400_000n, { txID: "second" }));

      await expect(check({ approval })).resolves.toMatchObject({ status: "ready" });
    });

    it("is blocked as unreadable when the transfers in can't be read", async () => {
      jest.mocked(fetchTronAccountNativeTxsPage).mockRejectedValue(new Error("TronGrid down"));

      await expect(check({ approval })).resolves.toEqual({
        status: "blocked",
        reason: "unreadable",
      });
    });

    it("never reads the transfers in for a rent paid in TRX", async () => {
      jest.mocked(getCurrentBandwidthPrice).mockResolvedValue(PRICE + 1);
      givenTrx(1_000_000_000n);

      await expect(check()).resolves.toEqual({ status: "blocked", reason: "fee" });
      expect(fetchTronAccountNativeTxsPage).not.toHaveBeenCalled();
    });

    it("doesn't read the transfers in when the burn needs no top-up", async () => {
      givenResources({ freeBandwidth: 350 });

      await expect(check({ approval })).resolves.toEqual({ status: "ready", burn: 0n });
      expect(fetchTronAccountNativeTxsPage).not.toHaveBeenCalled();
    });
  });

  it("doesn't count a USDT rent against another token", async () => {
    givenToken(AMOUNT, PAYMENT_TIME - 1);

    await expect(
      check({ approval: paidInUsdt(), tokenAddress: OTHER_CONTRACT }),
    ).resolves.toMatchObject({ status: "ready" });
    expect(delay).not.toHaveBeenCalled();
  });
});
