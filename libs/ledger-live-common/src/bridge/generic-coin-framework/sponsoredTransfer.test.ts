import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Account, Operation, SignedOperation, TokenAccount } from "@ledgerhq/types-live";
import {
  RENT,
  RENT_DELIVERED,
  RENT_PAID_ONLY,
  RENT_PAYMENT_UNKNOWN,
} from "../../flows/send/sponsored/fixtures/rent";
import { USDT_CONTRACT } from "../../flows/send/sponsored/fixtures/usdt";
import { getSponsoredCoinApi, type SponsoredCoinApi } from "./sponsored";
import {
  holdRent,
  markRentSubmitted,
  resetRentsForTests,
  setSignedTransfer,
  type RentedTransfer,
} from "./sponsoredRents";
import {
  SponsoredTransferBlockedError,
  SponsoredTransferUnresolvedError,
  TRANSFER_CHECK_TIMEOUT_MS,
  admitRentedTransfer,
  admitTransferToSign,
  isSponsoredTransferWithheld,
  withSponsoredBurn,
} from "./sponsoredTransfer";

jest.mock("./sponsored", () => ({ getSponsoredCoinApi: jest.fn() }));

const readRentDelivery = jest.fn();
const checkSponsoredTransfer = jest.fn();
const seam = { readRentDelivery, checkSponsoredTransfer } as unknown as SponsoredCoinApi;
const mockGetSponsoredCoinApi = jest.mocked(getSponsoredCoinApi);

const TRANSFER: RentedTransfer = {
  sender: "TPayer",
  recipient: "TRecipient",
  tokenAddress: USDT_CONTRACT,
  amount: 1_000_000n,
  approval: {
    payCoin: "USDT",
    rentApproved: 3_200_000n,
    rentPaid: 3_000_000n,
    networkFees: { rentPayment: 0n, transfer: 0n },
    topUp: { total: 800_000n, forPayment: 400_000n },
  },
};

const op = (hash: string, { type = "OUT", value = 0, fee = 0 } = {}) =>
  ({
    id: `op-${hash}`,
    hash,
    type,
    value: new BigNumber(value),
    fee: new BigNumber(fee),
  }) as Operation;

const accountWith = (native: Operation[], token: Operation[] = []): Account => ({
  ...genAccount("tron", { currency: getCryptoCurrencyById("tron") }),
  pendingOperations: native,
  subAccounts: [
    { id: "other", token: { contractAddress: "TOther" }, pendingOperations: [op("x")] },
    { id: "usdt", token: { contractAddress: USDT_CONTRACT }, pendingOperations: token },
  ] as unknown as TokenAccount[],
});
const account = accountWith([]);

const payRent = (transfer: RentedTransfer | null = TRANSFER) => {
  holdRent({ mainAccountId: account.id, rent: RENT, energyNeeded: 64_285n, transfer });
  markRentSubmitted(RENT.paymentTxId);
};

beforeEach(() => {
  jest.resetAllMocks();
  resetRentsForTests();
  mockGetSponsoredCoinApi.mockResolvedValue(seam);
  readRentDelivery.mockResolvedValue(RENT_DELIVERED);
  checkSponsoredTransfer.mockResolvedValue({ status: "ready", burn: 345_000n });
});

describe("admitRentedTransfer", () => {
  it("returns what the crafted transfer burns, checked against what was approved and paid", async () => {
    payRent();

    await expect(admitRentedTransfer(seam, account, "txA", "0a02")).resolves.toBe(345_000n);

    const { approval, ...transfer } = TRANSFER;
    expect(checkSponsoredTransfer).toHaveBeenCalledWith({
      ...transfer,
      rawDataHex: "0a02",
      answerBy: expect.any(Number),
      approval: { ...approval, payment: { blockHeight: 101, blockTime: 1_003_000, fee: 345_000n } },
      otherPending: [],
      orderedAt: RENT.terms.orderedAt,
    });
  });

  it("counts every other pending operation, but not the payment or the transfer sent before", async () => {
    payRent();
    setSignedTransfer("txA", {
      txId: "txC",
      signedOperation: {} as SignedOperation,
      sent: null,
    });
    const pending = accountWith(
      [op("txA", { type: "FEES", fee: 5 }), op("txD", { value: 10, fee: 1 }), op("", { value: 3 })],
      [op("txA", { value: 100 }), op("txC", { value: 200 }), op("txE", { value: 300 })],
    );

    await admitRentedTransfer(seam, pending, "txA", "0a02");

    expect(checkSponsoredTransfer.mock.calls[0][0].otherPending).toEqual([
      { txId: "txD", trx: 11n, token: 0n },
      { txId: undefined, trx: 3n, token: 0n },
      { txId: "txE", trx: 0n, token: 300n },
    ]);
  });

  it.each([
    ["the payment isn't seen", RENT_PAYMENT_UNKNOWN],
    ["the energy isn't this rent's", RENT_PAID_ONLY],
  ])("blocks the transfer when %s", async (_label, delivery) => {
    payRent();
    readRentDelivery.mockResolvedValue(delivery);

    await expect(admitRentedTransfer(seam, account, "txA", "0a02")).rejects.toMatchObject({
      name: "SponsoredTransferBlockedError",
      reason: "unreadable",
    });
    expect(checkSponsoredTransfer).not.toHaveBeenCalled();
  });

  it("names what blocks the transfer", async () => {
    payRent();
    checkSponsoredTransfer.mockResolvedValue({ status: "blocked", reason: "fee" });

    await expect(admitRentedTransfer(seam, account, "txA", "0a02")).rejects.toMatchObject({
      reason: "fee",
    });
  });

  it.each([
    ["a check that fails", () => checkSponsoredTransfer.mockRejectedValue(new Error("node down"))],
    ["a rent with no transfer approved", () => payRent(null)],
    ["a payment nothing is held for", () => resetRentsForTests()],
  ])("blocks the transfer after %s", async (_label, prepare) => {
    payRent();
    prepare();

    await expect(admitRentedTransfer(seam, account, "txA", "0a02")).rejects.toThrow(
      SponsoredTransferBlockedError,
    );
  });
});

