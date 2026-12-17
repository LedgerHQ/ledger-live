import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import type { Operation, SignedOperation } from "@ledgerhq/types-live";
import type {
  SentTransferOutcome,
  SponsoredCoinApi,
} from "../../../bridge/generic-coin-framework/sponsored";
import {
  getRent,
  holdRent,
  markRentSubmitted,
  resetRentsForTests,
  setUnresolvedTransfer,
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
const isTransferRefused = jest.fn();
const checkSponsoredTransfer = jest.fn();
const seam = {
  describeSentTransfer,
  readSentTransfer,
  isTransferRefused,
  checkSponsoredTransfer,
  readRentDelivery: async () => RENT_DELIVERED,
} as unknown as SponsoredCoinApi;

const broadcast = jest.fn();
const filePendingOperation = jest.fn();
const releasePendingOperation = jest.fn();
const broadcastError = new Error("no answer");

const send = () =>
  sendSponsoredTransfer({
    seam,
    account,
    paymentTxId: "txA",
    signedOperation,
    broadcast,
    filePendingOperation,
    releasePendingOperation,
  });

const sentBefore = ({ refused = false, txId = "txC" } = {}) =>
  setUnresolvedTransfer("txA", { txId, signedOperation, refused });
const unresolved = () => getRent("txA")?.unresolvedTransfer;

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
  describeSentTransfer.mockReturnValue({
    txId: "txC",
    rawDataHex: "0c",
    expiresAt: NOW + 60_000,
  });
  readSentTransfer.mockResolvedValue("unknown");
  isTransferRefused.mockReturnValue(false);
  checkSponsoredTransfer.mockResolvedValue({ status: "ready", burn: 345_000n });
  broadcast.mockImplementation(async ({ operation }: SignedOperation) => operation);
});
afterEach(() => jest.mocked(Date.now).mockRestore());

describe("a transfer sent for the first time", () => {
  it("is broadcast under its transaction id, without a lookup", async () => {
    await expect(send()).resolves.toMatchObject({ hash: "txC", accountId: ACCOUNT_ID });

    expect(broadcast).toHaveBeenCalledTimes(1);
    expect(broadcast.mock.calls[0][0]).toMatchObject({ signature: "signed-c" });
    expect(readSentTransfer).not.toHaveBeenCalled();
    expect(checkSponsoredTransfer).not.toHaveBeenCalled();
    expect(unresolved()).toBeNull();
    expect(filePendingOperation).not.toHaveBeenCalled();
  });

  it("is remembered before the broadcast, so nothing else is signed meanwhile", async () => {
    let during: ReturnType<typeof unresolved>;
    broadcast.mockImplementation(async ({ operation }: SignedOperation) => {
      during = unresolved();
      return operation;
    });

    await send();

    expect(during).toEqual({ txId: "txC", signedOperation, refused: false });
  });

  it("stays unresolved and reserved when the broadcast gives no clear answer", async () => {
    broadcast.mockRejectedValue(broadcastError);

    await expect(send()).rejects.toBe(broadcastError);

    expect(unresolved()).toEqual({ txId: "txC", signedOperation, refused: false });
    expect(filePendingOperation).toHaveBeenCalledWith(expect.objectContaining({ hash: "txC" }));
    expect(releasePendingOperation).not.toHaveBeenCalled();
  });

  it("is free to be signed again once it's refused and the node doesn't have it", async () => {
    broadcast.mockRejectedValue(broadcastError);
    isTransferRefused.mockReturnValue(true);
    readSentTransfer.mockResolvedValue("absent");

    await expect(send()).rejects.toBe(broadcastError);

    expect(unresolved()).toBeNull();
    expect(releasePendingOperation).toHaveBeenCalledWith("txC");
    expect(filePendingOperation).not.toHaveBeenCalled();
  });

  it.each<SentTransferOutcome>(["unknown", "succeeded", "failed"])(
    "stays unresolved when it's refused but its lookup says %s",
    async outcome => {
      broadcast.mockRejectedValue(broadcastError);
      isTransferRefused.mockReturnValue(true);
      readSentTransfer.mockResolvedValue(outcome);

      await expect(send()).rejects.toBe(broadcastError);

      expect(unresolved()).toMatchObject({ refused: true });
      expect(releasePendingOperation).not.toHaveBeenCalled();
    },
  );

  it("treats a lookup that fails as no answer", async () => {
    broadcast.mockRejectedValue(broadcastError);
    isTransferRefused.mockReturnValue(true);
    readSentTransfer.mockRejectedValue(new Error("node down"));

    await expect(send()).rejects.toBe(broadcastError);

    expect(unresolved()).toMatchObject({ refused: true });
  });
});

