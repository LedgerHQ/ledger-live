import { getTransactions } from "./getTransactions";
import { getAllTransactionsByKeys } from "./fetchTransactions";
import { getBipPath, getCredentialKey, getExtendedPublicKeyFromHex } from "../logic";
import { CardanoAccount, PaymentChain, PaymentCredential } from "../types";
import { cardanoCoinConfig as config } from "../fixtures/config";

jest.mock("./fetchTransactions");

const deepFreeze = <T>(value: T): T => {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    Object.values(value).forEach(deepFreeze);
  }
  return value;
};

const xpub =
  "2b7203eaac6970424a3c03c6523d73d5c5c8608bbdb2da6cac0fa818a550070226ff4d533833edaf32c8153559089195376128ae9f533a5e89fc4c256a50f6df";

describe("getTransactions — sync must not mutate frozen initialAccount credentials", () => {
  it("does not mutate frozen credentials sourced from initialAccount", async () => {
    const usedKey = "bd2717d482fa89b20f7ba1299344d203d14cfa231d8da9847aa51e07"; // gitleaks:allow
    const initialAccount = deepFreeze({
      cardanoResources: {
        externalCredentials: [
          {
            isUsed: false,
            key: usedKey,
            path: { account: 0, chain: 0, coin: 1815, index: 0, purpose: 1852 },
          },
        ],
        internalCredentials: [],
      },
    } as unknown as CardanoAccount);

    jest.mocked(getAllTransactionsByKeys).mockResolvedValue({
      transactions: [
        {
          fees: "0",
          hash: "tx1",
          timestamp: "2024-01-01T00:00:00.000Z",
          blockHeight: 1,
          inputs: [],
          outputs: [{ address: "addr", value: "5", paymentKey: usedKey, tokens: [] }],
          certificate: {
            stakeRegistrations: [],
            stakeDeRegistrations: [],
            stakeDelegations: [],
          },
        },
      ],
      blockHeight: 1,
    } as any);

    const result = await getTransactions(config, xpub, 0, initialAccount, 0);

    expect(result.externalCredentials.find(c => c.key === usedKey)?.isUsed).toBe(true);
    expect(initialAccount.cardanoResources.externalCredentials[0].isUsed).toBe(false);
  });
});

describe("getTransactions — a failed history fetch", () => {
  it("rejects with the fetch error instead of returning a partial history", async () => {
    const error = new Error("Cardano transaction page 2 has an invalid limit: undefined");
    jest.mocked(getAllTransactionsByKeys).mockRejectedValue(error);

    await expect(getTransactions(config, xpub, 0, undefined, 0)).rejects.toBe(error);
  });
});

const externalCredentialAt = (index: number): PaymentCredential => {
  const { key, path } = getCredentialKey(
    getExtendedPublicKeyFromHex(xpub),
    getBipPath({ account: 0, chain: PaymentChain.external, index }),
  );
  return { isUsed: false, key, path };
};

const transactionPaying = (paymentKey: string) => ({
  fees: "0",
  hash: "tx",
  timestamp: "2024-01-01T00:00:00.000Z",
  blockHeight: 1,
  inputs: [],
  outputs: [{ address: "addr", value: "5", paymentKey, tokens: [] }],
  certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
});

const requestedKeys = () =>
  jest.mocked(getAllTransactionsByKeys).mock.calls.map(([, keys]) => keys);

describe("getTransactions — scan range", () => {
  beforeEach(() => {
    jest.mocked(getAllTransactionsByKeys).mockReset();
  });

  it("extends the scan past the first address when it is used", async () => {
    const firstKey = externalCredentialAt(0).key;
    jest.mocked(getAllTransactionsByKeys).mockImplementation(async (_config, keys) => ({
      transactions: keys.includes(firstKey) ? [transactionPaying(firstKey) as any] : [],
      blockHeight: 1,
    }));

    const result = await getTransactions(config, xpub, 0, undefined, 0);

    expect(requestedKeys().filter(keys => keys.length === 1)).toEqual([
      [externalCredentialAt(20).key],
    ]);
    expect(result.externalCredentials).toHaveLength(21);
    expect(result.externalCredentials[0].isUsed).toBe(true);
  });

  it("does not send an empty request when the stored addresses go past the range", async () => {
    jest
      .mocked(getAllTransactionsByKeys)
      .mockResolvedValue({ transactions: [], blockHeight: 1 } as any);
    const storedCredentials = Array.from({ length: 25 }, (_, index) => externalCredentialAt(index));
    const initialAccount = {
      cardanoResources: { externalCredentials: storedCredentials, internalCredentials: [] },
    } as unknown as CardanoAccount;

    const result = await getTransactions(config, xpub, 0, initialAccount, 0);

    expect(requestedKeys().every(keys => keys.length > 0)).toBe(true);
    expect(result.externalCredentials).toHaveLength(25);
  });

  it("scans the range set in the config", async () => {
    jest
      .mocked(getAllTransactionsByKeys)
      .mockResolvedValue({ transactions: [], blockHeight: 1 } as any);

    const result = await getTransactions(
      { ...config, keychainObservableRange: 30 },
      xpub,
      0,
      undefined,
      0,
    );

    expect(result.externalCredentials).toHaveLength(30);
  });

  it("scans a full range past the last stored address that is used", async () => {
    jest
      .mocked(getAllTransactionsByKeys)
      .mockResolvedValue({ transactions: [], blockHeight: 1 } as any);
    const storedCredentials = Array.from({ length: 3 }, (_, index) => ({
      ...externalCredentialAt(index),
      isUsed: index === 2,
    }));
    const initialAccount = {
      cardanoResources: { externalCredentials: storedCredentials, internalCredentials: [] },
    } as unknown as CardanoAccount;

    const result = await getTransactions(config, xpub, 0, initialAccount, 0);

    expect(result.externalCredentials).toHaveLength(23);
  });

  describe("when the range grows on an already synced account", () => {
    const storedCredentials = Array.from({ length: 21 }, (_, index) => externalCredentialAt(index));
    const initialAccount = {
      cardanoResources: { externalCredentials: storedCredentials, internalCredentials: [] },
    } as unknown as CardanoAccount;
    const grownConfig = { ...config, keychainObservableRange: 30 };
    const oldTransactionOnNewKey = {
      ...transactionPaying(externalCredentialAt(25).key),
      hash: "old-tx",
      blockHeight: 100,
    };

    it("finds a transaction older than the block height floor on a newly derived address", async () => {
      jest.mocked(getAllTransactionsByKeys).mockImplementation(async (_config, keys, height) => ({
        transactions:
          height === 0 && keys.includes(externalCredentialAt(25).key)
            ? [oldTransactionOnNewKey as any]
            : [],
        blockHeight: 1,
      }));

      const result = await getTransactions(grownConfig, xpub, 0, initialAccount, 911);

      expect(result.transactions.map(({ hash }) => hash)).toEqual(["old-tx"]);
      expect(result.externalCredentials.find(c => c.path.index === 25)?.isUsed).toBe(true);
    });

    it("keeps the block height floor for addresses that were already scanned", async () => {
      jest
        .mocked(getAllTransactionsByKeys)
        .mockResolvedValue({ transactions: [], blockHeight: 1 } as any);

      await getTransactions(grownConfig, xpub, 0, initialAccount, 911);

      const heights = jest
        .mocked(getAllTransactionsByKeys)
        .mock.calls.map(([, keys, height]) => ({ first: keys[0], height }));
      expect(heights).toContainEqual({ first: storedCredentials[0].key, height: 911 });
      expect(heights).toContainEqual({ first: externalCredentialAt(21).key, height: 0 });
    });
  });
});