describe("admitRentedTransfer with a node that stops answering", () => {
  const never = () => new Promise<never>(() => {});

  beforeEach(() => jest.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => jest.useRealTimers());

  it.each([
    ["the delivery", () => readRentDelivery.mockImplementation(never)],
    ["the transfer's cost", () => checkSponsoredTransfer.mockImplementation(never)],
  ])("gives up on %s after 30 s", async (_label, given) => {
    payRent();
    given();
    const refusal = admitRentedTransfer(seam, account, "txA", "0a02").catch(error => error);

    await jest.advanceTimersByTimeAsync(TRANSFER_CHECK_TIMEOUT_MS - 1);
    expect(jest.getTimerCount()).toBe(1);
    await jest.advanceTimersByTimeAsync(1);

    await expect(refusal).resolves.toMatchObject({ reason: "unreadable" });
  });

  it("asks for an answer before it gives up", async () => {
    payRent();

    await admitRentedTransfer(seam, account, "txA", "0a02");

    const { answerBy } = checkSponsoredTransfer.mock.calls[0][0];
    expect(answerBy).toBe(1_000_000 + TRANSFER_CHECK_TIMEOUT_MS - 2_000);
    expect(jest.getTimerCount()).toBe(0);
  });
});

describe("admitTransferToSign", () => {
  it("admits the transfer with the account's own seam", async () => {
    payRent();

    await expect(admitTransferToSign(account, "local", "txA", "0a02")).resolves.toBe(345_000n);
    expect(mockGetSponsoredCoinApi).toHaveBeenCalledWith("tron", "local");
  });

  it.each([
    ["outcome is unknown", null],
    ["broadcast succeeded", op("txC")],
  ])("refuses a second transfer once the first one's %s", async (_label, sent) => {
    payRent();
    setSignedTransfer("txA", { txId: "txC", signedOperation: {} as SignedOperation, sent });

    await expect(admitTransferToSign(account, "local", "txA", "0a02")).rejects.toThrow(
      SponsoredTransferUnresolvedError,
    );
    expect(checkSponsoredTransfer).not.toHaveBeenCalled();
  });

  it("refuses a transfer it has no seam to check with", async () => {
    payRent();
    mockGetSponsoredCoinApi.mockResolvedValue(null);

    await expect(admitTransferToSign(account, "local", "txA", "0a02")).rejects.toMatchObject({
      reason: "unreadable",
    });
  });
});

describe("isSponsoredTransferWithheld", () => {
  it.each([
    ["a blocked transfer", new SponsoredTransferBlockedError("fee"), true],
    ["an unresolved transfer", new SponsoredTransferUnresolvedError(), true],
    ["a device failure", new Error("locked"), false],
  ])("tells %s from a failed signature", (_label, error, withheld) => {
    expect(isSponsoredTransferWithheld(error)).toBe(withheld);
  });
});

describe("withSponsoredBurn", () => {
  it("records the burn on the operation's transaction", () => {
    const operation = { id: "op", transactionRaw: { family: "tron" } } as unknown as Operation;

    expect(withSponsoredBurn(operation, 345_000n).transactionRaw).toEqual({
      family: "tron",
      sponsoredBurn: "345000",
    });
  });

  it("leaves an operation without a transaction as is", () => {
    const operation = { id: "op" } as Operation;

    expect(withSponsoredBurn(operation, 1n)).toBe(operation);
  });
});
