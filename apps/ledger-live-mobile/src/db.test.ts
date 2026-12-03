import type { PersistedCAL } from "@domain/api-currency-token";
import storage from "LLM/storage";
import type { AccountRaw } from "@ledgerhq/types-live";
import { mockAgentIntentIdentityRecord } from "@domain/entity-agent-intent-identity/schema.mock";
import {
  getAccounts,
  getAgentIntentIdentity,
  getCountervalues,
  saveAccounts,
  saveAgentIntentIdentity,
  saveCryptoAssetsCacheState,
} from "./db";

describe("saveAgentIntentIdentity", () => {
  beforeEach(async () => {
    await storage.delete("agentIntentIdentity");
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should save the identity the app reads back at start", async () => {
    const persisted = { production: mockAgentIntentIdentityRecord() };

    await saveAgentIntentIdentity(persisted);

    expect(await getAgentIntentIdentity()).toEqual(persisted);
  });

  it("should not write while the app has not read the identity", async () => {
    const save = jest.spyOn(storage, "save");

    await saveAgentIntentIdentity(undefined);

    expect(save).not.toHaveBeenCalled();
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