describe("a transfer sent before", () => {
  it("is done, with no second broadcast, when the chain has it", async () => {
    sentBefore();
    readSentTransfer.mockResolvedValue("succeeded");

    await expect(send()).resolves.toMatchObject({ hash: "txC" });

    expect(broadcast).not.toHaveBeenCalled();
    expect(unresolved()).toBeNull();
  });

  it.each<[SentTransferOutcome, boolean]>([
    ["failed", false],
    ["absent", true],
  ])("is free to be signed again when it's %s (refused: %s)", async (outcome, refused) => {
    sentBefore({ refused });
    readSentTransfer.mockResolvedValue(outcome);

    await expect(send()).rejects.toMatchObject({ name: "SponsoredTransferFailedError" });

    expect(broadcast).not.toHaveBeenCalled();
    expect(unresolved()).toBeNull();
    expect(releasePendingOperation).toHaveBeenCalledWith("txC");
  });

  it.each<[SentTransferOutcome, boolean]>([
    ["unknown", false],
    ["unknown", true],
    ["absent", false],
  ])(
    "sends the same bytes again when it's %s (refused: %s), with what they burn now",
    async (outcome, refused) => {
      sentBefore({ refused });
      readSentTransfer.mockResolvedValue(outcome);

      await expect(send()).resolves.toMatchObject({
        hash: "txC",
        transactionRaw: { sponsoredBurn: "345000" },
      });

      expect(checkSponsoredTransfer).toHaveBeenCalledWith(
        expect.objectContaining({ rawDataHex: "0c" }),
      );
      expect(broadcast).toHaveBeenCalledTimes(1);
      expect(unresolved()).toBeNull();
    },
  );

  it("isn't sent again when it can't go through as approved any more", async () => {
    sentBefore();
    checkSponsoredTransfer.mockResolvedValue({ status: "blocked", reason: "trx" });

    await expect(send()).rejects.toMatchObject({ reason: "trx" });

    expect(broadcast).not.toHaveBeenCalled();
    expect(unresolved()).toMatchObject({ txId: "txC" });
  });

  it.each([NOW, NOW - 1])("isn't sent again once it expired (at %s)", async expiresAt => {
    sentBefore();
    describeSentTransfer.mockReturnValue({ txId: "txC", rawDataHex: "0c", expiresAt });

    await expect(send()).rejects.toMatchObject({ name: "SponsoredTransferUnresolvedError" });

    expect(broadcast).not.toHaveBeenCalled();
    expect(unresolved()).toMatchObject({ txId: "txC" });
  });

  it("never lets another transfer go out in its place", async () => {
    sentBefore({ txId: "txOther" });

    await expect(send()).rejects.toMatchObject({ name: "SponsoredTransferUnresolvedError" });

    expect(readSentTransfer).not.toHaveBeenCalled();
    expect(broadcast).not.toHaveBeenCalled();
    expect(unresolved()).toMatchObject({ txId: "txOther" });
  });

  it("stays unresolved when a refusal follows a broadcast that gave no clear answer", async () => {
    sentBefore({ refused: false });
    readSentTransfer.mockResolvedValue("absent");
    broadcast.mockRejectedValue(broadcastError);
    isTransferRefused.mockReturnValue(true);

    await expect(send()).rejects.toBe(broadcastError);

    expect(unresolved()).toMatchObject({ refused: false });
    expect(releasePendingOperation).not.toHaveBeenCalled();
    expect(filePendingOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        transactionRaw: expect.objectContaining({ sponsoredBurn: "345000" }),
      }),
    );
  });
});

it("hands the broadcast outcome's own operation back", async () => {
  const sent = { id: "op-sent", hash: "txC" } as Operation;
  broadcast.mockResolvedValue(sent);

  await expect(send()).resolves.toBe(sent);
});
