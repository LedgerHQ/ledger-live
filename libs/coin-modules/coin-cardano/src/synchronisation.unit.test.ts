import { getSyncHash } from "@ledgerhq/ledger-wallet-framework/account/index";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import {
  AccountShapeInfo,
  GetAccountShape,
} from "@ledgerhq/ledger-wallet-framework/bridge/jsHelpers";
import type { SignerContext } from "@ledgerhq/ledger-wallet-framework/signer";
import { address as TyphonAddress, types as TyphonTypes } from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";

import { APINetworkInfo, APITransaction } from "./api/api-types";
import { getDelegationInfo } from "./api/getDelegationInfo";
import { fetchDRepList } from "./api/getDReps";
import { fetchNetworkInfo } from "./api/getNetworkInfo";
import { getTransactions } from "./api/getTransactions";
import { buildSubAccounts } from "./buildSubAccounts";
import { CardanoSigner } from "./signer";
import { makeGetAccountShape, mapTxToAccountOperation } from "./synchronisation";
import type { Operation } from "@ledgerhq/types-live";
import {
  BipPath,
  CARDANO_UTXO_MODEL_VERSION,
  CardanoAccount,
  CardanoDelegation,
  PaymentCredential,
} from "./types";
import { getAccountStakeCredential } from "./logic";
import { cardanoCoinConfig, createMockContext } from "./fixtures/config";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import { fromCardanoResourceRaw, toCardanoResourceRaw } from "./serialization";

jest.mock("./buildSubAccounts");
jest.mock("./api/getTransactions");
jest.mock("./api/getNetworkInfo");
jest.mock("./api/getDelegationInfo");
jest.mock("./api/getDReps");

const makeTx = (fields: Partial<APITransaction>): APITransaction => ({
  hash: "tx",
  fees: "0",
  timestamp: "2026-01-01T00:00:00.000Z",
  blockHeight: 1,
  inputs: [],
  outputs: [],
  certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
  ...fields,
});

const ownOutput = (value: string) => ({ address: "addr", value, tokens: [], paymentKey: "key" });

const syncedAccountWithPhantomOutput = async (
  utxoModelVersion: number | undefined,
): Promise<CardanoAccount> =>
  ({
    syncHash: await getSyncHash("cardano", undefined),
    operations: [
      { id: "newer", hash: "newer", blockHeight: 1000, date: new Date(2026, 1, 2) },
      { id: "failed", hash: "failed", blockHeight: 5, date: new Date(2026, 1, 1) },
    ] as Operation[],
    cardanoResources: {
      utxos: [{ hash: "failed", index: 0, amount: new BigNumber(17), tokens: [] }],
      utxoModelVersion,
    },
  }) as unknown as CardanoAccount;

const shapeWithRange = (
  signerContext: SignerContext<CardanoSigner>,
  keychainObservableRange: number,
) =>
  makeGetAccountShape(
    signerContext,
    createMockContext(() => ({ ...cardanoCoinConfig, keychainObservableRange })),
  );

