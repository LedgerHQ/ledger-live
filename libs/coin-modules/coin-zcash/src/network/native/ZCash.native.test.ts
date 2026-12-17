import BigNumber from "bignumber.js";
import { firstValueFrom, lastValueFrom, toArray } from "rxjs";
import type {
  ZcashShieldedNote,
  ZcashShieldedTransaction,
  ZcashSyncChunkResult,
} from "@ledgerhq/zcash-utils-react-native";
import { ZcashEngineUnavailable } from "../../types/errors";
import { createZCashClient } from "./ZCash.native";
import { setZcashNativeEngineLoader } from "./engineLoader";

jest.mock("@ledgerhq/logs", () => ({ log: jest.fn() }));

const mockChainTip = jest.fn();
const mockFindBlockHeight = jest.fn();
const mockDeriveOrchardAddress = jest.fn();
const mockTransactionDetails = jest.fn();
const mockSyncStart = jest.fn();
const mockSyncFinish = jest.fn();
const mockSyncCancel = jest.fn();
const mockSyncFree = jest.fn();

jest.mock("@ledgerhq/zcash-utils-react-native", () => ({
  chainTip: (...args: unknown[]) => mockChainTip(...args),
  findBlockHeight: (...args: unknown[]) => mockFindBlockHeight(...args),
  deriveOrchardAddress: (...args: unknown[]) => mockDeriveOrchardAddress(...args),
  transactionDetails: (...args: unknown[]) => mockTransactionDetails(...args),
  syncStart: (...args: unknown[]) => mockSyncStart(...args),
  syncFinish: (...args: unknown[]) => mockSyncFinish(...args),
  syncCancel: (...args: unknown[]) => mockSyncCancel(...args),
  syncFree: (...args: unknown[]) => mockSyncFree(...args),
}));

setZcashNativeEngineLoader(async () => jest.requireMock("@ledgerhq/zcash-utils-react-native"));

const GRPC_URL = "https://zaino.example:443";
const VIEWING_KEY = "uview1-secret-viewing-key";

const incomingNote = (nullifier: string): ZcashShieldedNote => ({
  amount: 150_000,
  transferType: "incoming",
  memo: "",
  pool: "orchard",
  nullifier,
  isSpent: false,
});

const transaction = (txid: string, notes: ZcashShieldedNote[]): ZcashShieldedTransaction => ({
  txid,
  hex: "00",
  blockHeight: 105,
  blockHash: "hash",
  blockTime: 1_700_000_000,
  fee: 10_000,
  transparentOut: 0,
  hasTransparentInputs: false,
  saplingNotes: [],
  orchardNotes: notes,
  ironwoodNotes: [],
});

const chunkResult = (
  transactions: ZcashShieldedTransaction[],
  blocksScanned: number,
  spentKnownNullifiers: string[] = [],
): ZcashSyncChunkResult => ({
  transactions,
  stats: { blocksScanned, elapsedMs: 1, spentKnownNullifiers },
});

const unavailable = () =>
  Object.assign(new Error("native module missing"), { code: "ZCASH_FFI_UNAVAILABLE" });
const cancelled = () => Object.assign(new Error("cancelled"), { code: "ZCASH_FFI_CANCELLED" });
const noop = () => undefined;
const nextTick = () =>
  jest.requireActual<typeof import("timers/promises")>("timers/promises").setImmediate();

const scan = (overrides: { startBlockHeight?: number; knownNullifiers?: string[] } = {}) =>
  createZCashClient({ grpcUrl: GRPC_URL }).syncShielded({
    viewingKey: VIEWING_KEY,
    startBlockHeight: 100,
    maxBatchSize: 10,
    ...overrides,
  });

const startPendingScan = async () => {
  mockChainTip.mockResolvedValue(119);
  let rejectFinish: (error: unknown) => void = noop;
  mockSyncFinish.mockReturnValue(
    new Promise((_resolve, reject) => {
      rejectFinish = reject;
    }),
  );
  mockSyncCancel.mockImplementation(() => rejectFinish(cancelled()));

  const emissions: unknown[] = [];
  const subscription = scan().subscribe(result => emissions.push(result));
  await nextTick();
  return { emissions, subscription };
};

