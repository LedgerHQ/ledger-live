import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import type { Operation, ScanAccountEvent } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { lastValueFrom, reduce, tap, toArray } from "rxjs";
import type { APITransaction } from "../api/api-types";
import { getTransactions } from "../api/getTransactions";
import { getDelegationInfo } from "../api/getDelegationInfo";
import { fetchNetworkInfo } from "../api/getNetworkInfo";
import { cardanoTestnetCoinConfig, createMockContext } from "../fixtures/config";
import { getDelegationFixture } from "../fixtures/delegation";
import { getProtocolParamsFixture } from "../fixtures/protocolParams";
import {
  getAccountStakeCredential,
  getBipPath,
  getCredentialKey,
  getExtendedPublicKeyFromHex,
} from "../logic";
import type { CardanoSigner } from "../signer";
import { ACCOUNT_KEYS, ASSET_NAME, POLICY_ID, TOKEN } from "../test/fixtures";
import type { CardanoAccount, PaymentCredential } from "../types";
import { CARDANO_UTXO_MODEL_VERSION, PaymentChain } from "../types";
import { createBridges } from "./index";

jest.mock("../api/getTransactions");
jest.mock("../api/getNetworkInfo");
jest.mock("../api/getDelegationInfo");

const mockGetTransactions = jest.mocked(getTransactions);
const mockFetchNetworkInfo = jest.mocked(fetchNetworkInfo);
const mockGetDelegationInfo = jest.mocked(getDelegationInfo);

const credential = (
  accountIndex: number,
  chain: PaymentChain,
  index: number,
  isUsed: boolean,
): PaymentCredential => {
  const accountKey = getExtendedPublicKeyFromHex(
    ACCOUNT_KEYS[accountIndex].publicKeyHex + ACCOUNT_KEYS[accountIndex].chainCodeHex,
  );
  const { key, path } = getCredentialKey(
    accountKey,
    getBipPath({ account: accountIndex, chain, index }),
  );
  return { key, path, isUsed };
};

const FUNDED_EXTERNAL = credential(0, PaymentChain.external, 0, true);
const FUNDED_NEXT_EXTERNAL = credential(0, PaymentChain.external, 1, false);
const FUNDED_INTERNAL = credential(0, PaymentChain.internal, 0, true);
const EMPTY_EXTERNAL = credential(1, PaymentChain.external, 0, false);

const OUTSIDE_ADDRESS = "addr_test1outside";
const OUTSIDE_KEY = "outsidekey";

const token = (value: string) => ({ policyId: POLICY_ID, assetName: ASSET_NAME, value });

const RECEIVE_TX: APITransaction = {
  hash: "hash-receive",
  fees: "200000",
  timestamp: "2023-11-14T22:15:00.000Z",
  blockHeight: 100,
  inputs: [
    {
      txId: "hash-outside",
      index: 0,
      address: OUTSIDE_ADDRESS,
      value: "60000000",
      paymentKey: OUTSIDE_KEY,
      tokens: [],
    },
  ],
  outputs: [
    {
      address: "addr_test1funded",
      value: "50000000",
      paymentKey: FUNDED_EXTERNAL.key,
      tokens: [token("500")],
    },
    { address: OUTSIDE_ADDRESS, value: "9800000", paymentKey: OUTSIDE_KEY, tokens: [] },
  ],
  certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
};

const SEND_TX: APITransaction = {
  hash: "hash-send",
  fees: "200000",
  timestamp: "2023-11-14T22:16:40.000Z",
  blockHeight: 200,
  inputs: [
    {
      txId: "hash-receive",
      index: 0,
      address: "addr_test1funded",
      value: "50000000",
      paymentKey: FUNDED_EXTERNAL.key,
      tokens: [token("500")],
    },
  ],
  outputs: [
    {
      address: OUTSIDE_ADDRESS,
      value: "20000000",
      paymentKey: OUTSIDE_KEY,
      tokens: [token("100")],
    },
    {
      address: "addr_test1change",
      value: "29800000",
      paymentKey: FUNDED_INTERNAL.key,
      tokens: [token("400")],
    },
  ],
  certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
};

