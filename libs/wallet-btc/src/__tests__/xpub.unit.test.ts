import BigNumber from "bignumber.js";
import { Transaction } from "bitcoinjs-lib";
import Xpub from "../xpub";
import { Output } from "../storage/types";
import { DerivationModes } from "../types";
import { RbfBuildError, InvalidXpub } from "../errors";

import { mockCrypto, mockStorage } from "./fixtures/common.fixtures";
import { IExplorer } from "../explorer/types";
import BitcoinLikeStorage from "../storage";
import type { TX } from "../storage/types";

jest.mock("../utils", () => ({
  ...jest.requireActual("../utils"),
  computeDustAmount: jest.fn().mockReturnValue(50),
}));

const createMockExplorer = () => ({
  getTxsSinceBlockheight: jest.fn().mockResolvedValue({ txs: [], nextPageToken: null }),
  getTxHex: jest.fn(),
});

describe("Xpub", () => {
  let xpub: Xpub;
  let mockExplorer: ReturnType<typeof createMockExplorer>;
  const DERIVATION_MODE = DerivationModes.TAPROOT;

  beforeEach(() => {
    mockExplorer = createMockExplorer();
    xpub = new Xpub({
      storage: mockStorage,
      explorer: mockExplorer as unknown as IExplorer,
      crypto: mockCrypto,
      xpub: "test-xpub",
      derivationMode: DERIVATION_MODE,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  test("syncAddress", async () => {
    mockCrypto.getAddress.mockResolvedValue("address1");
    mockStorage.hasPendingTx.mockReturnValue(false);
    mockStorage.hasTx.mockReturnValue(true);

    const result = await xpub.syncAddress(jest.fn(), 0, 0, false);

    expect(mockCrypto.getAddress).toHaveBeenCalledWith(DERIVATION_MODE, "test-xpub", 0, 0);
    expect(mockStorage.addAddress).toHaveBeenCalled();
    expect(mockStorage.hasPendingTx).toHaveBeenCalled();
    expect(mockStorage.hasTx).toHaveBeenCalled();
    expect(result).toBe(true);
  });

  test("checkAddressesBlock", async () => {
    jest.spyOn(xpub, "syncAddress").mockResolvedValue(true);

    const result = await xpub.checkAddressesBlock(jest.fn(), 0, 0, false);

    expect(xpub.syncAddress).toHaveBeenCalledTimes(xpub.GAP);
    expect(result).toBe(true);
  });

  test("checkAddressesBlock does not abort the block when one address throws InvalidXpub", async () => {
    jest.spyOn(xpub, "syncAddress").mockImplementation(async (_logger, _account, index) => {
      if (index === 3) throw new InvalidXpub("undecodable xpub");
      return true;
    });

    const logger = jest.fn();
    const result = await xpub.checkAddressesBlock(logger, 0, 0, false);

    expect(logger).toHaveBeenCalledWith(
      "btcwallet",
      "checkAddressesBlock: skipping block with undecodable xpub",
      { account: 0, error: "undecodable xpub" },
    );
    expect(xpub.syncAddress).toHaveBeenCalledTimes(xpub.GAP);
    expect(result).toBe(true);
  });

  test("checkAddressesBlock returns false when every address throws InvalidXpub", async () => {
    jest.spyOn(xpub, "syncAddress").mockRejectedValue(new InvalidXpub("undecodable xpub"));

    const result = await xpub.checkAddressesBlock(jest.fn(), 0, 0, false);

    expect(xpub.syncAddress).toHaveBeenCalledTimes(xpub.GAP);
    expect(result).toBe(false);
  });

  test("checkAddressesBlock still rejects for errors that are not InvalidXpub", async () => {
    jest.spyOn(xpub, "syncAddress").mockRejectedValue(new Error("explorer network error"));

    await expect(xpub.checkAddressesBlock(jest.fn(), 0, 0, false)).rejects.toThrow(
      "explorer network error",
    );
  });

  test("checkAddressesBlock rejects for non-InvalidXpub errors even when an earlier address succeeds", async () => {
    jest.spyOn(xpub, "syncAddress").mockImplementation(async (_logger, _account, index) => {
      if (index === 0) return true;
      throw new Error("explorer network error");
    });

    await expect(xpub.checkAddressesBlock(jest.fn(), 0, 0, false)).rejects.toThrow(
      "explorer network error",
    );
  });

  test("syncAccount", async () => {
    jest
      .spyOn(xpub, "checkAddressesBlock")
      .mockResolvedValueOnce(true)
      .mockResolvedValueOnce(false);

    const result = await xpub.syncAccount(jest.fn(), 0, false);

    expect(xpub.checkAddressesBlock).toHaveBeenCalled();
    expect(result).toBe(xpub.GAP);
  });

  test("sync", async () => {
    mockStorage.getHighestBlockHeightAndHash.mockReturnValue(null);
    jest.spyOn(xpub, "syncAccount").mockResolvedValue(0);
    mockCrypto.getAddress.mockResolvedValue("fresh-address");

    await xpub.sync(jest.fn());

    expect(mockStorage.getHighestBlockHeightAndHash).toHaveBeenCalled();
    expect(xpub.syncAccount).toHaveBeenCalledTimes(2);
    expect(mockCrypto.getAddress).toHaveBeenCalledWith(DERIVATION_MODE, "test-xpub", 0, 0);
    expect(xpub.freshAddress).toBe("fresh-address");
  });

  describe("fresh address", () => {
    const usedReceiveIndexes = 4;
    const flushPromises = () => new Promise(resolve => setImmediate(resolve));

    beforeEach(() => {
      mockStorage.getHighestBlockHeightAndHash.mockReturnValue(null);
      mockStorage.hasTx.mockImplementation(
        ({ account, index }: { account: number; index: number }) =>
          account === 0 && index < usedReceiveIndexes,
      );
      mockCrypto.getAddress.mockImplementation(
        async (_mode: string, _xpub: string, account: number, index: number) =>
          `address-${account}-${index}`,
      );
    });

    afterEach(() => {
      mockStorage.hasTx.mockReset().mockReturnValue(true);
      mockCrypto.getAddress.mockReset();
      mockStorage.hasPendingTx.mockReset().mockReturnValue(false);
      mockStorage.removePendingTxs.mockReset();
    });

    test("sync picks the receive address after the last one with a transaction", async () => {
      jest.spyOn(xpub, "fetchHydrateAndStoreNewTxs").mockResolvedValue(0);

      await xpub.sync(jest.fn());

      expect(xpub.freshAddressIndex).toBe(usedReceiveIndexes);
      expect(xpub.freshAddress).toBe(`address-0-${usedReceiveIndexes}`);
    });

    describe("overlapping syncs", () => {
      let releaseFirstSync: () => void;
      let firstSyncHeld: Promise<void>;
      let isFirstSyncHeld: boolean;
      let usedCount: number;

      const startHeldSyncThenRunAnother = async (
        firstSyncUsedCount: number,
        secondSyncUsedCount: number,
      ) => {
        usedCount = firstSyncUsedCount;
        const firstSync = xpub.sync(jest.fn());
        await flushPromises();
        isFirstSyncHeld = false;
        usedCount = secondSyncUsedCount;
        await xpub.sync(jest.fn());
        return { firstSync };
      };

      beforeEach(() => {
        isFirstSyncHeld = true;
        firstSyncHeld = new Promise<void>(resolve => (releaseFirstSync = resolve));
        mockStorage.hasTx.mockImplementation(
          ({ account, index }: { account: number; index: number }) =>
            account === 0 && index < usedCount,
        );
        jest
          .spyOn(xpub, "fetchHydrateAndStoreNewTxs")
          .mockImplementation(async (_logger, _address, _account, index) => {
            if (isFirstSyncHeld && index >= xpub.GAP) await firstSyncHeld;
            return 0;
          });
      });

      test("a sync that read older data and finishes last keeps the newer fresh address", async () => {
        const { firstSync } = await startHeldSyncThenRunAnother(4, 6);
        expect(xpub.freshAddressIndex).toBe(6);

        releaseFirstSync();
        await firstSync;

        expect(xpub.freshAddressIndex).toBe(6);
        expect(xpub.freshAddress).toBe("address-0-6");
      });

      test("a sync that read newer data and finishes last moves the fresh address forward", async () => {
        const { firstSync } = await startHeldSyncThenRunAnother(6, 4);
        expect(xpub.freshAddressIndex).toBe(4);

        releaseFirstSync();
        await firstSync;

        expect(xpub.freshAddressIndex).toBe(6);
        expect(xpub.freshAddress).toBe("address-0-6");
      });
    });

    test("a reorg can move the fresh address back", async () => {
      jest.spyOn(xpub, "fetchHydrateAndStoreNewTxs").mockResolvedValue(0);
      await xpub.sync(jest.fn());
      expect(xpub.freshAddressIndex).toBe(usedReceiveIndexes);

      const indexAfterReorg = usedReceiveIndexes - 1;
      mockStorage.hasTx.mockImplementation(
        ({ account, index }: { account: number; index: number }) =>
          account === 0 && index < indexAfterReorg,
      );
      mockStorage.getHighestBlockHeightAndHash.mockReturnValue({
        height: 100,
        hash: "orphaned",
        time: "",
      });
      Object.assign(mockExplorer, {
        getBlockByHeight: jest.fn().mockResolvedValue({ height: 100, hash: "canonical" }),
      });
      jest.spyOn(xpub, "checkAddressReorg").mockResolvedValue(undefined);

      await xpub.sync(jest.fn());

      expect(xpub.freshAddressIndex).toBe(indexAfterReorg);
      expect(xpub.freshAddress).toBe(`address-0-${indexAfterReorg}`);
    });
  });

  test("getXpubBalance", async () => {
    const addresses = [{ address: "address1", account: 0, index: 0 }];
    jest.spyOn(xpub, "getXpubAddresses").mockResolvedValue(addresses);
    jest.spyOn(xpub, "getAddressesBalance").mockResolvedValue(new BigNumber(100));

    const balance = await xpub.getXpubBalance();

    expect(xpub.getXpubAddresses).toHaveBeenCalled();
    expect(xpub.getAddressesBalance).toHaveBeenCalledWith(addresses);
    expect(balance.toNumber()).toBe(100);
  });

  test("getAccountBalance", async () => {
    const addresses = [{ address: "address1", account: 0, index: 0 }];
    jest.spyOn(xpub, "getAccountAddresses").mockResolvedValue(addresses);
    jest.spyOn(xpub, "getAddressesBalance").mockResolvedValue(new BigNumber(50));

    const balance = await xpub.getAccountBalance(0);

    expect(xpub.getAccountAddresses).toHaveBeenCalledWith(0);
    expect(xpub.getAddressesBalance).toHaveBeenCalledWith(addresses);
    expect(balance.toNumber()).toBe(50);
  });

  test("getAddressBalance", async () => {
    const address = { address: "address1", account: 0, index: 0 };
    const unspentUtxos: Output[] = [
      { value: "30", address: "", output_hash: "", output_index: 0, block_height: 0, rbf: false },
      { value: "20", address: "", output_hash: "", output_index: 0, block_height: 0, rbf: false },
    ];
    mockStorage.getAddressUnspentUtxos.mockReturnValue(unspentUtxos);

    const balance = await xpub.getAddressBalance(address);

    expect(mockStorage.getAddressUnspentUtxos).toHaveBeenCalledWith(address);
    expect(balance.toNumber()).toBe(50);
  });

  test("getNewAddress", async () => {
    const accountAddresses = [{ address: "address1", account: 0, index: 0 }];
    jest.spyOn(xpub, "getAccountAddresses").mockResolvedValue(accountAddresses);
    mockCrypto.getAddress.mockResolvedValue("new-address");

    const newAddress = await xpub.getNewAddress(0, 1);

    expect(xpub.getAccountAddresses).toHaveBeenCalledWith(0);
    expect(mockCrypto.getAddress).toHaveBeenCalledWith(DERIVATION_MODE, "test-xpub", 0, 1);
    expect(newAddress.address).toBe("new-address");
    expect(newAddress.index).toBe(1);
  });

  it("should build transaction correctly", async () => {
    mockCrypto.toOutputScript = jest.fn().mockReturnValue("outputScript");
    mockExplorer.getTxHex.mockResolvedValue("txHex");
    mockStorage.getTx = jest.fn().mockResolvedValue({ account: 0, index: 0 });
    mockStorage.getUniquesAddresses.mockReturnValue([
      { address: "address1", account: 0, index: 0 },
    ]);
    mockStorage.getAddressUnspentUtxos.mockReturnValue([
      {
        output_hash: "hash2",
        output_index: 0,
        value: "1500",
        address: "address1",
        block_height: 1,
        rbf: false,
      },
    ]);

    const tx = await xpub.buildTx(jest.fn(), {
      destAddress: "destinationAddress",
      amount: new BigNumber(1000),
      feePerByte: 1,
      changeAddress: { address: "changeAddress", account: 0, index: 0 },
      utxoPickingStrategy: {
        crypto: mockCrypto,
        derivationMode: DERIVATION_MODE,
        excludedUTXOs: [],
        selectUnspentUtxosToUse: jest.fn().mockResolvedValue({
          totalValue: new BigNumber(2000),
          unspentUtxos: [
            {
              output_hash: "hash2",
              value: new BigNumber(1500),
              address: "address1",
              output_index: 0,
            },
          ],
          fee: new BigNumber(100),
          needChangeoutput: true,
        }),
      },
      sequence: 0,
      opReturnData: undefined,
    });

    expect(tx.inputs.length).toBe(1);
    expect(tx.outputs.length).toBe(2); // one for destAddres, one for change
    expect(tx.fee).toBe(100);
  });

  it("wraps a buildRbfSelection failure as RbfBuildError", async () => {
    mockCrypto.toOutputScript = jest.fn().mockReturnValue("outputScript");

    jest
      .spyOn(xpub as unknown as { buildRbfSelection: () => Promise<unknown> }, "buildRbfSelection")
      .mockRejectedValue(new Error("inner rbf failure"));

    await expect(
      xpub.buildTx(jest.fn(), {
        destAddress: "destinationAddress",
        amount: new BigNumber(1000),
        feePerByte: 1,
        changeAddress: { address: "changeAddress", account: 0, index: 0 },
        utxoPickingStrategy: {
          crypto: mockCrypto,
          derivationMode: DERIVATION_MODE,
          excludedUTXOs: [],
          selectUnspentUtxosToUse: jest.fn(),
        } as never,
        sequence: 0,
        opReturnData: undefined,
        originalTxId: "orig-txid",
      }),
    ).rejects.toMatchObject({
      name: "RbfBuildError",
      message: expect.stringContaining("inner rbf failure"),
      cause: expect.objectContaining({ message: "inner rbf failure" }),
    });
  });

  it("wraps an RBF absolute-fee-increase failure as RbfBuildError", async () => {
    mockCrypto.toOutputScript = jest.fn().mockReturnValue("outputScript");

    jest
      .spyOn(xpub as unknown as { buildRbfSelection: () => Promise<unknown> }, "buildRbfSelection")
      .mockResolvedValue({
        inputs: [],
        associatedDerivations: [],
        total: new BigNumber(2000),
        fee: 100,
        needChangeoutput: false,
        originalTxObj: { virtualSize: () => 200 },
      });

    jest
      .spyOn(
        xpub as unknown as { enforceRbfAbsoluteFeeIncrease: () => Promise<void> },
        "enforceRbfAbsoluteFeeIncrease",
      )
      .mockRejectedValue(
        new Error("RBF requires an additional 522 sats fee increase but there is no change output"),
      );

    const error = await xpub
      .buildTx(jest.fn(), {
        destAddress: "destinationAddress",
        amount: new BigNumber(1000),
        feePerByte: 1,
        changeAddress: { address: "changeAddress", account: 0, index: 0 },
        utxoPickingStrategy: {
          crypto: mockCrypto,
          derivationMode: DERIVATION_MODE,
          excludedUTXOs: [],
          selectUnspentUtxosToUse: jest.fn(),
        } as never,
        sequence: 0,
        opReturnData: undefined,
        originalTxId: "orig-txid",
      })
      .catch(e => e);

    expect(error).toBeInstanceOf(RbfBuildError);
    expect(error.message).toContain("RBF requires an additional 522 sats fee increase");
    expect(error.cause).toBeInstanceOf(Error);
  });
  describe("enforceRbfAbsoluteFeeIncrease", () => {
    type Enforce = (params: {
      originalTxObj: Transaction;
      total: BigNumber;
      outputs: { script: Buffer; value: BigNumber; address: string; isChange: boolean }[];
      outputsValue: BigNumber;
      dustLimit: number;
      replacementVsizeEstimate?: number;
      fallbackReducibleAddress?: string;
      minReplacementFeeSat?: number;
      evictedDescendantsFeeSat?: number;
    }) => Promise<void>;

    const fundingValue = 7176747;
    const originalFee = 627;

    const buildCancel = () => {
      const funding = new Transaction();
      funding.addInput(Buffer.alloc(32, 9), 0);
      funding.addOutput(Buffer.alloc(22, 1), BigInt(fundingValue));
      mockExplorer.getTxHex.mockResolvedValue(funding.toHex());

      const original = new Transaction();
      original.addInput(funding.getHash(), 0);
      original.addOutput(Buffer.alloc(22, 2), BigInt(fundingValue - originalFee));

      const recipient = {
        script: Buffer.alloc(22, 3),
        value: new BigNumber(fundingValue - originalFee),
        address: "selfAddress",
        isChange: false,
      };
      return { original, recipient };
    };

    const enforce = (params: Parameters<Enforce>[0]) =>
      (xpub as unknown as { enforceRbfAbsoluteFeeIncrease: Enforce }).enforceRbfAbsoluteFeeIncrease(
        params,
      );

    it("raises the fee to the caller's minimum, which covers the evicted descendants", async () => {
      const { original, recipient } = buildCancel();

      await enforce({
        originalTxObj: original,
        total: new BigNumber(fundingValue),
        outputs: [recipient],
        outputsValue: recipient.value,
        dustLimit: 50,
        replacementVsizeEstimate: 141,
        fallbackReducibleAddress: "selfAddress",
        minReplacementFeeSat: 878,
      });

      expect(fundingValue - recipient.value.toNumber()).toBe(878);
    });

    it("keeps the relay increase when it exceeds the caller's minimum", async () => {
      const { original, recipient } = buildCancel();

      await enforce({
        originalTxObj: original,
        total: new BigNumber(fundingValue),
        outputs: [recipient],
        outputsValue: recipient.value,
        dustLimit: 50,
        replacementVsizeEstimate: 141,
        fallbackReducibleAddress: "selfAddress",
        minReplacementFeeSat: 700,
      });

      expect(fundingValue - recipient.value.toNumber()).toBe(originalFee + 141);
    });

    it("pays the evicted fees plus the relay fee of a replacement larger than the original", async () => {
      const { original, recipient } = buildCancel();
      const originalVsize = original.virtualSize();
      const replacementVsize = originalVsize + 30;
      const descendantsFee = 141;

      await enforce({
        originalTxObj: original,
        total: new BigNumber(fundingValue),
        outputs: [recipient],
        outputsValue: recipient.value,
        dustLimit: 50,
        replacementVsizeEstimate: replacementVsize,
        fallbackReducibleAddress: "selfAddress",
        minReplacementFeeSat: originalFee + descendantsFee + originalVsize,
        evictedDescendantsFeeSat: descendantsFee,
      });

      expect(fundingValue - recipient.value.toNumber()).toBe(
        originalFee + descendantsFee + replacementVsize,
      );
    });

    it("refuses a replacement whose only output cannot pay the evicted descendants", async () => {
      const { original, recipient } = buildCancel();

      await expect(
        enforce({
          originalTxObj: original,
          total: new BigNumber(fundingValue),
          outputs: [recipient],
          outputsValue: recipient.value,
          dustLimit: 50,
          replacementVsizeEstimate: 141,
          fallbackReducibleAddress: "selfAddress",
          evictedDescendantsFeeSat: fundingValue,
        }),
      ).rejects.toMatchObject({
        name: "RbfInsufficientFunds",
        message: expect.stringContaining("Cannot build a valid replacement"),
      });
      expect(recipient.value.toNumber()).toBe(fundingValue - originalFee);
    });

    it("refuses to drop the only output of a replacement below the dust limit", async () => {
      const { original, recipient } = buildCancel();
      const dustLimit = 50;
      const leftOver = 10;

      await expect(
        enforce({
          originalTxObj: original,
          total: new BigNumber(fundingValue),
          outputs: [recipient],
          outputsValue: recipient.value,
          dustLimit,
          replacementVsizeEstimate: 141,
          fallbackReducibleAddress: "selfAddress",
          minReplacementFeeSat: fundingValue - leftOver,
        }),
      ).rejects.toMatchObject({
        name: "RbfInsufficientFunds",
        message: expect.stringContaining("Cannot build a valid replacement"),
      });
    });
  });
});

const pendingTx = (id: string, index: number): TX => ({
  id,
  account: 0,
  index,
  address: `address-${index}`,
  received_at: "2026-12-09T12:00:00Z",
  block: null,
  inputs: [],
  outputs: [
    {
      value: "1000",
      address: `address-${index}`,
      output_hash: id,
      output_index: 0,
      block_height: null,
      rbf: false,
    },
  ],
  fees: 100,
});

const xpubListing = (pendingsByAddress: Record<string, TX[]>) => {
  mockCrypto.getAddress.mockImplementation(
    async (_mode, _xpub, _account, index) => `address-${index}`,
  );
  const explorer = {
    ...createMockExplorer(),
    getTxsSinceBlockheight: jest.fn(
      async (
        _batchSize: number,
        { address }: { address: string },
        _from: number,
        _to: number,
        isPending: boolean,
      ) => ({ txs: isPending ? (pendingsByAddress[address] ?? []) : [], nextPageToken: null }),
    ),
  };
  return new Xpub({
    storage: new BitcoinLikeStorage(),
    explorer: explorer as unknown as IExplorer,
    crypto: mockCrypto,
    xpub: "test-xpub",
    derivationMode: DerivationModes.TAPROOT,
  });
};

describe("Xpub.sync scanned addresses", () => {
  it("records one empty block past the last address with a transaction", async () => {
    const xpub = xpubListing({ "address-25": [pendingTx("past-first-block", 25)] });
    xpub.storage.appendTxs(jest.fn(), [pendingTx("past-first-block", 25)]);

    await xpub.sync(jest.fn());

    expect(xpub.scannedAddressCounts).toEqual([xpub.GAP, xpub.GAP]);
  });

  it("extends the scanned addresses to the block after the last one with a transaction", async () => {
    const xpub = xpubListing({ "address-5": [pendingTx("in-first-block", 5)] });

    await xpub.sync(jest.fn());

    expect(xpub.scannedAddressCounts).toEqual([2 * xpub.GAP, xpub.GAP]);
  });
});
