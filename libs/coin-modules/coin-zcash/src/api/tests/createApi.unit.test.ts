import BigNumber from "bignumber.js";
import { Subject } from "rxjs";
import { generateMnemonic } from "bip39";
import { orchardAddressFromUfvk, testDeriveKeys } from "@ledgerhq/zcash-utils";
import type { ShieldedSyncResult, ZCashClient } from "../../network/types";
import { fetchAddressBalance, fetchTx } from "../../network/explorer";
import { testContext } from "../../test/coinConfig";
import { getZCashClient } from "../../logic/utils/engineClient";
import { normalizeZcashIntent } from "../../logic/utils/intent";
import { accountPubkeyFromXpub } from "../../logic/utils/transparentKeys";
import { createApi } from "../index";

jest.mock("../../network/explorer", () => ({
  fetchAddressBalance: jest.fn(),
  fetchTx: jest.fn(),
}));

jest.mock("../../logic/utils/engineClient", () => ({
  getZCashClient: jest.fn(),
}));

const MNEMONIC = generateMnemonic(256);
const DERIVED = testDeriveKeys(MNEMONIC, 0, "mainnet");
const SHIELDED_UA = orchardAddressFromUfvk(DERIVED.ufvk);
const T_RECIPIENT = "t1Rv4exT7bqhZqi2j7xz8bUHDMxwosrjADU";

