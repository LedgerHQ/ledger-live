import BigNumber from "bignumber.js";
import { SPLIT_FEE_MICROCREDITS, TRANSACTION_TYPE } from "../constants";
import { getMockedConfig } from "../__tests__/fixtures/config.fixture";
import {
  getMockedBondTransition,
  getMockedEnrichedPrivateRecord,
  getMockedFeePrivateTransition,
  getMockedFeePublicTransition,
  getMockedPublicTransaction,
  getMockedRecord,
  getMockedRecordScannerStatus,
  getMockedTokenDetails,
  getMockedTransactionDetails,
  mockedFeePrivateBase,
  mockedFeePublicBase,
  testnetBondedMicrocredits,
  testnetBondedValidator,
} from "../__tests__/fixtures/api.fixture";
import { apiClient } from "../network/api";
import {
  enrichPrivateRecords,
  fetchAllOwnedRecords,
  fetchAllTokens,
  fetchTransitionPage,
  getRecordScannerStatusOrThrow,
  resolveTransferArguments,
} from "../network/utils";
import { lastBlock } from "./lastBlock";
import { listOperations } from "./listOperations";

jest.mock("../network/utils");
jest.mock("../network/api");
jest.mock("./lastBlock");

const mockedFetchTransitionPage = jest.mocked(fetchTransitionPage);
const mockedFetchAllOwnedRecords = jest.mocked(fetchAllOwnedRecords);
const mockedGetRecordScannerStatusOrThrow = jest.mocked(getRecordScannerStatusOrThrow);
const mockedLastBlock = jest.mocked(lastBlock);
const mockedEnrichPrivateRecords = jest.mocked(enrichPrivateRecords);
const mockedFetchAllTokens = jest.mocked(fetchAllTokens);
const mockedResolveTransferArguments = jest.mocked(resolveTransferArguments);
const mockedGetTransactionById = jest.mocked(apiClient.getTransactionById);

const config = getMockedConfig("mainnet");
const address = "aleo1a2ehlgqhvs3p7d4hqhs0tvgk954dr8gafu9kxse2mzu9a5sqxvpsrn98pr";
const recipient = "aleo1rhgdu77hgyqd3xjj8ucu3jj9r2krwz6mnzyd80gncr5fxcwlh5rsvzp9px";
const provableId = "uuid1field";
const viewKey = "AViewKey1test";
const readableFee = { transition: getMockedFeePublicTransition({ payer: address }) };

const run = (options: Omit<Parameters<typeof listOperations>[0]["options"], "order">) =>
  listOperations({ config, address, options: { ...options, order: "desc" }, provableId, viewKey });

const runAsc = (options: Omit<Parameters<typeof listOperations>[0]["options"], "order">) =>
  listOperations({ config, address, options: { ...options, order: "asc" }, provableId, viewKey });

beforeEach(() => {
  jest.clearAllMocks();

  mockedLastBlock.mockResolvedValue({ hash: "ab1tip", height: 1000, time: new Date() });
  mockedGetRecordScannerStatusOrThrow.mockResolvedValue(
    getMockedRecordScannerStatus({ synced_up_to: 900 }),
  );
  mockedFetchTransitionPage.mockResolvedValue({ transitions: [], next: null });
  mockedFetchAllOwnedRecords.mockResolvedValue([]);
  mockedEnrichPrivateRecords.mockResolvedValue([]);
  mockedFetchAllTokens.mockResolvedValue([]);
  mockedGetTransactionById.mockImplementation(async (_, transactionId) =>
    getMockedTransactionDetails(transactionId, { fee: readableFee }),
  );
  mockedResolveTransferArguments.mockResolvedValue(null);
});

