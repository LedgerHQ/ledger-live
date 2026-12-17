import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import type { SponsoredCoinApi } from "../../../bridge/generic-coin-framework/sponsored";
import {
  getRent,
  holdRent,
  markRentSubmitted,
  resetRentsForTests,
  setSignedTransfer,
  subscribeRents,
} from "../../../bridge/generic-coin-framework/sponsoredRents";
import { RENT, RENT_DELIVERED } from "./fixtures/rent";
import { USDT_CONTRACT } from "./fixtures/usdt";
import { sendSponsoredTransfer } from "./sendSponsoredTransfer";

const NOW = 1_000_000;
const ACCOUNT_ID = "js:2:tron:TPayer:";
const account = {
  ...genAccount("tron", { currency: getCryptoCurrencyById("tron") }),
  id: ACCOUNT_ID,
  pendingOperations: [],
};

const signedOperation = {
  operation: {
    id: `${ACCOUNT_ID}--OUT`,
    hash: "",
    accountId: ACCOUNT_ID,
    type: "OUT",
    transactionRaw: { family: "tron", sponsoredBurn: "1" },
  },
  signature: "signed-c",
} as unknown as SignedOperation;

const describeSentTransfer = jest.fn();
const readSentTransfer = jest.fn();
const checkSponsoredTransfer = jest.fn();
const seam = {
  describeSentTransfer,
  readSentTransfer,
  checkSponsoredTransfer,
  readRentDelivery: async () => RENT_DELIVERED,
} as unknown as SponsoredCoinApi;

const broadcast = jest.fn();
const filePendingOperation = jest.fn();
const releasePendingOperation = jest.fn();
const isStale = jest.fn();
const broadcastError = new Error("no answer");

const send = (signed = signedOperation) =>
  sendSponsoredTransfer({
    seam,
    account,
    paymentTxId: "txA",
    signedOperation: signed,
    broadcast,
    filePendingOperation,
    releasePendingOperation,
    isStale,
  });

const otherSignedOperation = { ...signedOperation, signature: "signed-d" };
const sentBefore = ({ txId = "txC" } = {}) =>
  setSignedTransfer("txA", { txId, signedOperation, sent: null });
const signedTransfer = () => getRent("txA")?.signedTransfer;
const UNRESOLVED = { txId: "txC", signedOperation, sent: null };
const ATTEMPTED = {
  txId: "txC",
  signedOperation: {
    signature: "signed-c",
    operation: expect.objectContaining({
      hash: "txC",
      transactionRaw: expect.objectContaining({ sponsoredBurn: "345000" }),
    }),
  },
  sent: null,
};
const expire = () => jest.mocked(Date.now).mockReturnValue(NOW + 60_000);
const closeFlow = () => isStale.mockReturnValue(true);
/** Runs `during` while the last check waits for the chain. */
const whileChecking = (during: () => void) =>
  checkSponsoredTransfer.mockImplementation(async () => {
    during();
    return { status: "ready", burn: 345_000n };
  });
/** Runs `during` in the same step that stores the checked transfer, right before the broadcast. */
const whileStoring = (during: () => void) =>
  subscribeRents(() => {
    if (signedTransfer()?.signedOperation.operation.hash === "txC") during();
  });

beforeEach(() => {
  jest.resetAllMocks();
  jest.spyOn(Date, "now").mockReturnValue(NOW);
  resetRentsForTests();
  holdRent({
    mainAccountId: ACCOUNT_ID,
    rent: RENT,
    energyNeeded: 64_285n,
    transfer: {
      sender: "TPayer",
      recipient: "TRecipient",
      tokenAddress: USDT_CONTRACT,
      amount: 1_000_000n,
      approval: {
        payCoin: "USDT",
        rentApproved: 3_200_000n,
        rentPaid: 3_200_000n,
        networkFees: { rentPayment: 0n, transfer: 0n },
        topUp: { total: 0n, forPayment: 0n },
      },
    },
  });
  markRentSubmitted("txA");
  isStale.mockReturnValue(false);
  describeSentTransfer.mockImplementation((signature: string) => ({
    txId: signature === "signed-c" ? "txC" : "txD",
    rawDataHex: "0c",
    expiresAt: NOW + 60_000,
  }));
  readSentTransfer.mockResolvedValue("unknown");
  checkSponsoredTransfer.mockResolvedValue({ status: "ready", burn: 345_000n });
  broadcast.mockImplementation(async ({ operation }: SignedOperation) => operation);
});
afterEach(() => jest.mocked(Date.now).mockRestore());

