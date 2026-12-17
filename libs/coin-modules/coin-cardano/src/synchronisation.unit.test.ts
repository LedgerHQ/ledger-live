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
import { createMockContext } from "./fixtures/config";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import { fromCardanoResourceRaw, toCardanoResourceRaw } from "./serialization";

jest.mock("./buildSubAccounts");
jest.mock("./api/getTransactions");
jest.mock("./api/getNetworkInfo");
jest.mock("./api/getDelegationInfo");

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
});