describe("createApi wiring", () => {
  const api = createApi("zcash");

  beforeEach(() => {
    jest.resetAllMocks();
  });

  it("wires getNextSequence, craftTransactionData, getBalance, and getTransaction", async () => {
    await expect(api.getNextSequence(testContext, "t1addr")).resolves.toBe(0n);

    expect(api.craftTransactionData(testContext, {} as never)).toEqual({
      type: "zcash",
      transferType: "transparent",
    });

    jest.mocked(fetchAddressBalance).mockResolvedValue(123_456n);
    await expect(api.getBalance(testContext, "t1addr")).resolves.toEqual([
      { value: 123_456n, asset: { type: "native" }, pool: "transparent" },
    ]);

    jest.mocked(fetchTx).mockResolvedValue({
      id: "tx-id",
      received_at: "2026-01-01T00:00:00.000Z",
      fees: "5000",
      block: null,
      inputs: [],
      outputs: [{ output_index: 0, address: "t1addr", value: "50000" }],
    });
    const tx = await api.getTransaction(testContext, "tx-id");
    expect(tx.id).toBe("tx-id");
    expect(tx.fees).toBe("5000");
  });

  it("wires ShieldedPrimitives (scanShielded projection, deriveShieldedAddress, needsViewingKey)", async () => {
    const subject = new Subject<ShieldedSyncResult>();
    jest.mocked(getZCashClient).mockResolvedValue({
      syncShielded: () => subject.asObservable(),
      deriveShieldedAddress: jest.fn().mockResolvedValue(SHIELDED_UA),
    } as unknown as ZCashClient);

    await expect(api.deriveShieldedAddress(testContext, DERIVED.ufvk)).resolves.toBe(SHIELDED_UA);

    expect(api.needsViewingKey({ pool: "transparent", recipient: T_RECIPIENT })).toBe(false);
    expect(api.needsViewingKey({ pool: "transparent", recipient: SHIELDED_UA })).toBe(true);
    expect(api.needsViewingKey({ pool: "ironwood", recipient: T_RECIPIENT })).toBe(true);

    const chunks: unknown[] = [];
    const iter = api.scanShielded(testContext, {
      viewingKey: DERIVED.ufvk,
      startBlockHeight: 3_600_000,
    });
    const consume = (async () => {
      for await (const chunk of iter) chunks.push(chunk);
    })();

    await Promise.resolve();
    await Promise.resolve();
    subject.next({
      processedBlocks: 10,
      remainingBlocks: 0,
      lastProcessedBlock: 3_600_010,
      spentKnownNullifiers: ["ff".repeat(32)],
      transactions: [
        {
          id: "aa".repeat(32),
          hex: "00",
          blockHeight: 3_600_005,
          blockHash: "bb".repeat(32),
          timestamp: 1_700_000_000,
          fee: new BigNumber(10_000),
          decryptedData: {
            orchard_outputs: [],
            sapling_outputs: [],
            ironwood_outputs: [
              {
                memo: "hi",
                transfer_type: "SHIELDED_TX_IRONWOOD_IN",
                amount: new BigNumber(50_000),
                nullifier: "11".repeat(32),
                rho: "22".repeat(32),
                rseed: "33".repeat(32),
                cmx: "44".repeat(32),
                position: "7",
                recipient: "55".repeat(43),
              },
            ],
          },
        },
      ],
    });
    subject.complete();
    await consume;

    expect(chunks).toEqual([
      {
        processedBlocks: 10,
        remainingBlocks: 0,
        lastProcessedBlock: 3_600_010,
        spentIds: ["ff".repeat(32)],
        notes: [
          {
            spendId: "11".repeat(32),
            txid: "aa".repeat(32),
            outputIndex: 0,
            value: "50000",
            pool: "ironwood",
            blockHeight: 3_600_005,
            spent: false,
            memo: "hi",
            data: {
              rho: "22".repeat(32),
              rseed: "33".repeat(32),
              cmx: "44".repeat(32),
              position: "7",
              recipient: "55".repeat(43),
            },
          },
        ],
        operations: [
          {
            txid: "aa".repeat(32),
            type: "IN",
            blockHeight: 3_600_005,
            blockHash: "bb".repeat(32),
            timestamp: 1_700_000_000,
            value: "50000",
            fee: "10000",
            pool: "ironwood",
            memo: "hi",
          },
        ],
      },
    ]);
  });

  it("normalizes orthogonal UtxoIntentData & ShieldedIntentData into ZcashTxData", () => {
    const tt = normalizeZcashIntent("zcash", {
      intentType: "transaction",
      type: "send",
      sender: DERIVED.xpub,
      recipient: T_RECIPIENT,
      amount: 50_000n,
      asset: { type: "native" },
      pool: "transparent",
      memo: { type: "string", kind: "text", value: "" },
      data: {
        type: "utxo-shielded",
        accountKey: DERIVED.xpub,
        syncedHeight: 3_600_000,
        accountIndex: 0,
        shieldedKeyAvailable: true,
        shieldedSynced: true,
        inputs: [
          {
            txid: "aa".repeat(32),
            vout: 1,
            address: T_RECIPIENT,
            path: "44'/133'/0'/0/3",
            value: "100000",
          },
        ],
      } as never,
    });
    expect(tt.data.transferType).toBe("transparent");
    expect(tt.data.transparentAccountPubkey).toBe(accountPubkeyFromXpub(DERIVED.xpub));
    expect(tt.data.ufvk).toBeUndefined();
    expect(tt.data.utxos).toEqual([
      {
        hash: "aa".repeat(32),
        outputIndex: 1,
        value: 100_000n,
        address: T_RECIPIENT,
        derivationScope: 0,
        addressIndex: 3,
      },
    ]);

    const zz = normalizeZcashIntent("zcash", {
      intentType: "transaction",
      type: "send",
      sender: DERIVED.xpub,
      recipient: SHIELDED_UA,
      amount: 50_000n,
      asset: { type: "native" },
      pool: "ironwood",
      memo: { type: "string", kind: "text", value: "" },
      data: {
        type: "utxo-shielded",
        viewingKey: DERIVED.ufvk,
        syncedHeight: 3_600_000,
        accountIndex: 0,
        shieldedKeyAvailable: true,
        shieldedSynced: true,
        shieldedSpendableTotal: 200_000n,
        notes: [
          {
            spendId: "11".repeat(32),
            txid: "bb".repeat(32),
            outputIndex: 0,
            value: "200000",
            data: {
              rho: "22".repeat(32),
              rseed: "33".repeat(32),
              cmx: "44".repeat(32),
              position: "1",
              recipient: "55".repeat(43),
            },
          },
        ],
      } as never,
    });
    expect(zz.data.transferType).toBe("shielded");
    expect(zz.data.ufvk).toBe(DERIVED.ufvk);
    expect(zz.data.notes?.[0].nullifier).toBe("11".repeat(32));
    expect(zz.data.spendableTotal).toBe(200_000n);
  });
});