describe("a transfer sent for the first time", () => {
  it("is checked, then broadcast under its transaction id, without a lookup", async () => {
    await expect(send()).resolves.toMatchObject({
      hash: "txC",
      accountId: ACCOUNT_ID,
      transactionRaw: { sponsoredBurn: "345000" },
    });

    expect(checkSponsoredTransfer).toHaveBeenCalledWith(
      expect.objectContaining({ rawDataHex: "0c" }),
    );
    expect(broadcast).toHaveBeenCalledTimes(1);
    expect(broadcast.mock.calls[0][0]).toMatchObject({ signature: "signed-c" });
    expect(readSentTransfer).not.toHaveBeenCalled();
    expect(filePendingOperation).not.toHaveBeenCalled();
  });

  it("is remembered before the first await, so nothing else is signed meanwhile", async () => {
    const sending = send();

    expect(signedTransfer()).toEqual(UNRESOLVED);
    await sending;
  });

  it("isn't broadcast when the energy ran out while the device was signing", async () => {
    checkSponsoredTransfer.mockResolvedValue({ status: "blocked", reason: "energy" });

    await expect(send()).rejects.toMatchObject({ reason: "energy" });

    expect(broadcast).not.toHaveBeenCalled();
    expect(signedTransfer()).toBeNull();
    expect(filePendingOperation).not.toHaveBeenCalled();
  });

  it.each([
    ["expires during the check", "SponsoredTransferExpiredError", () => whileChecking(expire)],
    ["expires right after it", "SponsoredTransferExpiredError", () => whileStoring(expire)],
    ["loses its flow during the check", "SponsoredSendClosedError", () => whileChecking(closeFlow)],
    ["loses its flow right after it", "SponsoredSendClosedError", () => whileStoring(closeFlow)],
  ])("is never broadcast when it %s", async (_label, name, given) => {
    given();

    await expect(send()).rejects.toMatchObject({ name });

    expect(broadcast).not.toHaveBeenCalled();
    expect(signedTransfer()).toBeNull();
    expect(filePendingOperation).not.toHaveBeenCalled();
  });

  it("stays unresolved and reserved when the broadcast gives no clear answer", async () => {
    broadcast.mockRejectedValue(broadcastError);

    await expect(send()).rejects.toBe(broadcastError);

    expect(signedTransfer()).toEqual(ATTEMPTED);
    expect(filePendingOperation).toHaveBeenCalledWith(expect.objectContaining({ hash: "txC" }));
    expect(releasePendingOperation).not.toHaveBeenCalled();
  });

  it("keeps the burn it was sent with when the chain turns out to have it", async () => {
    broadcast.mockRejectedValue(broadcastError);
    await expect(send()).rejects.toBe(broadcastError);
    readSentTransfer.mockResolvedValue("succeeded");

    await expect(send()).resolves.toMatchObject({
      hash: "txC",
      transactionRaw: { sponsoredBurn: "345000" },
    });

    expect(broadcast).toHaveBeenCalledTimes(1);
  });
});

