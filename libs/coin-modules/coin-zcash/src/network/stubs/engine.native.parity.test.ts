import type {
  ZcashShieldedNote,
  ZcashShieldedTransaction,
} from "@ledgerhq/zcash-utils-react-native";
import { rehydrateSyncResult } from "../serialization/rehydrate";
import type { ShieldedSyncResultRaw } from "../types";
import { startSyncJob as startNodeSyncJob } from "../engine";
import { startSyncJob as startMobileSyncJob } from "./engine.native";

jest.mock("@ledgerhq/logs", () => ({ log: jest.fn() }));

type RecordedChunk = {
  transactions: ZcashShieldedTransaction[];
  stats: { blocksScanned: number; elapsedMs: number; spentKnownNullifiers: string[] };
};

const mockNodeChainTip = jest.fn();
const mockNodeStartSync = jest.fn();
const mockMobileChainTip = jest.fn();
const mockMobileSyncStart = jest.fn();
const mockMobileSyncFinish = jest.fn();

jest.mock("@ledgerhq/zcash-utils", () => ({
  __esModule: true,
  getChainTip: (...args: unknown[]) => mockNodeChainTip(...args),
  startSync: (...args: unknown[]) => mockNodeStartSync(...args),
}));

jest.mock("@ledgerhq/zcash-utils-react-native", () => ({
  chainTip: (...args: unknown[]) => mockMobileChainTip(...args),
  syncStart: (...args: unknown[]) => mockMobileSyncStart(...args),
  syncFinish: (...args: unknown[]) => mockMobileSyncFinish(...args),
  syncCancel: jest.fn(),
  syncFree: jest.fn(),
}));

const note = (overrides: Partial<ZcashShieldedNote>): ZcashShieldedNote => ({
  amount: 150_000,
  transferType: "incoming",
  memo: "",
  pool: "orchard",
  isSpent: false,
  ...overrides,
});

const baseTransaction = (txid: string): ZcashShieldedTransaction => ({
  txid,
  hex: "0a0b",
  blockHeight: 105,
  blockHash: "block-hash",
  blockTime: 1_700_000_000,
  fee: 10_000,
  transparentOut: 2_500,
  hasTransparentInputs: true,
  saplingNotes: [],
  orchardNotes: [],
  ironwoodNotes: [],
});

const recordedChunks: RecordedChunk[] = [
  {
    transactions: [
      {
        ...baseTransaction("tx-a"),
        saplingNotes: [note({ amount: 40_000, pool: "sapling" })],
        orchardNotes: [
          note({
            nullifier: "nf-incoming",
            rho: "rho",
            rseed: "rseed",
            cmx: "cmx",
            position: "7",
            recipient: "u1recipient",
          }),
          note({ transferType: "outgoing", nullifier: "nf-outgoing", isSpent: true }),
        ],
        ironwoodNotes: [
          note({ pool: "ironwood", nullifier: "nf-ironwood", transferType: "internal" }),
        ],
      },
    ],
    stats: { blocksScanned: 10, elapsedMs: 5, spentKnownNullifiers: [] },
  },
  {
    transactions: [baseTransaction("tx-b")],
    stats: { blocksScanned: 10, elapsedMs: 5, spentKnownNullifiers: ["nf-known"] },
  },
];

const args = {
  grpcUrl: "https://zaino.example:443",
  network: "mainnet",
  viewingKey: "uview1-test",
  startBlockHeight: 100,
  maxBatchSize: 10,
  knownNullifiers: ["nf-known"],
};

async function collect(
  run: (onChunk: (chunk: ShieldedSyncResultRaw) => void) => Promise<void>,
): Promise<ShieldedSyncResultRaw[]> {
  const chunks: ShieldedSyncResultRaw[] = [];
  await run(chunk => chunks.push(chunk));
  return chunks;
}

describe("react-native scan loop against the node one", () => {
  beforeEach(() => {
    jest.resetAllMocks();
    mockNodeChainTip.mockResolvedValue(119);
    mockMobileChainTip.mockResolvedValue(119);

    let nodeChunk = 0;
    mockNodeStartSync.mockImplementation(async () => {
      const { transactions, stats } = recordedChunks[nodeChunk++]!;
      const pending = [...transactions];
      return {
        next: async () => pending.shift() ?? null,
        stats: async () => stats,
        cancel: jest.fn(),
      };
    });

    let mobileChunk = 0;
    mockMobileSyncStart.mockResolvedValue("handle");
    mockMobileSyncFinish.mockImplementation(async () => recordedChunks[mobileChunk++]);
  });

  it("emits the same raw results for the same engine output", async () => {
    const hooks = { isCancelled: () => false };

    const nodeChunks = await collect(onChunk => startNodeSyncJob(args, onChunk, hooks));
    const mobileChunks = await collect(onChunk => startMobileSyncJob(args, onChunk, hooks));

    expect(mobileChunks).toEqual(nodeChunks);
    expect(mobileChunks).toHaveLength(2);
  });

  it("deserializes to the same results through the shared reducer input", async () => {
    const hooks = { isCancelled: () => false };

    const nodeChunks = await collect(onChunk => startNodeSyncJob(args, onChunk, hooks));
    const mobileChunks = await collect(onChunk => startMobileSyncJob(args, onChunk, hooks));

    expect(mobileChunks.map(rehydrateSyncResult)).toEqual(nodeChunks.map(rehydrateSyncResult));
  });

  it("asks the engine for the same nullifiers as the node loop", async () => {
    const hooks = { isCancelled: () => false };

    await collect(onChunk => startNodeSyncJob(args, onChunk, hooks));
    await collect(onChunk => startMobileSyncJob(args, onChunk, hooks));

    const nodeNullifiers = mockNodeStartSync.mock.calls.map(([params]) => params.knownNullifiers);
    const mobileNullifiers = mockMobileSyncStart.mock.calls.map(
      ([params]) => params.knownNullifiers,
    );
    expect(mobileNullifiers).toEqual(nodeNullifiers);
  });
});