// SEND_TX's change, posted as collateral and returned to another owner by a phase-2 failure
const collateralTx = (status?: boolean): APITransaction => ({
  status,
  hash: "hash-collateral",
  fees: "2000000",
  timestamp: "2023-11-14T22:18:20.000Z",
  blockHeight: 250,
  inputs: [
    {
      txId: "hash-send",
      index: 1,
      address: "addr_test1change",
      value: "29800000",
      paymentKey: FUNDED_INTERNAL.key,
      tokens: [token("400")],
    },
  ],
  outputs: [
    {
      address: OUTSIDE_ADDRESS,
      value: "27800000",
      paymentKey: OUTSIDE_KEY,
      tokens: [token("400")],
    },
  ],
  certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
});

const signer: CardanoSigner = {
  getAddress: jest.fn(async ({ path }) => {
    const index = Number(/^1852'\/1815'\/(\d+)'/.exec(path)?.[1]);
    const keys = ACCOUNT_KEYS[index];
    if (!keys) throw new Error(`unexpected derivation path ${path}`);
    return { addressHex: keys.addressHex };
  }),
  getPublicKey: jest.fn(async (accountPath: string) => {
    const index = Number(/^1852'\/1815'\/(\d+)'$/.exec(accountPath)?.[1]);
    const keys = ACCOUNT_KEYS[index];
    if (!keys) throw new Error(`unexpected account path ${accountPath}`);
    return { publicKeyHex: keys.publicKeyHex, chainCodeHex: keys.chainCodeHex };
  }),
  getAppVersion: jest.fn(),
  sign: jest.fn(),
};

const signerContext = ((_deviceId: string, fn: (signer: CardanoSigner) => unknown) =>
  fn(signer)) as unknown as SignerContext<CardanoSigner>;

const bridges = (keychainObservableRange = cardanoTestnetCoinConfig.keychainObservableRange) =>
  createBridges(
    signerContext,
    createMockContext(() => ({ ...cardanoTestnetCoinConfig, keychainObservableRange })),
  );

const serveChain = (fundedTransactions: APITransaction[] = [SEND_TX, RECEIVE_TX]) => {
  mockGetTransactions.mockImplementation(async (_config, xpub, _accountIndex, _initial, from) =>
    xpub.startsWith(ACCOUNT_KEYS[0].publicKeyHex)
      ? {
          transactions: fundedTransactions.filter(tx => tx.blockHeight >= from),
          blockHeight: 300,
          externalCredentials: [FUNDED_EXTERNAL, FUNDED_NEXT_EXTERNAL],
          internalCredentials: [FUNDED_INTERNAL],
        }
      : {
          transactions: [],
          blockHeight: 300,
          externalCredentials: [EMPTY_EXTERNAL],
          internalCredentials: [],
        },
  );
  mockFetchNetworkInfo.mockResolvedValue({ protocolParams: getProtocolParamsFixture() });
  mockGetDelegationInfo.mockResolvedValue(undefined);
};

const scan = async (): Promise<CardanoAccount[]> => {
  const events = await lastValueFrom(
    bridges()
      .currencyBridge.scanAccounts({
        currency: getCryptoCurrencyById("cardano_testnet"),
        deviceId: "device",
        syncConfig: { paginationConfig: {}, blacklistedTokenIds: [] },
      })
      .pipe(toArray()),
  );

  return events
    .filter((event): event is Extract<ScanAccountEvent, { type: "discovered" }> => {
      return event.type === "discovered";
    })
    .map(event => event.account as CardanoAccount);
};

const resync = (
  account: CardanoAccount,
  keychainObservableRange?: number,
): Promise<CardanoAccount> =>
  lastValueFrom(
    bridges(keychainObservableRange)
      .accountBridge.sync(account, { paginationConfig: {}, blacklistedTokenIds: [] })
      .pipe(reduce((current, updater) => updater(current), account)),
  );

const idsOf = (operations: Operation[]) => operations.map(op => op.id);

const tokenIdsOf = (account: CardanoAccount) =>
  account.subAccounts?.[0].operations.map(op => op.id);

const withTokenOperations = (account: CardanoAccount, operations: Operation[]) => ({
  ...account,
  subAccounts: account.subAccounts?.map((subAccount, index) =>
    index === 0 ? { ...subAccount, operations } : subAccount,
  ),
});

const failedRows = (operations: Operation[]) =>
  operations.filter(op => op.hasFailed).map(op => op.hash);

describe("currencyBridge.scanAccounts", () => {
  beforeAll(() => {
    setCryptoAssetsStore({
      findTokenByAddressInCurrency: async (policyId, _currencyId, assetName) =>
        policyId === POLICY_ID && assetName === ASSET_NAME ? TOKEN : undefined,
      findTokenById: async id => (id === TOKEN.id ? TOKEN : undefined),
      getTokensSyncHash: async () => "synchash",
    });
  });

  beforeEach(() => {
    jest.clearAllMocks();
    serveChain();
  });

  it("discovers the funded account then one empty account with the cardano account shape", async () => {
    const accounts = await scan();

    expect(accounts).toMatchObject([
      {
        index: 0,
        derivationMode: "cardano",
        freshAddressPath: `1852'/1815'/0'/0/1`,
        xpub: ACCOUNT_KEYS[0].publicKeyHex + ACCOUNT_KEYS[0].chainCodeHex,
        used: true,
        blockHeight: 300,
        operationsCount: 2,
      },
      {
        index: 1,
        derivationMode: "cardano",
        freshAddressPath: `1852'/1815'/1'/0/0`,
        xpub: ACCOUNT_KEYS[1].publicKeyHex + ACCOUNT_KEYS[1].chainCodeHex,
        used: false,
        operationsCount: 0,
      },
    ]);
  });

  it("exposes the used and unused credentials of the funded account", async () => {
    const [funded, empty] = await scan();

    expect({
      funded: {
        external: funded.cardanoResources.externalCredentials.map(c => [c.key, c.isUsed]),
        internal: funded.cardanoResources.internalCredentials.map(c => [c.key, c.isUsed]),
      },
      empty: empty.cardanoResources.externalCredentials.map(c => c.isUsed),
    }).toEqual({
      funded: {
        external: [
          [FUNDED_EXTERNAL.key, true],
          [FUNDED_NEXT_EXTERNAL.key, false],
        ],
        internal: [[FUNDED_INTERNAL.key, true]],
      },
      empty: [false],
    });
  });

  it("keeps only the unspent outputs of the account as utxos", async () => {
    const [funded, empty] = await scan();

    expect({
      funded: funded.cardanoResources.utxos.map(utxo => ({
        hash: utxo.hash,
        index: utxo.index,
        amount: utxo.amount.toString(),
        tokens: utxo.tokens.map(t => t.amount.toString()),
      })),
      empty: empty.cardanoResources.utxos,
    }).toEqual({
      funded: [{ hash: "hash-send", index: 1, amount: "29800000", tokens: ["400"] }],
      empty: [],
    });
  });

  it("reports the balance of the utxos and a spendable balance that keeps the minimum ada of the tokens", async () => {
    const [funded, empty] = await scan();

    expect({
      funded: [funded.balance.toString(), funded.spendableBalance.lt(funded.balance)],
      empty: [empty.balance.toString(), empty.spendableBalance.toString()],
    }).toEqual({ funded: ["29800000", true], empty: ["0", "0"] });
  });

  it("adds the staking rewards to the balance without making them spendable", async () => {
    const fundedStakeKey = getAccountStakeCredential(
      ACCOUNT_KEYS[0].publicKeyHex + ACCOUNT_KEYS[0].chainCodeHex,
      0,
    ).key;
    mockGetDelegationInfo.mockImplementation(async (_config, stakeKey) =>
      stakeKey === fundedStakeKey
        ? getDelegationFixture({ rewards: new BigNumber(1e6) })
        : undefined,
    );

    const [funded] = await scan();

    expect({
      balance: funded.balance.toString(),
      spendableWithoutRewards: funded.spendableBalance.lte(29800000),
      delegation: funded.cardanoResources.delegation?.poolId,
    }).toEqual({ balance: "30800000", spendableWithoutRewards: true, delegation: "pool1xyz" });
  });

  it("builds the native token sub account of the funded account", async () => {
    const [funded, empty] = await scan();

    expect(funded.subAccounts).toMatchObject([
      {
        type: "TokenAccount",
        parentId: funded.id,
        token: { id: TOKEN.id },
        operationsCount: 2,
      },
    ]);
    expect(
      funded.subAccounts?.[0].operations.map(op => ({
        hash: op.hash,
        type: op.type,
        value: op.value.toString(),
      })),
    ).toEqual([
      { hash: "hash-send", type: "OUT", value: "100" },
      { hash: "hash-receive", type: "IN", value: "500" },
    ]);
    expect({
      balance: funded.subAccounts?.[0].balance.toString(),
      emptySubAccounts: empty.subAccounts,
    }).toEqual({ balance: "400", emptySubAccounts: [] });
  });

  it("converts the fetched transactions into operations of the account", async () => {
    const [funded] = await scan();

    expect(
      funded.operations.map(op => ({
        hash: op.hash,
        type: op.type,
        value: op.value.toString(),
        fee: op.fee.toString(),
        blockHeight: op.blockHeight,
        senders: op.senders,
        recipients: op.recipients,
      })),
    ).toEqual([
      {
        hash: "hash-send",
        type: "OUT",
        value: "20200000",
        fee: "200000",
        blockHeight: 200,
        senders: ["addr_test1funded"],
        recipients: [OUTSIDE_ADDRESS, "addr_test1change"],
      },
      {
        hash: "hash-receive",
        type: "IN",
        value: "50000000",
        fee: "200000",
        blockHeight: 100,
        senders: [OUTSIDE_ADDRESS],
        recipients: ["addr_test1funded", OUTSIDE_ADDRESS],
      },
    ]);
  });

  describe("resync of an account with existing history", () => {
    it("restores the missing newest operations without duplicating the existing ones", async () => {
      const [funded] = await scan();
      const partial = { ...funded, operations: funded.operations.slice(1) };

      const synced = await resync(partial);

      expect(synced.operations.map(op => op.id)).toEqual(funded.operations.map(op => op.id));
    });

    it("only fetches the transactions after the newest known block", async () => {
      const [funded] = await scan();
      mockGetTransactions.mockClear();

      await resync(funded);

      expect(mockGetTransactions.mock.calls[0][4]).toBe(111);
    });

    it("keeps the references of the existing operations", async () => {
      const [funded] = await scan();
      const existing = funded.operations.slice(1);
      const partial = { ...funded, operations: existing };

      const synced = await resync(partial);

      expect(synced.operations.slice(1).every((op, index) => op === existing[index])).toBe(true);
    });

    it("removes the pending operation once its transaction is in the synced operations", async () => {
      const [funded] = await scan();
      const [newest, ...older] = funded.operations;
      const pending = { ...newest, date: new Date() };

      const synced = await resync({ ...funded, operations: older, pendingOperations: [pending] });

      expect({
        pendingOperations: synced.pendingOperations,
        operationIds: synced.operations.map(op => op.id),
      }).toEqual({ pendingOperations: [], operationIds: funded.operations.map(op => op.id) });
    });

    it("keeps a recent pending operation whose transaction is not in the synced operations yet", async () => {
      const [funded] = await scan();
      const pending = {
        ...funded.operations[0],
        id: "pending-op",
        hash: "pending-hash",
        date: new Date(),
      };

      const synced = await resync({ ...funded, pendingOperations: [pending] });

      expect(synced.pendingOperations.map(op => op.hash)).toEqual(["pending-hash"]);
    });

    it("replaces stored rows of a transaction the explorer now reports as phase-2 invalid", async () => {
      serveChain([collateralTx(), SEND_TX, RECEIVE_TX]);
      const [stored] = await scan();
      serveChain([collateralTx(false), SEND_TX, RECEIVE_TX]);

      const synced = await resync(stored);

      expect({
        operationIds: synced.operations.map(op => op.id),
        tokenOperationIds: synced.subAccounts?.[0].operations.map(op => op.id),
        failed: failedRows(synced.operations),
        failedTokenRows: failedRows(synced.subAccounts?.[0].operations ?? []),
        failedNestedRows: failedRows(synced.operations[0].subOperations ?? []),
      }).toEqual({
        operationIds: stored.operations.map(op => op.id),
        tokenOperationIds: stored.subAccounts?.[0].operations.map(op => op.id),
        failed: ["hash-collateral"],
        failedTokenRows: ["hash-collateral"],
        failedNestedRows: ["hash-collateral"],
      });
    });

    it("saves nothing when the rebuild of an outdated account fails, and retries it from block 0", async () => {
      const [funded] = await scan();
      const outdated: CardanoAccount = {
        ...funded,
        cardanoResources: { ...funded.cardanoResources, utxoModelVersion: undefined },
      };
      const error = new Error("Cardano transaction page 2 has an invalid limit: undefined");
      mockGetTransactions.mockClear().mockRejectedValueOnce(error);
      const updaters: unknown[] = [];

      await expect(
        lastValueFrom(
          bridges()
            .accountBridge.sync(outdated, { paginationConfig: {}, blacklistedTokenIds: [] })
            .pipe(tap(updater => updaters.push(updater))),
        ),
      ).rejects.toBe(error);
      const retried = await resync(outdated);

      expect({
        updatersOnFailure: updaters.length,
        fetchedFrom: mockGetTransactions.mock.calls.map(call => call[4]),
        version: retried.cardanoResources.utxoModelVersion,
      }).toEqual({
        updatersOnFailure: 0,
        fetchedFrom: [0, 0],
        version: CARDANO_UTXO_MODEL_VERSION,
      });
    });

    it("keeps an hour-old pending operation that can still confirm because there is no mempool", async () => {
      const [funded] = await scan();
      const pending = {
        ...funded.operations[0],
        id: "pending-op",
        hash: "pending-hash",
        date: new Date(Date.now() - 60 * 60 * 1000),
      };

      const synced = await resync({ ...funded, pendingOperations: [pending] });

      expect(synced.pendingOperations.map(op => op.hash)).toEqual(["pending-hash"]);
    });
  });

  describe("resync after the gap limit changes", () => {
    it("restores the operations older than the stored history", async () => {
      const [funded] = await scan();
      const withoutOldest = { ...funded, operations: funded.operations.slice(0, -1) };
      mockGetTransactions.mockClear();

      const synced = await resync(withoutOldest, 30);

      expect({
        operationIds: synced.operations.map(op => op.id),
        fetchedFrom: mockGetTransactions.mock.calls.map(call => call[4]),
      }).toEqual({
        operationIds: funded.operations.map(op => op.id),
        fetchedFrom: [0],
      });
    });
  });

  describe("resync keeps the stored history and only drops what the explorer no longer reports", () => {
    it("keeps the operations below the resync window although the explorer does not return them", async () => {
      const [funded] = await scan();
      mockGetTransactions.mockClear();

      const synced = await resync(funded);

      expect({
        fetchedFrom: mockGetTransactions.mock.calls.map(call => call[4]),
        ids: idsOf(synced.operations),
        count: synced.operationsCount,
      }).toEqual({
        fetchedFrom: [111],
        ids: idsOf(funded.operations),
        count: funded.operationsCount,
      });
    });

    it("adds a newly reported transaction on top of the stored history", async () => {
      const [stored] = await scan();
      serveChain([SEND_TX, RECEIVE_TX, collateralTx()]);
      const [expected] = await scan();

      const synced = await resync(stored);

      expect({
        ids: idsOf(synced.operations),
        count: synced.operationsCount,
        balance: synced.balance.toString(),
      }).toEqual({
        ids: idsOf(expected.operations),
        count: expected.operationsCount,
        balance: expected.balance.toString(),
      });
    });

    it("keeps an incremental sync identical when nothing changed", async () => {
      const [funded] = await scan();

      const synced = await resync(funded);

      expect({
        ids: idsOf(synced.operations),
        sameReferences: synced.operations.every((op, index) => op === funded.operations[index]),
        syncHash: synced.syncHash,
        creationDate: synced.creationDate,
      }).toEqual({
        ids: idsOf(funded.operations),
        sameReferences: true,
        syncHash: funded.syncHash,
        creationDate: funded.creationDate,
      });
    });

    it("keeps a stored operation inside the window that the explorer no longer reports", async () => {
      const [funded] = await scan();
      const [send, receive] = funded.operations;
      const ghost: Operation = {
        ...send,
        id: "ghost-op",
        hash: "ghost-hash",
        blockHeight: 150,
        date: new Date("2023-11-14T22:16:00.000Z"),
      };

      const synced = await resync({ ...funded, operations: [send, ghost, receive] });

      expect(idsOf(synced.operations)).toEqual([send.id, ghost.id, receive.id]);
    });

    it("keeps a stored operation below the window that the explorer does not report", async () => {
      const [funded] = await scan();
      const [send, receive] = funded.operations;
      const old: Operation = {
        ...receive,
        id: "old-op",
        hash: "old-hash",
        blockHeight: 50,
        date: new Date("2023-11-14T22:10:00.000Z"),
      };

      const synced = await resync({ ...funded, operations: [send, receive, old] });

      expect(idsOf(synced.operations)).toEqual([send.id, receive.id, old.id]);
    });
  });

  describe("resync of the token history", () => {
    it("restores the token operations older than the stored token history when the gap limit changes", async () => {
      const [funded] = await scan();
      const stored = withTokenOperations(
        funded,
        funded.subAccounts?.[0].operations.slice(0, -1) ?? [],
      );

      const synced = await resync(stored, 30);

      expect({
        tokenIds: tokenIdsOf(synced),
        tokenCount: synced.subAccounts?.[0].operationsCount,
        creationDate: synced.subAccounts?.[0].creationDate,
      }).toEqual({
        tokenIds: tokenIdsOf(funded),
        tokenCount: funded.subAccounts?.[0].operationsCount,
        creationDate: funded.subAccounts?.[0].creationDate,
      });
    });

    it("keeps the token history and its references on an incremental sync", async () => {
      const [funded] = await scan();

      const synced = await resync(funded);

      expect({
        tokenIds: tokenIdsOf(synced),
        sameReferences: synced.subAccounts?.[0].operations.every(
          (op, index) => op === funded.subAccounts?.[0].operations[index],
        ),
      }).toEqual({ tokenIds: tokenIdsOf(funded), sameReferences: true });
    });

    it("keeps a stored token operation that the explorer does not report when the gap limit changes", async () => {
      const [funded] = await scan();
      const [send, receive] = funded.subAccounts?.[0].operations ?? [];
      const ghost: Operation = {
        ...send,
        id: "ghost-token-op",
        hash: "ghost-hash",
        blockHeight: 150,
        date: new Date("2023-11-14T22:16:00.000Z"),
      };

      const synced = await resync(withTokenOperations(funded, [send, ghost, receive]), 30);

      expect(tokenIdsOf(synced)).toEqual([send.id, ghost.id, receive.id]);
    });
  });
});