describe("a transfer sent before", () => {
  it("is done, with no second broadcast, when the chain has it", async () => {
    sentBefore();
    readSentTransfer.mockResolvedValue("succeeded");

    await expect(send()).resolves.toMatchObject({ hash: "txC" });

    expect(broadcast).not.toHaveBeenCalled();
    expect(signedTransfer()).toMatchObject({ txId: "txC", sent: { hash: "txC" } });
  });

  it("is free to be signed again once it failed for good", async () => {
    sentBefore();
    readSentTransfer.mockResolvedValue("failed");

    await expect(send()).rejects.toMatchObject({ name: "SponsoredTransferFailedError" });

    expect(broadcast).not.toHaveBeenCalled();
    expect(signedTransfer()).toBeNull();
    expect(releasePendingOperation).toHaveBeenCalledWith("txC");
  });

  it.each([
    ["is unknown", () => readSentTransfer.mockResolvedValue("unknown")],
    ["can't be read", () => readSentTransfer.mockRejectedValue(new Error("node down"))],
  ])("goes out again, the same, when its outcome %s", async (_label, given) => {
    sentBefore();
    given();

    await expect(send()).resolves.toMatchObject({
      hash: "txC",
      transactionRaw: { sponsoredBurn: "345000" },
    });

    expect(broadcast).toHaveBeenCalledTimes(1);
    expect(broadcast.mock.calls[0][0]).toMatchObject({ signature: "signed-c" });
  });

  it.each([
    [
      "it can't go through as approved any more",
      () => checkSponsoredTransfer.mockResolvedValue({ status: "blocked", reason: "trx" }),
    ],
    ["it expired", expire],
    ["it expires during the check", () => whileChecking(expire)],
    ["it expires right after the check", () => whileStoring(expire)],
    ["the flow is closed during the check", () => whileChecking(closeFlow)],
    ["the flow is closed right after the check", () => whileStoring(closeFlow)],
  ])("isn't sent again, but stays unresolved and reserved, when %s", async (_label, given) => {
    sentBefore();
    given();

    await expect(send()).rejects.toThrow();

    expect(broadcast).not.toHaveBeenCalled();
    expect(signedTransfer()).toEqual(UNRESOLVED);
    expect(releasePendingOperation).not.toHaveBeenCalled();
  });

  it("never lets another transfer go out in its place", async () => {
    sentBefore({ txId: "txOther" });

    await expect(send()).rejects.toMatchObject({ name: "SponsoredTransferUnresolvedError" });

    expect(readSentTransfer).not.toHaveBeenCalled();
    expect(broadcast).not.toHaveBeenCalled();
    expect(signedTransfer()).toMatchObject({ txId: "txOther" });
  });

  it("stays unresolved, with what it burns now, when it's sent again without an answer", async () => {
    sentBefore();
    broadcast.mockRejectedValue(broadcastError);

    await expect(send()).rejects.toBe(broadcastError);

    expect(signedTransfer()).toEqual(ATTEMPTED);
    expect(filePendingOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        transactionRaw: expect.objectContaining({ sponsoredBurn: "345000" }),
      }),
    );
  });
});

describe("a transfer that went through", () => {
  it("gives the same success again, with no lookup, check or broadcast", async () => {
    const sent = await send();
    checkSponsoredTransfer.mockClear();
    broadcast.mockClear();

    await expect(send()).resolves.toBe(sent);

    expect(readSentTransfer).not.toHaveBeenCalled();
    expect(checkSponsoredTransfer).not.toHaveBeenCalled();
    expect(broadcast).not.toHaveBeenCalled();
  });

  it("keeps another signed transfer from going out right after it", async () => {
    await send();

    await expect(send(otherSignedOperation)).rejects.toMatchObject({
      name: "SponsoredTransferUnresolvedError",
    });

    expect(broadcast).toHaveBeenCalledTimes(1);
  });
});

describe("two sends at once", () => {
  it("broadcast the same transfer once, and share its outcome", async () => {
    const [first, second] = await Promise.all([send(), send()]);

    expect(second).toBe(first);
    expect(broadcast).toHaveBeenCalledTimes(1);
  });

  it("let only the first of two different transfers go out", async () => {
    const [first, second] = await Promise.allSettled([send(), send(otherSignedOperation)]);

    expect(first.status).toBe("fulfilled");
    expect(second).toMatchObject({
      status: "rejected",
      reason: { name: "SponsoredTransferUnresolvedError" },
    });
    expect(broadcast).toHaveBeenCalledTimes(1);
    expect(broadcast.mock.calls[0][0]).toMatchObject({ signature: "signed-c" });
  });
});

it("hands the broadcast outcome's own operation back", async () => {
  const sent = { id: "op-sent", hash: "txC" } as Operation;
  broadcast.mockResolvedValue(sent);

  await expect(send()).resolves.toBe(sent);
});
