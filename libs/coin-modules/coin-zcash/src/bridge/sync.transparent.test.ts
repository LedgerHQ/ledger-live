import BigNumber from "bignumber.js";
import bs58 from "bs58";
import { firstValueFrom, lastValueFrom, Observable, of, Subject, throwError, toArray } from "rxjs";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import { SYNC_TYPE_SHIELDED, SYNC_TYPE_TRANSPARENT } from "@ledgerhq/types-live";
import type { SyncConfig } from "@ledgerhq/types-live";
import type { Output as WalletOutput, TX } from "@ledgerhq/wallet-btc/index";
import {
  buildExtraSyncObservable,
  buildSyncObservables,
  fromWalletUtxo,
  makeGetAccountShape,
  performTransparentSync,
  zcashSyncShielded,
} from "./sync";
import { clearTransactionDetailsCache } from "./transaction-details";
import type { ZcashAccount } from "../types/bridge";
import type { SignerContext } from "../types/signer";
import type { ShieldedSyncResult, ShieldedTransaction } from "../network/types";
import { TEST_CONFIG, TEST_ZAINO_ENDPOINT, testContext } from "../test/coinConfig";
import { ZCASH_SHIELDED_BATCH_SIZE, ZCASH_SHIELDED_CHUNK_TIMEOUT_MS } from "../constants";
import { bindExplorer } from "./explorer";

const generateAccount = jest.fn((..._args: unknown[]): unknown => undefined);
const syncAccount = jest.fn(async (..._args: unknown[]) => undefined);
const getAccountTransactions = jest.fn(async (..._args: unknown[]) => ({ txs: [] as TX[] }));
const getAccountUnspentUtxos = jest.fn(async (..._args: unknown[]) => [] as WalletOutput[]);

// bindExplorer itself is covered by explorer.test.ts; here it hands the account back unchanged so
// these tests drive the account's own (fake) explorer, and they assert what the sync passes it.
jest.mock("./explorer", () => ({
  bindExplorer: jest.fn((walletAccount: unknown) => walletAccount),
}));

jest.mock("@ledgerhq/wallet-btc/index", () => ({
  ...jest.requireActual("@ledgerhq/wallet-btc/index"),
  __esModule: true,
  default: {
    generateAccount: (...args: unknown[]) => generateAccount(...args),
    syncAccount: (...args: unknown[]) => syncAccount(...args),
    getAccountTransactions: (...args: unknown[]) => getAccountTransactions(...args),
    getAccountUnspentUtxos: (...args: unknown[]) => getAccountUnspentUtxos(...args),
  },
}));

const getZCashClient = jest.fn();
jest.mock("../logic/engineClient", () => ({
  getZCashModule: jest.fn(),
  getZCashClient: (...args: unknown[]) => getZCashClient(...args),
}));

const currency = getCryptoCurrencyById("zcash");

const OWN = "t1OwnReceiveAddress";
const CHANGE = "t1OwnChangeAddress";
const THEIRS = "t1SomeoneElseAddress";
const XPUB = "xpub6DZ";

const walletAccount = () => ({
  xpub: {
    xpub: XPUB,
    freshAddress: OWN,
    freshAddressIndex: 4,
    explorer: { getCurrentBlock: jest.fn(async () => ({ height: 3_425_900 })) },
    getXpubAddresses: jest.fn(async () => [{ address: OWN }, { address: CHANGE }]),
    storage: { getUniquesAddresses: jest.fn(() => [{ address: CHANGE }]) },
  },
});

const output = (overrides: Partial<WalletOutput> = {}): WalletOutput =>
  ({
    address: OWN,
    output_hash: "aa".repeat(32),
    output_index: 0,
    value: "70000",
    block_height: 3_425_800,
    rbf: false,
    ...overrides,
  }) as unknown as WalletOutput;

const incomingTx = (): TX =>
  ({
    id: "tx-in",
    fees: "0",
    received_at: "2026-07-01T00:00:00.000Z",
    block: { height: 3_425_800, hash: "bb".repeat(32), time: "2026-07-01T00:00:00.000Z" },
    inputs: [{ address: THEIRS, value: "90000", output_hash: "cc".repeat(32), output_index: 1 }],
    outputs: [output()],
  }) as unknown as TX;

/** Spends the account's own coin, paying a third party and its own change. */
const outgoingTx = (): TX =>
  ({
    id: "tx-out",
    fees: "10000",
    received_at: "2026-07-02T00:00:00.000Z",
    block: { height: 3_425_850, hash: "dd".repeat(32), time: "2026-07-02T00:00:00.000Z" },
    inputs: [
      {
        address: OWN,
        value: "70000",
        sequence: 0xfffffffe,
        output_hash: "aa".repeat(32),
        output_index: 0,
      },
    ],
    outputs: [
      output({ address: THEIRS, output_hash: "ee".repeat(32), output_index: 0, value: "40000" }),
      output({ address: CHANGE, output_hash: "ee".repeat(32), output_index: 1, value: "20000" }),
    ],
  }) as unknown as TX;

/**
 * Shields the account's own coin: the shielded output the account paid itself
 * is invisible to the explorer, which sees nothing but the change coming back.
 */
const shieldingTx = (): TX =>
  ({
    id: "tx-shield",
    fees: "60000",
    received_at: "2026-07-03T00:00:00.000Z",
    block: { height: 3_425_860, hash: "ef".repeat(32), time: "2026-07-03T00:00:00.000Z" },
    inputs: [
      {
        address: OWN,
        value: "70000",
        sequence: 0xfffffffe,
        output_hash: "aa".repeat(32),
        output_index: 0,
      },
    ],
    outputs: [
      output({ address: CHANGE, output_hash: "fe".repeat(32), output_index: 0, value: "10000" }),
    ],
  }) as unknown as TX;

const incomingShieldedTx = (id: string): ShieldedTransaction =>
  ({
    id,
    hex: "00",
    blockHeight: 100,
    blockHash: "shielded-hash",
    timestamp: 1_700_000_000,
    fee: new BigNumber(0),
    decryptedData: {
      orchard_outputs: [
        { amount: new BigNumber(5_000), memo: "", transfer_type: "incoming", isSpent: false },
      ],
      sapling_outputs: [],
    },
  }) as unknown as ShieldedTransaction;

const selfShieldingTx = (id: string): ShieldedTransaction =>
  ({
    ...incomingShieldedTx(id),
    hasTransparentInputs: true,
    decryptedData: {
      orchard_outputs: [
        { amount: new BigNumber(5_000), memo: "", transfer_type: "internal", isSpent: false },
      ],
      sapling_outputs: [],
    },
  }) as unknown as ShieldedTransaction;

const privateInfo = (overrides: Record<string, unknown> = {}) =>
  ({
    orchardBalance: new BigNumber(0),
    saplingBalance: new BigNumber(0),
    ironwoodBalance: new BigNumber(0),
    syncState: "ready" as const,
    progress: 0,
    estimatedTimeRemaining: { hours: 0, minutes: 0 },
    ufvk: "uview1key",
    birthday: null,
    shieldedAddress: null,
    lastSyncTimestamp: null,
    lastProcessedBlock: null,
    transactions: [],
    lastSyncError: null,
    ...overrides,
  }) as ZcashAccount["privateInfo"];

const info = (overrides: Record<string, unknown> = {}) =>
  ({
    currency,
    index: 0,
    derivationPath: "44'/133'/0'/0/0",
    derivationMode: "",
    deviceId: "deviceId",
    initialAccount: {
      id: "js:2:zcash:xpub6DZ:",
      operations: [],
      bitcoinResources: { utxos: [], walletAccount: walletAccount() },
    },
    ...overrides,
  }) as never;

const deviceGetAddress = jest.fn(async (path: string, _verify?: boolean) => ({
  publicKey: "02".padEnd(66, "a"),
  chainCode: "cc".repeat(32),
  address: path,
}));

const signerContext = (async (_deviceId: string, fn: (signer: unknown) => unknown) =>
  fn({ getAddress: deviceGetAddress })) as unknown as SignerContext;

/**
 * The version, depth and child number a composed xpub carries, read back out of
 * the base58check serialization -- bytes 0..4, 4 and 9..13 of the BIP-32 header.
 */
const serializedXpub = (xpub: string): { version: number; depth: number; childNumber: number } => {
  const raw = Buffer.from(bs58.decode(xpub));
  return { version: raw.readUInt32BE(0), depth: raw[4], childNumber: raw.readUInt32BE(9) };
};

beforeEach(() => {
  jest.clearAllMocks();
  // Resolved details are cached across syncs, deliberately -- a mined
  // transaction only has to be resolved once.
  clearTransactionDetailsCache();
  generateAccount.mockImplementation(async () => walletAccount());
  getAccountTransactions.mockImplementation(async () => ({ txs: [] }));
  getAccountUnspentUtxos.mockImplementation(async () => []);
  // No transaction-detail capability: the explorer's view stands as-is.
  getZCashClient.mockImplementation(async () => ({}));
});

