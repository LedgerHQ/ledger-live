import { Subject } from "rxjs";
import type { ShieldedSyncResult, ZCashClient } from "../../network/types";
import { fetchAddressBalance, fetchTx } from "../../network/explorer";
import { testContext } from "../../test/coinConfig";
import { craftTransactionData } from "../craftTransactionData";
import { getBalance } from "../getBalance";
import { getNextSequence } from "../getNextSequence";
import { getTransaction } from "../getTransaction";
import { deriveShieldedAddress, scanShielded, type ShieldedSyncChunk } from "../scanShielded";
import { getZCashClient } from "../utils/engineClient";

jest.mock("../../network/explorer", () => ({
  fetchAddressBalance: jest.fn(),
  fetchTx: jest.fn(),
}));

jest.mock("../utils/engineClient", () => ({
  getZCashClient: jest.fn(),
}));

describe("logic API methods unit coverage", () => {
  beforeEach(() => {
    jest.resetAllMocks();
  });

  describe("craftTransactionData", () => {
    it("returns the intent data verbatim when provided", () => {
      const data = { type: "zcash" as const, transferType: "shielded" as const, syncedHeight: 100 };
      expect(craftTransactionData({ data })).toBe(data);
    });

    it("falls back to an empty transparent payload when data is absent", () => {
      expect(craftTransactionData({})).toEqual({ type: "zcash", transferType: "transparent" });
    });
  });

  describe("getNextSequence", () => {
    it("always returns 0n", async () => {
      await expect(getNextSequence()).resolves.toBe(0n);
    });
  });

  describe("getBalance", () => {
    it("returns the confirmed transparent balance from the explorer", async () => {
      jest.mocked(fetchAddressBalance).mockResolvedValue(420_000n);
      const balances = await getBalance(testContext, "zcash", "t1addr");
      expect(fetchAddressBalance).toHaveBeenCalledWith(expect.anything(), "zcash", "t1addr");
      expect(balances).toEqual([
        { value: 420_000n, asset: { type: "native" }, pool: "transparent" },
      ]);
    });
  });

  describe("getTransaction", () => {
    it("maps an explorer transaction into the UTXO port shape", async () => {
      jest.mocked(fetchTx).mockResolvedValue({
        id: "tx1",
        received_at: "2026-01-01T00:00:00.000Z",
        fees: "10000",
        block: { height: 100, hash: "bh", time: "2026-01-01T00:00:00.000Z" },
        inputs: [{ output_hash: "prev", output_index: 1, address: "t1in", value: "110000" }],
        outputs: [{ output_index: 0, address: "t1out", value: "100000" }],
      });

      const tx = await getTransaction(testContext, "zcash", "tx1");
      expect(fetchTx).toHaveBeenCalledWith(expect.anything(), "zcash", "tx1");
      expect(tx).toEqual({
        id: "tx1",
        fees: "10000",
        inputs: [{ txid: "prev", vout: 1, address: "t1in", value: "110000" }],
        outputs: [{ index: 0, address: "t1out", value: "100000" }],
      });
    });
  });

  describe("scanShielded and deriveShieldedAddress", () => {
    it("returns immediately without opening a stream when signal is already aborted", async () => {
      const controller = new AbortController();
      controller.abort();
      const chunks: ShieldedSyncChunk[] = [];
      for await (const chunk of scanShielded(testContext, "zcash", {
        viewingKey: "uview1test",
        startBlockHeight: 100,
        signal: controller.signal,
      })) {
        chunks.push(chunk);
      }
      expect(chunks).toEqual([]);
      expect(getZCashClient).not.toHaveBeenCalled();
    });

    it("propagates stream errors from syncShielded", async () => {
      const subject = new Subject<ShieldedSyncResult>();
      jest.mocked(getZCashClient).mockResolvedValue({
        syncShielded: () => subject.asObservable(),
      } as unknown as ZCashClient);

      const iter = scanShielded(testContext, "zcash", {
        viewingKey: "uview1test",
        startBlockHeight: 100,
        knownSpendIds: ["aa".repeat(32)],
      });

      const drained: ShieldedSyncChunk[] = [];
      const run = (async () => {
        for await (const chunk of iter) {
          drained.push(chunk);
        }
      })();

      await Promise.resolve();
      await Promise.resolve();
      subject.error(new Error("zaino unavailable"));

      await expect(run).rejects.toThrow("zaino unavailable");
    });

    it("delegates deriveShieldedAddress to the ZCashClient", async () => {
      jest.mocked(getZCashClient).mockResolvedValue({
        deriveShieldedAddress: jest.fn().mockResolvedValue("u1shielded"),
      } as unknown as ZCashClient);

      await expect(deriveShieldedAddress(testContext, "zcash", "uview1test")).resolves.toBe(
        "u1shielded",
      );
    });
  });
});
