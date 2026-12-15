import { cardanoTestnetCoinConfig as config } from "../fixtures/config";
import { ACCOUNT_KEYS } from "../test/fixtures";
import type { CardanoAccount } from "../types";
import type { APITransaction } from "./api-types";
import { getTransactions } from "./getTransactions";

const xpub = ACCOUNT_KEYS[0].publicKeyHex + ACCOUNT_KEYS[0].chainCodeHex;

const BLOCK_HEIGHT_ABOVE_ALL_TRANSACTIONS = 300000;

const accountStoring = (
  externalCredentials: Awaited<ReturnType<typeof getTransactions>>["externalCredentials"],
  internalCredentials: Awaited<ReturnType<typeof getTransactions>>["internalCredentials"],
) =>
  ({ cardanoResources: { externalCredentials, internalCredentials } }) as unknown as CardanoAccount;

const hashesTouching = (transactions: Array<APITransaction>, paymentKey: string) =>
  transactions
    .filter(({ inputs, outputs }) =>
      [...inputs, ...outputs].some(io => io.paymentKey === paymentKey),
    )
    .map(({ hash }) => hash)
    .sort();

describe("getTransactions (integration)", () => {
  let fullSync: Awaited<ReturnType<typeof getTransactions>>;

  beforeAll(async () => {
    fullSync = await getTransactions(config, xpub, 0, undefined, 0);
  }, 60000);

  it("finds the history of an address never scanned before, even older than the block height floor", async () => {
    const secondAddressKey = fullSync.externalCredentials[1].key;
    const expectedHashes = hashesTouching(fullSync.transactions, secondAddressKey);
    const syncedBeforeTheRangeGrew = accountStoring(
      [fullSync.externalCredentials[0]],
      fullSync.internalCredentials,
    );

    const result = await getTransactions(
      config,
      xpub,
      0,
      syncedBeforeTheRangeGrew,
      BLOCK_HEIGHT_ABOVE_ALL_TRANSACTIONS,
    );

    expect(expectedHashes).toHaveLength(2);
    expect(hashesTouching(result.transactions, secondAddressKey)).toEqual(expectedHashes);
    expect(result.externalCredentials[1].isUsed).toBe(true);
  }, 60000);

  it("does not return again the history of the addresses already scanned", async () => {
    const fullySynced = accountStoring(fullSync.externalCredentials, fullSync.internalCredentials);

    const result = await getTransactions(
      config,
      xpub,
      0,
      fullySynced,
      BLOCK_HEIGHT_ABOVE_ALL_TRANSACTIONS,
    );

    expect(result.transactions).toEqual([]);
  }, 60000);
});