describe("fromWalletUtxo", () => {
  it("recognises the account's own change among its coins", () => {
    expect(fromWalletUtxo(output({ address: CHANGE }), new Set([CHANGE]))).toEqual({
      hash: "aa".repeat(32),
      outputIndex: 0,
      blockHeight: 3_425_800,
      address: CHANGE,
      value: new BigNumber(70_000),
      rbf: false,
      isChange: true,
    });
    expect(fromWalletUtxo(output(), new Set([CHANGE])).isChange).toBe(false);
  });
});

describe("performTransparentSync", () => {
  it("reports the account shape the explorer describes", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [incomingTx()] });
    getAccountUnspentUtxos.mockResolvedValue([output()]);

    const shape = await performTransparentSync(info(), signerContext, testContext);

    expect(shape).toMatchObject({
      id: "js:2:zcash:xpub6DZ:",
      xpub: XPUB,
      balance: new BigNumber(70_000),
      spendableBalance: new BigNumber(70_000),
      blockHeight: 3_425_900,
      freshAddress: OWN,
      freshAddressPath: "44'/133'/0'/0/4",
      operationsCount: 1,
    });
    expect(shape.bitcoinResources?.utxos).toEqual([
      {
        hash: "aa".repeat(32),
        outputIndex: 0,
        blockHeight: 3_425_800,
        address: OWN,
        value: new BigNumber(70_000),
        rbf: false,
        isChange: false,
      },
    ]);
    // Scanned up to the tip the explorer reported, on the account the shape carries.
    expect(syncAccount).toHaveBeenCalledWith(
      expect.any(Function),
      shape.bitcoinResources?.walletAccount,
      3_425_900,
    );
  });

  it("derives an incoming operation crediting the account", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [incomingTx()] });

    const [operation] =
      (await performTransparentSync(info(), signerContext, testContext)).operations ?? [];

    expect(operation).toMatchObject({
      hash: "tx-in",
      type: "IN",
      value: new BigNumber(70_000),
      senders: [THEIRS],
      recipients: [OWN],
      blockHeight: 3_425_800,
    });
    expect(operation.extra).toEqual({ inputs: [`${"cc".repeat(32)}-1`] });
  });

  // A send debits what it spends minus what comes back as change, lists the
  // third party rather than the change address, and credits nothing: change
  // returning to us is not income.
  it("derives an outgoing operation that excludes its own change", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [outgoingTx()] });

    const operations =
      (await performTransparentSync(info(), signerContext, testContext)).operations ?? [];

    expect(operations).toHaveLength(1);
    expect(operations[0]).toMatchObject({
      type: "OUT",
      value: new BigNumber(50_000),
      fee: new BigNumber(10_000),
      recipients: [THEIRS],
      senders: [OWN],
    });
  });

  // Only the spendable Ironwood pool is added to the transparent balance; the
  // deprecated Orchard notes are excluded from the total (see balance.ts).
  it("counts the spendable Ironwood pool in the balance it reports", async () => {
    getAccountUnspentUtxos.mockResolvedValue([output()]);
    const shielded = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({
          orchardBalance: new BigNumber(30_000),
          ironwoodBalance: new BigNumber(5_000),
        }),
      },
    });

    expect((await performTransparentSync(shielded, signerContext, testContext)).balance).toEqual(
      new BigNumber(75_000),
    );
  });

  it("counts only the transparent UTXOs when the shielded engine is not available", async () => {
    getAccountUnspentUtxos.mockResolvedValue([output()]);
    const shielded = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ ironwoodBalance: new BigNumber(5_000) }),
      },
    });

    const shape = await performTransparentSync(shielded, signerContext, testContext, () => false);

    expect(shape.balance).toEqual(new BigNumber(70_000));
    expect(shape.spendableBalance).toEqual(new BigNumber(70_000));
  });

  it("reuses the wallet account the previous sync left behind", async () => {
    const previous = walletAccount();
    const existing = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: previous },
      },
    });

    const shape = await performTransparentSync(existing, signerContext, testContext);

    // Re-deriving it would mean rescanning the gap limit on every sync.
    expect(shape.bitcoinResources?.walletAccount).toBe(previous);
    expect(generateAccount).not.toHaveBeenCalled();
    // The stored account is pointed at the explorer the coin config names now.
    expect(bindExplorer).toHaveBeenCalledWith(previous, currency, TEST_CONFIG);
  });

  it("composes the xpub on the device for an account that has none yet", async () => {
    const fresh = info({ initialAccount: undefined });

    const shape = await performTransparentSync(fresh, signerContext, testContext);

    // Both keys of the BIP-32 serialization come from one device session, and
    // the account path is `44'/133'/0'`: depth 3, hardened child. Losing the
    // hardened bit would derive a different -- valid-looking -- xpub.
    expect(deviceGetAddress.mock.calls.map(([path]) => path)).toEqual(["44'/133'", "44'/133'/0'"]);
    expect(serializedXpub(shape.xpub as string)).toEqual({
      version: 0x0488_b21e,
      depth: 3,
      childNumber: 0x8000_0000,
    });
    expect(shape.id).toContain(shape.xpub as string);
    expect(generateAccount).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ explorerEndpoint: TEST_CONFIG.explorer.url }),
    );
    // The generated account is bound too: wallet-btc may hand back a cached, stale explorer.
    expect(bindExplorer).toHaveBeenCalledWith(
      await generateAccount.mock.results[0].value,
      currency,
      TEST_CONFIG,
    );
  });

  it("cannot compose an xpub without a device", async () => {
    await expect(
      performTransparentSync(
        info({ initialAccount: undefined, deviceId: undefined }),
        signerContext,
        testContext,
      ),
    ).rejects.toThrow("deviceId required to generate the xpub");
  });

  // The recovery reaches the network. A sync that already holds the explorer's
  // answer must not be lost because that reach failed.
  it("keeps the explorer's view when the engine cannot be reached", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [incomingTx()] });
    getZCashClient.mockRejectedValue(new Error("zaino unreachable"));

    const shape = await performTransparentSync(info(), signerContext, testContext);

    expect(shape.operations).toMatchObject([{ hash: "tx-in", recipients: [OWN] }]);
  });

  // The payee lives in an encrypted output, so only the viewing key can recover
  // it; the transparent change the explorer reported is not the destination.
  it("replaces the recipient of a send whose real payee only the chain knows", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [outgoingTx()] });
    getZCashClient.mockResolvedValue({
      transactionDetails: jest.fn(async () => [
        { txid: "tx-out", fee: "10000", payees: ["u1realrecipient"] },
      ]),
    });
    const withKey = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo(),
      },
    });

    const operations =
      (await performTransparentSync(withKey, signerContext, testContext)).operations ?? [];

    expect(operations.find(op => op.type === "OUT")?.recipients).toEqual([
      THEIRS,
      "u1realrecipient",
    ]);
  });

  it("keeps the explorer's view without reaching the engine when it is not available", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [outgoingTx()] });

    const operations =
      (await performTransparentSync(info(), signerContext, testContext, () => false)).operations ??
      [];

    expect(getZCashClient).not.toHaveBeenCalled();
    expect(operations[0].recipients).toEqual([THEIRS]);
  });

  it("cannot recover a payee before the account's viewing key is known", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [outgoingTx()] });
    const transactionDetails = jest.fn(async () => [
      { txid: "tx-out", fee: "10000", payees: ["u1realrecipient"] },
    ]);
    getZCashClient.mockResolvedValue({ transactionDetails });

    const operations =
      (await performTransparentSync(info(), signerContext, testContext)).operations ?? [];

    expect(transactionDetails).toHaveBeenCalledWith(expect.anything(), undefined);
    expect(operations[0].recipients).toEqual([THEIRS]);
  });

  // A shielding send pays the account that signs it and nobody else, so the
  // viewing key has no payee to recover from it. Left at that, the send read as
  // a payment to the change address it paid itself -- sender and recipient the
  // same address.
  it("names the account's own shielded address as the destination of a shielding send", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [shieldingTx()] });
    getZCashClient.mockResolvedValue({
      transactionDetails: jest.fn(async () => [{ txid: "tx-shield", fee: "15000", payees: [] }]),
    });
    const shielding = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({
          shieldedAddress: "u1ownshielded",
          transactions: [selfShieldingTx("tx-shield")],
        }),
      },
    });

    const operations =
      (await performTransparentSync(shielding, signerContext, testContext)).operations ?? [];

    expect(operations).toMatchObject([
      {
        type: "OUT",
        recipients: ["u1ownshielded"],
        extra: { zcashPrivate: true },
      },
    ]);
  });

  // Nothing identifies the destination as ours until the shielded scan has
  // found the note the send created, and naming the account's shielded address
  // before then would claim a destination for sends that paid someone else.
  it("leaves a send the shielded leg has not credited the account for alone", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [shieldingTx()] });
    getZCashClient.mockResolvedValue({
      transactionDetails: jest.fn(async () => [{ txid: "tx-shield", fee: "15000", payees: [] }]),
    });
    const unscanned = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ shieldedAddress: "u1ownshielded" }),
      },
    });

    const operations =
      (await performTransparentSync(unscanned, signerContext, testContext)).operations ?? [];

    expect(operations).toMatchObject([
      {
        type: "OUT",
        recipients: [CHANGE],
        extra: { zcashPrivate: true },
      },
    ]);
  });

  // A restored account starts out exactly like the unscanned case above; once
  // the shielded leg catches up and credits the transaction, the next tick
  // must replace the stored operation rather than keep reporting change.
  it("moves the recipient from the change address to the shielded one once the shielded leg credits the transaction", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [shieldingTx()] });
    getZCashClient.mockResolvedValue({
      transactionDetails: jest.fn(async () => [{ txid: "tx-shield", fee: "15000", payees: [] }]),
    });
    const account = {
      id: "js:2:zcash:xpub6DZ:",
      bitcoinResources: { utxos: [], walletAccount: walletAccount() },
    };

    const uncredited =
      (
        await performTransparentSync(
          info({
            initialAccount: {
              ...account,
              operations: [],
              privateInfo: privateInfo({ shieldedAddress: "u1ownshielded" }),
            },
          }),
          signerContext,
          testContext,
        )
      ).operations ?? [];
    expect(uncredited).toMatchObject([{ type: "OUT", recipients: [CHANGE] }]);

    const credited =
      (
        await performTransparentSync(
          info({
            initialAccount: {
              ...account,
              operations: uncredited,
              privateInfo: privateInfo({
                shieldedAddress: "u1ownshielded",
                transactions: [selfShieldingTx("tx-shield")],
              }),
            },
          }),
          signerContext,
          testContext,
        )
      ).operations ?? [];

    expect(credited).toMatchObject([{ type: "OUT", recipients: ["u1ownshielded"] }]);
  });

  it("stamps the private marker onto a stored OUT whose fee and recipients already match", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [shieldingTx()] });
    getZCashClient.mockResolvedValue({
      transactionDetails: jest.fn(async () => [{ txid: "tx-shield", fee: "15000", payees: [] }]),
    });
    const account = {
      id: "js:2:zcash:xpub6DZ:",
      bitcoinResources: { utxos: [], walletAccount: walletAccount() },
      privateInfo: privateInfo({ shieldedAddress: "u1ownshielded" }),
    };
    const [fetched] =
      (
        await performTransparentSync(
          info({ initialAccount: { ...account, operations: [] } }),
          signerContext,
          testContext,
        )
      ).operations ?? [];
    const { zcashPrivate: _, ...restExtra } = (fetched.extra ?? {}) as {
      zcashPrivate?: boolean;
    };
    const stored = { ...fetched, extra: { ...restExtra, memo: "keep-me" } };

    const operations =
      (
        await performTransparentSync(
          info({ initialAccount: { ...account, operations: [stored] } }),
          signerContext,
          testContext,
        )
      ).operations ?? [];

    expect(operations).toMatchObject([
      {
        type: "OUT",
        recipients: [CHANGE],
        extra: { zcashPrivate: true, memo: "keep-me" },
      },
    ]);
  });

  // The payee the chain reports is who the transaction actually paid; a
  // shielded note coming back to the account in the same transaction is its
  // change, not its destination.
  it("prefers the payee the chain reports over the account's own shielded address", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [outgoingTx()] });
    getZCashClient.mockResolvedValue({
      transactionDetails: jest.fn(async () => [
        { txid: "tx-out", fee: "10000", payees: ["u1realrecipient"] },
      ]),
    });
    const withBoth = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({
          shieldedAddress: "u1ownshielded",
          transactions: [incomingShieldedTx("tx-out")],
        }),
      },
    });

    const operations =
      (await performTransparentSync(withBoth, signerContext, testContext)).operations ?? [];

    expect(operations.find(op => op.type === "OUT")?.recipients).toEqual([
      THEIRS,
      "u1realrecipient",
    ]);
  });

  // A coin still in the mempool is spendable, so it counts towards the balance
  // and keeps its replaceability; its height stays null, as the explorer
  // reported it and as the serialization expects.
  it("keeps an unconfirmed coin that no replacement dropped", async () => {
    getAccountUnspentUtxos.mockResolvedValue([
      output({ block_height: null, rbf: true, output_hash: "ff".repeat(32) }),
    ]);

    const shape = await performTransparentSync(info(), signerContext, testContext);

    expect(shape.bitcoinResources?.utxos).toEqual([
      {
        hash: "ff".repeat(32),
        outputIndex: 0,
        blockHeight: null,
        address: OWN,
        value: new BigNumber(70_000),
        rbf: true,
        isChange: false,
      },
    ]);
    expect(shape.balance).toEqual(new BigNumber(70_000));
  });

  it("keeps an unspent coin whose funding operation was pruned from persisted history", async () => {
    const oldHash = "11".repeat(32);
    const recentHash = "22".repeat(32);

    const oldTx: TX = {
      ...incomingTx(),
      id: oldHash,
      received_at: "2020-01-01T00:00:00.000Z",
      block: { height: 1_000_000, hash: "12".repeat(32), time: "2020-01-01T00:00:00.000Z" },
      inputs: [
        {
          address: THEIRS,
          value: "90000",
          sequence: 0xfffffffe,
          output_hash: "10".repeat(32),
          output_index: 0,
        },
      ],
      outputs: [output({ output_hash: oldHash, value: "30000", block_height: 1_000_000 })],
    };
    const recentTx: TX = {
      ...incomingTx(),
      id: recentHash,
      received_at: "2026-07-01T00:00:00.000Z",
      block: { height: 3_425_800, hash: "23".repeat(32), time: "2026-07-01T00:00:00.000Z" },
      inputs: [
        {
          address: THEIRS,
          value: "90000",
          sequence: 0xfffffffe,
          output_hash: "20".repeat(32),
          output_index: 0,
        },
      ],
      outputs: [output({ output_hash: recentHash, value: "40000", block_height: 3_425_800 })],
    };

    getAccountTransactions.mockResolvedValue({ txs: [oldTx, recentTx] });
    getAccountUnspentUtxos.mockResolvedValue([
      output({ output_hash: oldHash, value: "30000", block_height: 1_000_000 }),
      output({ output_hash: recentHash, value: "40000", block_height: 3_425_800 }),
    ]);

    const initialAccount = {
      id: "js:2:zcash:xpub6DZ:",
      operations: [
        {
          id: `js:2:zcash:xpub6DZ:-${recentHash}-IN`,
          hash: recentHash,
          type: "IN",
          value: new BigNumber(40_000),
          fee: new BigNumber(0),
          blockHash: "23".repeat(32),
          blockHeight: 3_425_800,
          senders: [THEIRS],
          recipients: [OWN],
          accountId: "js:2:zcash:xpub6DZ:",
          date: new Date("2026-07-01T00:00:00.000Z"),
          extra: {},
        },
      ],
      bitcoinResources: { utxos: [], walletAccount: walletAccount() },
    };

    const shape = await performTransparentSync(
      info({ initialAccount }),
      signerContext,
      testContext,
    );

    expect(shape.bitcoinResources?.utxos.map(u => u.hash)).toEqual([oldHash, recentHash]);
    expect(shape.balance).toEqual(new BigNumber(70_000));
  });

  it("excludes only the superseded coin when two operations share the same inputs while keeping coins whose operations were pruned", async () => {
    const nowSpy = jest
      .spyOn(Date, "now")
      .mockReturnValue(new Date("2026-07-01T00:10:00.000Z").getTime());
    try {
      const prunedHash = "33".repeat(32);
      const supersededHash = "44".repeat(32);
      const winningHash = "55".repeat(32);
      const sharedInput = {
        address: THEIRS,
        value: "90000",
        sequence: 0xfffffffe,
        output_hash: "66".repeat(32),
        output_index: 0,
      };

      const prunedTx: TX = {
        ...incomingTx(),
        id: prunedHash,
        received_at: "2020-01-01T00:00:00.000Z",
        block: { height: 1_000_000, hash: "34".repeat(32), time: "2020-01-01T00:00:00.000Z" },
        outputs: [output({ output_hash: prunedHash, value: "30000", block_height: 1_000_000 })],
      };
      const supersededTx: TX = {
        ...incomingTx(),
        id: supersededHash,
        received_at: "2026-07-01T00:00:00.000Z",
        block: undefined,
        inputs: [sharedInput],
        outputs: [output({ output_hash: supersededHash, value: "40000", block_height: null })],
      } as unknown as TX;
      const winningTx: TX = {
        ...incomingTx(),
        id: winningHash,
        received_at: "2026-07-01T00:05:00.000Z",
        block: { height: 3_425_800, hash: "56".repeat(32), time: "2026-07-01T00:05:00.000Z" },
        inputs: [sharedInput],
        outputs: [output({ output_hash: winningHash, value: "45000", block_height: 3_425_800 })],
      };

      getAccountTransactions.mockResolvedValue({ txs: [prunedTx, supersededTx, winningTx] });
      getAccountUnspentUtxos.mockResolvedValue([
        output({ output_hash: prunedHash, value: "30000", block_height: 1_000_000 }),
        output({ output_hash: supersededHash, value: "40000", block_height: null }),
        output({ output_hash: winningHash, value: "45000", block_height: 3_425_800 }),
      ]);

      const initialAccount = {
        id: "js:2:zcash:xpub6DZ:",
        operations: [
          {
            id: `js:2:zcash:xpub6DZ:-${supersededHash}-IN`,
            hash: supersededHash,
            type: "IN",
            value: new BigNumber(40_000),
            fee: new BigNumber(0),
            blockHash: null,
            blockHeight: null,
            senders: [THEIRS],
            recipients: [OWN],
            accountId: "js:2:zcash:xpub6DZ:",
            date: new Date("2026-07-01T00:00:00.000Z"),
            extra: { inputs: [`${sharedInput.output_hash}-${sharedInput.output_index}`] },
          },
        ],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
      };

      const shape = await performTransparentSync(
        info({ initialAccount }),
        signerContext,
        testContext,
      );

      expect(shape.bitcoinResources?.utxos.map(u => u.hash)).toEqual([prunedHash, winningHash]);
      expect(shape.balance).toEqual(new BigNumber(75_000));
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("drops only the lower-height conflicting coin when two confirmed operations share inputs", async () => {
    const prunedHash = "77".repeat(32);
    const lowerHash = "88".repeat(32);
    const higherHash = "99".repeat(32);
    const sharedInputs = [
      {
        address: OWN,
        value: "50000",
        sequence: 0xfffffffe,
        output_hash: "ab".repeat(32),
        output_index: 1,
      },
      {
        address: OWN,
        value: "40000",
        sequence: 0xfffffffe,
        output_hash: "aa".repeat(32),
        output_index: 0,
      },
    ];

    const prunedTx: TX = {
      ...incomingTx(),
      id: prunedHash,
      received_at: "2020-01-01T00:00:00.000Z",
      block: { height: 1_000_000, hash: "78".repeat(32), time: "2020-01-01T00:00:00.000Z" },
      outputs: [output({ output_hash: prunedHash, value: "30000", block_height: 1_000_000 })],
    };
    const lowerTx: TX = {
      ...outgoingTx(),
      id: lowerHash,
      received_at: "2026-07-01T00:00:00.000Z",
      block: { height: 3_425_800, hash: "89".repeat(32), time: "2026-07-01T00:00:00.000Z" },
      inputs: sharedInputs,
      outputs: [
        output({
          address: THEIRS,
          output_hash: lowerHash,
          output_index: 0,
          value: "40000",
          block_height: 3_425_800,
        }),
        output({
          address: CHANGE,
          output_hash: lowerHash,
          output_index: 1,
          value: "40000",
          block_height: 3_425_800,
        }),
      ],
    };
    const higherTx: TX = {
      ...outgoingTx(),
      id: higherHash,
      received_at: "2026-07-01T00:05:00.000Z",
      block: { height: 3_425_801, hash: "9a".repeat(32), time: "2026-07-01T00:05:00.000Z" },
      inputs: sharedInputs,
      outputs: [
        output({
          address: THEIRS,
          output_hash: higherHash,
          output_index: 0,
          value: "35000",
          block_height: 3_425_801,
        }),
        output({
          address: CHANGE,
          output_hash: higherHash,
          output_index: 1,
          value: "45000",
          block_height: 3_425_801,
        }),
      ],
    };

    getAccountTransactions.mockResolvedValue({ txs: [prunedTx, lowerTx, higherTx] });
    getAccountUnspentUtxos.mockResolvedValue([
      output({ output_hash: prunedHash, value: "30000", block_height: 1_000_000 }),
      output({
        address: CHANGE,
        output_hash: lowerHash,
        output_index: 1,
        value: "40000",
        block_height: 3_425_800,
      }),
      output({
        address: CHANGE,
        output_hash: higherHash,
        output_index: 1,
        value: "45000",
        block_height: 3_425_801,
      }),
    ]);

    const initialAccount = {
      id: "js:2:zcash:xpub6DZ:",
      operations: [
        {
          id: `js:2:zcash:xpub6DZ:-${lowerHash}-OUT`,
          hash: lowerHash,
          type: "OUT",
          value: new BigNumber(50_000),
          fee: new BigNumber(10_000),
          blockHash: "89".repeat(32),
          blockHeight: 3_425_800,
          senders: [OWN],
          recipients: [THEIRS],
          accountId: "js:2:zcash:xpub6DZ:",
          date: new Date("2026-07-01T00:00:00.000Z"),
          extra: {
            inputs: [
              `${sharedInputs[0].output_hash}-${sharedInputs[0].output_index}`,
              `${sharedInputs[1].output_hash}-${sharedInputs[1].output_index}`,
            ],
          },
        },
      ],
      bitcoinResources: { utxos: [], walletAccount: walletAccount() },
    };

    const shape = await performTransparentSync(
      info({ initialAccount }),
      signerContext,
      testContext,
    );

    expect(shape.bitcoinResources?.utxos.map(u => u.hash)).toEqual([prunedHash, higherHash]);
    expect(shape.balance).toEqual(new BigNumber(75_000));
  });

  it("excludes an older fetched conflicting coin even when only the newer winning operation is persisted", async () => {
    const nowSpy = jest
      .spyOn(Date, "now")
      .mockReturnValue(new Date("2026-07-01T00:10:00.000Z").getTime());
    try {
      const prunedHash = "a1".repeat(32);
      const loserHash = "a2".repeat(32);
      const winnerHash = "a3".repeat(32);
      const sharedInputs = [
        {
          address: OWN,
          value: "50000",
          sequence: 0xfffffffe,
          output_hash: "b1".repeat(32),
          output_index: 0,
        },
      ];

      const prunedTx: TX = {
        ...incomingTx(),
        id: prunedHash,
        received_at: "2020-01-01T00:00:00.000Z",
        block: { height: 1_000_000, hash: "c1".repeat(32), time: "2020-01-01T00:00:00.000Z" },
        outputs: [output({ output_hash: prunedHash, value: "30000", block_height: 1_000_000 })],
      };
      const loserTx: TX = {
        ...outgoingTx(),
        id: loserHash,
        received_at: "2026-07-01T00:00:00.000Z",
        block: undefined,
        inputs: sharedInputs,
        outputs: [
          output({
            address: THEIRS,
            output_hash: loserHash,
            output_index: 0,
            value: "20000",
            block_height: null,
          }),
          output({
            address: CHANGE,
            output_hash: loserHash,
            output_index: 1,
            value: "20000",
            block_height: null,
          }),
        ],
      } as unknown as TX;
      const winnerTx: TX = {
        ...outgoingTx(),
        id: winnerHash,
        received_at: "2026-07-01T00:05:00.000Z",
        block: { height: 3_425_801, hash: "c3".repeat(32), time: "2026-07-01T00:05:00.000Z" },
        inputs: sharedInputs,
        outputs: [
          output({
            address: THEIRS,
            output_hash: winnerHash,
            output_index: 0,
            value: "15000",
            block_height: 3_425_801,
          }),
          output({
            address: CHANGE,
            output_hash: winnerHash,
            output_index: 1,
            value: "25000",
            block_height: 3_425_801,
          }),
        ],
      };

      getAccountTransactions.mockResolvedValue({ txs: [prunedTx, loserTx, winnerTx] });
      getAccountUnspentUtxos.mockResolvedValue([
        output({ output_hash: prunedHash, value: "30000", block_height: 1_000_000 }),
        output({
          address: CHANGE,
          output_hash: loserHash,
          output_index: 1,
          value: "20000",
          block_height: null,
        }),
        output({
          address: CHANGE,
          output_hash: winnerHash,
          output_index: 1,
          value: "25000",
          block_height: 3_425_801,
        }),
      ]);

      const initialAccount = {
        id: "js:2:zcash:xpub6DZ:",
        operations: [
          {
            id: `js:2:zcash:xpub6DZ:-${winnerHash}-OUT`,
            hash: winnerHash,
            type: "OUT",
            value: new BigNumber(25_000),
            fee: new BigNumber(10_000),
            blockHash: "c3".repeat(32),
            blockHeight: 3_425_801,
            senders: [OWN],
            recipients: [THEIRS],
            accountId: "js:2:zcash:xpub6DZ:",
            date: new Date("2026-07-01T00:05:00.000Z"),
            extra: {
              inputs: [`${sharedInputs[0].output_hash}-${sharedInputs[0].output_index}`],
            },
          },
        ],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
      };

      const shape = await performTransparentSync(
        info({ initialAccount }),
        signerContext,
        testContext,
      );

      expect(shape.bitcoinResources?.utxos.map(u => u.hash)).toEqual([prunedHash, winnerHash]);
      expect(shape.balance).toEqual(new BigNumber(55_000));
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("excludes a fetched lower-height loser with partially overlapping inputs when only the newer winner is persisted", async () => {
    const loserHash = "d1".repeat(32);
    const winnerHash = "d2".repeat(32);
    const inputA = {
      address: OWN,
      value: "50000",
      sequence: 0xfffffffe,
      output_hash: "e1".repeat(32),
      output_index: 0,
    };
    const inputB = {
      address: OWN,
      value: "40000",
      sequence: 0xfffffffe,
      output_hash: "e2".repeat(32),
      output_index: 1,
    };

    const loserTx: TX = {
      ...outgoingTx(),
      id: loserHash,
      received_at: "2026-07-01T00:00:00.000Z",
      block: { height: 3_425_800, hash: "f1".repeat(32), time: "2026-07-01T00:00:00.000Z" },
      inputs: [inputA, inputB],
      outputs: [
        output({
          address: THEIRS,
          output_hash: loserHash,
          output_index: 0,
          value: "40000",
          block_height: 3_425_800,
        }),
        output({
          address: CHANGE,
          output_hash: loserHash,
          output_index: 1,
          value: "40000",
          block_height: 3_425_800,
        }),
      ],
    };
    const winnerTx: TX = {
      ...outgoingTx(),
      id: winnerHash,
      received_at: "2026-07-01T00:05:00.000Z",
      block: { height: 3_425_801, hash: "f2".repeat(32), time: "2026-07-01T00:05:00.000Z" },
      inputs: [inputA],
      outputs: [
        output({
          address: THEIRS,
          output_hash: winnerHash,
          output_index: 0,
          value: "15000",
          block_height: 3_425_801,
        }),
        output({
          address: CHANGE,
          output_hash: winnerHash,
          output_index: 1,
          value: "25000",
          block_height: 3_425_801,
        }),
      ],
    };

    getAccountTransactions.mockResolvedValue({ txs: [loserTx, winnerTx] });
    getAccountUnspentUtxos.mockResolvedValue([
      output({
        address: CHANGE,
        output_hash: loserHash,
        output_index: 1,
        value: "40000",
        block_height: 3_425_800,
      }),
      output({
        address: CHANGE,
        output_hash: winnerHash,
        output_index: 1,
        value: "25000",
        block_height: 3_425_801,
      }),
    ]);

    const initialAccount = {
      id: "js:2:zcash:xpub6DZ:",
      operations: [
        {
          id: `js:2:zcash:xpub6DZ:-${winnerHash}-OUT`,
          hash: winnerHash,
          type: "OUT",
          value: new BigNumber(25_000),
          fee: new BigNumber(10_000),
          blockHash: "f2".repeat(32),
          blockHeight: 3_425_801,
          senders: [OWN],
          recipients: [THEIRS],
          accountId: "js:2:zcash:xpub6DZ:",
          date: new Date("2026-07-01T00:05:00.000Z"),
          extra: {
            inputs: [`${inputA.output_hash}-${inputA.output_index}`],
          },
        },
      ],
      bitcoinResources: { utxos: [], walletAccount: walletAccount() },
    };

    const shape = await performTransparentSync(
      info({ initialAccount }),
      signerContext,
      testContext,
    );

    expect(shape.bitcoinResources?.utxos.map(u => u.hash)).toEqual([winnerHash]);
    expect(shape.balance).toEqual(new BigNumber(25_000));
  });

  it("keeps an aged unconfirmed non-RBF coin when no competing transaction replaces it", async () => {
    const agedHash = "e5".repeat(32);
    const agedTx: TX = {
      ...incomingTx(),
      id: agedHash,
      received_at: "2026-07-01T00:00:00.000Z",
      block: undefined,
      outputs: [output({ output_hash: agedHash, value: "70000", block_height: null, rbf: false })],
    } as unknown as TX;

    getAccountTransactions.mockResolvedValue({ txs: [agedTx] });
    getAccountUnspentUtxos.mockResolvedValue([
      output({ output_hash: agedHash, value: "70000", block_height: null, rbf: false }),
    ]);

    const nowSpy = jest
      .spyOn(Date, "now")
      .mockReturnValue(new Date("2026-07-01T03:00:00.000Z").getTime());
    try {
      const shape = await performTransparentSync(info(), signerContext, testContext);

      expect(shape.bitcoinResources?.utxos.map(u => u.hash)).toEqual([agedHash]);
      expect(shape.balance).toEqual(new BigNumber(70_000));
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("does not let a rejected conflicting transaction suppress an unrelated unconfirmed transaction", async () => {
    const nowSpy = jest
      .spyOn(Date, "now")
      .mockReturnValue(new Date("2026-07-01T00:10:00.000Z").getTime());
    try {
      const confirmedA = "f1".repeat(32);
      const rejectedB = "f2".repeat(32);
      const unrelatedC = "f3".repeat(32);
      const inputX = {
        address: OWN,
        value: "50000",
        sequence: 0xfffffffe,
        output_hash: "01".repeat(32),
        output_index: 0,
      };
      const inputY = {
        address: OWN,
        value: "40000",
        sequence: 0xfffffffe,
        output_hash: "02".repeat(32),
        output_index: 0,
      };

      const txA: TX = {
        ...outgoingTx(),
        id: confirmedA,
        received_at: "2026-07-01T00:05:00.000Z",
        block: { height: 3_425_801, hash: "0a".repeat(32), time: "2026-07-01T00:05:00.000Z" },
        inputs: [inputX],
        outputs: [
          output({
            address: THEIRS,
            output_hash: confirmedA,
            output_index: 0,
            value: "15000",
            block_height: 3_425_801,
          }),
          output({
            address: CHANGE,
            output_hash: confirmedA,
            output_index: 1,
            value: "25000",
            block_height: 3_425_801,
          }),
        ],
      };
      const txB: TX = {
        ...outgoingTx(),
        id: rejectedB,
        received_at: "2026-07-01T00:04:00.000Z",
        block: undefined,
        inputs: [inputX, inputY],
        outputs: [
          output({
            address: THEIRS,
            output_hash: rejectedB,
            output_index: 0,
            value: "40000",
            block_height: null,
          }),
          output({
            address: CHANGE,
            output_hash: rejectedB,
            output_index: 1,
            value: "40000",
            block_height: null,
          }),
        ],
      } as unknown as TX;
      const txC: TX = {
        ...outgoingTx(),
        id: unrelatedC,
        received_at: "2026-07-01T00:02:00.000Z",
        block: undefined,
        inputs: [inputY],
        outputs: [
          output({
            address: THEIRS,
            output_hash: unrelatedC,
            output_index: 0,
            value: "10000",
            block_height: null,
          }),
          output({
            address: CHANGE,
            output_hash: unrelatedC,
            output_index: 1,
            value: "20000",
            block_height: null,
          }),
        ],
      } as unknown as TX;

      getAccountTransactions.mockResolvedValue({ txs: [txA, txB, txC] });
      getAccountUnspentUtxos.mockResolvedValue([
        output({
          address: CHANGE,
          output_hash: confirmedA,
          output_index: 1,
          value: "25000",
          block_height: 3_425_801,
        }),
        output({
          address: CHANGE,
          output_hash: rejectedB,
          output_index: 1,
          value: "40000",
          block_height: null,
        }),
        output({
          address: CHANGE,
          output_hash: unrelatedC,
          output_index: 1,
          value: "20000",
          block_height: null,
        }),
      ]);

      const shape = await performTransparentSync(info(), signerContext, testContext);

      expect(shape.bitcoinResources?.utxos.map(u => u.hash)).toEqual([confirmedA, unrelatedC]);
      expect(shape.balance).toEqual(new BigNumber(45_000));
    } finally {
      nowSpy.mockRestore();
    }
  });

  it("keeps a recent unconfirmed RBF coin when a fetched lower-height loser conflicts with a higher-height winner", async () => {
    const nowSpy = jest
      .spyOn(Date, "now")
      .mockReturnValue(new Date("2026-07-01T00:10:00.000Z").getTime());
    try {
      const confirmedA = "0a".repeat(32);
      const fetchedLoserB = "0b".repeat(32);
      const unconfirmedRbfC = "0c".repeat(32);
      const inputX = {
        address: OWN,
        value: "50000",
        sequence: 0xfffffffe,
        output_hash: "1a".repeat(32),
        output_index: 0,
      };
      const inputY = {
        address: OWN,
        value: "40000",
        sequence: 0xfffffffe,
        output_hash: "1b".repeat(32),
        output_index: 0,
      };

      const txA: TX = {
        ...outgoingTx(),
        id: confirmedA,
        received_at: "2026-07-01T00:05:00.000Z",
        block: { height: 300, hash: "2a".repeat(32), time: "2026-07-01T00:05:00.000Z" },
        inputs: [inputX],
        outputs: [
          output({
            address: THEIRS,
            output_hash: confirmedA,
            output_index: 0,
            value: "15000",
            block_height: 300,
          }),
          output({
            address: CHANGE,
            output_hash: confirmedA,
            output_index: 1,
            value: "25000",
            block_height: 300,
          }),
        ],
      };
      const txB: TX = {
        ...outgoingTx(),
        id: fetchedLoserB,
        received_at: "2026-07-01T00:01:00.000Z",
        block: { height: 200, hash: "2b".repeat(32), time: "2026-07-01T00:01:00.000Z" },
        inputs: [inputX, inputY],
        outputs: [
          output({
            address: THEIRS,
            output_hash: fetchedLoserB,
            output_index: 0,
            value: "40000",
            block_height: 200,
          }),
          output({
            address: CHANGE,
            output_hash: fetchedLoserB,
            output_index: 1,
            value: "40000",
            block_height: 200,
          }),
        ],
      };
      const txC: TX = {
        ...outgoingTx(),
        id: unconfirmedRbfC,
        received_at: "2026-07-01T00:08:00.000Z",
        block: undefined,
        inputs: [inputY],
        outputs: [
          output({
            address: THEIRS,
            output_hash: unconfirmedRbfC,
            output_index: 0,
            value: "10000",
            block_height: null,
            rbf: true,
          }),
          output({
            address: CHANGE,
            output_hash: unconfirmedRbfC,
            output_index: 1,
            value: "20000",
            block_height: null,
            rbf: true,
          }),
        ],
      } as unknown as TX;

      getAccountTransactions.mockResolvedValue({ txs: [txA, txB, txC] });
      getAccountUnspentUtxos.mockResolvedValue([
        output({
          address: CHANGE,
          output_hash: confirmedA,
          output_index: 1,
          value: "25000",
          block_height: 300,
        }),
        output({
          address: CHANGE,
          output_hash: fetchedLoserB,
          output_index: 1,
          value: "40000",
          block_height: 200,
        }),
        output({
          address: CHANGE,
          output_hash: unconfirmedRbfC,
          output_index: 1,
          value: "20000",
          block_height: null,
          rbf: true,
        }),
      ]);

      const initialAccount = {
        id: "js:2:zcash:xpub6DZ:",
        operations: [
          {
            id: `js:2:zcash:xpub6DZ:-${unconfirmedRbfC}-OUT`,
            hash: unconfirmedRbfC,
            type: "OUT",
            value: new BigNumber(20_000),
            fee: new BigNumber(10_000),
            blockHash: null,
            blockHeight: null,
            senders: [OWN],
            recipients: [THEIRS],
            accountId: "js:2:zcash:xpub6DZ:",
            date: new Date("2026-07-01T00:08:00.000Z"),
            extra: { inputs: [`${inputY.output_hash}-${inputY.output_index}`] },
          },
          {
            id: `js:2:zcash:xpub6DZ:-${confirmedA}-OUT`,
            hash: confirmedA,
            type: "OUT",
            value: new BigNumber(25_000),
            fee: new BigNumber(10_000),
            blockHash: "2a".repeat(32),
            blockHeight: 300,
            senders: [OWN],
            recipients: [THEIRS],
            accountId: "js:2:zcash:xpub6DZ:",
            date: new Date("2026-07-01T00:05:00.000Z"),
            extra: { inputs: [`${inputX.output_hash}-${inputX.output_index}`] },
          },
        ],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
      };

      const shape = await performTransparentSync(
        info({ initialAccount }),
        signerContext,
        testContext,
      );

      expect(shape.bitcoinResources?.utxos.map(u => u.hash)).toEqual([confirmedA, unconfirmedRbfC]);
      expect(shape.balance).toEqual(new BigNumber(45_000));
    } finally {
      nowSpy.mockRestore();
    }
  });
});

describe("zcashSyncShielded", () => {
  const syncConfig = { syncType: SYNC_TYPE_SHIELDED } as SyncConfig;
  const chunk = { transactions: [], processedBlocks: 10, remainingBlocks: 0 };

  const clientSpy = () => {
    const syncShielded = jest.fn(() => of(chunk));
    const findBlockHeight = jest.fn(async () => 1_687_104);
    getZCashClient.mockResolvedValue({ syncShielded, findBlockHeight });
    return { syncShielded, findBlockHeight };
  };

  it("refuses to scan without a viewing key", async () => {
    await expect(
      firstValueFrom(
        zcashSyncShielded(
          info({ initialAccount: {} }),
          syncConfig,
          TEST_ZAINO_ENDPOINT,
          ZCASH_SHIELDED_BATCH_SIZE,
        ),
      ),
    ).rejects.toThrow("Missing unified full viewing key (ufvk) for ZCash shielded sync");
  });

  it("resumes at the block after the last one processed", async () => {
    const { syncShielded, findBlockHeight } = clientSpy();
    const account = { privateInfo: privateInfo({ lastProcessedBlock: 3_425_000 }) };

    await firstValueFrom(
      zcashSyncShielded(
        info({ initialAccount: account }),
        syncConfig,
        TEST_ZAINO_ENDPOINT,
        ZCASH_SHIELDED_BATCH_SIZE,
      ),
    );

    expect(syncShielded).toHaveBeenCalledWith(
      expect.objectContaining({ startBlockHeight: 3_425_001, viewingKey: "uview1key" }),
    );
    expect(findBlockHeight).not.toHaveBeenCalled();
  });

  it("starts a first scan at the account's birthday", async () => {
    const { syncShielded, findBlockHeight } = clientSpy();
    const account = { privateInfo: privateInfo({ birthday: "2022-05-31" }) };

    await firstValueFrom(
      zcashSyncShielded(
        info({ initialAccount: account }),
        syncConfig,
        TEST_ZAINO_ENDPOINT,
        ZCASH_SHIELDED_BATCH_SIZE,
      ),
    );

    expect(findBlockHeight).toHaveBeenCalledWith(Math.floor(Date.parse("2022-05-31") / 1000));
    expect(syncShielded).toHaveBeenCalledWith(
      expect.objectContaining({ startBlockHeight: 1_687_104 }),
    );
  });

  it("scans from the genesis block when it knows nothing about the account", async () => {
    const { syncShielded } = clientSpy();

    await firstValueFrom(
      zcashSyncShielded(
        info({ initialAccount: { privateInfo: privateInfo() } }),
        syncConfig,
        TEST_ZAINO_ENDPOINT,
        ZCASH_SHIELDED_BATCH_SIZE,
      ),
    );

    expect(syncShielded).toHaveBeenCalledWith(
      expect.objectContaining({ startBlockHeight: 0, maxBatchSize: ZCASH_SHIELDED_BATCH_SIZE }),
    );
  });

  // The scanner needs the nullifiers to tell which of our notes a block spends,
  // and the NAPI takes one list for every pool.
  it("declares the unspent nullifiers of both shielded pools", async () => {
    const { syncShielded } = clientSpy();
    const note = (nullifier: string, isSpent = false) => ({
      amount: new BigNumber(1),
      memo: "",
      transfer_type: "incoming",
      nullifier,
      isSpent,
    });
    const account = {
      privateInfo: privateInfo({
        transactions: [
          {
            id: "tx",
            hex: "00",
            blockHeight: 1,
            blockHash: "h",
            timestamp: 1,
            fee: new BigNumber(0),
            decryptedData: {
              orchard_outputs: [note("aa"), note("bb", true), note("aa")],
              sapling_outputs: [],
              ironwood_outputs: [note("cc")],
            },
          },
        ],
      }),
    };

    await firstValueFrom(
      zcashSyncShielded(
        info({ initialAccount: account }),
        syncConfig,
        TEST_ZAINO_ENDPOINT,
        ZCASH_SHIELDED_BATCH_SIZE,
      ),
    );

    expect(syncShielded).toHaveBeenCalledWith(
      expect.objectContaining({ knownNullifiers: ["aa", "cc"] }),
    );
  });
});

describe("buildExtraSyncObservable", () => {
  it("stays out of a sync that did not ask for the shielded leg", () => {
    expect(
      buildExtraSyncObservable(
        info(),
        { syncType: SYNC_TYPE_TRANSPARENT } as SyncConfig,
        testContext,
      ),
    ).toBe(undefined);
  });

  it.each([
    ["the account has no viewing key", privateInfo({ ufvk: null })],
    ["its viewing key is an empty string", privateInfo({ ufvk: "" })],
    ["shielded sync is disabled on it", privateInfo({ syncState: "disabled" })],
    ["it has never been scanned", privateInfo({ syncState: "unknown" })],
    ["there is no account to scan yet", undefined],
  ])("stays out when %s", (_label, info_) => {
    expect(
      buildExtraSyncObservable(
        info({ initialAccount: info_ && { privateInfo: info_ } }),
        {
          syncType: SYNC_TYPE_SHIELDED,
        } as SyncConfig,
        testContext,
      ),
    ).toBe(undefined);
  });

  it.each(["ready", "running", "outdated", "complete"])(
    "scans an account whose shielded state is %s",
    async syncState => {
      getZCashClient.mockResolvedValue({
        syncShielded: () =>
          of({
            transactions: [],
            processedBlocks: 5,
            remainingBlocks: 0,
            lastProcessedBlock: 5,
          }),
        findBlockHeight: jest.fn(),
      });
      const observable = buildExtraSyncObservable(
        info({
          initialAccount: {
            id: "js:2:zcash:xpub6DZ:",
            operations: [],
            privateInfo: privateInfo({ syncState, lastProcessedBlock: 1 }),
          },
        }),
        { syncType: SYNC_TYPE_SHIELDED } as SyncConfig,
        testContext,
      );

      // The scan reported no block left, so it reaches the account as complete,
      // with the cursor advanced to the block it stopped on.
      expect((await firstValueFrom(observable!)).privateInfo).toMatchObject({
        syncState: "complete",
        progress: 100,
        lastProcessedBlock: 5,
      });
    },
  );

  it("scans an account whose shielded state is stopped after a prior error, to retry it", async () => {
    getZCashClient.mockResolvedValue({
      syncShielded: () =>
        of({
          transactions: [],
          processedBlocks: 5,
          remainingBlocks: 0,
          lastProcessedBlock: 5,
        }),
      findBlockHeight: jest.fn(),
    });
    const observable = buildExtraSyncObservable(
      info({
        initialAccount: {
          id: "js:2:zcash:xpub6DZ:",
          operations: [],
          privateInfo: privateInfo({
            syncState: "stopped",
            lastSyncError: "engine down",
            lastProcessedBlock: 1,
          }),
        },
      }),
      { syncType: SYNC_TYPE_SHIELDED } as SyncConfig,
      testContext,
    );

    expect((await firstValueFrom(observable!)).privateInfo).toMatchObject({
      syncState: "complete",
      progress: 100,
      lastProcessedBlock: 5,
    });
  });

  it("stays out when the shielded state is stopped by the user rather than by an error", () => {
    // No lastSyncError set -- this is what useZcashShieldedSync's stopShieldedSync writes.
    // The automatic wallet sync always requests the shielded leg for zcash accounts, so this
    // must return undefined or a manual stop would never stick: the next tick would rebuild
    // the leg and flip syncState back to "running" on its own.
    expect(
      buildExtraSyncObservable(
        info({
          initialAccount: {
            id: "js:2:zcash:xpub6DZ:",
            operations: [],
            privateInfo: privateInfo({ syncState: "stopped", lastProcessedBlock: 1 }),
          },
        }),
        { syncType: SYNC_TYPE_SHIELDED } as SyncConfig,
        testContext,
      ),
    ).toBe(undefined);
  });

  it("degrades to a stopped state instead of propagating when the shielded leg errors", async () => {
    getZCashClient.mockResolvedValue({
      syncShielded: () => throwError(() => new Error("engine down")),
      findBlockHeight: jest.fn(),
    });
    const observable = buildExtraSyncObservable(
      info({
        initialAccount: {
          id: "js:2:zcash:xpub6DZ:",
          operations: [],
          privateInfo: privateInfo({ syncState: "ready", lastProcessedBlock: 1 }),
        },
      }),
      { syncType: SYNC_TYPE_SHIELDED } as SyncConfig,
      testContext,
    );

    const emissions = await lastValueFrom(observable!.pipe(toArray()));

    expect(emissions).toHaveLength(1);
    expect(emissions[0].privateInfo).toMatchObject({ syncState: "stopped" });
  });

  it.each([
    ["the coin config's", 42, undefined, 42],
    ["the coin config's over the engine's", 42, 2_000, 42],
    ["the engine's", undefined, 2_000, 2_000],
    ["the module default", undefined, undefined, ZCASH_SHIELDED_BATCH_SIZE],
  ])("scans in batches of %s size", async (_label, batchSize, engineBatchSize, expected) => {
    const syncShielded = jest.fn(() =>
      of({ transactions: [], processedBlocks: 5, remainingBlocks: 0, lastProcessedBlock: 5 }),
    );
    getZCashClient.mockResolvedValue({
      syncShielded,
      findBlockHeight: jest.fn(),
      ...(engineBatchSize !== undefined && { shieldedBatchSize: engineBatchSize }),
    });

    await firstValueFrom(
      buildExtraSyncObservable(
        info({
          initialAccount: {
            id: "js:2:zcash:xpub6DZ:",
            operations: [],
            privateInfo: privateInfo({ syncState: "ready", lastProcessedBlock: 1 }),
          },
        }),
        { syncType: SYNC_TYPE_SHIELDED } as SyncConfig,
        {
          ...testContext,
          config: async () => ({
            ...TEST_CONFIG,
            zaino: { ...TEST_CONFIG.zaino, ...(batchSize === undefined ? {} : { batchSize }) },
          }),
        },
      )!,
    );

    expect(syncShielded).toHaveBeenCalledWith(expect.objectContaining({ maxBatchSize: expected }));
  });

  it.each([
    ["the coin config's", 1_000, 1_000],
    ["the module default", undefined, ZCASH_SHIELDED_CHUNK_TIMEOUT_MS],
  ])(
    "stops a chunk that outlives %s budget rather than hanging",
    async (_label, timeoutMs, budget) => {
      jest.useFakeTimers();
      try {
        getZCashClient.mockResolvedValue({
          syncShielded: () => new Observable<never>(() => {}),
          findBlockHeight: jest.fn(),
        });
        const observable = buildExtraSyncObservable(
          info({
            initialAccount: {
              id: "js:2:zcash:xpub6DZ:",
              operations: [],
              privateInfo: privateInfo({ syncState: "ready", lastProcessedBlock: 1 }),
            },
          }),
          { syncType: SYNC_TYPE_SHIELDED } as SyncConfig,
          {
            ...testContext,
            config: async () => ({
              ...TEST_CONFIG,
              zaino: { ...TEST_CONFIG.zaino, ...(timeoutMs === undefined ? {} : { timeoutMs }) },
            }),
          },
        );

        let settled = false;
        const resultPromise = firstValueFrom(observable!).finally(() => {
          settled = true;
        });
        // Let the config / getZCashClient() / resolveStartBlockHeight() promise chain
        // settle before the timeout window is exhausted, native promises are not
        // affected by fake timers.
        const flush = async () => {
          for (let i = 0; i < 5; i++) await Promise.resolve();
        };
        await flush();
        jest.advanceTimersByTime(budget - 1);
        await flush();
        expect(settled).toBe(false);
        jest.advanceTimersByTime(2);

        const result = await resultPromise;
        expect(result.privateInfo).toMatchObject({ syncState: "stopped" });
      } finally {
        jest.useRealTimers();
      }
    },
  );
});

describe("buildSyncObservables", () => {
  it("runs the transparent leg by default", async () => {
    getAccountUnspentUtxos.mockResolvedValue([output()]);

    const { syncs, syncType } = buildSyncObservables(
      info(),
      {} as SyncConfig,
      signerContext,
      testContext,
    );

    expect(syncType).toBe(SYNC_TYPE_TRANSPARENT);
    expect(syncs).toHaveLength(1);
    expect(await firstValueFrom(syncs[0])).toMatchObject({ balance: new BigNumber(70_000) });
  });

  it("adds the shielded leg when it is asked for and the account is eligible", async () => {
    getAccountUnspentUtxos.mockResolvedValue([output()]);
    getZCashClient.mockResolvedValue({
      syncShielded: () =>
        of({ transactions: [], processedBlocks: 3, remainingBlocks: 0, lastProcessedBlock: 3 }),
      findBlockHeight: jest.fn(),
    });
    const eligible = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ lastProcessedBlock: 1 }),
      },
    });

    const { syncs, syncType } = buildSyncObservables(
      eligible,
      { syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED } as SyncConfig,
      signerContext,
      testContext,
    );

    // Two legs, in that order: the transparent one reports a balance, the
    // shielded one reports where its scan got to.
    expect(syncType).toBe(SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED);
    const [transparent, shielded] = await Promise.all(syncs.map(sync => firstValueFrom(sync)));
    expect(transparent).toMatchObject({ balance: new BigNumber(70_000) });
    expect(shielded.privateInfo).toMatchObject({ syncState: "complete", lastProcessedBlock: 3 });
  });

  it("keeps the mode it started with when the host flips it during the sync", async () => {
    getAccountUnspentUtxos.mockResolvedValue([output()]);
    const isShieldedEnabled = jest.fn().mockReturnValueOnce(false).mockReturnValue(true);
    const eligible = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ ironwoodBalance: new BigNumber(5_000), lastProcessedBlock: 1 }),
      },
    });

    const { syncs } = buildSyncObservables(
      eligible,
      { syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED } as SyncConfig,
      signerContext,
      testContext,
      isShieldedEnabled,
    );

    expect(syncs).toHaveLength(1);
    expect(await firstValueFrom(syncs[0])).toMatchObject({ balance: new BigNumber(70_000) });
    expect(getZCashClient).not.toHaveBeenCalled();
    expect(isShieldedEnabled).toHaveBeenCalledTimes(1);
  });

  it("keeps the transparent leg intact when the shielded leg fails", async () => {
    getAccountUnspentUtxos.mockResolvedValue([output()]);
    getZCashClient.mockResolvedValue({
      syncShielded: () => throwError(() => new Error("engine down")),
      findBlockHeight: jest.fn(),
    });
    const eligible = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ lastProcessedBlock: 1 }),
      },
    });

    const { syncs, syncType } = buildSyncObservables(
      eligible,
      { syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED } as SyncConfig,
      signerContext,
      testContext,
    );

    // Isolation proof: the shielded leg failing does not stop the transparent
    // leg's own observable from resolving with its own result.
    expect(syncType).toBe(SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED);
    const [transparent, shielded] = await Promise.all(syncs.map(sync => firstValueFrom(sync)));
    expect(transparent).toMatchObject({ balance: new BigNumber(70_000) });
    expect(shielded.privateInfo).toMatchObject({ syncState: "stopped" });
  });

  // Both legs anchor to the same pre-tick snapshot and each re-emits it merged with
  // only its own new finds, so a stale copy of the other leg's domain rides along in
  // every emission. Left unreconciled, whichever leg emits last would wholesale-wipe
  // the other's same-tick progress once it reaches `shouldMergeOps: false` (bridge/index.ts).
  it("keeps a transparent operation found this tick even when a later, stale-anchored shielded emission arrives", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [incomingTx()] });
    getAccountUnspentUtxos.mockResolvedValue([output()]);

    const shieldedChunk = new Subject<ShieldedSyncResult>();
    getZCashClient.mockResolvedValue({
      syncShielded: () => shieldedChunk,
      findBlockHeight: jest.fn(),
    });

    const eligible = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ lastProcessedBlock: 1 }),
      },
    });

    const { syncs } = buildSyncObservables(
      eligible,
      { syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED } as SyncConfig,
      signerContext,
      testContext,
    );
    const [transparentSync, shieldedSync] = syncs;

    const transparentShape = await firstValueFrom(transparentSync);
    expect(transparentShape.operations?.some(op => op.hash === "tx-in")).toBe(true);

    // The shielded leg's own emission is still anchored to the pre-tick (empty)
    // snapshot: it knows nothing about the transparent op just found above.
    const shieldedShapePromise = firstValueFrom(shieldedSync);
    // Emit only once the shielded leg has resolved its config and subscribed to the scan.
    while (!shieldedChunk.observed) await Promise.resolve();
    shieldedChunk.next({
      transactions: [],
      processedBlocks: 1,
      remainingBlocks: 0,
      lastProcessedBlock: 1,
    });
    const shieldedShape = await shieldedShapePromise;

    expect(shieldedShape.operations?.some(op => op.hash === "tx-in")).toBe(true);
  });

  it("keeps a shielded operation found this tick even when a later, stale-anchored transparent emission arrives", async () => {
    // `performTransparentSync` only reaches `getAccountUnspentUtxos` after several
    // earlier awaits, so `resolveUtxos` isn't the real resolver until this fires --
    // resolving it any earlier would resolve a promise nothing awaits on.
    // Assigned inside the mock below before `utxosRequested` resolves; the
    // assertion is needed since TS can't trace that through the mock closure.
    let resolveUtxos!: (utxos: WalletOutput[]) => void;
    const utxosRequested = new Promise<void>(utxosRequestedResolve => {
      getAccountUnspentUtxos.mockImplementation(
        () =>
          new Promise<WalletOutput[]>(resolve => {
            resolveUtxos = resolve;
            utxosRequestedResolve();
          }),
      );
    });
    getZCashClient.mockResolvedValue({
      syncShielded: () =>
        of({
          transactions: [incomingShieldedTx("tx-shielded-in")],
          processedBlocks: 1,
          remainingBlocks: 0,
          lastProcessedBlock: 1,
        }),
      findBlockHeight: jest.fn(),
    });

    const eligible = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ lastProcessedBlock: 1 }),
      },
    });

    const { syncs } = buildSyncObservables(
      eligible,
      { syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED } as SyncConfig,
      signerContext,
      testContext,
    );
    const [transparentSync, shieldedSync] = syncs;

    const shieldedShape = await firstValueFrom(shieldedSync);
    expect(shieldedShape.operations?.some(op => op.hash === "tx-shielded-in")).toBe(true);

    // The transparent leg's single emission is still anchored to the pre-tick
    // (empty) snapshot: it knows nothing about the shielded op just found above.
    const transparentShapePromise = firstValueFrom(transparentSync);
    await utxosRequested;
    resolveUtxos([output()]);
    const transparentShape = await transparentShapePromise;

    expect(transparentShape.operations?.some(op => op.hash === "tx-shielded-in")).toBe(true);
  });

  it("does not duplicate a pre-existing operation that both legs still carry forward from the pre-tick snapshot", async () => {
    // `removeReplaced` (wallet-btc/operations) drops any *unconfirmed* operation older
    // than 2h regardless of RBF status, so this needs a `blockHeight` to survive as the
    // ordinary confirmed, long-since-synced operation it's meant to represent.
    const preExisting = {
      id: "op1",
      hash: "tx-old",
      type: "IN",
      blockHeight: 100,
      date: new Date("2026-01-01T00:00:00.000Z"),
    };
    getZCashClient.mockResolvedValue({
      syncShielded: () =>
        of({ transactions: [], processedBlocks: 1, remainingBlocks: 0, lastProcessedBlock: 1 }),
      findBlockHeight: jest.fn(),
    });

    const eligible = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [preExisting],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ lastProcessedBlock: 1 }),
      },
    });

    const { syncs } = buildSyncObservables(
      eligible,
      { syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED } as SyncConfig,
      signerContext,
      testContext,
    );

    const [transparentShape, shieldedShape] = await Promise.all(
      syncs.map(sync => firstValueFrom(sync)),
    );

    expect(transparentShape.operations?.filter(op => op.hash === "tx-old")).toHaveLength(1);
    expect(shieldedShape.operations?.filter(op => op.hash === "tx-old")).toHaveLength(1);
  });
});

