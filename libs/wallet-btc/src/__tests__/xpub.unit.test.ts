import BigNumber from "bignumber.js";
import range from "lodash/range";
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

    test("a sync started while another runs does not reset the fresh address of the first", async () => {
      let releaseFirstSync = () => {};
      const firstSyncBlocked = new Promise<void>(resolve => (releaseFirstSync = resolve));
      let releaseSecondSync = () => {};
      const secondSyncBlocked = new Promise<void>(resolve => (releaseSecondSync = resolve));
      let isSecondSyncStarted = false;
      jest
        .spyOn(xpub, "fetchHydrateAndStoreNewTxs")
        .mockImplementation(async (_logger, _address, _account, index) => {
          if (isSecondSyncStarted) await secondSyncBlocked;
          else if (index >= xpub.GAP) await firstSyncBlocked;
          return 0;
        });

      const firstSync = xpub.sync(jest.fn());
      await flushPromises();
      isSecondSyncStarted = true;
      const secondSync = xpub.sync(jest.fn());
      await flushPromises();
      releaseFirstSync();
      await firstSync;

      expect(xpub.freshAddressIndex).toBe(usedReceiveIndexes);
      expect(xpub.freshAddress).toBe(`address-0-${usedReceiveIndexes}`);

      releaseSecondSync();
      await secondSync;
      expect(xpub.freshAddress).toBe(`address-0-${usedReceiveIndexes}`);
    });

    test("a sync refreshing pending transactions does not make the first sync reuse their address", async () => {
      const pendingOnlyIndex = usedReceiveIndexes - 1;
      const storedReceiveIndexes = new Set(range(usedReceiveIndexes));
      mockStorage.hasTx.mockImplementation(
        ({ account, index }: { account: number; index: number }) =>
          account === 0 && storedReceiveIndexes.has(index),
      );
      mockStorage.hasPendingTx.mockImplementation(
        ({ account, index }: { account: number; index: number }) =>
          account === 0 && index === pendingOnlyIndex,
      );
      mockStorage.removePendingTxs.mockImplementation(
        (_logger: unknown, { account, index }: { account: number; index: number }) => {
          if (account === 0) storedReceiveIndexes.delete(index);
        },
      );
      let releaseFirstSync = () => {};
      const firstSyncBlocked = new Promise<void>(resolve => (releaseFirstSync = resolve));
      let releaseSecondSync = () => {};
      const secondSyncBlocked = new Promise<void>(resolve => (releaseSecondSync = resolve));
      let isSecondSyncStarted = false;
      jest
        .spyOn(xpub, "fetchHydrateAndStoreNewTxs")
        .mockImplementation(async (_logger, _address, account, index) => {
          if (isSecondSyncStarted) await secondSyncBlocked;
          else if (index >= xpub.GAP) await firstSyncBlocked;
          if (account === 0 && index === pendingOnlyIndex) storedReceiveIndexes.add(index);
          return 0;
        });

      const firstSync = xpub.sync(jest.fn());
      await flushPromises();
      isSecondSyncStarted = true;
      const secondSync = xpub.sync(jest.fn());
      await flushPromises();
      releaseFirstSync();
      await firstSync;

      expect(xpub.freshAddressIndex).toBe(usedReceiveIndexes);
      expect(xpub.freshAddress).toBe(`address-0-${usedReceiveIndexes}`);

      releaseSecondSync();
      await secondSync;
    });

    describe("overlapping syncs", () => {
      let usedUpTo: number;
      let isSecondSyncStarted: boolean;
      let releaseFirstSync: () => void;
      let firstSyncHeld: Promise<void>;

      const holdFirstSyncReceiveScan = (when: "before" | "after") => {
        const syncAccount = xpub.syncAccount.bind(xpub);
        jest.spyOn(xpub, "syncAccount").mockImplementation(async (...args) => {
          const holdsThisCall = !isSecondSyncStarted && args[1] === 0;
          if (holdsThisCall && when === "before") await firstSyncHeld;
          const lastIndex = await syncAccount(...args);
          if (holdsThisCall && when === "after") await firstSyncHeld;
          return lastIndex;
        });
      };

      beforeEach(() => {
        usedUpTo = usedReceiveIndexes;
        isSecondSyncStarted = false;
        firstSyncHeld = new Promise<void>(resolve => (releaseFirstSync = resolve));
        mockStorage.hasTx.mockImplementation(
          ({ account, index }: { account: number; index: number }) =>
            account === 0 && index < usedUpTo,
        );
      });

      test("a slower sync that read older data does not overwrite the fresh address of a newer sync", async () => {
        jest.spyOn(xpub, "fetchHydrateAndStoreNewTxs").mockResolvedValue(0);
        holdFirstSyncReceiveScan("after");

        const firstSync = xpub.sync(jest.fn());
        await flushPromises();
        isSecondSyncStarted = true;
        usedUpTo = usedReceiveIndexes + 2;
        await xpub.sync(jest.fn());
        expect(xpub.freshAddressIndex).toBe(usedUpTo);

        releaseFirstSync();
        await firstSync;

        expect(xpub.freshAddressIndex).toBe(usedUpTo);
        expect(xpub.freshAddress).toBe(`address-0-${usedUpTo}`);
      });

      test("a slower sync that saw a newer payment moves the fresh address forward", async () => {
        jest.spyOn(xpub, "fetchHydrateAndStoreNewTxs").mockResolvedValue(0);
        holdFirstSyncReceiveScan("before");

        const firstSync = xpub.sync(jest.fn());
        await flushPromises();
        isSecondSyncStarted = true;
        await xpub.sync(jest.fn());
        expect(xpub.freshAddressIndex).toBe(usedReceiveIndexes);

        usedUpTo = usedReceiveIndexes + 1;
        releaseFirstSync();
        await firstSync;

        expect(xpub.freshAddressIndex).toBe(usedUpTo);
        expect(xpub.freshAddress).toBe(`address-0-${usedUpTo}`);
      });

      test("a newer sync that fails does not discard the result of an older one", async () => {
        jest.spyOn(xpub, "fetchHydrateAndStoreNewTxs").mockImplementation(async () => {
          if (isSecondSyncStarted) throw new Error("explorer unavailable");
          return 0;
        });
        holdFirstSyncReceiveScan("after");

        const firstSync = xpub.sync(jest.fn());
        await flushPromises();
        isSecondSyncStarted = true;
        await expect(xpub.sync(jest.fn())).rejects.toThrow("explorer unavailable");

        releaseFirstSync();
        await firstSync;

        expect(xpub.freshAddressIndex).toBe(usedReceiveIndexes);
        expect(xpub.freshAddress).toBe(`address-0-${usedReceiveIndexes}`);
      });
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