describe("makeGetAccountShape", () => {
  let signerContext: SignerContext<CardanoSigner>;
  let shape: GetAccountShape<CardanoAccount>;
  let accountShapeInfo: AccountShapeInfo<CardanoAccount>;
  let getTransactionsMock: jest.MaybeMockedDeep<typeof getTransactions>;
  let getDelegationInfoMock: jest.MaybeMockedDeep<typeof getDelegationInfo>;

  beforeEach(() => {
    const pubKeyMock = {
      chainCodeHex: "chainCodeHex",
      publicKeyHex: "publicKeyHex",
    };
    const fakeSigner: CardanoSigner = {
      getAddress: jest.fn(),
      sign: jest.fn(),
      getAppVersion: jest.fn(),
      getPublicKey: jest.fn().mockResolvedValue(pubKeyMock),
    };
    signerContext = <T>(_: string, fn: (signer: CardanoSigner) => Promise<T>) => fn(fakeSigner);
    shape = makeGetAccountShape(signerContext, createMockContext());
    accountShapeInfo = {
      currency: { id: "cardano" } as any,
      address: "add",
      index: 0,
      initialAccount: {
        cardanoResources: {
          utxos: [],
        },
      } as unknown as CardanoAccount,
      derivationPath: "",
      derivationMode: "cardano",
      deviceId: "id",
    };
    const buildSubAccountsMock = jest.mocked(buildSubAccounts);
    buildSubAccountsMock.mockResolvedValue([]);
    getTransactionsMock = jest.mocked(getTransactions);
    getDelegationInfoMock = jest.mocked(getDelegationInfo);
    const getNetworkInfoMock = jest.mocked(fetchNetworkInfo);
    getNetworkInfoMock.mockResolvedValue({
      protocolParams: { lovelacePerUtxoWord: "1" },
    } as APINetworkInfo);
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe("balance", () => {
    beforeAll(() => {
      setCryptoAssetsStore({
        findTokenById: async () => undefined,
        findTokenByAddressInCurrency: async () => undefined,
        getTokensSyncHash: jest.fn().mockResolvedValue("some_random_hash"),
      });
    });
    it("should return 0 balance when there is no utxos", async () => {
      getTransactionsMock.mockResolvedValue({
        transactions: [],
        externalCredentials: [{ path: { index: 0 } as BipPath, isUsed: false, key: "" }],
        internalCredentials: [],
        blockHeight: 0,
      });
      const result = await shape(accountShapeInfo, { paginationConfig: {} });
      expect(result.balance).toEqual(new BigNumber(0));
    });

    it("should return the sum of utxos with delegation reward value", async () => {
      getTransactionsMock.mockResolvedValue({
        transactions: [],
        externalCredentials: [{ path: { index: 0 } as BipPath, isUsed: false, key: "" }],
        internalCredentials: [
          {
            isUsed: true,
            key: "cred",
          } as PaymentCredential,
        ],
        blockHeight: 0,
      });
      getDelegationInfoMock.mockResolvedValue({ rewards: new BigNumber(42) } as CardanoDelegation);
      const result = await shape(accountShapeInfo, { paginationConfig: {} });
      expect(result.balance).toEqual(new BigNumber(42));
    });
  });

  describe("spendableBalance", () => {
    it("should return 0 spendable balance when there is no utxos", async () => {
      getTransactionsMock.mockResolvedValue({
        transactions: [],
        externalCredentials: [
          { path: { index: 0 } as BipPath, networkId: "id", isUsed: false, key: "" },
        ],
        internalCredentials: [],
      } as any);
      const result = await shape(accountShapeInfo, { paginationConfig: {} });
      expect(result.spendableBalance).toEqual(new BigNumber(0));
    });

    it("should return 0 spendable balance when the account only holds rewards", async () => {
      getTransactionsMock.mockResolvedValue({
        transactions: [],
        externalCredentials: [
          { path: { index: 0 } as BipPath, networkId: "id", isUsed: false, key: "" },
        ],
        internalCredentials: [],
      } as any);
      getDelegationInfoMock.mockResolvedValue({
        rewards: new BigNumber(10),
        dRepHex: "dRepHex",
      } as CardanoDelegation);
      const result = await shape(accountShapeInfo, { paginationConfig: {} });
      expect(result.balance).toEqual(new BigNumber(10));
      expect(result.spendableBalance).toEqual(new BigNumber(0));
    });

    it.each([
      ["delegated to a dRep", "dRepHex"],
      ["not delegated to a dRep", undefined],
    ])("should return spendable balance without rewards when %s", async (_, dRepHex) => {
      getTransactionsMock.mockResolvedValue({
        transactions: [
          {
            hash: "tx1",
            fees: "0",
            timestamp: new Date(),
            blockHeight: 1,
            inputs: [],
            outputs: [
              {
                address: "addr",
                value: new BigNumber(5), // 5 lovelace
                tokens: [],
                paymentKey: "key", // match with external credential key
              },
            ],
            certificate: {
              stakeRegistrations: [],
              stakeDeRegistrations: [],
              stakeDelegations: [],
            },
          },
        ],
        externalCredentials: [
          { path: { index: 0 } as BipPath, networkId: "id", isUsed: false, key: "key" },
        ],
        internalCredentials: [],
      } as any);
      getDelegationInfoMock.mockResolvedValue({
        rewards: new BigNumber(10), // 10 lovelace
        dRepHex,
      } as CardanoDelegation);
      const result = await shape(accountShapeInfo, { paginationConfig: {} });
      // spendable balance = 5 (utxo), rewards should be excluded
      expect(result.spendableBalance).toEqual(new BigNumber(5));
    });
  });

  describe("delegation", () => {
    it("should check dRepHex and rewards are available", async () => {
      getTransactionsMock.mockResolvedValue({
        blockHeight: 0,
        transactions: [],
        externalCredentials: [{ isUsed: false, key: "0", path: {} } as PaymentCredential],
        internalCredentials: [],
      });
      getDelegationInfoMock.mockResolvedValue({
        rewards: new BigNumber(10),
        dRepHex: "dRepHex",
      } as CardanoDelegation);
      const result = await shape(accountShapeInfo, { paginationConfig: {} });
      expect(result.cardanoResources?.delegation?.dRepHex).toEqual("dRepHex");
      expect(result.cardanoResources?.delegation?.rewards).toEqual(new BigNumber(10));
    });

    describe("delegation to a DRep", () => {
      const dRepHex = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
      const dRepEntry = (retired: string | null, registered: string | null = null) => ({
        hex: dRepHex,
        deposit: "500000000",
        eActive: 674,
        active: null,
        retired,
        registered,
        meta: null,
      });

      beforeEach(() => {
        getTransactionsMock.mockResolvedValue({
          blockHeight: 0,
          transactions: [],
          externalCredentials: [{ isUsed: false, key: "0", path: {} } as PaymentCredential],
          internalCredentials: [],
        });
        getDelegationInfoMock.mockResolvedValue({
          rewards: new BigNumber(0),
          dRepHex,
          dRepName: "Army of Spies",
        } as CardanoDelegation);
      });

      it("stores the name from the delegation and the retirement from the DRep lookup", async () => {
        jest.mocked(fetchDRepList).mockResolvedValue({
          count: 1,
          pageNo: 1,
          limit: 50,
          dRepList: [dRepEntry("2025-08-19T02:26:43.000Z")],
        });

        const result = await shape(accountShapeInfo, { paginationConfig: {} });

        expect(result.cardanoResources?.delegation).toMatchObject({
          dRepName: "Army of Spies",
          dRepRetired: true,
        });
      });

      it("stores the date the DRep registered", async () => {
        const registered = "2026-08-11T12:33:00.000Z";
        jest.mocked(fetchDRepList).mockResolvedValue({
          count: 1,
          pageNo: 1,
          limit: 50,
          dRepList: [dRepEntry(null, registered)],
        });

        const result = await shape(accountShapeInfo, { paginationConfig: {} });

        expect(result.cardanoResources?.delegation).toMatchObject({
          dRepRetired: false,
          dRepRegisteredAt: registered,
        });
      });

      it("completes the sync with the DRep status unknown when the DRep lookup fails", async () => {
        jest.mocked(fetchDRepList).mockRejectedValue(new Error("boom"));

        const result = await shape(accountShapeInfo, { paginationConfig: {} });

        expect(result.cardanoResources?.delegation).toMatchObject({ dRepName: "Army of Spies" });
        expect(result.cardanoResources?.delegation).not.toHaveProperty("dRepRetired");
        expect(result.cardanoResources?.delegation).not.toHaveProperty("dRepRegisteredAt");
      });
    });
  });

  describe("stored utxos", () => {
    const credentials = {
      externalCredentials: [{ path: { index: 0 } as BipPath, isUsed: false, key: "key" }],
      internalCredentials: [],
      blockHeight: 1000,
    };
    const failedTx = makeTx({
      hash: "failed",
      status: false,
      outputs: [{ ...ownOutput("17"), index: 2 }],
    });
    const spendOfReturn = makeTx({
      hash: "spend",
      blockHeight: 2,
      inputs: [
        { txId: "failed", index: 2, address: "addr", value: "17", paymentKey: "key", tokens: [] },
      ],
    });

    beforeAll(() => {
      setCryptoAssetsStore({
        findTokenById: async () => undefined,
        findTokenByAddressInCurrency: async () => undefined,
        getTokensSyncHash: jest.fn().mockResolvedValue("some_random_hash"),
      });
    });

    it("keys a failed tx's collateral return by its explorer index", async () => {
      getTransactionsMock.mockResolvedValue({ ...credentials, transactions: [failedTx] });

      const result = await shape(accountShapeInfo, { paginationConfig: {} });

      expect(result.cardanoResources?.utxos.map(u => `${u.hash}#${u.index}`)).toEqual(["failed#2"]);
      expect(result.balance).toEqual(new BigNumber(17));
    });

    it("removes the collateral return once it is spent at its on-chain index", async () => {
      getTransactionsMock.mockResolvedValue({
        ...credentials,
        transactions: [failedTx, spendOfReturn],
      });

      const result = await shape(accountShapeInfo, { paginationConfig: {} });

      expect(result.cardanoResources?.utxos).toEqual([]);
      expect(result.balance).toEqual(new BigNumber(0));
    });

    it("drops an ada and token return created outside the sync window once a later sync spends it", async () => {
      const token = { policyId: "a".repeat(56), assetName: "b0b1", value: "10" };
      const olderFailedTx = makeTx({
        hash: "failed",
        blockHeight: 5,
        status: false,
        outputs: [{ ...ownOutput("17"), tokens: [token], index: 2 }],
      });
      getTransactionsMock.mockResolvedValueOnce({
        ...credentials,
        transactions: [
          olderFailedTx,
          makeTx({ hash: "newer", blockHeight: 1000, timestamp: "2026-02-01T00:00:00.000Z" }),
        ],
      });
      const synced = await shape(accountShapeInfo, { paginationConfig: {} });

      getTransactionsMock.mockResolvedValueOnce({
        ...credentials,
        transactions: [{ ...spendOfReturn, blockHeight: 1001 }],
      });
      accountShapeInfo.initialAccount = synced as CardanoAccount;
      const respent = await shape(accountShapeInfo, { paginationConfig: {} });

      expect({
        firstSync: {
          utxos: synced.cardanoResources?.utxos.map(u => `${u.hash}#${u.index}`),
          balance: synced.balance,
          tokens: jest.mocked(buildSubAccounts).mock.calls[0][0].tokens,
        },
        secondSync: {
          syncFromBlockHeight: getTransactionsMock.mock.calls[1][4],
          utxos: respent.cardanoResources?.utxos,
          balance: respent.balance,
          tokens: jest.mocked(buildSubAccounts).mock.calls[1][0].tokens,
        },
      }).toEqual({
        firstSync: {
          utxos: ["failed#2"],
          balance: new BigNumber(17),
          tokens: [{ policyId: token.policyId, assetName: token.assetName, amount: BigNumber(10) }],
        },
        secondSync: {
          syncFromBlockHeight: 911,
          utxos: [],
          balance: new BigNumber(0),
          tokens: [],
        },
      });
    });

    it("leaves out a failed tx's output when the explorer gives no index for it", async () => {
      const failedTxWithoutIndex = makeTx({
        hash: "failed",
        status: false,
        outputs: [ownOutput("17")],
      });
      getTransactionsMock.mockResolvedValue({
        ...credentials,
        transactions: [failedTxWithoutIndex],
      });

      const result = await shape(accountShapeInfo, { paginationConfig: {} });

      expect(result.cardanoResources?.utxos).toEqual([]);
    });

    it("keeps the array position of a successful tx's output when the explorer gives no index", async () => {
      getTransactionsMock.mockResolvedValue({
        ...credentials,
        transactions: [
          makeTx({ outputs: [{ ...ownOutput("1"), paymentKey: "other" }, ownOutput("5")] }),
        ],
      });

      const result = await shape(accountShapeInfo, { paginationConfig: {} });

      expect(result.cardanoResources?.utxos.map(u => `${u.hash}#${u.index}`)).toEqual(["tx#1"]);
    });

    const syncAccount = async (
      accountShape: GetAccountShape<CardanoAccount>,
      initialAccount: CardanoAccount,
    ) => {
      getTransactionsMock.mockResolvedValue({ ...credentials, transactions: [] });
      accountShapeInfo.initialAccount = initialAccount;
      const result = await accountShape(accountShapeInfo, { paginationConfig: {} });
      return { result, syncFromBlockHeight: getTransactionsMock.mock.calls.at(-1)?.[4] };
    };

    describe("gap limit", () => {
      it("keeps the sync hash unchanged with the default gap limit", async () => {
        const account = await syncedAccountWithPhantomOutput(CARDANO_UTXO_MODEL_VERSION);

        const { result, syncFromBlockHeight } = await syncAccount(shape, account);

        expect(result.syncHash).toBe(await getSyncHash("cardano", undefined));
        expect(syncFromBlockHeight).toBe(911);
      });

      it("adds a custom gap limit to the sync hash", async () => {
        const account = await syncedAccountWithPhantomOutput(CARDANO_UTXO_MODEL_VERSION);

        const { result } = await syncAccount(shapeWithRange(signerContext, 30), account);

        expect(result.syncHash).toBe(`${await getSyncHash("cardano", undefined)}:30`);
      });

      it("resynchronises from the first block when the gap limit changes", async () => {
        const account = await syncedAccountWithPhantomOutput(CARDANO_UTXO_MODEL_VERSION);
        const customShape = shapeWithRange(signerContext, 30);
        const first = await syncAccount(customShape, account);
        const syncedWithThirty = { ...account, syncHash: first.result.syncHash } as CardanoAccount;

        const unchanged = await syncAccount(customShape, syncedWithThirty);
        const changed = await syncAccount(shapeWithRange(signerContext, 40), syncedWithThirty);

        expect({
          first: first.syncFromBlockHeight,
          unchanged: unchanged.syncFromBlockHeight,
          changed: changed.syncFromBlockHeight,
        }).toEqual({ first: 0, unchanged: 911, changed: 0 });
      });

      it("replaces a stored operation whose type changes once the payment is owned", async () => {
        const account = {
          operations: [
            { id: "paid-OUT", hash: "paid", blockHeight: 5, date: new Date(2026, 0, 1) },
          ] as Operation[],
          cardanoResources: { utxos: [], utxoModelVersion: CARDANO_UTXO_MODEL_VERSION },
        } as unknown as CardanoAccount;
        getTransactionsMock.mockResolvedValue({
          externalCredentials: [{ path: { index: 0 } as BipPath, isUsed: false, key: "key" }],
          internalCredentials: [],
          blockHeight: 1000,
          transactions: [makeTx({ hash: "paid", blockHeight: 5, outputs: [ownOutput("10")] })],
        });
        accountShapeInfo.initialAccount = account;

        const result = await shape(accountShapeInfo, { paginationConfig: {} });

        expect(result.operations?.map(({ hash, type }) => ({ hash, type }))).toEqual([
          { hash: "paid", type: "IN" },
        ]);
      });

      it("resynchronises from the first block when the gap limit returns to the default", async () => {
        const account = await syncedAccountWithPhantomOutput(CARDANO_UTXO_MODEL_VERSION);
        const syncedWithThirty = {
          ...account,
          syncHash: `${await getSyncHash("cardano", undefined)}:30`,
        } as CardanoAccount;

        const { result, syncFromBlockHeight } = await syncAccount(shape, syncedWithThirty);

        expect(result.syncHash).toBe(await getSyncHash("cardano", undefined));
        expect(syncFromBlockHeight).toBe(0);
      });
    });

    describe("rebuild of utxos stored by an older model", () => {
      it("syncs only the recent window when the stored model is current", async () => {
        getTransactionsMock.mockResolvedValue({ ...credentials, transactions: [] });
        accountShapeInfo.initialAccount = await syncedAccountWithPhantomOutput(
          CARDANO_UTXO_MODEL_VERSION,
        );

        await shape(accountShapeInfo, { paginationConfig: {} });

        expect(getTransactionsMock.mock.calls[0][4]).toBe(911);
      });

      it.each([undefined, CARDANO_UTXO_MODEL_VERSION + 1])(
        "replays the whole history and drops the phantom output stored by model version %s",
        async utxoModelVersion => {
          getTransactionsMock.mockResolvedValue({
            ...credentials,
            transactions: [failedTx, spendOfReturn],
          });
          accountShapeInfo.initialAccount = await syncedAccountWithPhantomOutput(utxoModelVersion);

          const result = await shape(accountShapeInfo, { paginationConfig: {} });

          expect({
            syncFromBlockHeight: getTransactionsMock.mock.calls[0][4],
            utxos: result.cardanoResources?.utxos,
            balance: result.balance,
            utxoModelVersion: result.cardanoResources?.utxoModelVersion,
          }).toEqual({
            syncFromBlockHeight: 0,
            utxos: [],
            balance: new BigNumber(0),
            utxoModelVersion: CARDANO_UTXO_MODEL_VERSION,
          });
        },
      );

      it("reclassifies a vote delegation stored by the previous model without duplicating it", async () => {
        const xpub = getCardanoAccountFixture({}).xpub ?? "";
        const stakeHex = `e1${getAccountStakeCredential(xpub, 0).key}`;
        // Below the incremental window, so only the full replay fetches it again.
        const voteTx = makeTx({
          hash: "vote",
          blockHeight: 100,
          fees: "200000",
          inputs: [
            {
              txId: "in",
              index: 0,
              address: "addr",
              value: "3000000",
              paymentKey: "key",
              tokens: [],
            },
          ],
          outputs: [ownOutput("2800000")],
          certificate: {
            stakeRegistrations: [],
            stakeDeRegistrations: [],
            stakeDelegations: [],
            voteDelegations: [{ index: 0, stakeHex, dRepHex: "2" }],
          },
        });
        getTransactionsMock.mockResolvedValue({ ...credentials, transactions: [voteTx] });
        accountShapeInfo.initialAccount = {
          ...(await syncedAccountWithPhantomOutput(1)),
          xpub,
          operations: [
            {
              id: "stored",
              hash: "vote",
              type: "FEES",
              blockHeight: 100,
              date: new Date(2026, 0, 1),
            },
          ] as Operation[],
        };

        const result = await shape(accountShapeInfo, { paginationConfig: {} });

        expect(CARDANO_UTXO_MODEL_VERSION).toBeGreaterThan(1);
        expect(getTransactionsMock.mock.calls[0][4]).toBe(0);
        expect(result.operations?.map(({ hash, type }) => ({ hash, type }))).toEqual([
          { hash: "vote", type: "DELEGATE_VOTE" },
        ]);
      });

      it("adds the vote target to a pool delegation stored by the previous model", async () => {
        const xpub = getCardanoAccountFixture({}).xpub ?? "";
        const stakeKey = getAccountStakeCredential(xpub, 0).key;
        const poolAndVoteTx = makeTx({
          hash: "delegate",
          blockHeight: 100,
          certificate: {
            stakeRegistrations: [],
            stakeDeRegistrations: [],
            stakeDelegations: [
              { index: 0, poolKeyHash: "pool", stakeCredential: { key: stakeKey, type: 0 } },
            ],
            voteDelegations: [{ index: 0, stakeHex: `e1${stakeKey}`, dRepHex: "3" }],
          },
        });
        getTransactionsMock.mockResolvedValue({ ...credentials, transactions: [poolAndVoteTx] });
        accountShapeInfo.initialAccount = { ...(await syncedAccountWithPhantomOutput(1)), xpub };
        const replayed = await shape(accountShapeInfo, { paginationConfig: {} });
        const storedByPreviousModel = (replayed.operations ?? []).map(o =>
          o.hash === "delegate" ? { ...o, extra: {} } : o,
        );
        accountShapeInfo.initialAccount.operations = storedByPreviousModel;

        const result = await shape(accountShapeInfo, { paginationConfig: {} });

        expect(getTransactionsMock.mock.lastCall?.[4]).toBe(0);
        expect(result.operations?.find(({ hash }) => hash === "delegate")).toMatchObject({
          type: "DELEGATE",
          extra: { voteTarget: { type: "noConfidence" } },
        });
      });

      it("replays again after a failed replay, then stores the current model version", async () => {
        getTransactionsMock.mockRejectedValueOnce(new Error("explorer down"));
        getTransactionsMock.mockResolvedValue({ ...credentials, transactions: [] });
        const stored = await syncedAccountWithPhantomOutput(1);
        accountShapeInfo.initialAccount = stored;

        await expect(shape(accountShapeInfo, { paginationConfig: {} })).rejects.toThrow(
          "explorer down",
        );
        const retried = await shape(accountShapeInfo, { paginationConfig: {} });

        expect(stored.cardanoResources.utxoModelVersion).toBe(1);
        expect(getTransactionsMock.mock.calls.map(call => call[4])).toEqual([0, 0]);
        expect(retried.cardanoResources?.utxoModelVersion).toBe(CARDANO_UTXO_MODEL_VERSION);
      });

      it("rebuilds a saved legacy account from the explorer history when it gives no index", async () => {
        const legacy = await syncedAccountWithPhantomOutput(undefined);
        const fixture = getCardanoAccountFixture({}).cardanoResources;
        const [phantom] = legacy.cardanoResources.utxos;
        legacy.cardanoResources = fromCardanoResourceRaw(
          toCardanoResourceRaw({
            ...fixture,
            protocolParams: getProtocolParamsFixture(),
            utxos: [{ ...fixture.utxos[0], hash: phantom.hash, index: phantom.index }],
            utxoModelVersion: undefined,
          }),
        );
        getTransactionsMock.mockResolvedValue({
          ...credentials,
          transactions: [
            makeTx({ hash: "failed", blockHeight: 5, status: false, outputs: [ownOutput("17")] }),
            { ...spendOfReturn, blockHeight: 1000 },
          ],
        });
        accountShapeInfo.initialAccount = legacy;

        const result = await shape(accountShapeInfo, { paginationConfig: {} });

        expect({
          syncFromBlockHeight: getTransactionsMock.mock.calls[0][4],
          utxos: result.cardanoResources?.utxos,
          utxoModelVersion: result.cardanoResources?.utxoModelVersion,
        }).toEqual({
          syncFromBlockHeight: 0,
          utxos: [],
          utxoModelVersion: CARDANO_UTXO_MODEL_VERSION,
        });
      });
    });
  });
});

describe("mapTxToAccountOperation", () => {
  const paymentCredKey = "1234";
  const stakeCredKey = "5678";
  const stakeAddress = new TyphonAddress.RewardAddress(TyphonTypes.NetworkId.TESTNET, {
    type: TyphonTypes.HashType.ADDRESS,
    hash: Buffer.from(stakeCredKey, "hex"),
  });
  const stakeCredHex = stakeAddress.getHex();

  let accountShapeInfo: AccountShapeInfo<CardanoAccount>;
  let accountAddress: TyphonAddress.EnterpriseAddress;
  let accountCredentialMap: Record<string, PaymentCredential>;

  beforeEach(() => {
    accountCredentialMap = {
      [paymentCredKey]: { key: paymentCredKey } as PaymentCredential,
    };
    accountAddress = new TyphonAddress.EnterpriseAddress(TyphonTypes.NetworkId.TESTNET, {
      hash: Buffer.from(paymentCredKey, "hex"),
      type: TyphonTypes.HashType.ADDRESS,
    });
    accountShapeInfo = {
      currency: {
        id: "cardano_testnet",
        units: [{ name: "Cardano", code: "ADA", magnitude: 6 }],
      } as any,
      address: "address",
      index: 0,
      initialAccount: {} as any,
      derivationPath: "",
      derivationMode: "cardano",
      deviceId: "id",
    };
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  const collateralTx = (status: boolean | undefined): APITransaction => ({
    status,
    fees: "4133700",
    hash: "txHash",
    inputs: [
      {
        index: 0,
        txId: "collateral",
        address: accountAddress.getHex(),
        value: "4133700",
        tokens: [],
        paymentKey: paymentCredKey,
      },
    ],
    outputs: [],
    timestamp: "2024-01-01T00:00:00.000Z",
    blockHeight: 0,
    certificate: { stakeRegistrations: [], stakeDeRegistrations: [], stakeDelegations: [] },
  });

  const mapTx = (tx: APITransaction) =>
    mapTxToAccountOperation(
      tx,
      "accountId",
      accountCredentialMap,
      { key: stakeCredKey } as any,
      [],
      accountShapeInfo,
      { stakeKeyDeposit: "1" } as any,
    );

  describe("phase-2 validity", () => {
    it("flags a phase-2 invalid transaction as failed", () => {
      expect(mapTx(collateralTx(false))).toMatchObject({
        type: "FEES",
        value: new BigNumber(4133700),
        fee: new BigNumber(4133700),
        hasFailed: true,
      });
    });

    it.each([true, undefined])("keeps a transaction with status %s successful", status => {
      expect(mapTx(collateralTx(status)).hasFailed).toBe(false);
    });
  });

  describe("Conway era certificates operation identification", () => {
    it("should correctly map stake registration transaction", async () => {
      const mockTxResult: APITransaction = {
        fees: (1e6).toString(), // 1 ADA
        hash: "txHash",
        inputs: [
          {
            index: 1,
            txId: "txId1",
            address: accountAddress.getHex(),
            value: (10e6).toString(), // 10 ADA
            tokens: [],
            paymentKey: paymentCredKey,
          },
        ],
        outputs: [
          {
            address: accountAddress.getHex(),
            value: (7e6).toString(), // 7 ADA
            tokens: [],
            paymentKey: paymentCredKey,
          },
        ],
        timestamp: "2024-01-01T00:00:00.000Z",
        blockHeight: 0,
        certificate: {
          stakeRegistrations: [],
          stakeRegsConway: [
            {
              deposit: (2e6).toString(), // 2 ADA,
              index: 0,
              stakeHex: stakeCredHex,
            },
          ],
          stakeDeRegistrations: [],
          stakeDelegations: [
            {
              index: 0,
              poolKeyHash: "pool",
              stakeCredential: {
                key: stakeCredKey,
                type: 0,
              },
            },
          ],
        },
        withdrawals: [],
      };

      const op = mapTxToAccountOperation(
        mockTxResult,
        "accountId",
        accountCredentialMap,
        { key: stakeCredKey } as any,
        [],
        accountShapeInfo,
        { stakeKeyDeposit: "1" } as any,
      );

      expect(op).toMatchObject({
        type: "DELEGATE",
        value: new BigNumber(3e6),
        extra: {
          deposit: expect.stringMatching(/^2\s*ADA$/),
        },
      });
    });

    it("should correctly map the deregistration with withdrawal transaction", async () => {
      const mockTxResult: APITransaction = {
        fees: (1e6).toString(), // 1 ADA
        hash: "txHash",
        inputs: [
          {
            index: 1,
            txId: "txId1",
            address: accountAddress.getHex(),
            value: (1e6).toString(), // 1 ADA
            tokens: [],
            paymentKey: paymentCredKey,
          },
        ],
        outputs: [
          {
            address: accountAddress.getHex(),
            value: (12e6).toString(), // 12 ADA
            tokens: [],
            paymentKey: paymentCredKey,
          },
        ],
        timestamp: "2024-01-01T00:00:00.000Z",
        blockHeight: 0,
        certificate: {
          stakeDeRegsConway: [
            {
              deposit: (2e6).toString(), // 2 ADA,
              index: 0,
              stakeHex: stakeCredHex,
            },
          ],
          stakeRegistrations: [],
          stakeDeRegistrations: [],
          stakeDelegations: [],
        },
        withdrawals: [
          {
            stakeCredential: {
              key: stakeCredKey,
              type: 0,
            },
            amount: (10e6).toString(), // 10 ADA
            stakeHex: stakeCredHex,
          },
        ],
      };

      const op = mapTxToAccountOperation(
        mockTxResult,
        "accountId",
        accountCredentialMap,
        { key: stakeCredKey } as any,
        [],
        accountShapeInfo,
        { stakeKeyDeposit: "1" } as any,
      );

      expect(op).toMatchObject({
        type: "UNDELEGATE",
        value: new BigNumber(1e6),
        extra: {
          refund: expect.stringMatching(/^2\s*ADA$/),
          rewards: expect.stringMatching(/^10\s*ADA$/),
        },
      });
    });
  });

  describe("certificate ownership and vote delegation", () => {
    const foreignStakeKey = "9999";
    const foreignStakeHex = new TyphonAddress.RewardAddress(TyphonTypes.NetworkId.TESTNET, {
      type: TyphonTypes.HashType.ADDRESS,
      hash: Buffer.from(foreignStakeKey, "hex"),
    }).getHex();
    // Mainnet DRep: CIP-129 payload as the backend reports it, and the ID shown to users.
    const dRepHex = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";
    const dRepId = "drep1ygqgayvx8yzsaj9hprja3l6jy3v4px9z3u8uvecuvm3f92ce7mckx";

    const emptyCertificate = {
      stakeRegistrations: [],
      stakeDeRegistrations: [],
      stakeDelegations: [],
    };

    // The account spends 3 ADA (1 ADA fee + 2 ADA), unless it is only credited by another account.
    const certificateTx = (
      certificate: APITransaction["certificate"],
      { incoming = false }: { incoming?: boolean } = {},
    ): APITransaction => ({
      fees: (1e6).toString(),
      hash: "txHash",
      inputs: [
        {
          index: 1,
          txId: "txId1",
          address: accountAddress.getHex(),
          value: (10e6).toString(),
          tokens: [],
          paymentKey: incoming ? "9999" : paymentCredKey,
        },
      ],
      outputs: [
        {
          address: accountAddress.getHex(),
          value: (incoming ? 5e6 : 7e6).toString(),
          tokens: [],
          paymentKey: paymentCredKey,
        },
      ],
      timestamp: "2024-01-01T00:00:00.000Z",
      blockHeight: 0,
      certificate,
    });

    it("labels a vote delegation with its target and reports the registration deposit", () => {
      const op = mapTx(
        certificateTx({
          ...emptyCertificate,
          stakeRegsConway: [{ index: 0, deposit: (2e6).toString(), stakeHex: stakeCredHex }],
          voteDelegations: [{ index: 1, stakeHex: stakeCredHex, dRepHex }],
        }),
      );

      expect(op).toMatchObject({
        type: "DELEGATE_VOTE",
        value: new BigNumber(3e6),
        extra: {
          deposit: expect.stringMatching(/^2\s*ADA$/),
          voteTarget: { type: "drep", dRepId },
        },
      });
    });

    it.each([
      ["Always Abstain", "2", { type: "abstain" }],
      ["Always No Confidence", "3", { type: "noConfidence" }],
    ])("labels a vote delegation to %s", (_, code, voteTarget) => {
      const op = mapTx(
        certificateTx({
          ...emptyCertificate,
          voteDelegations: [{ index: 0, stakeHex: stakeCredHex, dRepHex: code }],
        }),
      );

      expect(op.type).toBe("DELEGATE_VOTE");
      expect(op.extra).toMatchObject({ voteTarget });
    });

    it("keeps DELEGATE for a pool delegation that carries the automatic Abstain", () => {
      const op = mapTx(
        certificateTx({
          ...emptyCertificate,
          stakeDelegations: [
            { index: 1, poolKeyHash: "pool", stakeCredential: { key: stakeCredKey, type: 0 } },
          ],
          voteDelegations: [{ index: 0, stakeHex: stakeCredHex, dRepHex: "2" }],
        }),
      );

      expect(op.type).toBe("DELEGATE");
      expect(op.extra).not.toHaveProperty("voteTarget");
    });

    it("does not label another account's vote delegation", () => {
      const op = mapTx(
        certificateTx(
          {
            ...emptyCertificate,
            voteDelegations: [{ index: 0, stakeHex: foreignStakeHex, dRepHex }],
          },
          { incoming: true },
        ),
      );

      expect(op.type).toBe("IN");
      expect(op.extra).not.toHaveProperty("voteTarget");
    });

    it("does not label another account's pool delegation as DELEGATE", () => {
      const op = mapTx(
        certificateTx(
          {
            ...emptyCertificate,
            stakeDelegations: [
              {
                index: 0,
                poolKeyHash: "pool",
                stakeCredential: { key: foreignStakeKey, type: 0 },
              },
            ],
          },
          { incoming: true },
        ),
      );

      expect(op.type).toBe("IN");
    });

    it.each([
      [
        "pre-Conway",
        {
          stakeDeRegistrations: [{ index: 0, stakeCredential: { key: foreignStakeKey, type: 0 } }],
        },
      ],
      [
        "Conway",
        {
          stakeDeRegsConway: [{ index: 0, deposit: (2e6).toString(), stakeHex: foreignStakeHex }],
        },
      ],
    ])("does not label another account's %s de-registration as UNDELEGATE", (_, certificate) => {
      const op = mapTx(certificateTx({ ...emptyCertificate, ...certificate }, { incoming: true }));

      expect(op.type).toBe("IN");
      expect(op.extra).not.toHaveProperty("refund");
    });

    it("labels a vote delegation without a target when the backend sends a DRep code it does not know", () => {
      const op = mapTx(
        certificateTx({
          ...emptyCertificate,
          voteDelegations: [{ index: 0, stakeHex: stakeCredHex, dRepHex: "zz" }],
        }),
      );

      expect(op.type).toBe("DELEGATE_VOTE");
      expect(op.extra).not.toHaveProperty("voteTarget");
    });
  });
});