describe("makeGetAccountShape", () => {
  it("emits the shape the transparent sync resolved", async () => {
    getAccountUnspentUtxos.mockResolvedValue([output()]);

    const shapes = await lastValueFrom(
      makeGetAccountShape(signerContext, testContext)(info(), {} as SyncConfig).pipe(toArray()),
    );

    expect(shapes).toHaveLength(1);
    expect(shapes[0]).toMatchObject({ balance: new BigNumber(70_000) });
  });

  it("completes without emitting when no leg was selected", async () => {
    const shapes = await lastValueFrom(
      makeGetAccountShape(signerContext, testContext)(info(), {
        syncType: 0,
      } as SyncConfig).pipe(toArray()),
    );

    expect(shapes).toEqual([]);
  });

  it("surfaces a failing leg to the caller", async () => {
    getAccountTransactions.mockRejectedValue(new Error("explorer down"));

    await expect(
      firstValueFrom(makeGetAccountShape(signerContext, testContext)(info(), {} as SyncConfig)),
    ).rejects.toThrow("explorer down");
  });

  it("completes rather than erroring when only the shielded leg fails, still reporting a stopped state", async () => {
    getAccountUnspentUtxos.mockResolvedValue([output()]);
    getZCashClient.mockResolvedValue({
      syncShielded: () => throwError(() => new Error("engine down")),
      findBlockHeight: jest.fn(),
    });
    const eligible = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ lastProcessedBlock: 1 }),
      },
    });

    // toArray()/lastValueFrom only resolve on a `complete` notification, they
    // reject if the source errors instead, so resolving here is itself the
    // proof that the merged observable completed rather than propagating the
    // shielded leg's failure.
    const shapes = await lastValueFrom(
      makeGetAccountShape(signerContext, testContext)(eligible, {
        syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
      } as SyncConfig).pipe(toArray()),
    );

    expect(shapes.some(shape => shape.privateInfo?.syncState === "stopped")).toBe(true);
    expect(shapes.some(shape => shape.balance?.eq(new BigNumber(70_000)))).toBe(true);
  });

  it("does not lose a transparent operation to a later shielded emission through the real merged pipeline", async () => {
    getAccountTransactions.mockResolvedValue({ txs: [incomingTx()] });
    getAccountUnspentUtxos.mockResolvedValue([output()]);

    const shieldedChunk = new Subject<ShieldedSyncResult>();
    getZCashClient.mockResolvedValue({
      syncShielded: () => shieldedChunk,
      findBlockHeight: jest.fn(),
    });

    const eligible = info({
      initialAccount: {
        id: "js:2:zcash:xpub6DZ:",
        operations: [],
        bitcoinResources: { utxos: [], walletAccount: walletAccount() },
        privateInfo: privateInfo({ lastProcessedBlock: 1 }),
      },
    });

    const shapes: Partial<ZcashAccount>[] = [];
    let shieldedTriggered = false;
    const done = new Promise<void>(resolve => {
      makeGetAccountShape(signerContext, testContext)(eligible, {
        syncType: SYNC_TYPE_TRANSPARENT | SYNC_TYPE_SHIELDED,
      } as SyncConfig).subscribe({
        next: shape => {
          shapes.push(shape);
          // The transparent leg's emission is the first (and, here, only) one
          // that reports a balance; once it has landed, let the shielded leg
          // emit too, still anchored to the pre-tick (empty) snapshot it
          // started from. `reduceUnchangedShieldedChunk` also sets `balance`,
          // so this must fire at most once or it re-enters on the shielded
          // leg's own emission.
          if (!shieldedTriggered && shape.balance !== undefined) {
            shieldedTriggered = true;
            shieldedChunk.next({
              transactions: [],
              processedBlocks: 1,
              remainingBlocks: 0,
              lastProcessedBlock: 1,
            });
            shieldedChunk.complete();
          }
        },
        complete: resolve,
      });
    });
    await done;

    expect(shapes).toHaveLength(2);
    expect(shapes[1].operations?.some(op => op.hash === "tx-in")).toBe(true);
  });
});
