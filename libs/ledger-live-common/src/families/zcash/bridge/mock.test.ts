import BigNumber from "bignumber.js";
import type { Account, AccountRaw } from "@ledgerhq/types-live";
import type { ZcashAccount, ZcashAccountRaw } from "@ledgerhq/coin-zcash/types/bridge";
import { createTransaction } from "@ledgerhq/coin-zcash/bridge/createTransaction";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { classifyZcashRecipient } from "@ledgerhq/coin-zcash/logic/utils/address";
import { zcashConfig } from "../config";
import zcashMockBridge from "./mock";

const zcashAccount = (privateInfo?: Partial<ZcashAccount["privateInfo"]>) =>
  ({
    id: "mock:1:zcash:zcash_1:",
    freshAddressPath: "44'/133'/0'/0/0",
    currency: { id: "zcash" },
    ...(privateInfo ? { privateInfo } : {}),
  }) as unknown as ZcashAccount;

// The mock bridge wires the real coin-zcash bridge logic in directly (see
// mock.ts's header comment): this pins that wiring rather than re-testing
// business rules already covered by coin-zcash's own unit tests.
describe("zcash mock bridge", () => {
  const { accountBridge } = zcashMockBridge;

  it("reuses the real, network-free coin-zcash bridge functions rather than reimplementing them", () => {
    expect(accountBridge.createTransaction).toBe(createTransaction);
  });

  it("prices a transaction with the real coin-zcash status logic and the currency's coin config", async () => {
    LiveConfig.setConfig(zcashConfig);
    const account = {
      ...zcashAccount(),
      blockHeight: 3450000,
      bitcoinResources: { utxos: [] },
    } as unknown as ZcashAccount;

    const status = await accountBridge.getTransactionStatus(account, createTransaction(account));

    // No prepared fee yet: the real status logic falls back to the ZIP-317 minimum at the
    // fee the account's height and the coin config select (5,000 per action before ZIP 2009).
    expect(status.estimatedFees).toEqual(new BigNumber(10_000));
  });

  it("round-trips bitcoinResources and privateInfo through assignFromAccountRaw/assignToAccountRaw", () => {
    // This is the exact regression the mock bridge fixes: without it,
    // getAccountBridgeByFamily("zcash", mockAccountId) fell through to the
    // real bridge for a "mock:" account id, so a fixture's privateInfo/
    // bitcoinResources never made it onto the live Account object.
    const raw: ZcashAccountRaw = {
      id: "mock:1:zcash:zcash_1:",
      seedIdentifier: "mock",
      derivationMode: "",
      index: 0,
      freshAddress: "t1transparent",
      freshAddressPath: "44'/133'/0'/0/0",
      freshAddresses: [],
      name: "Zcash 1",
      balance: "7000000",
      spendableBalance: "7000000",
      blockHeight: 3450000,
      currencyId: "zcash",
      unitMagnitude: 8,
      operations: [],
      operationsCount: 0,
      pendingOperations: [],
      lastSyncDate: "",
      creationDate: new Date().toISOString(),
      bitcoinResources: {
        utxos: [["aaaa", 0, 3449990, "t1transparent", "5000000", 0, 0]],
      },
      privateInfo: {
        saplingBalance: "0",
        orchardBalance: "0",
        ironwoodBalance: "2000000",
        syncState: "complete",
        progress: 1,
        estimatedTimeRemaining: { hours: 0, minutes: 0 },
        ufvk: "uview1test",
        birthday: null,
        shieldedAddress:
          "u1u2h4ce7e2cn3z4nzur95muq2dl4da9x8h8kdp2l80gm9nl9raj8zzpx79ycjnfvar4v5exea5pqr5y9qsnlp0cdunwf9yjjx5c4q7ar9",
        lastSyncTimestamp: 1700000000000,
        lastProcessedBlock: 3450000,
        transactions: [],
      },
    } as unknown as ZcashAccountRaw;

    const account = { id: raw.id, currency: { id: "zcash" } } as unknown as Account;
    accountBridge.assignFromAccountRaw?.(raw as AccountRaw, account);

    const zcashAccount = account as unknown as ZcashAccount;
    expect(zcashAccount.bitcoinResources?.utxos).toHaveLength(1);
    expect(zcashAccount.privateInfo?.ufvk).toBe("uview1test");
    expect(zcashAccount.privateInfo?.ironwoodBalance).toBeInstanceOf(BigNumber);

    const rawOut: AccountRaw = { id: raw.id } as AccountRaw;
    accountBridge.assignToAccountRaw?.(account, rawOut);
    expect((rawOut as ZcashAccountRaw).privateInfo?.ufvk).toBe("uview1test");
    expect((rawOut as ZcashAccountRaw).bitcoinResources?.utxos).toHaveLength(1);
  });

  it("exposes an estimation recipient so extensions that price a transaction before a recipient is typed don't throw", () => {
    expect(typeof accountBridge.getEstimationRecipient?.({} as Account)).toBe("string");
  });

  it("validates a Sapling address the same way the real bridge does (rejected, no Orchard fallback)", async () => {
    const isValid = await accountBridge.validateAddress(
      "zs1z7rejlpsa98s2rrrfkwmaxu53e4ue0ulcrw0h4x5g8jl04tak0d3mm47vdtahatqrlkngh9slya",
      {},
    );
    expect(isValid).toBe(false);
  });

  describe("zcash-only surface (ZcashAccountBridge)", () => {
    // The export and shielded-receive flows call these unconditionally on a
    // bridge they cast to ZcashAccountBridge, so a missing one is a TypeError
    // rather than a degraded flow -- MOCK=true included.
    it("exposes the whole zcash-only surface the host app calls unconditionally", () => {
      expect(typeof accountBridge.getFullViewingKey).toBe("function");
      expect(typeof accountBridge.deriveShieldedAddress).toBe("function");
      expect(typeof accountBridge.findBlockHeightAtDate).toBe("function");
      expect(typeof accountBridge.getShieldedAddress).toBe("function");
    });

    it("getFullViewingKey answers a stand-in key on an account that has none", async () => {
      const result = await accountBridge.getFullViewingKey(zcashAccount(), {
        deviceId: "mock",
      });

      expect(result.viewKey).toBeTruthy();
      expect(result.path).toBe("44'/133'/0'/0/0");
    });

    it("getFullViewingKey echoes the key a seeded account already carries", async () => {
      const result = await accountBridge.getFullViewingKey(zcashAccount({ ufvk: "uview1seeded" }), {
        deviceId: "mock",
        path: "44'/133'/0'/0/1",
      });

      expect(result).toEqual({
        viewKey: "uview1seeded",
        path: "44'/133'/0'/0/1",
      });
    });

    it("deriveShieldedAddress answers a unified address the send flow reads as a private recipient", async () => {
      const address = await accountBridge.deriveShieldedAddress("uview1test");

      expect(classifyZcashRecipient(address)).toEqual({
        recipientType: "private",
      });
    });

    it("findBlockHeightAtDate answers a fixed block height", async () => {
      await expect(accountBridge.findBlockHeightAtDate(zcashAccount(), "2026-07-28")).resolves.toBe(
        3_428_143,
      );
    });

    it("getShieldedAddress echoes the account's own address, so receive verification matches", async () => {
      const { address } = await accountBridge.getShieldedAddress(
        zcashAccount({ shieldedAddress: "u1seeded" }),
        { deviceId: "mock", display: true },
      );

      expect(address).toBe("u1seeded");
    });
  });

  it("createTransaction defaults to the transparent transfer type", () => {
    const tx = createTransaction({} as Account);
    expect(tx.family).toBe("zcash");
    expect(tx.transferType).toBe("transparent");
  });
});
