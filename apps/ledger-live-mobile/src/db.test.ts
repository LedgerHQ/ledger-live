import type { PersistedCAL } from "@domain/api-currency-token";
import storage from "LLM/storage";
import mmkvStorageWrapper, { mmkv } from "LLM/storage/mmkvStorageWrapper";
import type { AccountRaw } from "@ledgerhq/types-live";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import { mockPendingEnergyRent } from "@domain/entity-pending-energy-rent/schema.mock";
import {
  getAccounts,
  getAgentIntentIdentity,
  getCountervalues,
  pendingEnergyRentStorage,
  saveAccounts,
  saveAgentIntentIdentity,
  saveCryptoAssetsCacheState,
} from "./db";

describe("saveAgentIntentIdentity", () => {
  beforeEach(async () => {
    await mmkvStorageWrapper.delete("agentIntentIdentity");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should save the identity the app reads back at start", async () => {
    const persisted = { production: mockAgentIntentIdentityRecord() };

    await saveAgentIntentIdentity(persisted);

    expect(await getAgentIntentIdentity()).toEqual(persisted);
  });

  it("should reject an identity that cannot be read, so the app leaves it unread", async () => {
    const failure = new SyntaxError("corrupt");
    jest.spyOn(mmkvStorageWrapper, "getStrict").mockImplementationOnce(() => {
      throw failure;
    });

    await expect(getAgentIntentIdentity()).rejects.toBe(failure);
  });

  it("should reject an identity MMKV holds but cannot decode", async () => {
    await saveAgentIntentIdentity({ production: mockAgentIntentIdentityRecord() });
    jest.spyOn(mmkv, "getString").mockReturnValueOnce(undefined);

    await expect(getAgentIntentIdentity()).rejects.toThrow("cannot read it");
  });

  it.each([
    ["a JSON string", '"ciphertext"'],
    ["an array", "[1]"],
    ["a number", "5"],
  ])(
    "should reject a stored identity that is %s, so the app leaves it unread",
    async (_label, raw) => {
      mmkvStorageWrapper.saveString("agentIntentIdentity", raw);

      await expect(getAgentIntentIdentity()).rejects.toThrow(TypeError);
    },
  );

  it("should throw when MMKV refuses the write", () => {
    const failure = new Error('Failed to set value for key "agentIntentIdentity"');
    jest.spyOn(mmkv, "set").mockImplementationOnce(() => {
      throw failure;
    });

    expect(() => saveAgentIntentIdentity({ production: mockAgentIntentIdentityRecord() })).toThrow(
      failure,
    );
  });

  it("should read and write the identity in MMKV only, never through the app storage", async () => {
    const persisted = { production: mockAgentIntentIdentityRecord() };
    const appStorage = [
      jest.spyOn(storage, "save"),
      jest.spyOn(storage, "get"),
      jest.spyOn(storage, "getString"),
    ];

    await saveAgentIntentIdentity(persisted);

    expect(await getAgentIntentIdentity()).toEqual(persisted);
    expect(mmkvStorageWrapper.getStrict("agentIntentIdentity")).toEqual(persisted);
    appStorage.forEach(spy => expect(spy).not.toHaveBeenCalled());
  });

  it("should not write while the app has not read the identity", async () => {
    const save = jest.spyOn(mmkvStorageWrapper, "save");

    await saveAgentIntentIdentity(undefined);

    expect(save).not.toHaveBeenCalled();
  });
});

describe("pendingEnergyRentStorage", () => {
  beforeEach(async () => {
    await mmkvStorageWrapper.delete("pendingEnergyRents");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should load nothing, then the list saved last", async () => {
    await expect(pendingEnergyRentStorage.load()).resolves.toBeUndefined();

    await pendingEnergyRentStorage.save([mockPendingEnergyRent()]);
    const rents = [mockPendingEnergyRent({ paymentTxId: "payment-2" })];
    await pendingEnergyRentStorage.save(rents);

    await expect(pendingEnergyRentStorage.load()).resolves.toEqual(rents);
  });

  it("should reject when MMKV refuses the write", async () => {
    const failure = new Error("Failed to set value");
    jest.spyOn(mmkv, "set").mockImplementationOnce(() => {
      throw failure;
    });

    await expect(pendingEnergyRentStorage.save([mockPendingEnergyRent()])).rejects.toBe(failure);
  });

  it("should reject a list MMKV holds but cannot decode", async () => {
    await pendingEnergyRentStorage.save([mockPendingEnergyRent()]);
    jest.spyOn(mmkv, "getString").mockReturnValueOnce(undefined);

    await expect(pendingEnergyRentStorage.load()).rejects.toThrow("cannot read it");
  });
});

describe("saveCryptoAssetsCacheState", () => {
  beforeEach(async () => {
    await storage.delete("cryptoAssetsCache");
  });

  it("saves a CAL cache that holds hashes but no token, so an eviction replaces stale tokens", async () => {
    const persisted: PersistedCAL = { version: 4, tokens: [], hashes: { ethereum: "new-hash" } };

    await saveCryptoAssetsCacheState(persisted);

    expect(await storage.get("cryptoAssetsCache")).toEqual(persisted);
  });

  it("does not save a CAL cache with neither tokens nor hashes", async () => {
    await saveCryptoAssetsCacheState({ version: 4, tokens: [] });

    expect(await storage.get("cryptoAssetsCache")).toBeFalsy();
  });
});

describe("getCountervalues", () => {
  const btcUsd = { latest: 1, "2026-11-01": 2 };
  const ethUsd = { latest: 3, "2026-11-01": 4 };

  beforeEach(async () => {
    await storage.delete(await storage.keys());
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("keeps each value with its own pair when a value in the middle is missing", async () => {
    await storage.save([
      ["countervalues.BTC USD", btcUsd],
      ["countervalues.ETH USD", ethUsd],
    ]);
    jest
      .spyOn(storage, "keys")
      .mockResolvedValue([
        "countervalues.BTC USD",
        "countervalues.SOL USD",
        "countervalues.ETH USD",
      ]);

    expect(await getCountervalues()).toEqual({
      "BTC USD": btcUsd,
      "ETH USD": ethUsd,
    });
  });

  it("returns an empty status when no countervalues are saved", async () => {
    expect(await getCountervalues()).toEqual({ status: {} });
  });
});

describe("saveAccounts", () => {
  beforeEach(async () => {
    await storage.delete(await storage.keys());
  });

  it("stores the version that the account model gives, so getAccounts reads it back", async () => {
    const stored = { data: { id: "btc-1" } as AccountRaw, version: 2 };

    await saveAccounts({ active: [stored] });

    expect(await getAccounts()).toEqual({ active: [stored] });
  });
});
