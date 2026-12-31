import {
  types as TyphonTypes,
  Transaction as TyphonTransaction,
  address as TyphonAddress,
} from "@stricahq/typhonjs";
import BigNumber from "bignumber.js";

import { buildOptimisticOperation } from "./buildOptimisticOperation";
import { getCardanoAccountFixture } from "./fixtures/accounts";
import { getProtocolParamsFixture } from "./fixtures/protocolParams";
import { getAccountStakeCredential, getOperationType } from "./logic";
import { CardanoAccount, PaymentCredential, Transaction } from "./types";

jest.mock("./logic");

describe("buildOptimisticOperation", () => {
  const paymentCredKey = "1234";
  const stakeCredKey = "5678";

  const mockedGetAccountStakeCredential = jest.mocked(getAccountStakeCredential);

  let account: CardanoAccount;
  let transaction: Transaction;
  let accountAddress: TyphonAddress.EnterpriseAddress;

  beforeEach(() => {
    account = getCardanoAccountFixture({
      delegation: undefined,
    });
    account.cardanoResources.protocolParams = getProtocolParamsFixture();
    account.cardanoResources.externalCredentials = [{ key: paymentCredKey } as PaymentCredential];
    accountAddress = new TyphonAddress.EnterpriseAddress(TyphonTypes.NetworkId.TESTNET, {
      hash: Buffer.from(paymentCredKey, "hex"),
      type: TyphonTypes.HashType.ADDRESS,
    });

    transaction = {
      family: "cardano",
      recipient: "",
      amount: new BigNumber(0),
      mode: "send",
      poolId: undefined,
      protocolParams: getProtocolParamsFixture(),
    };

    // mock getAccountStakeCredential
    mockedGetAccountStakeCredential.mockReturnValue({
      key: stakeCredKey,
      path: {} as any,
    });
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe("Conway era certificates operation identification", () => {
    it("should correctly identify stake registration", () => {
      const mockUnsignedTx = {
        getInputs: () => [
          {
            address: accountAddress,
            amount: new BigNumber(10e6), // 10 ADA Input
          },
        ],
        getOutputs: () => [
          {
            address: accountAddress,
            amount: new BigNumber(7e6), // 7 ADA Output
          },
        ],
        getCertificates: () => [
          {
            type: TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION,
            cert: {
              stakeCredential: {
                type: TyphonTypes.HashType.ADDRESS,
                hash: {
                  toString: (_encoding: string) => stakeCredKey,
                },
              },
              deposit: new BigNumber(2e6), // 2 ADA deposit
            },
          },
          {
            type: TyphonTypes.CertificateType.STAKE_DELEGATION,
            cert: {
              stakeCredential: {
                type: TyphonTypes.HashType.ADDRESS,
                hash: {
                  toString: (_encoding: string) => stakeCredKey,
                },
              },
              poolKeyHash: "pool1xyz...",
            },
          },
        ],
        getWithdrawals: () => [],
        getFee: () => new BigNumber(1e6), // 1 ADA fee
        getTransactionHash: () => ({
          toString: (_encoding: string) => "txhash123",
        }),
        getAuxiliaryData: () => null,
      } as unknown as TyphonTransaction;

      const operation = buildOptimisticOperation(account, mockUnsignedTx, transaction);

      expect(operation).toMatchObject({
        type: "DELEGATE",
        value: new BigNumber(3e6),
        extra: {
          deposit: expect.stringMatching(/^2\s*ADA$/),
        },
      });
    });

    it("should correctly identify deregistration with withdrawals", () => {
      /**
       * Mock unsigned transaction with stake key deregistration and withdrawal
       * Transaction has total 13 ADA available to use
       *  (8 ADA input + 2 ADA deregister refund + 3 ADA rewards withdrawal)
       */
      const mockUnsignedTx = {
        getInputs: () => [
          {
            address: accountAddress,
            amount: new BigNumber(8e6), // 8 ADA Input
          },
        ],
        getOutputs: () => [
          {
            address: accountAddress,
            amount: new BigNumber(12e6), // 12 ADA Output
          },
        ],
        getCertificates: () => [
          {
            type: TyphonTypes.CertificateType.STAKE_KEY_DE_REGISTRATION,
            cert: {
              stakeCredential: {
                type: TyphonTypes.HashType.ADDRESS,
                hash: {
                  toString: (_encoding: string) => stakeCredKey,
                },
              },
              deposit: new BigNumber(2e6), // 2 ADA refund
            },
          },
        ],
        getWithdrawals: () => [
          {
            rewardAccount: {
              stakeCredential: {
                type: TyphonTypes.HashType.ADDRESS,
                hash: {
                  toString: (_encoding: string) => stakeCredKey,
                },
              },
            },
            amount: new BigNumber(3e6), // 3 ADA withdrawal
          },
        ],
        getFee: () => new BigNumber(1e6), // 1 ADA fee
        getTransactionHash: () => ({
          toString: (_encoding: string) => "txhash456",
        }),
        getAuxiliaryData: () => null,
      } as unknown as TyphonTransaction;

      const operation = buildOptimisticOperation(account, mockUnsignedTx, transaction);

      expect(operation).toMatchObject({
        type: "UNDELEGATE",
        value: new BigNumber(1e6),
        extra: {
          refund: expect.stringMatching(/^2\s*ADA$/),
          rewards: expect.stringMatching(/^3\s*ADA$/),
        },
      });
    });
  });

  it.each([
    ["a reward claim", "WITHDRAW_UNBONDED", 12.8e6, 0.2e6],
    ["a withdrawal that also sends ADA", "OUT", 8e6, 5e6],
  ])("types %s", (_name, type, output, value) => {
    const unsignedTx = {
      getInputs: () => [{ address: accountAddress, amount: new BigNumber(10e6) }],
      getOutputs: () => [{ address: accountAddress, amount: new BigNumber(output) }],
      getCertificates: () => [],
      getWithdrawals: () => [
        {
          rewardAccount: {
            stakeCredential: {
              type: TyphonTypes.HashType.ADDRESS,
              hash: { toString: (_encoding: string) => stakeCredKey },
            },
          },
          amount: new BigNumber(3e6),
        },
      ],
      getFee: () => new BigNumber(0.2e6),
      getTransactionHash: () => ({ toString: (_encoding: string) => "txhash" }),
      getAuxiliaryData: () => null,
    } as unknown as TyphonTransaction;
    jest
      .mocked(getOperationType)
      .mockImplementation(jest.requireActual("./logic").getOperationType);

    const operation = buildOptimisticOperation(account, unsignedTx, transaction);

    expect(operation).toMatchObject({ type, value: new BigNumber(value) });
  });

  describe("vote delegation", () => {
    const ONES = "11".repeat(28);
    const ownStakeCredential = {
      type: TyphonTypes.HashType.ADDRESS,
      hash: { toString: (_encoding: string) => stakeCredKey },
    };
    const voteCertificate = (dRep: TyphonTypes.DRep, stakeCredential = ownStakeCredential) => ({
      type: TyphonTypes.CertificateType.VOTE_DELEGATION,
      cert: { stakeCredential, dRep },
    });
    const registrationCertificate = {
      type: TyphonTypes.CertificateType.STAKE_KEY_REGISTRATION,
      cert: { stakeCredential: ownStakeCredential, deposit: new BigNumber(2e6) },
    };
    const unsignedTx = (certificates: unknown[], spent: number) =>
      ({
        getInputs: () => [{ address: accountAddress, amount: new BigNumber(10e6) }],
        getOutputs: () => [{ address: accountAddress, amount: new BigNumber(10e6 - spent) }],
        getCertificates: () => certificates,
        getWithdrawals: () => [],
        getFee: () => new BigNumber(0.2e6),
        getTransactionHash: () => ({ toString: (_encoding: string) => "txhash789" }),
        getAuxiliaryData: () => null,
      }) as unknown as TyphonTransaction;

    it.each<[string, TyphonTypes.DRep, object]>([
      [
        "a key DRep",
        { type: TyphonTypes.DRepType.ADDRESS, key: Buffer.from(ONES, "hex") },
        {
          type: "drep",
          dRepId: "drep1ygg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg42v5vz",
        },
      ],
      [
        "a script DRep",
        { type: TyphonTypes.DRepType.SCRIPT, key: Buffer.from(ONES, "hex") },
        {
          type: "drep",
          dRepId: "drep1yvg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg3zyg4cu9v9",
        },
      ],
      [
        "Always Abstain",
        { type: TyphonTypes.DRepType.ABSTAIN, key: undefined },
        { type: "abstain" },
      ],
      [
        "Always No Confidence",
        { type: TyphonTypes.DRepType.NO_CONFIDENCE, key: undefined },
        { type: "noConfidence" },
      ],
    ])("records a vote delegation to %s with its fee as value", (_name, dRep, voteTarget) => {
      const operation = buildOptimisticOperation(
        account,
        unsignedTx([voteCertificate(dRep)], 0.2e6),
        transaction,
      );

      expect(operation).toMatchObject({
        id: `${account.id}-txhash789-DELEGATE_VOTE`,
        type: "DELEGATE_VOTE",
        value: new BigNumber(0.2e6),
        fee: new BigNumber(0.2e6),
        extra: { voteTarget },
      });
      expect(operation.extra.deposit).toBeUndefined();
    });

    it("records the deposit and counts it in the value when the transaction registers the stake key", () => {
      const operation = buildOptimisticOperation(
        account,
        unsignedTx(
          [
            registrationCertificate,
            voteCertificate({ type: TyphonTypes.DRepType.ABSTAIN, key: undefined }),
          ],
          2.2e6,
        ),
        transaction,
      );

      expect(operation).toMatchObject({
        type: "DELEGATE_VOTE",
        value: new BigNumber(2.2e6),
        fee: new BigNumber(0.2e6),
        extra: { deposit: expect.stringMatching(/^2\s*ADA$/), voteTarget: { type: "abstain" } },
      });
    });

    it("keeps a pool delegation that carries the automatic Abstain vote as DELEGATE", () => {
      const operation = buildOptimisticOperation(
        account,
        unsignedTx(
          [
            voteCertificate({ type: TyphonTypes.DRepType.ABSTAIN, key: undefined }),
            {
              type: TyphonTypes.CertificateType.STAKE_DELEGATION,
              cert: { stakeCredential: ownStakeCredential, poolKeyHash: "pool" },
            },
          ],
          0.2e6,
        ),
        transaction,
      );

      expect(operation.type).toBe("DELEGATE");
      expect(operation.extra.voteTarget).toBeUndefined();
    });

    it("does not record another stake key's vote delegation as the account's", () => {
      const otherStakeCredential = {
        type: TyphonTypes.HashType.ADDRESS,
        hash: { toString: (_encoding: string) => "9999" },
      };
      const operation = buildOptimisticOperation(
        account,
        unsignedTx(
          [
            voteCertificate(
              { type: TyphonTypes.DRepType.ABSTAIN, key: undefined },
              otherStakeCredential,
            ),
          ],
          0.2e6,
        ),
        transaction,
      );

      expect(operation.type).not.toBe("DELEGATE_VOTE");
      expect(operation.extra.voteTarget).toBeUndefined();
    });
  });
});
