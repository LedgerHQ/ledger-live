import { Subject } from "rxjs";
import { generateMnemonic } from "bip39";
import { orchardAddressFromUfvk, testDeriveKeys } from "@ledgerhq/zcash-utils";
import type { ShieldedSyncResult, ZCashClient } from "../../network/types";
import { testContext } from "../../test/coinConfig";
import { encodeCraftedTransaction } from "../craftedTransaction";
import { getZCashClient } from "../engineClient";
import { scanShielded } from "../scanShielded";
import { accountPubkeyFromXpub } from "../transparentKeys";
import { buildZcashAccountIntentData, extractCraftedInputs } from "../zcashPrimitives";

jest.mock("../engineClient", () => ({
  getZCashClient: jest.fn(),
}));

const MNEMONIC = generateMnemonic(256);
const DERIVED = testDeriveKeys(MNEMONIC, 0, "mainnet");
const SHIELDED_UA = orchardAddressFromUfvk(DERIVED.ufvk);
const T_RECIPIENT = "t1Rv4exT7bqhZqi2j7xz8bUHDMxwosrjADU";

describe("zcashPrimitives", () => {
  const sampleUtxos = [
    {
      hash: "aa".repeat(32),
      outputIndex: 0,
      value: 100_000n,
      address: T_RECIPIENT,
      derivationScope: 0,
      addressIndex: 0,
    },
  ];
  const sampleNotes = [
    {
      txid: "bb".repeat(32),
      outputIndex: 0,
      value: "50000",
      nullifier: "11".repeat(32),
      rho: "22".repeat(32),
      rseed: "33".repeat(32),
      cmx: "44".repeat(32),
      position: "1",
      recipient: "55".repeat(43),
    },
    {
      txid: "cc".repeat(32),
      outputIndex: 1,
      value: "200000",
      nullifier: "66".repeat(32),
      rho: "77".repeat(32),
      rseed: "88".repeat(32),
      cmx: "99".repeat(32),
      position: "2",
      recipient: "aa".repeat(43),
    },
  ];

  it("minimizes private data for t→t (no UFVK, no notes, includes pubkey and UTXOs)", () => {
    const res = buildZcashAccountIntentData("zcash", {
      sourcePool: "transparent",
      recipient: T_RECIPIENT,
      xpub: DERIVED.xpub,
      syncedHeight: 3_600_000,
      accountIndex: 0,
      ufvk: DERIVED.ufvk,
      shieldedSynced: true,
      utxos: sampleUtxos,
      transparentTotal: 100_000n,
      notes: sampleNotes,
      shieldedTotal: 250_000n,
    });

    expect(res.transferType).toBe("transparent");
    expect(res.spendsShielded).toBe(false);
    expect(res.data.ufvk).toBeUndefined();
    expect(res.data.notes).toBeUndefined();
    expect(res.data.utxos).toEqual(sampleUtxos);
    expect(res.data.transparentAccountPubkey).toBe(accountPubkeyFromXpub(DERIVED.xpub));
    expect(res.data.spendableTotal).toBe(100_000n);
  });

  it("includes UFVK and UTXOs (no notes) for t→z", () => {
    const res = buildZcashAccountIntentData("zcash", {
      sourcePool: "transparent",
      recipient: SHIELDED_UA,
      xpub: DERIVED.xpub,
      syncedHeight: 3_600_000,
      accountIndex: 0,
      ufvk: DERIVED.ufvk,
      shieldedSynced: true,
      utxos: sampleUtxos,
      transparentTotal: 100_000n,
      notes: sampleNotes,
      shieldedTotal: 250_000n,
    });

    expect(res.transferType).toBe("transparent-to-shielded");
    expect(res.spendsShielded).toBe(false);
    expect(res.data.ufvk).toBe(DERIVED.ufvk);
    expect(res.data.notes).toBeUndefined();
    expect(res.data.utxos).toEqual(sampleUtxos);
  });

  it("includes UFVK and descending-sorted notes (no UTXOs, no pubkey) for z→z and z→t", () => {
    const res = buildZcashAccountIntentData("zcash", {
      sourcePool: "ironwood",
      recipient: SHIELDED_UA,
      xpub: DERIVED.xpub,
      syncedHeight: 3_600_000,
      accountIndex: 0,
      ufvk: DERIVED.ufvk,
      shieldedSynced: true,
      utxos: sampleUtxos,
      transparentTotal: 100_000n,
      notes: sampleNotes,
      shieldedTotal: 250_000n,
    });

    expect(res.transferType).toBe("shielded");
    expect(res.spendsShielded).toBe(true);
    expect(res.data.ufvk).toBe(DERIVED.ufvk);
    expect(res.data.utxos).toBeUndefined();
    expect(res.data.transparentAccountPubkey).toBeUndefined();
    expect(res.data.notes?.map(n => n.nullifier)).toEqual(["66".repeat(32), "11".repeat(32)]);
    expect(res.data.spendableTotal).toBe(250_000n);
  });

  it("extracts spent transparent outpoints and candidate Ironwood nullifiers from crafted envelope", () => {
    const txid = "ab".repeat(32);
    const nfReal = "11".repeat(32);
    const nfDummy = "ff".repeat(32);
    const envelope = encodeCraftedTransaction({
      pczt: "deadbeef",
      pcztTransaction: {
        transparentInputs: [
          { prevoutTxid: Uint8Array.from(Buffer.from(txid, "hex").reverse()), prevoutIndex: 2 },
        ],
        ironwoodBundle: {
          actions: [
            { nullifier: Uint8Array.from(Buffer.from(nfReal, "hex")) },
            { nullifier: Uint8Array.from(Buffer.from(nfDummy, "hex")) },
          ],
        },
      },
    });

    const extracted = extractCraftedInputs(envelope, new Set([nfReal]));
    expect(extracted.transparentOutpoints).toEqual([`${txid}-2`]);
    expect(extracted.shieldedNullifiers).toEqual([nfReal]);
  });

  it("streams shielded chunks via scanShielded and unsubscribes on AbortSignal", async () => {
    const subject = new Subject<ShieldedSyncResult>();
    const mocked = jest.mocked(getZCashClient);
    mocked.mockResolvedValue({
      syncShielded: () => subject.asObservable(),
    } as unknown as ZCashClient);

    try {
      const controller = new AbortController();
      const received: number[] = [];
      const iter = scanShielded(testContext, "zcash", {
        viewingKey: DERIVED.ufvk,
        startBlockHeight: 1000,
        maxBatchSize: 50,
        signal: controller.signal,
      });

      const consumer = (async () => {
        for await (const chunk of iter) {
          received.push(chunk.lastProcessedBlock ?? 0);
          if (chunk.lastProcessedBlock === 1050) controller.abort();
        }
      })();

      await Promise.resolve();
      await Promise.resolve();
      subject.next({
        processedBlocks: 50,
        remainingBlocks: 50,
        lastProcessedBlock: 1050,
        transactions: [],
      });
      await consumer;

      expect(received).toEqual([1050]);
      expect(subject.observed).toBe(false);
    } finally {
      mocked.mockReset();
    }
  });
});
