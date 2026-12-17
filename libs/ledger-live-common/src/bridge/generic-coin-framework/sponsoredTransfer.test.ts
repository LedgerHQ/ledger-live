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
  setUnresolvedTransfer,
  type RentedTransfer,
} from "./sponsoredRents";
import {
  SponsoredTransferBlockedError,
  SponsoredTransferUnresolvedError,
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
      approval: { ...approval, payment: { blockHeight: 101, blockTime: 1_003_000, fee: 345_000n } },
      otherPending: [],
    });
  });

  it("counts every other pending operation, but not the payment or the transfer sent before", async () => {
    payRent();
    setUnresolvedTransfer("txA", {
      txId: "txC",
      signedOperation: {} as SignedOperation,
      refused: false,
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

describe("admitTransferToSign", () => {
  it("admits the transfer with the account's own seam", async () => {
    payRent();

    await expect(admitTransferToSign(account, "local", "txA", "0a02")).resolves.toBe(345_000n);
    expect(mockGetSponsoredCoinApi).toHaveBeenCalledWith("tron", "local");
  });

  it("refuses a second transfer while the first one's outcome is unknown", async () => {
    payRent();
    setUnresolvedTransfer("txA", {
      txId: "txC",
      signedOperation: {} as SignedOperation,
      refused: true,
    });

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