describe("createZCashClient (react-native)", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockSyncStart.mockResolvedValue("handle-1");
  });

  it("keeps the endpoint and defaults the network to mainnet", () => {
    expect(createZCashClient({ grpcUrl: GRPC_URL })).toMatchObject({
      grpcUrl: GRPC_URL,
      network: "mainnet",
    });
  });

  it("asks for 2,000-block scan chunks, smaller than desktop's", () => {
    expect(createZCashClient({ grpcUrl: GRPC_URL }).shieldedBatchSize).toBe(2_000);
  });

  it("reads the chain tip from the engine", async () => {
    mockChainTip.mockResolvedValue(3_679_571);

    await expect(createZCashClient({ grpcUrl: GRPC_URL }).getChainTip()).resolves.toBe(3_679_571);
    expect(mockChainTip).toHaveBeenCalledWith(GRPC_URL);
  });

  it("finds the block height of a timestamp", async () => {
    mockFindBlockHeight.mockResolvedValue(2_500_000);

    await expect(
      createZCashClient({ grpcUrl: GRPC_URL }).findBlockHeight(1_700_000_000),
    ).resolves.toBe(2_500_000);
    expect(mockFindBlockHeight).toHaveBeenCalledWith(GRPC_URL, 1_700_000_000);
  });

  it("derives the shielded address from the viewing key", async () => {
    mockDeriveOrchardAddress.mockResolvedValue("u1address");

    await expect(
      createZCashClient({ grpcUrl: GRPC_URL }).deriveShieldedAddress(VIEWING_KEY),
    ).resolves.toBe("u1address");
    expect(mockDeriveOrchardAddress).toHaveBeenCalledWith(VIEWING_KEY);
  });

  it("estimates the remaining sync time", async () => {
    const estimate = await createZCashClient({ grpcUrl: GRPC_URL }).estimatedSyncTime(100);

    expect(estimate(0)).toEqual({ hours: 0, minutes: 0 });
  });

  describe("transactionDetails", () => {
    const requests = [{ txid: "tx-1", height: 10, prevouts: [] }];

    it("passes the network and the viewing key to the engine", async () => {
      mockTransactionDetails.mockResolvedValue([{ txid: "tx-1", fee: "10000", payees: ["u1a"] }]);

      const results = await createZCashClient({
        grpcUrl: GRPC_URL,
        network: "testnet",
      }).transactionDetails!(requests, VIEWING_KEY);

      expect(results).toEqual([{ txid: "tx-1", fee: "10000", payees: ["u1a"] }]);
      expect(mockTransactionDetails).toHaveBeenCalledWith(
        GRPC_URL,
        requests,
        "testnet",
        VIEWING_KEY,
      );
    });

    it("reports a fee the engine could not establish as null", async () => {
      mockTransactionDetails.mockResolvedValue([{ txid: "tx-1", payees: [] }]);

      const results = await createZCashClient({ grpcUrl: GRPC_URL }).transactionDetails!(requests);

      expect(results).toEqual([{ txid: "tx-1", fee: null, payees: [] }]);
    });

    it("refuses a network the engine does not know", async () => {
      await expect(
        createZCashClient({ grpcUrl: GRPC_URL, network: "regtest" }).transactionDetails!(requests),
      ).rejects.toThrow("Unsupported Zcash network: regtest");
      expect(mockTransactionDetails).not.toHaveBeenCalled();
    });
  });

  it.each([
    "buildTransaction",
    "buildIronwoodTransaction",
    "finalizeTransaction",
    "broadcastTransaction",
  ] as const)("leaves %s out until sending exists", method => {
    expect(createZCashClient({ grpcUrl: GRPC_URL })[method]).toBeUndefined();
  });

  describe("without the native engine", () => {
    it("fails with the typed error when the app registered no engine", async () => {
      let isolated: typeof import("./ZCash.native") | undefined;
      jest.isolateModules(() => {
        isolated = jest.requireActual<typeof import("./ZCash.native")>("./ZCash.native");
      });

      await expect(
        isolated!.createZCashClient({ grpcUrl: GRPC_URL }).getChainTip(),
      ).rejects.toMatchObject({ name: "ZcashEngineUnavailable" });
    });

    it.each([
      ["getChainTip", (client: ReturnType<typeof createZCashClient>) => client.getChainTip()],
      [
        "findBlockHeight",
        (client: ReturnType<typeof createZCashClient>) => client.findBlockHeight(1),
      ],
      [
        "deriveShieldedAddress",
        (client: ReturnType<typeof createZCashClient>) => client.deriveShieldedAddress(VIEWING_KEY),
      ],
    ])("fails %s with the typed error", async (_name, call) => {
      mockChainTip.mockRejectedValue(unavailable());
      mockFindBlockHeight.mockRejectedValue(unavailable());
      mockDeriveOrchardAddress.mockRejectedValue(unavailable());

      await expect(call(createZCashClient({ grpcUrl: GRPC_URL }))).rejects.toBeInstanceOf(
        ZcashEngineUnavailable,
      );
    });

    it("fails a scan with the typed error and never repeats the viewing key", async () => {
      mockChainTip.mockResolvedValue(120);
      mockSyncStart.mockRejectedValue(unavailable());

      const stream = createZCashClient({ grpcUrl: GRPC_URL }).syncShielded({
        viewingKey: VIEWING_KEY,
        startBlockHeight: 100,
        maxBatchSize: 10,
      });

      const error = await firstValueFrom(stream).catch(caught => caught);
      expect(error).toBeInstanceOf(ZcashEngineUnavailable);
      expect(String(error.message)).not.toContain(VIEWING_KEY);
    });

    it("fails transactionDetails with the typed error", async () => {
      mockTransactionDetails.mockRejectedValue(unavailable());

      await expect(
        createZCashClient({ grpcUrl: GRPC_URL }).transactionDetails!(
          [{ txid: "tx-1", height: 10, prevouts: [] }],
          VIEWING_KEY,
        ),
      ).rejects.toBeInstanceOf(ZcashEngineUnavailable);
    });
  });

  describe("syncShielded", () => {
    it("emits one result per chunk with BigNumber amounts", async () => {
      mockChainTip.mockResolvedValue(119);
      mockSyncFinish
        .mockResolvedValueOnce(chunkResult([transaction("tx-a", [incomingNote("nf-a")])], 10))
        .mockResolvedValueOnce(chunkResult([], 10));

      const results = await lastValueFrom(scan().pipe(toArray()));

      expect(results.map(({ lastProcessedBlock }) => lastProcessedBlock)).toEqual([109, 119]);
      expect(results[1]).toMatchObject({ processedBlocks: 20, remainingBlocks: 0 });
      expect(results[0]!.transactions[0]!.fee).toEqual(new BigNumber(10_000));
      expect(results[0]!.transactions[0]!.decryptedData?.orchard_outputs[0]!.amount).toEqual(
        new BigNumber(150_000),
      );
    });

    it("scans each chunk with the inclusive heights of its range", async () => {
      mockChainTip.mockResolvedValue(119);
      mockSyncFinish.mockResolvedValue(chunkResult([], 10));

      await lastValueFrom(scan().pipe(toArray()));

      expect(
        mockSyncStart.mock.calls.map(([params]) => [params.startHeight, params.endHeight]),
      ).toEqual([
        [100, 109],
        [110, 119],
      ]);
    });

    it("carries the known nullifiers and the ones found in earlier chunks into the next", async () => {
      mockChainTip.mockResolvedValue(119);
      mockSyncFinish
        .mockResolvedValueOnce(chunkResult([transaction("tx-a", [incomingNote("nf-found")])], 10))
        .mockResolvedValueOnce(chunkResult([], 10, ["nf-known"]));

      const results = await lastValueFrom(scan({ knownNullifiers: ["nf-known"] }).pipe(toArray()));

      expect(mockSyncStart.mock.calls[0]![0].knownNullifiers).toEqual(["nf-known"]);
      expect(mockSyncStart.mock.calls[1]![0].knownNullifiers).toEqual(["nf-known", "nf-found"]);
      expect(results[1]!.spentKnownNullifiers).toEqual(["nf-known"]);
    });

    it("frees the handle of every chunk", async () => {
      mockChainTip.mockResolvedValue(119);
      mockSyncStart.mockResolvedValueOnce("handle-1").mockResolvedValueOnce("handle-2");
      mockSyncFinish.mockResolvedValue(chunkResult([], 10));

      await lastValueFrom(scan().pipe(toArray()));

      expect(mockSyncFree.mock.calls).toEqual([["handle-1"], ["handle-2"]]);
    });

    it("reports the cursor when the account is already at the tip", async () => {
      mockChainTip.mockResolvedValue(99);

      const results = await lastValueFrom(scan({ startBlockHeight: 100 }).pipe(toArray()));

      expect(results).toEqual([
        { processedBlocks: 0, remainingBlocks: 0, lastProcessedBlock: 99, transactions: [] },
      ]);
      expect(mockSyncStart).not.toHaveBeenCalled();
    });

    it("rejects arguments the engine would refuse before calling it", async () => {
      await expect(firstValueFrom(scan({ startBlockHeight: -1 }))).rejects.toThrow(
        "invalid negative arg startBlockHeight",
      );
      expect(mockChainTip).not.toHaveBeenCalled();
    });

    describe("when the engine fails a chunk", () => {
      it("surfaces an error that is not a cancel and still releases the handle", async () => {
        mockChainTip.mockResolvedValue(119);
        mockSyncFinish.mockRejectedValue(new Error("scan crashed"));

        await expect(firstValueFrom(scan())).rejects.toThrow("scan crashed");

        expect(mockSyncFree).toHaveBeenCalledWith("handle-1");
        expect(mockSyncStart).toHaveBeenCalledTimes(1);
      });

      it("surfaces a cancel code nobody asked for instead of treating it as an empty chunk", async () => {
        mockChainTip.mockResolvedValue(119);
        mockSyncFinish.mockRejectedValue(cancelled());

        await expect(firstValueFrom(scan())).rejects.toMatchObject({ code: "ZCASH_FFI_CANCELLED" });

        expect(mockSyncFree).toHaveBeenCalledWith("handle-1");
      });
    });

    describe("when the subscriber leaves before the scan has a handle", () => {
      it("frees the handle that arrives late without waiting for a result", async () => {
        mockChainTip.mockResolvedValue(119);
        let resolveStart: (handle: string) => void = noop;
        mockSyncStart.mockReturnValue(
          new Promise<string>(resolve => {
            resolveStart = resolve;
          }),
        );
        const emissions: unknown[] = [];
        const subscription = scan().subscribe(result => emissions.push(result));
        await nextTick();

        subscription.unsubscribe();
        resolveStart("late-handle");
        await nextTick();

        expect(mockSyncFinish).not.toHaveBeenCalled();
        expect(mockSyncFree).toHaveBeenCalledWith("late-handle");
        expect(mockSyncStart).toHaveBeenCalledTimes(1);
        expect(emissions).toEqual([]);
      });
    });

    describe("when the subscriber leaves mid-chunk", () => {
      it("cancels the scan of the in-flight chunk", async () => {
        const { subscription } = await startPendingScan();

        subscription.unsubscribe();

        expect(mockSyncCancel).toHaveBeenCalledWith("handle-1");
      });

      it("emits nothing after the cancel and releases the handle", async () => {
        const { emissions, subscription } = await startPendingScan();

        subscription.unsubscribe();
        await nextTick();

        expect(emissions).toEqual([]);
        expect(mockSyncFree).toHaveBeenCalledWith("handle-1");
        expect(mockSyncStart).toHaveBeenCalledTimes(1);
      });
    });
  });
});
