import { cardanoTestnetCoinConfig } from "../fixtures/config";
import { ACCOUNT_KEYS } from "../test/fixtures";
import type { CardanoAccount } from "../types";
import { getTransactions } from "./getTransactions";

const KNOWN_HASHES = [
  "6c8f2922d87f6d321bac3c6e4987985bdff16a3c840c0f6fab9412420a2df7af",
  "1bc0f281044d852d6390c7977ff6cbf446e315c6b8879e1fa0dcc021372ac5e3",
  "cdfd34431c6345e7dafc3a32f0f90e5805b7d12eb9d1083e837645d7fd682bd6",
  "9b5428b372e50265ee588a28e67f547b0b24e5d8c3f191cac7ed6479c53e397a",
  "ecde338c38caf74209773ca95be32db75cdeff0c1edf5fc9ddad35f21f4de94e",
  "5a79cec1f369c234d11ce12fd06b39ef60aa32e344be2485033af462cd879034",
];

const toXpub = (keys: (typeof ACCOUNT_KEYS)[number]) => keys.publicKeyHex + keys.chainCodeHex;

describe("getTransactions (integration)", () => {
  const usedXpub = toXpub(ACCOUNT_KEYS[0]);
  const unusedXpub = toXpub(ACCOUNT_KEYS[1]);

  describe("full sync of a used account", () => {
    let result: Awaited<ReturnType<typeof getTransactions>>;

    beforeAll(async () => {
      result = await getTransactions(cardanoTestnetCoinConfig, usedXpub, 0, undefined, 0);
    }, 120_000);

    it("returns the known testnet transactions", () => {
      const hashes = result.transactions.map(tx => tx.hash);

      expect(hashes).toEqual(expect.arrayContaining(KNOWN_HASHES));
    });

    it("returns a positive latest block height", () => {
      expect(result.blockHeight).toBeGreaterThan(0);
    });

    it("marks the credentials touched by transactions as used", () => {
      const usedKeys = new Set(
        result.transactions.flatMap(tx =>
          [...tx.inputs, ...tx.outputs].map(({ paymentKey }) => paymentKey),
        ),
      );
      const usedCredentials = result.externalCredentials.filter(({ isUsed }) => isUsed);

      expect(usedCredentials.length).toBeGreaterThan(0);
      expect(usedCredentials.every(({ key }) => usedKeys.has(key))).toBe(true);
    });

    it("keeps a gap of unused credentials after the last used one on each chain", () => {
      const lastUsedExternalIndex = Math.max(
        ...result.externalCredentials.filter(c => c.isUsed).map(c => c.path.index),
      );

      expect(result.externalCredentials.map(c => c.path.index)).toEqual(
        Array.from({ length: result.externalCredentials.length }, (_, index) => index),
      );
      expect(result.externalCredentials.length).toBeGreaterThan(lastUsedExternalIndex + 1);
      expect(result.internalCredentials.every(c => c.path.chain === 1)).toBe(true);
      expect(result.externalCredentials.every(c => c.path.chain === 0)).toBe(true);
    });

    it("resumes from the credentials of an existing account", async () => {
      const initialAccount = {
        cardanoResources: {
          externalCredentials: result.externalCredentials,
          internalCredentials: result.internalCredentials,
        },
      } as unknown as CardanoAccount;

      const resumed = await getTransactions(
        cardanoTestnetCoinConfig,
        usedXpub,
        0,
        initialAccount,
        0,
      );

      expect(resumed.transactions.map(tx => tx.hash).sort()).toEqual(
        result.transactions.map(tx => tx.hash).sort(),
      );
      expect(resumed.externalCredentials).toEqual(result.externalCredentials);
      expect(resumed.internalCredentials).toEqual(result.internalCredentials);
    }, 120_000);

    it("rediscovers the used credentials when the stored ones are cached as unused", async () => {
      const markUnused = (credentials: typeof result.externalCredentials) =>
        credentials.map(credential => ({ ...credential, isUsed: false }));
      const initialAccount = {
        cardanoResources: {
          externalCredentials: markUnused(result.externalCredentials),
          internalCredentials: markUnused(result.internalCredentials),
        },
      } as unknown as CardanoAccount;

      const resumed = await getTransactions(
        cardanoTestnetCoinConfig,
        usedXpub,
        0,
        initialAccount,
        0,
      );

      expect(resumed.transactions.map(tx => tx.hash).sort()).toEqual(
        result.transactions.map(tx => tx.hash).sort(),
      );
      expect(resumed.externalCredentials).toEqual(result.externalCredentials);
      expect(resumed.internalCredentials).toEqual(result.internalCredentials);
    }, 120_000);

    it("returns nothing new when syncing from the latest block height", async () => {
      const initialAccount = {
        cardanoResources: {
          externalCredentials: result.externalCredentials,
          internalCredentials: result.internalCredentials,
        },
      } as unknown as CardanoAccount;

      const incremental = await getTransactions(
        cardanoTestnetCoinConfig,
        usedXpub,
        0,
        initialAccount,
        result.blockHeight,
      );

      expect(incremental.transactions).toEqual([]);
    }, 120_000);
  });

  describe("sync of an unused account", () => {
    it("returns no transaction and only unused credentials", async () => {
      const result = await getTransactions(cardanoTestnetCoinConfig, unusedXpub, 1, undefined, 0);

      expect(result.transactions).toEqual([]);
      expect(result.externalCredentials.length).toBeGreaterThan(0);
      expect(result.externalCredentials.some(({ isUsed }) => isUsed)).toBe(false);
      expect(result.internalCredentials.some(({ isUsed }) => isUsed)).toBe(false);
    }, 120_000);
  });
});