describe("listOperations", () => {
  it("should emit one operation per transaction, collapsing its transitions", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        // batcher inner call, no addresses: must lose to the row carrying the transfer
        getMockedPublicTransaction({
          transaction_id: "at1multi",
          transition_id: "au1inner",
          block_number: 500,
          sender_address: "",
          recipient_address: "",
          function_id: "burn_public",
        }),
        getMockedPublicTransaction({
          transaction_id: "at1multi",
          transition_id: "au1real",
          block_number: 500,
        }),
      ],
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([
      expect.objectContaining({
        id: "at1multi-NONE",
        details: expect.objectContaining({ functionId: "transfer_public" }),
      }),
    ]);
  });

  it("should withhold blocks above the scanner watermark", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({ transaction_id: "at1below", block_number: 800 }),
        getMockedPublicTransaction({ transaction_id: "at1above", block_number: 950 }),
      ],
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(items.map(op => op.id)).toEqual(["at1below-NONE"]);
  });

  it("should return an empty page when the scanner reports no covered height", async () => {
    mockedGetRecordScannerStatusOrThrow.mockResolvedValue(
      getMockedRecordScannerStatus({ synced: false, percentage: 10, synced_up_to: null }),
    );

    const result = await run({ minHeight: 5 });

    expect(result).toEqual({ items: [], next: undefined });
    expect(mockedFetchTransitionPage).not.toHaveBeenCalled();
  });

  it("should cap the watermark at the chain tip", async () => {
    mockedLastBlock.mockResolvedValue({ hash: "ab1tip", height: 600, time: new Date() });
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [getMockedPublicTransaction({ transaction_id: "at1a", block_number: 700 })],
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([]);
  });

  it("should pin the watermark in the cursor so later pages see one snapshot", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [getMockedPublicTransaction({ transaction_id: "at1a", block_number: 500 })],
      next: { blockNumber: 500, transitionId: "au1a" },
    });

    const { next } = await run({ minHeight: 0 });

    expect(next).toBe("900:500:au1a");
  });

  it("should resume below the block a cursor already emitted whole", async () => {
    mockedFetchAllOwnedRecords.mockResolvedValue([
      getMockedRecord({ transaction_id: "at1done", block_height: 500 }),
      getMockedRecord({ transaction_id: "at1next", block_height: 499 }),
    ]);

    await run({ minHeight: 0, cursor: "900:500:au1a" });

    expect(mockedFetchTransitionPage).toHaveBeenCalledTimes(1);
    expect(mockedFetchTransitionPage).toHaveBeenCalledWith(
      expect.objectContaining({ cursor: { blockNumber: 500, transitionId: "au1a" } }),
    );
    // block 500 was emitted whole by the previous page, so only what sits below it is left
    expect(mockedEnrichPrivateRecords).toHaveBeenCalledTimes(1);
    expect(mockedEnrichPrivateRecords).toHaveBeenCalledWith(
      expect.objectContaining({
        records: [expect.objectContaining({ transaction_id: "at1next" })],
      }),
    );
  });

  it("should open a descending window above the watermark", async () => {
    await run({ minHeight: 0 });

    expect(mockedFetchTransitionPage).toHaveBeenCalledTimes(1);
    expect(mockedFetchTransitionPage).toHaveBeenCalledWith(
      expect.objectContaining({ cursor: { blockNumber: 901 }, order: "desc" }),
    );
  });

  it("should drop the cursor once the stream leaves the window", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({ transaction_id: "at1in", block_number: 500 }),
        getMockedPublicTransaction({ transaction_id: "at1out", block_number: 300 }),
      ],
      next: { blockNumber: 300, transitionId: "au1out" },
    });

    const { items, next } = await run({ minHeight: 400 });

    expect(items.map(op => op.id)).toEqual(["at1in-NONE"]);
    expect(next).toBeUndefined();
  });

  it("should tag a public row when the account owns a record of the same transaction", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({
          transaction_id: "at1shield",
          block_number: 500,
          function_id: "transfer_public_to_private",
          recipient_address: "",
        }),
      ],
      next: null,
    });
    mockedFetchAllOwnedRecords.mockResolvedValue([
      getMockedRecord({ transaction_id: "at1shield", block_height: 500 }),
    ]);

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([expect.objectContaining({ recipients: [address] })]);
    expect(mockedEnrichPrivateRecords).toHaveBeenCalledTimes(1);
    expect(mockedEnrichPrivateRecords).toHaveBeenCalledWith(
      expect.objectContaining({ records: [] }),
    );
    // an owned record already reveals the counterparty, so no transition lookup is needed
    expect(mockedResolveTransferArguments).not.toHaveBeenCalled();
  });

  it("should keep a batcher-wrapped record and leave the scanner filters off", async () => {
    mockedFetchAllOwnedRecords.mockResolvedValue([
      getMockedRecord({
        transaction_id: "at1batched",
        block_height: 500,
        function_name: "transfer_private_2",
      }),
    ]);
    mockedEnrichPrivateRecords.mockResolvedValue([
      getMockedEnrichedPrivateRecord({
        rawRecord: { transaction_id: "at1batched", block_height: 500 },
        sender: recipient,
        recipient: address,
      }),
    ]);

    const { items } = await run({ minHeight: 0 });

    // both scanner filters are exact-name matches, so they must stay off
    expect(mockedFetchAllOwnedRecords).toHaveBeenCalledTimes(1);
    expect(mockedFetchAllOwnedRecords).toHaveBeenCalledWith(
      expect.objectContaining({ programs: [], functions: [] }),
    );
    expect(items).toEqual([expect.objectContaining({ id: "at1batched-IN" })]);
  });

  it("should bound the record fetch by the page's block window", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [getMockedPublicTransaction({ transaction_id: "at1a", block_number: 500 })],
      next: { blockNumber: 500, transitionId: "au1a" },
    });

    await run({ minHeight: 400 });

    // descending: this page covers [500, 900], so the scanner must not stream the tail below it
    expect(mockedFetchAllOwnedRecords).toHaveBeenCalledTimes(1);
    expect(mockedFetchAllOwnedRecords).toHaveBeenCalledWith(
      expect.objectContaining({ start: 500, end: 900 }),
    );
  });

  it("should drop a record whose function transfers nothing", async () => {
    mockedFetchAllOwnedRecords.mockResolvedValue([
      getMockedRecord({ transaction_id: "at1join", block_height: 500, function_name: "join" }),
    ]);

    const { items } = await run({ minHeight: 0 });

    expect(mockedEnrichPrivateRecords).toHaveBeenCalledTimes(1);
    expect(mockedEnrichPrivateRecords).toHaveBeenCalledWith(
      expect.objectContaining({ records: [] }),
    );
    expect(items).toEqual([]);
  });

  it("should emit an operation for a record whose transaction has no public row", async () => {
    mockedFetchAllOwnedRecords.mockResolvedValue([
      getMockedRecord({ transaction_id: "at1private", block_height: 500 }),
    ]);
    mockedEnrichPrivateRecords.mockResolvedValue([
      getMockedEnrichedPrivateRecord({
        rawRecord: { transaction_id: "at1private", block_height: 500 },
        sender: recipient,
        recipient: address,
        value: new BigNumber(42),
      }),
    ]);

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([
      expect.objectContaining({ id: "at1private-IN", type: "IN", value: 42n }),
    ]);
  });

  it("should drop records outside the page's block window", async () => {
    mockedFetchAllOwnedRecords.mockResolvedValue([
      getMockedRecord({ transaction_id: "at1late", block_height: 950 }),
    ]);

    await run({ minHeight: 0 });

    expect(mockedEnrichPrivateRecords).toHaveBeenCalledTimes(1);
    expect(mockedEnrichPrivateRecords).toHaveBeenCalledWith(
      expect.objectContaining({ records: [] }),
    );
  });

  it("should type a token operation from the registry's standard", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({
          transaction_id: "at1token",
          block_number: 500,
          program_id: "arc20_eth.aleo",
        }),
      ],
      next: null,
    });
    mockedFetchAllTokens.mockResolvedValue([
      getMockedTokenDetails({ program_name: "arc20_eth.aleo", token_standard: "ARC-20" }),
    ]);

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([
      expect.objectContaining({
        asset: { type: "arc20", assetReference: "arc20_eth.aleo" },
      }),
    ]);
  });

  it("should reject a malformed cursor", async () => {
    await expect(run({ minHeight: 0, cursor: "not-a-cursor" })).rejects.toThrow(
      "malformed listOperations cursor",
    );
  });

  it("should emit one operation for a transaction whose transitions are all unaddressed", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: ["au1a", "au1b"].map(transition_id => {
        return getMockedPublicTransaction({
          transaction_id: "at1stake",
          transition_id,
          block_number: 500,
          function_id: TRANSACTION_TYPE.BOND_PUBLIC,
          sender_address: "",
          recipient_address: "",
          amount: 0,
        });
      }),
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([expect.objectContaining({ id: "at1stake-BOND", type: "BOND" })]);
  });

  it("should emit every addressed transition of a wrap, one per asset", async () => {
    const wrappedCredits = "aleo1wrappedcredits";

    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({
          transaction_id: "at1wrap",
          transition_id: "au1c",
          block_number: 500,
          program_id: "wrapped_credits.aleo",
          function_id: "deposit_credits_public_signer",
          sender_address: "",
          recipient_address: "",
        }),
        getMockedPublicTransaction({
          transaction_id: "at1wrap",
          transition_id: "au1b",
          block_number: 500,
          function_id: "transfer_public_as_signer",
          sender_address: address,
          recipient_address: wrappedCredits,
          amount: 1,
        }),
        getMockedPublicTransaction({
          transaction_id: "at1wrap",
          transition_id: "au1a",
          block_number: 500,
          program_id: "token_registry.aleo",
          function_id: "mint_public",
          sender_address: wrappedCredits,
          recipient_address: address,
          amount: 1,
        }),
      ],
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(mockedGetTransactionById).toHaveBeenCalledTimes(1);
    expect(items).toEqual([
      expect.objectContaining({
        id: "at1wrap-IN",
        type: "IN",
        asset: expect.objectContaining({ type: "unknown" }),
      }),
      expect.objectContaining({
        id: "at1wrap-OUT",
        type: "OUT",
        value: 1n,
        asset: { type: "native" },
      }),
    ]);
  });

  it("should number a repeated operation type within one transaction", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: ["au1a", "au1b"].map(transition_id => {
        return getMockedPublicTransaction({
          transaction_id: "at1double",
          transition_id,
          block_number: 500,
          sender_address: "aleo1payer",
          recipient_address: address,
        });
      }),
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(items.map(op => op.id)).toEqual(["at1double-IN", "at1double-IN-1"]);
  });

  it("should give a self-send its OUT and IN legs", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({
          transaction_id: "at1self",
          block_number: 500,
          sender_address: address,
          recipient_address: address,
        }),
      ],
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([
      expect.objectContaining({
        id: "at1self-OUT",
        type: "OUT",
        details: expect.objectContaining({ ledgerOpType: "OUT" }),
      }),
      expect.objectContaining({
        id: "at1self-IN",
        type: "IN",
        details: expect.objectContaining({ ledgerOpType: "IN" }),
      }),
    ]);
  });

  it.each([
    { functionId: "transfer_public_to_private", outType: "public", inType: "private" },
    { functionId: "transfer_private_to_public", outType: "private", inType: "public" },
    { functionId: "transfer_private_to_public_2", outType: "private", inType: "public" },
  ])(
    "should type each leg of a $functionId to oneself by the side it moves",
    async ({ functionId, outType, inType }) => {
      const isShield = functionId.startsWith("transfer_public");
      mockedFetchTransitionPage.mockResolvedValue({
        transitions: [
          getMockedPublicTransaction({
            transaction_id: "at1convert",
            block_number: 500,
            function_id: functionId,
            sender_address: isShield ? address : "",
            recipient_address: isShield ? "" : address,
          }),
        ],
        next: null,
      });
      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({ transaction_id: "at1convert", block_height: 500 }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(items).toEqual([
        expect.objectContaining({
          type: "OUT",
          details: expect.objectContaining({ transactionType: outType }),
        }),
        expect.objectContaining({
          type: "IN",
          details: expect.objectContaining({ transactionType: inType }),
        }),
      ]);
    },
  );

  it("should keep a failed self-send as one row", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({
          transaction_id: "at1self",
          block_number: 500,
          sender_address: address,
          recipient_address: address,
          transaction_status: "Rejected",
        }),
      ],
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([expect.objectContaining({ id: "at1self-OUT", type: "OUT" })]);
  });

  it("should emit one pair of legs for a self-transfer owning both output and change record", async () => {
    const output = getMockedRecord({
      transaction_id: "at1self",
      block_height: 500,
      output_index: 0,
      commitment: "cm1output",
    });
    mockedFetchAllOwnedRecords.mockResolvedValue([
      getMockedRecord({
        transaction_id: "at1self",
        block_height: 500,
        output_index: 1,
        commitment: "cm1change",
      }),
      output,
    ]);
    mockedEnrichPrivateRecords.mockResolvedValue([
      getMockedEnrichedPrivateRecord({
        rawRecord: { transaction_id: "at1self", block_height: 500 },
        sender: address,
        recipient: address,
        value: new BigNumber(7),
      }),
    ]);

    const { items } = await run({ minHeight: 0 });

    expect(mockedEnrichPrivateRecords).toHaveBeenCalledTimes(1);
    expect(mockedEnrichPrivateRecords).toHaveBeenCalledWith(
      expect.objectContaining({ records: [output] }),
    );
    expect(items).toEqual([
      expect.objectContaining({ id: "at1self-OUT", type: "OUT", value: 7n }),
      expect.objectContaining({ id: "at1self-IN", type: "IN", value: 7n }),
    ]);
  });

  it("should read a third-party shield recipient back from the transition inputs", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({
          transaction_id: "at1shield3p",
          block_number: 500,
          function_id: "transfer_public_to_private",
          sender_address: address,
          recipient_address: "",
        }),
      ],
      next: null,
    });
    mockedResolveTransferArguments.mockResolvedValue({ recipient, amount: "42u64" });

    const { items } = await run({ minHeight: 0 });

    expect(mockedGetTransactionById).toHaveBeenCalledTimes(1);
    expect(mockedGetTransactionById).toHaveBeenCalledWith(config, "at1shield3p");
    expect(items).toEqual([expect.objectContaining({ type: "OUT", recipients: [recipient] })]);
  });

  it("should read a batcher-wrapped shield recipient back too", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({
          transaction_id: "at1shieldbatched",
          block_number: 500,
          function_id: "transfer_public_to_private_4",
          sender_address: address,
          recipient_address: "",
        }),
      ],
      next: null,
    });
    mockedResolveTransferArguments.mockResolvedValue({ recipient, amount: "42u64" });

    const { items } = await run({ minHeight: 0 });

    expect(mockedGetTransactionById).toHaveBeenCalledTimes(1);
    expect(items).toEqual([expect.objectContaining({ recipients: [recipient] })]);
  });

  it("should read each shield recipient back when one transaction shields to two", async () => {
    const otherRecipient = "aleo1otherrecipient";
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: ["au1a", "au1b"].map(transitionId =>
        getMockedPublicTransaction({
          transaction_id: "at1shields",
          transition_id: transitionId,
          block_number: 500,
          function_id: "transfer_public_to_private",
          sender_address: address,
          recipient_address: "",
        }),
      ),
      next: null,
    });
    mockedResolveTransferArguments
      .mockResolvedValueOnce({ recipient, amount: "42u64" })
      .mockResolvedValueOnce({ recipient: otherRecipient, amount: "7u64" });

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([
      expect.objectContaining({ recipients: [recipient] }),
      expect.objectContaining({ recipients: [otherRecipient] }),
    ]);
  });

  it("should return no recipient when the transition inputs cannot be read", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({
          transaction_id: "at1shield3p",
          block_number: 500,
          function_id: "transfer_public_to_private",
          sender_address: address,
          recipient_address: "",
        }),
      ],
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(items).toEqual([expect.objectContaining({ recipients: [] })]);
  });

  it("should resume above the block a cursor already emitted whole when ascending", async () => {
    mockedFetchAllOwnedRecords.mockResolvedValue([
      getMockedRecord({ transaction_id: "at1done", block_height: 500 }),
      getMockedRecord({ transaction_id: "at1next", block_height: 501 }),
    ]);

    await runAsc({ minHeight: 0, cursor: "900:500:au1a" });

    expect(mockedFetchAllOwnedRecords).toHaveBeenCalledTimes(1);
    expect(mockedFetchAllOwnedRecords).toHaveBeenCalledWith(
      expect.objectContaining({ start: 501, end: 900 }),
    );
    expect(mockedEnrichPrivateRecords).toHaveBeenCalledTimes(1);
    expect(mockedEnrichPrivateRecords).toHaveBeenCalledWith(
      expect.objectContaining({
        records: [expect.objectContaining({ transaction_id: "at1next" })],
      }),
    );
  });

  it("should sort operations from the newest block down", async () => {
    mockedFetchTransitionPage.mockResolvedValue({
      transitions: [
        getMockedPublicTransaction({ transaction_id: "at1low", block_number: 400 }),
        getMockedPublicTransaction({ transaction_id: "at1high", block_number: 600 }),
      ],
      next: null,
    });

    const { items } = await run({ minHeight: 0 });

    expect(items.map(op => op.id)).toEqual(["at1high-NONE", "at1low-NONE"]);
  });

  describe("hidden addresses", () => {
    // The coin framework lists addresses as `string[]`: a hidden side is an empty list, never an empty string.
    it("should return no sender when the sender of an incoming unshield is private", async () => {
      mockedFetchTransitionPage.mockResolvedValue({
        transitions: [
          getMockedPublicTransaction({
            transaction_id: "at1unshield",
            block_number: 500,
            function_id: "transfer_private_to_public",
            sender_address: "",
            recipient_address: address,
          }),
        ],
        next: null,
      });

      const { items } = await run({ minHeight: 0 });

      expect(items).toEqual([
        expect.objectContaining({
          id: "at1unshield-IN",
          type: "IN",
          senders: [],
          recipients: [address],
        }),
      ]);
    });
  });

  describe("fees", () => {
    const unshield = getMockedPublicTransaction({
      transaction_id: "at1unshield",
      block_number: 500,
      function_id: "transfer_private_to_public",
      sender_address: "",
      recipient_address: recipient,
    });

    const mockFeePrivateDetails = (transactionId: string) =>
      mockedGetTransactionById.mockImplementation(async (_, id) =>
        getMockedTransactionDetails(id, {
          fee: id === transactionId ? { transition: getMockedFeePrivateTransition() } : readableFee,
        }),
      );

    it("should fetch details once per public transaction and none for private-only ones", async () => {
      mockedFetchTransitionPage.mockResolvedValue({
        transitions: [
          getMockedPublicTransaction({
            transaction_id: "at1a",
            transition_id: "au1a1",
            block_number: 500,
          }),
          getMockedPublicTransaction({
            transaction_id: "at1a",
            transition_id: "au1a2",
            block_number: 500,
          }),
          getMockedPublicTransaction({ transaction_id: "at1b", block_number: 400 }),
        ],
        next: null,
      });
      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({ transaction_id: "at1private", block_height: 450 }),
      ]);
      mockedEnrichPrivateRecords.mockResolvedValue([
        getMockedEnrichedPrivateRecord({
          rawRecord: { transaction_id: "at1private", block_height: 450 },
          details: { fee: readableFee },
        }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(mockedGetTransactionById).toHaveBeenCalledTimes(2);
      expect(mockedGetTransactionById).toHaveBeenCalledWith(config, "at1a");
      expect(mockedGetTransactionById).toHaveBeenCalledWith(config, "at1b");
      expect(items.map(op => op.tx.feesPayer)).toEqual([address, address, address, address]);
    });

    it("should set feesPayer on a public row whose fee_private record the account owns", async () => {
      mockedFetchTransitionPage.mockResolvedValue({ transitions: [unshield], next: null });
      mockFeePrivateDetails("at1unshield");
      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({
          transaction_id: "at1unshield    ",
          block_height: 500,
          function_name: "fee_private",
        }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(items).toEqual([
        expect.objectContaining({
          senders: [],
          tx: expect.objectContaining({
            feesPayer: address,
            fees: mockedFeePrivateBase,
            feesAsset: { type: "native" },
          }),
        }),
      ]);
    });

    it("should set feesPayer on a private operation whose fee_private record the account owns", async () => {
      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({ transaction_id: "at1private", block_height: 500 }),
        getMockedRecord({
          transaction_id: "at1private",
          block_height: 500,
          function_name: "fee_private",
        }),
      ]);
      mockedEnrichPrivateRecords.mockResolvedValue([
        getMockedEnrichedPrivateRecord({
          rawRecord: { transaction_id: "at1private", block_height: 500 },
          details: { id: "at1private", fee: { transition: getMockedFeePrivateTransition() } },
        }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(items).toEqual([
        expect.objectContaining({
          id: "at1private-OUT",
          tx: expect.objectContaining({ feesPayer: address }),
        }),
      ]);
      expect(mockedEnrichPrivateRecords).toHaveBeenCalledWith(
        expect.objectContaining({
          records: [expect.objectContaining({ function_name: "transfer_public_to_private" })],
        }),
      );
    });

    it("should leave feesPayer unset for a fee_private record outside the page's block window", async () => {
      mockedFetchTransitionPage.mockResolvedValue({ transitions: [unshield], next: null });
      mockFeePrivateDetails("at1unshield");
      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({
          transaction_id: "at1unshield",
          block_height: 950,
          function_name: "fee_private",
        }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(items).toEqual([
        expect.objectContaining({
          tx: expect.not.objectContaining({ feesPayer: expect.anything() }),
        }),
      ]);
    });

    it("should emit a FEES operation for a fee_private record whose transaction transfers nothing", async () => {
      mockFeePrivateDetails("at1join");
      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({ transaction_id: "at1join  ", block_height: 500, function_name: "join" }),
        getMockedRecord({
          transaction_id: "at1join  ",
          block_height: 500,
          function_name: "fee_private",
        }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(mockedGetTransactionById).toHaveBeenCalledTimes(1);
      expect(mockedGetTransactionById).toHaveBeenCalledWith(config, "at1join");
      expect(items).toEqual([
        expect.objectContaining({
          id: "at1join-FEES",
          type: "FEES",
          value: 0n,
          tx: expect.objectContaining({
            fees: mockedFeePrivateBase,
            feesPayer: address,
            failed: false,
          }),
        }),
      ]);
    });

    it("should emit a FEES operation of the split burn for a split record", async () => {
      mockedGetTransactionById.mockImplementation(async (_, id) => {
        const { fee: _fee, ...details } = getMockedTransactionDetails(id);
        const [transition] = details.execution.transitions;

        return { ...details, execution: { transitions: [{ ...transition, function: "split" }] } };
      });

      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({
          transaction_id: "at1split",
          block_height: 500,
          function_name: "split",
          output_index: 0,
        }),
        getMockedRecord({
          transaction_id: "at1split",
          block_height: 500,
          function_name: "split",
          output_index: 1,
        }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(items).toEqual([
        expect.objectContaining({
          id: "at1split-FEES",
          type: "FEES",
          value: 0n,
          tx: expect.objectContaining({
            fees: SPLIT_FEE_MICROCREDITS,
            feesPayer: address,
            failed: false,
          }),
        }),
      ]);
    });

    it("should not book a split of a token program as a fee", async () => {
      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({
          transaction_id: "at1split",
          block_height: 500,
          function_name: "split",
          program_name: "token_registry.aleo",
        }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(mockedGetTransactionById).not.toHaveBeenCalled();
      expect(items).toEqual([]);
    });

    it("should emit a failed FEES operation for a rejected private call", async () => {
      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({
          transaction_id: "at1rejected",
          block_height: 500,
          function_name: "fee_private",
        }),
      ]);
      mockedGetTransactionById.mockResolvedValue(
        getMockedTransactionDetails("at1rejected", {
          fee: { transition: getMockedFeePrivateTransition() },
          status: "Rejected",
        }),
      );

      const { items } = await run({ minHeight: 0 });

      expect(items).toEqual([
        expect.objectContaining({
          id: "at1rejected-FEES",
          type: "FEES",
          tx: expect.objectContaining({ fees: mockedFeePrivateBase, failed: true }),
        }),
      ]);
    });

    it("should not emit a FEES operation for a fee_private record outside the page's block window", async () => {
      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({
          transaction_id: "at1join",
          block_height: 950,
          function_name: "fee_private",
        }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(mockedGetTransactionById).not.toHaveBeenCalled();
      expect(items).toEqual([]);
    });

    it("should reject when transaction details cannot be fetched", async () => {
      mockedFetchTransitionPage.mockResolvedValue({ transitions: [unshield], next: null });
      mockedGetTransactionById.mockRejectedValue(new Error("explorer down"));

      await expect(run({ minHeight: 0 })).rejects.toThrow("explorer down");
    });
  });

  describe("staking operations", () => {
    beforeEach(() => {
      mockedFetchTransitionPage.mockResolvedValue({
        transitions: [
          getMockedPublicTransaction({
            transaction_id: "at1bond",
            block_number: 600,
            function_id: TRANSACTION_TYPE.BOND_PUBLIC,
            sender_address: "",
            recipient_address: "",
            amount: 0,
          }),
          getMockedPublicTransaction({
            transaction_id: "at1unbond",
            block_number: 590,
            function_id: TRANSACTION_TYPE.UNBOND_PUBLIC,
            sender_address: "",
            recipient_address: "",
            amount: 0,
          }),
          getMockedPublicTransaction({
            transaction_id: "at1claim",
            block_number: 580,
            function_id: TRANSACTION_TYPE.CLAIM_UNBOND_PUBLIC,
            sender_address: "",
            recipient_address: "",
            amount: 0,
          }),
          getMockedPublicTransaction({ transaction_id: "at1transfer", block_number: 500 }),
        ],
        next: null,
      });
    });

    it.each([false, true])(
      "should emit staking operations with their fees when enableStaking is %s",
      async enableStaking => {
        const { items } = await listOperations({
          config: { ...config, enableStaking },
          address,
          options: { minHeight: 0, order: "desc" },
          provableId,
          viewKey,
        });

        expect(items).toEqual([
          expect.objectContaining({
            id: "at1bond-BOND",
            type: "BOND",
            value: mockedFeePublicBase,
          }),
          expect.objectContaining({
            id: "at1unbond-UNBOND",
            type: "UNBOND",
            value: mockedFeePublicBase,
          }),
          expect.objectContaining({
            id: "at1claim-WITHDRAW_UNBONDED",
            type: "WITHDRAW_UNBONDED",
            value: mockedFeePublicBase,
          }),
          expect.objectContaining({ id: "at1transfer-NONE" }),
        ]);
      },
    );

    it("should emit a staking call paid with fee_private as a staking operation, not a FEES one", async () => {
      mockedGetTransactionById.mockImplementation(async (_, id) => {
        return getMockedTransactionDetails(id, {
          fee: id === "at1bond" ? { transition: getMockedFeePrivateTransition() } : readableFee,
        });
      });

      mockedFetchAllOwnedRecords.mockResolvedValue([
        getMockedRecord({
          transaction_id: "at1bond",
          block_height: 600,
          function_name: "fee_private",
        }),
      ]);

      const { items } = await run({ minHeight: 0 });

      expect(items.filter(op => op.id === "at1bond-BOND")).toEqual([
        expect.objectContaining({
          type: "BOND",
          value: mockedFeePrivateBase,
          tx: expect.objectContaining({ feesPayer: address, fees: mockedFeePrivateBase }),
        }),
      ]);
    });

    it("should set a bond's value to its fee and put the bond in details.stake", async () => {
      mockedGetTransactionById.mockImplementation(async (_, id) =>
        getMockedTransactionDetails(id, {
          fee: readableFee,
          execution: { transitions: [getMockedBondTransition()] },
        }),
      );

      const { items } = await run({ minHeight: 0 });

      expect(items.find(op => op.id === "at1bond-BOND")).toEqual(
        expect.objectContaining({
          value: mockedFeePublicBase,
          details: expect.objectContaining({
            stake: { address: testnetBondedValidator, amount: testnetBondedMicrocredits },
          }),
          tx: expect.objectContaining({ feesPayer: address, fees: mockedFeePublicBase }),
        }),
      );
    });
  });
});
