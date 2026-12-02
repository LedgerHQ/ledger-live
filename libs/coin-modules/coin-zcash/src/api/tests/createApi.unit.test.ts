import { Subject } from "rxjs";
import { generateMnemonic } from "bip39";
import { testDeriveKeys } from "@ledgerhq/zcash-utils";
import type { ShieldedSyncResult, ZCashClient } from "../../network/types";
import { fetchAddressBalance, fetchTx } from "../../network/explorer";
import { testContext } from "../../test/coinConfig";
import { getZCashClient } from "../../logic/utils/engineClient";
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

  it("wires the 3 ZcashPrimitives on createApi", async () => {
    const subject = new Subject<ShieldedSyncResult>();
    jest.mocked(getZCashClient).mockResolvedValue({
      syncShielded: () => subject.asObservable(),
      deriveShieldedAddress: jest.fn().mockResolvedValue("u1addr"),
    } as unknown as ZCashClient);

    await expect(api.deriveShieldedAddress(testContext, DERIVED.ufvk)).resolves.toBe("u1addr");

    const built = api.buildIntentData({
      sourcePool: "transparent",
      recipient: "t1Rv4exT7bqhZqi2j7xz8bUHDMxwosrjADU",
      xpub: DERIVED.xpub,
      syncedHeight: 3_600_000,
      accountIndex: 0,
      shieldedSynced: false,
      utxos: [],
      transparentTotal: 0n,
      notes: [],
      shieldedTotal: 0n,
    });
    expect(built.transferType).toBe("transparent");

    const controller = new AbortController();
    controller.abort();
    const drained: ShieldedSyncResult[] = [];
    for await (const chunk of api.scanShielded(testContext, {
      viewingKey: DERIVED.ufvk,
      startBlockHeight: 100,
      signal: controller.signal,
    })) {
      drained.push(chunk);
    }
    expect(drained).toEqual([]);
  });
});
