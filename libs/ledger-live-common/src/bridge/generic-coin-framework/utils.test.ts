/* eslint-disable @typescript-eslint/consistent-type-assertions */
import {
  withDistinctOperationIds,
  adaptCoreOperationToLiveOperation,
  bigNumberToBigIntDeep,
  buildOptimisticOperation,
  toTransferFeeFromUnknown,
  cleanedOperation,
  extractBalance,
  extractBalances,
  findCryptoCurrencyByNetwork,
  frameworkExtraFromRaw,
  frameworkExtraToRaw,
  genericAccountBalances,
  hasPoolRows,
  isIncomingCoreOp,
  isNftCoreOp,
  isOperationType,
  mergeExtra,
  nextSequenceWithPending,
  optionalNumeric,
  sumBalance,
  toAccountBalance,
  toAccountPoolRows,
  toGasOptionsFromUnknown,
  transactionToIntent,
} from "./utils";
import { addPendingOperation } from "@ledgerhq/ledger-wallet-framework/account/index";
import BigNumber from "bignumber.js";
import type { Operation as CoreOperation } from "@ledgerhq/coin-module-framework/api/types";
import { Account, Operation, StakingDelegation, StakingUnbonding } from "@ledgerhq/types-live";
import {
  GenericTransaction,
  GenericTransactionMode,
  GenericTransactionRaw,
  OperationCommon,
} from "./types";
import * as craftTransactionDataModule from "@ledgerhq/coin-module-framework/logic/craftTransactionData";

jest.mock("@ledgerhq/coin-module-framework/logic/craftTransactionData", () => {
  const originalModule = jest.requireActual(
    "@ledgerhq/coin-module-framework/logic/craftTransactionData",
  );
  return {
    ...originalModule,
    craftTransactionData: jest.fn().mockReturnValue({ type: "none" }),
  };
});

describe("coin-framework utils", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("toGasOptionsFromUnknown", () => {
    it.each([undefined, null, "", 0, "str", [], { foo: "bar" }])(
      "returns undefined for invalid value %j",
      value => {
        expect(toGasOptionsFromUnknown(value)).toBeUndefined();
      },
    );

    it.each([
      ["slow", { medium: {}, fast: {} }],
      ["medium", { slow: {}, fast: {} }],
      ["fast", { slow: {}, medium: {} }],
    ])("returns undefined when %s key is missing", (_missingKey, value) => {
      expect(toGasOptionsFromUnknown(value)).toBeUndefined();
    });

    it("converts bigint fee fields to BigNumber", () => {
      const apiGasOptions = {
        slow: {
          gasPrice: 10n,
          maxFeePerGas: 20n,
          maxPriorityFeePerGas: 2n,
          nextBaseFee: 15n,
        },
        medium: {
          gasPrice: 12n,
          maxFeePerGas: 24n,
          maxPriorityFeePerGas: 3n,
          nextBaseFee: 18n,
        },
        fast: {
          gasPrice: 15n,
          maxFeePerGas: 30n,
          maxPriorityFeePerGas: 5n,
          nextBaseFee: 22n,
        },
      };

      expect(toGasOptionsFromUnknown(apiGasOptions)).toEqual({
        slow: {
          gasPrice: new BigNumber(10),
          maxFeePerGas: new BigNumber(20),
          maxPriorityFeePerGas: new BigNumber(2),
          nextBaseFee: new BigNumber(15),
        },
        medium: {
          gasPrice: new BigNumber(12),
          maxFeePerGas: new BigNumber(24),
          maxPriorityFeePerGas: new BigNumber(3),
          nextBaseFee: new BigNumber(18),
        },
        fast: {
          gasPrice: new BigNumber(15),
          maxFeePerGas: new BigNumber(30),
          maxPriorityFeePerGas: new BigNumber(5),
          nextBaseFee: new BigNumber(22),
        },
      });
    });

    it("converts number and string fee fields to BigNumber", () => {
      const apiGasOptions = {
        slow: { gasPrice: 10, maxFeePerGas: "20" },
        medium: { gasPrice: 12, maxFeePerGas: "24" },
        fast: { gasPrice: 15, maxFeePerGas: "30" },
      };

      expect(toGasOptionsFromUnknown(apiGasOptions)).toEqual({
        slow: {
          gasPrice: new BigNumber(10),
          maxFeePerGas: new BigNumber(20),
          maxPriorityFeePerGas: null,
          nextBaseFee: null,
        },
        medium: {
          gasPrice: new BigNumber(12),
          maxFeePerGas: new BigNumber(24),
          maxPriorityFeePerGas: null,
          nextBaseFee: null,
        },
        fast: {
          gasPrice: new BigNumber(15),
          maxFeePerGas: new BigNumber(30),
          maxPriorityFeePerGas: null,
          nextBaseFee: null,
        },
      });
    });

    it("returns FeeData with null fields when strategy objects are empty", () => {
      const apiGasOptions = {
        slow: {},
        medium: {},
        fast: {},
      };

      expect(toGasOptionsFromUnknown(apiGasOptions)).toEqual({
        slow: {
          gasPrice: null,
          maxFeePerGas: null,
          maxPriorityFeePerGas: null,
          nextBaseFee: null,
        },
        medium: {
          gasPrice: null,
          maxFeePerGas: null,
          maxPriorityFeePerGas: null,
          nextBaseFee: null,
        },
        fast: {
          gasPrice: null,
          maxFeePerGas: null,
          maxPriorityFeePerGas: null,
          nextBaseFee: null,
        },
      });
    });
  });

  describe("bigNumberToBigIntDeep", () => {
    it.each([
      [undefined, undefined],
      [null, null],
      ["", ""],
      ["str", "str"],
      [0, 0],
      [1, 1],
      [true, true],
      [false, false],
      [new BigNumber(0), 0n],
      [new BigNumber(1), 1n],
      [[], []],
      [
        ["str", 1],
        ["str", 1],
      ],
      [
        ["str", BigNumber(1)],
        ["str", 1n],
      ],
      [
        [new BigNumber(0), new BigNumber(1)],
        [0n, 1n],
      ],
      [{}, {}],
      [
        { a: "str", b: 0, c: true },
        { a: "str", b: 0, c: true },
      ],
      [
        { a: "str", b: new BigNumber(1), c: true },
        { a: "str", b: 1n, c: true },
      ],
      [
        { a: "str", b: new BigNumber(1), c: { ca: new BigNumber(2), cb: 4 } },
        { a: "str", b: 1n, c: { ca: 2n, cb: 4 } },
      ],
      [
        { a: "str", b: new BigNumber(1), c: { ca: new BigNumber(2), cb: null } },
        { a: "str", b: 1n, c: { ca: 2n, cb: null } },
      ],
      [
        { a: "str", b: new BigNumber(1), c: { ca: new BigNumber(2), cb: undefined } },
        { a: "str", b: 1n, c: { ca: 2n } },
      ],
    ])("replaces BigNumbers with BigInts (%j)", (input, output) => {
      expect(bigNumberToBigIntDeep(input)).toStrictEqual(output);
    });
  });

  describe("buildOptimisticOperation memo", () => {
    const account = {
      id: "acc",
      freshAddress: "sender",
      currency: { units: [{ magnitude: 9 }] },
      subAccounts: [],
      pendingOperations: [],
    } as unknown as Account;
    const transaction = {
      recipient: "dest",
      amount: new BigNumber(1),
      fees: new BigNumber(5000),
      memoType: "TEXT",
      memoValue: "a memo",
    } as unknown as GenericTransaction;

    it("carries the memo of a plain transfer", () => {
      const op = buildOptimisticOperation(account, transaction, undefined, () => undefined);

      expect(op.extra).toMatchObject({ memo: "a memo" });
    });

    it("leaves the memo out when the mode alone types the operation", () => {
      const op = buildOptimisticOperation(account, {
        ...transaction,
        mode: "delegate",
      } as unknown as GenericTransaction);

      expect(op.extra).not.toHaveProperty("memo");
    });

    it("drops it when the family typed the operation itself", () => {
      const op = buildOptimisticOperation(
        account,
        { ...transaction, mode: "split" } as unknown as GenericTransaction,
        undefined,
        () => ({ type: "FEES", value: new BigNumber(5000) }),
      );

      expect(op.extra).not.toHaveProperty("memo");
    });
  });

  describe("buildOptimisticOperation", () => {
    it.each([
      [
        "coin",
        "changeTrust",
        {},
        {
          parentType: "OPT_IN",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "coin",
        "optOut",
        {},
        {
          parentType: "OPT_OUT",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "coin",
        "tokenAssociate",
        {},
        {
          parentType: "ASSOCIATE_TOKEN",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "coin",
        "delegate",
        {},
        {
          parentType: "DELEGATE",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "coin",
        "redelegate",
        {},
        {
          parentType: "REDELEGATE",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "coin",
        "stake",
        {},
        {
          parentType: "STAKE",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "coin",
        "undelegate",
        {},
        {
          parentType: "UNDELEGATE",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "coin",
        "unstake",
        {},
        {
          parentType: "UNSTAKE",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "coin",
        "finalize_unstake",
        {},
        {
          parentType: "FINALIZE_UNSTAKE",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "coin",
        "send",
        {},
        {
          parentType: "OUT",
          subType: undefined,
          parentValue: new BigNumber(50),
          parentRecipient: "recipient-address",
        },
      ],
      [
        "token",
        "changeTrust",
        { subAccountId: "sub-account-id" },
        {
          parentType: "FEES",
          subType: "OPT_IN",
          parentValue: new BigNumber(12),
          parentRecipient: "contract-address",
        },
      ],
      [
        "token",
        "delegate",
        { subAccountId: "sub-account-id" },
        {
          parentType: "FEES",
          subType: "DELEGATE",
          parentValue: new BigNumber(12),
          parentRecipient: "contract-address",
        },
      ],
      [
        "token",
        "stake",
        { subAccountId: "sub-account-id" },
        {
          parentType: "FEES",
          subType: "STAKE",
          parentValue: new BigNumber(12),
          parentRecipient: "contract-address",
        },
      ],
      [
        "token",
        "undelegate",
        { subAccountId: "sub-account-id" },
        {
          parentType: "FEES",
          subType: "UNDELEGATE",
          parentValue: new BigNumber(12),
          parentRecipient: "contract-address",
        },
      ],
      [
        "token",
        "unstake",
        { subAccountId: "sub-account-id" },
        {
          parentType: "FEES",
          subType: "UNSTAKE",
          parentValue: new BigNumber(12),
          parentRecipient: "contract-address",
        },
      ],
      [
        "token",
        "finalize_unstake",
        { subAccountId: "sub-account-id" },
        {
          parentType: "FEES",
          subType: "FINALIZE_UNSTAKE",
          parentValue: new BigNumber(12),
          parentRecipient: "contract-address",
        },
      ],
      [
        "token",
        "send",
        { subAccountId: "sub-account-id" },
        {
          parentType: "FEES",
          subType: "OUT",
          parentValue: new BigNumber(12),
          parentRecipient: "contract-address",
        },
      ],
    ])("builds an optimistic %s operation with %s mode", (_s, mode, params, expected) => {
      const operation = buildOptimisticOperation(
        {
          id: "parent-account-id",
          freshAddress: "account-address",
          subAccounts: [{ id: "sub-account-id", token: { contractAddress: "contract-address" } }],
        } as Account,
        {
          mode,
          amount: new BigNumber(50),
          fees: new BigNumber(12),
          recipient: "recipient-address",
          recipientDomain: {
            registry: "ens",
            domain: "recipient.eth",
            address: "recipient-address",
            type: "forward",
          },
          ...params,
        } as GenericTransaction,
        3n,
      );

      expect(operation).toMatchObject({
        id: `parent-account-id--${expected.parentType}`,
        transactionSequenceNumber: new BigNumber(3),
        type: expected.parentType,
        value: expected.parentValue,
        accountId: "parent-account-id",
        senders: ["account-address"],
        recipients: ["recipient-address"],
        fee: new BigNumber(12),
        blockHash: null,
        blockHeight: null,
        transactionRaw: {
          amount: expected.subType ? "0" : expected.parentValue.toFixed(),
          fees: "12",
          recipient: expected.parentRecipient,
          recipientDomain: {
            registry: "ens",
            domain: "recipient.eth",
            address: "recipient-address",
            type: "forward",
          },
        },
        ...(expected.subType
          ? {
              subOperations: [
                {
                  id: `sub-account-id--${expected.subType}`,
                  transactionSequenceNumber: new BigNumber(3),
                  accountId: "sub-account-id",
                  type: expected.subType,
                  senders: ["account-address"],
                  recipients: ["recipient-address"],
                  fee: new BigNumber(12),
                  value: new BigNumber(50),
                  blockHash: null,
                  blockHeight: null,
                  transactionRaw: {
                    amount: "50",
                    fees: "12",
                    recipient: "recipient-address",
                  },
                },
              ],
            }
          : {}),
      });
    });

    it("converts a fee at or above 1e21, where BigNumber switches to exponential notation", () => {
      const fees = new BigNumber("1500000000000000000000");
      const amount = new BigNumber("10000000000000000000000000");

      expect(fees.toString()).toBe("1.5e+21");
      expect(() => BigInt(fees.toString())).toThrow(SyntaxError);

      const operation = buildOptimisticOperation(
        { id: "parent-account-id", freshAddress: "account-address" } as Account,
        {
          mode: "send",
          amount,
          fees,
          recipient: "recipient-address",
        } as GenericTransaction,
        3n,
      );

      expect(operation.fee).toEqual(fees);
      expect(operation.value).toEqual(amount);
    });

    it("carries familySpecificData into transactionRaw so a pending operation survives restore", () => {
      const familySpecificData = { chosenOption: "OPTION_A", chosenList: ["a", "b"] };
      const operation = buildOptimisticOperation(
        {
          id: "parent-account-id",
          freshAddress: "account-address",
        } as Account,
        {
          family: "familyx",
          amount: new BigNumber(100),
          recipient: "TRecipient",
          familySpecificData,
        } as GenericTransaction,
        3n,
      );

      expect(
        (operation.transactionRaw as GenericTransactionRaw | undefined)?.familySpecificData,
      ).toEqual(familySpecificData);
    });

    it("omits feeParameters from transactionRaw (derived, recomputed on restore)", () => {
      const operation = buildOptimisticOperation(
        {
          id: "parent-account-id",
          freshAddress: "account-address",
        } as Account,
        {
          family: "familyx",
          amount: new BigNumber(100),
          recipient: "TRecipient",
          feeParameters: { energyRequired: "1200" },
        } as unknown as GenericTransaction,
        3n,
      );

      const raw = operation.transactionRaw as
        | (GenericTransactionRaw & { feeParameters?: unknown })
        | undefined;
      expect(raw?.feeParameters).toBeUndefined();
      expect(raw && "feeParameters" in raw).toBe(false);
    });

    it("takes a described type and value from the family", () => {
      const describeOptimisticOperation = jest.fn().mockReturnValue({
        type: "FREEZE" as const,
        value: new BigNumber(0),
      });
      const operation = buildOptimisticOperation(
        {
          id: "parent-account-id",
          freshAddress: "account-address",
        } as Account,
        {
          family: "familyx",
          amount: new BigNumber(100),
          recipient: "TRecipient",
          mode: "stake",
        } as GenericTransaction,
        3n,
        describeOptimisticOperation,
      );

      expect(operation.type).toBe("FREEZE");
      expect(operation.value).toEqual(new BigNumber(0));
      expect((operation.extra as Record<string, unknown>).ledgerOpType).toBe("FREEZE");
    });

    it("carries the family's own extra keys but never a framework-owned one", () => {
      const describeOptimisticOperation = jest.fn().mockReturnValue({
        type: "FREEZE" as const,
        value: new BigNumber(0),
        extra: {
          frozenAmount: new BigNumber(5),
          ledgerOpType: "HIJACKED",
          index: "9",
          internal: true,
        },
      });
      const operation = buildOptimisticOperation(
        {
          id: "parent-account-id",
          freshAddress: "account-address",
        } as Account,
        {
          family: "familyx",
          amount: new BigNumber(100),
          recipient: "TRecipient",
          mode: "stake",
        } as GenericTransaction,
        3n,
        describeOptimisticOperation,
      );

      const extra = operation.extra as Record<string, unknown>;
      expect(extra.frozenAmount).toEqual(new BigNumber(5));
      expect(extra.ledgerOpType).toBe("FREEZE");
      expect(extra.index).toBe("0");
      // Stripped rather than overwritten, so the pending row's shape matches the synced operation's,
      // which `adaptCoreOperationToLiveOperation` strips the same way.
      expect("internal" in extra).toBe(false);
    });

    it("keeps generic behaviour when the family does not own the mode", () => {
      const describeOptimisticOperation = jest.fn().mockReturnValue(undefined);
      const operation = buildOptimisticOperation(
        {
          id: "parent-account-id",
          freshAddress: "account-address",
        } as Account,
        {
          family: "familyx",
          amount: new BigNumber(100),
          recipient: "TRecipient",
          mode: "stake",
        } as GenericTransaction,
        3n,
        describeOptimisticOperation,
      );

      expect(operation.type).toBe("STAKE");
      expect(operation.value).toEqual(new BigNumber(100));
    });

    it("writes extra.transferId for a coin-specific memoType (MEMO_TYPE_TO_EXTRA_KEY hit)", () => {
      const operation = buildOptimisticOperation(
        { id: "acc", freshAddress: "sender" } as Account,
        {
          family: "casper",
          amount: new BigNumber(100),
          recipient: "recipient",
          memoType: "transferId",
          memoValue: "42",
        } as GenericTransaction,
        1n,
      );
      expect((operation.extra as Record<string, unknown>).transferId).toBe("42");
    });

    it("writes extra.memo for a generic memoType (MEMO_TYPE_TO_EXTRA_KEY fallback)", () => {
      const operation = buildOptimisticOperation(
        { id: "acc", freshAddress: "sender" } as Account,
        {
          family: "evm",
          amount: new BigNumber(100),
          recipient: "recipient",
          memoType: "memo-text",
          memoValue: "hello",
        } as GenericTransaction,
        1n,
      );
      expect((operation.extra as Record<string, unknown>).memo).toBe("hello");
    });
  });

  describe("cleanedOperation", () => {
    it("creates a cleaned version of an operation without mutating it", () => {
      const dirty = {
        id: "id",
        hash: "hash",
        senders: ["sender"],
        recipients: ["recipient"],
        extra: { assetAmount: 5, assetReference: "USDC", paginationToken: "pagination" },
      } as unknown as OperationCommon;

      const clean = cleanedOperation(dirty);

      expect(clean).toEqual({
        id: "id",
        hash: "hash",
        senders: ["sender"],
        recipients: ["recipient"],
        extra: { paginationToken: "pagination" },
      });
      expect(dirty).toEqual({
        id: "id",
        hash: "hash",
        senders: ["sender"],
        recipients: ["recipient"],
        extra: { assetAmount: 5, assetReference: "USDC", paginationToken: "pagination" },
      });
    });
  });

  describe("transactionToIntent", () => {
    describe("pool", () => {
      const account = { currency: { name: "zcash", units: [{}] } } as Account;

      it("copies the pool of the transaction to the intent", () => {
        expect(
          transactionToIntent(account, { mode: "send", pool: "ironwood" } as GenericTransaction),
        ).toMatchObject({ pool: "ironwood" });
      });

      it("leaves the intent without a pool key when the transaction has none", () => {
        expect(
          transactionToIntent(account, { mode: "send" } as GenericTransaction),
        ).not.toHaveProperty("pool");
      });
    });

    describe("memo", () => {
      const account = { currency: { name: "solana", units: [{}] } } as Account;

      it("carries a memo the user typed", () => {
        expect(
          transactionToIntent(account, {
            mode: "send",
            memoType: "TEXT",
            memoValue: "hello",
          } as GenericTransaction),
        ).toMatchObject({ memo: { type: "string", kind: "TEXT", value: "hello" } });
      });

      it("reads a cleared memo as none, so nothing is crafted for it", () => {
        expect(
          transactionToIntent(account, {
            mode: "send",
            memoType: "TEXT",
            memoValue: "",
          } as GenericTransaction),
        ).toMatchObject({ memo: { type: "none" } });
      });
    });

    // coin-xrp and coin-stellar read the intent asset unit and name to format their validation errors
    describe("asset", () => {
      it("identifies the native asset without display metadata", () => {
        const unit = { name: "XRP", code: "XRP", magnitude: 6 };
        const account = { currency: { name: "XRP", units: [unit] } } as unknown as Account;

        expect(transactionToIntent(account, { mode: "send" } as GenericTransaction).asset).toEqual({
          type: "native",
        });
      });

      it("identifies a token asset by its type, reference and owner", () => {
        const unit = { name: "Lumen", code: "XLM", magnitude: 7 };
        const account = {
          currency: { name: "Stellar", units: [unit] },
          subAccounts: [{ id: "sub-1", token: { tokenType: "stellar", name: "USDC" } }],
        } as unknown as Account;

        expect(
          transactionToIntent(account, {
            mode: "send",
            subAccountId: "sub-1",
            assetReference: "USDC",
            assetOwner: "issuer",
          } as GenericTransaction).asset,
        ).toEqual({
          type: "stellar",
          assetReference: "USDC",
          assetOwner: "issuer",
        });
      });
    });

    describe("type", () => {
      it("fallbacks to 'Payment' without a transaction mode", () => {
        expect(
          transactionToIntent(
            { currency: { name: "ethereum", units: [{}] } } as Account,
            { mode: undefined } as GenericTransaction,
          ),
        ).toMatchObject({
          type: "Payment",
        });
      });

      it.each([
        ["changeTrust", "changeTrust"],
        ["optOut", "optOut"],
        ["send", "send"],
        ["send-legacy", "send-legacy"],
        ["send-eip1559", "send-eip1559"],
        ["stake", "stake"],
        ["unstake", "unstake"],
        ["finalize_unstake", "finalize_unstake"],
        ["delegate", "stake"],
        ["undelegate", "unstake"],
      ])(
        "by default, associates '%s' transaction mode to '%s' intent type",
        (mode, expectedType) => {
          expect(
            transactionToIntent(
              { currency: { name: "ethereum", units: [{}] } } as Account,
              { mode } as GenericTransaction,
            ),
          ).toMatchObject({
            type: expectedType,
          });
        },
      );

      it("rejects other modes", () => {
        expect(() =>
          transactionToIntent(
            { currency: { name: "ethereum", units: [{}] } } as Account,
            { mode: "any" as unknown } as GenericTransaction,
          ),
        ).toThrow("Unsupported transaction mode: any");
      });

      it.each([
        { mode: "stake", useAllAmount: false },
        { mode: "stake", useAllAmount: true },
        { mode: "unstake", useAllAmount: false },
        { mode: "unstake", useAllAmount: true },
        { mode: "finalize_unstake", useAllAmount: false },
        { mode: "finalize_unstake", useAllAmount: true },
      ] as const)(
        "preserves user-typed amount and useAllAmount=$useAllAmount for $mode staking intent",
        ({ mode, useAllAmount }) => {
          const intent = transactionToIntent(
            { currency: { name: "tezos", units: [{}] } } as Account,
            { mode, amount: new BigNumber(100), useAllAmount } as GenericTransaction,
          );
          expect(intent).toMatchObject({
            intentType: "staking",
            type: mode,
            amount: 100n,
            useAllAmount,
          });
        },
      );

      it("supersedes the logic with a custom function", () => {
        const computeIntentType = (transaction: GenericTransaction) =>
          transaction.mode === "send" && transaction.type === 2 ? "send-eip1559" : "send-legacy";

        expect(
          transactionToIntent(
            { currency: { name: "ethereum", units: [{}] } } as Account,
            { mode: "send", type: 2 } as GenericTransaction,
            computeIntentType,
          ),
        ).toMatchObject({
          type: "send-eip1559",
        });
      });
    });

    describe("senderPublicKey", () => {
      it("propagates account.xpub, cached from the device's getAddress at sync time", () => {
        const intent = transactionToIntent(
          { currency: { name: "stacks", units: [{}] }, xpub: "02abc" } as Account,
          { mode: "send" } as GenericTransaction,
        );
        expect(intent).toMatchObject({ senderPublicKey: "02abc" });
      });

      it("is undefined when the account has no cached xpub", () => {
        const intent = transactionToIntent(
          { currency: { name: "ethereum", units: [{}] } } as Account,
          { mode: "send" } as GenericTransaction,
        );
        expect(intent.senderPublicKey).toBeUndefined();
      });
    });

    describe("craftTransactionData", () => {
      it.each([
        { title: "undefined", data: undefined },
        { title: "empty", data: Buffer.from("") },
      ])("should use provided craftTransactionData when data is $title", ({ data }) => {
        const defaultCraftTransactionDataSpy = jest.spyOn(
          craftTransactionDataModule,
          "craftTransactionData",
        );
        const expectedData = {
          type: "buffer",
          value: Buffer.from(
            "1794958f000000000000000000000000000000000000000000000000000000000000006000000000000000000000000000000000000000000000000000000000000002200000000000000000000000000000000000000000000000000000000000000440e0cd9cdb4af547ee08c2e9c3091a9e342799d013aded94214fff87bea5c7069a000000000000000000000000000000000000000000000000000000000000014000000000000000000000000000000000000000000000000000000000000001800000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000066c4371ae8ffed2ec1c2ebbbccfb7e494181e1e300000000000000000000000000000000000000000000000000018c5e679f058000000000000000000000000000000000000000000000000000000000000021050000000000000000000000000000000000000000000000000000000000000001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000066163726f7373000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000075f6c65646765720000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000010000000000000000000000000000000000000000000000000000000000000020000000000000000000000000685527c551cc40ce1f1c9818cd8683307076e4ed000000000000000000000000685527c551cc40ce1f1c9818cd8683307076e4ed0000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000018ff7eea2040000000000000000000000000000000000000000000000000000000000000000e0000000000000000000000000000000000000000000000000000000000000000100000000000000000000000000000000000000000000000000000000000000c40e8ae67f00000000000000000000000000000000000000000000000000000000000000200000000000000000000000000000000000000000000000000000000000000002000000000000000000000000c06ebbefd94032b85424d51906e2a335efae264b000000000000000000000000000000000000000000000000000000ccc8ab55000000000000000000000000002d1c5382748559ba877246db753cacbc54d5b9b4000000000000000000000000000000000000000000000000000002ccbe57a9800000000000000000000000000000000000000000000000000000000000000000000000000000000066c4371ae8ffed2ec1c2ebbbccfb7e494181e1e30000000000000000000000004d4717adf15c04e0c8f84d448b7c76f60864bf38000000000000000000000000c02aaa39b223fe8d0a0e5c4f27ead9083c756cc2000000000000000000000000420000000000000000000000000000000000000600000000000000000000000000000000000000000000000000018a997696af320000000000000000000000000000000000000000000000000dd0daeaf3b8fcff00000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000069f0d05b0000000000000000000000000000000000000000000000000000000069f0f4ce000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001600000000000000000000000000000000000000000000000000000000000000000",
          ),
        };
        const craftTransactionDataMock = jest.fn().mockReturnValueOnce(expectedData);

        const intent = transactionToIntent(
          {
            currency: {
              name: "ethereum",
              units: ["wei"],
            },
          } as unknown as Account,
          { data } as unknown as GenericTransaction,
          undefined,
          craftTransactionDataMock,
        );

        expect(intent).toMatchObject({ data: expectedData });

        expect(craftTransactionDataMock).toHaveBeenCalledTimes(1);
        expect(defaultCraftTransactionDataSpy).not.toHaveBeenCalled();
      });

      it("should use default craftTransactionData when not provided", () => {
        const defaultCraftTransactionDataSpy = jest.spyOn(
          craftTransactionDataModule,
          "craftTransactionData",
        );

        transactionToIntent(
          {
            currency: {
              name: "ethereum",
              units: ["wei"],
            },
          } as unknown as Account,
          {} as unknown as GenericTransaction,
          undefined,
          undefined,
        );

        expect(defaultCraftTransactionDataSpy).toHaveBeenCalledTimes(1);
      });

      it("should set data from transaction when non empty and does not call craftTransactionData", () => {
        const defaultCraftTransactionDataSpy = jest.spyOn(
          craftTransactionDataModule,
          "craftTransactionData",
        );
        const craftTransactionDataMock = jest.fn();
        const expectedData = Buffer.from("some random data");

        const intent = transactionToIntent(
          {
            currency: {
              name: "ethereum",
              units: ["wei"],
            },
          } as unknown as Account,
          { data: expectedData } as unknown as GenericTransaction,
          undefined,
          craftTransactionDataMock,
        );

        expect(intent).toMatchObject({ data: { type: "buffer", value: expectedData } });

        expect(craftTransactionDataMock).not.toHaveBeenCalled();
        expect(defaultCraftTransactionDataSpy).not.toHaveBeenCalled();
      });

      it("prefers transaction.data over a family buildIntentData too", () => {
        const buildIntentData = jest.fn();
        const craftTransactionDataMock = jest.fn();
        const expectedData = Buffer.from("deadbeef", "hex");

        const intent = transactionToIntent(
          {
            currency: { name: "ethereum", units: ["wei"] },
          } as unknown as Account,
          { data: expectedData } as unknown as GenericTransaction,
          undefined,
          craftTransactionDataMock,
          buildIntentData,
        );

        expect(intent).toMatchObject({ data: { type: "buffer", value: expectedData } });
        expect(buildIntentData).not.toHaveBeenCalled();
        expect(craftTransactionDataMock).not.toHaveBeenCalled();
      });
    });

    describe("memo", () => {
      const account = { currency: { name: "ethereum", units: [{}] } } as Account;

      it("defaults to the framework's MemoNotSupported when no memo or tag is provided", () => {
        const intent = transactionToIntent(account, {} as GenericTransaction);
        expect(intent.memo).toEqual({ type: "none" });
      });

      it.each([
        [0, "0"],
        [1, "1"],
      ])("maps tag '%s' to a destination tag memo", (tag, expectedTag) => {
        const intent = transactionToIntent(account, { tag } as GenericTransaction);
        expect(intent.memo).toEqual({
          type: "map",
          memos: new Map([["destinationTag", expectedTag]]),
        });
      });

      it("maps memoType/memoValue to a StringMemo with memoType as its kind", () => {
        const intent = transactionToIntent(account, {
          memoType: "memo-type",
          memoValue: "memo-value",
        } as GenericTransaction);
        expect(intent.memo).toEqual({ type: "string", kind: "memo-type", value: "memo-value" });
      });

      it("prefers tag over memoType/memoValue when both are set", () => {
        const intent = transactionToIntent(account, {
          tag: 42,
          memoType: "memo-type",
          memoValue: "memo-value",
        } as GenericTransaction);
        expect(intent.memo).toEqual({
          type: "map",
          memos: new Map([["destinationTag", "42"]]),
        });
      });
    });

    it.each([
      "delegate",
      "undelegate",
      "redelegate",
      "claimReward",
      "compoundReward",
    ] as GenericTransactionMode[])(
      "should return a correct intent for a delegation transaction with mode %s",
      mode => {
        const valAddress = "0x5A7FC11397E9a8AD41BF10bf13F22B0a63f96f6d";
        const dstValAddress = "0x82eB45562F991329ED2867F43fc60F0Ba52C3Dab";
        const transaction: GenericTransaction = {
          amount: BigNumber(1),
          family: "evm",
          mode,
          recipient: "0xB69B37A4Fb4A18b3258f974ff6e9f529AD2647b1",
          valAddress,
          dstValAddress,
        };
        const computeIntentType = transaction => transaction.mode;

        const intent = transactionToIntent(
          {
            currency: {
              name: "ethereum",
              units: [
                {
                  name: "ethereum",
                  code: "ETH",
                  magnitude: 1,
                },
              ],
            },
          } as Account,
          transaction,
          computeIntentType,
        );
        expect(intent).toMatchObject({
          intentType: "staking",
          mode,
          valAddress,
          dstValAddress,
        });
      },
    );

    it.each([
      "delegate",
      "undelegate",
      "redelegate",
      "claimReward",
      "compoundReward",
    ] as GenericTransactionMode[])(
      "should return an intent without delegation fields when missing from transaction for mode %s",
      mode => {
        const transaction: GenericTransaction = {
          amount: BigNumber(1),
          family: "evm",
          mode,
          recipient: "0xB69B37A4Fb4A18b3258f974ff6e9f529AD2647b1",
        };
        const computeIntentType = transaction => transaction.mode;

        const intent = transactionToIntent(
          {
            currency: {
              name: "ethereum",
              units: [
                {
                  name: "ethereum",
                  code: "ETH",
                  magnitude: 1,
                },
              ],
            },
          } as Account,
          transaction,
          computeIntentType,
        );

        expect(intent.intentType).toBe("staking");
        expect(intent.mode).toBe(undefined);
        expect(intent.valAddress).toBe(undefined);
        expect(intent.dstValAddress).toBe(undefined);
      },
    );
  });

  describe("findCryptoCurrencyByNetwork", () => {
    it("finds a crypto currency by id", () => {
      expect(findCryptoCurrencyByNetwork("ethereum")).toMatchObject({
        id: "ethereum",
        family: "evm",
      });
    });

    it("takes currency remapping into account", () => {
      expect(findCryptoCurrencyByNetwork("ripple")).toMatchObject({
        id: "ripple",
        family: "xrp",
      });
      expect(findCryptoCurrencyByNetwork("xrp")).toMatchObject({
        id: "ripple",
        family: "xrp",
      });
    });

    it("does not find non existing currencies", () => {
      expect(findCryptoCurrencyByNetwork("non_existing_currency")).toBeUndefined();
    });
  });

  describe("optionalNumeric", () => {
    it.each([Infinity, -Infinity, "Infinity", NaN, "abc", null, undefined, {}])(
      "rejects %p",
      (value: unknown) => {
        expect(optionalNumeric(value)).toBeUndefined();
      },
    );

    it.each([
      [10n, "10"],
      [10, "10"],
      ["10", "10"],
    ])("reads %p", (value: unknown, expected: string) => {
      expect(optionalNumeric(value)?.toFixed()).toBe(expected);
    });
  });

  describe("extractBalances", () => {
    it("extracts native balance only", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 0n, asset: { type: "native" } }]);

      expect(
        extractBalances({
          spendableBalance: BigNumber(8),
          balance: BigNumber(10),
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 2n, asset: { type: "native" } }]);
    });

    describe("pool rows", () => {
      const pooled = (extra: Record<string, unknown> = {}) =>
        ({
          spendableBalance: BigNumber(95),
          balance: BigNumber(100),
          balances: [
            { value: BigNumber(60), locked: BigNumber(5), pool: "public" },
            { value: BigNumber(40), pool: "shielded", private: true },
          ],
          ...extra,
        }) as unknown as Account;

      it("rebuilds the native entries from the rows", () => {
        expect(extractBalances(pooled())).toEqual([
          { value: 60n, locked: 5n, asset: { type: "native" }, pool: "public" },
          { value: 40n, asset: { type: "native" }, pool: "shielded", private: true },
        ]);
      });

      it("counts a pending spend once, on the first public row", () => {
        const account = pooled({
          pendingOperations: [{ type: "OUT", value: BigNumber(4), fee: BigNumber(1) }],
        });
        const entries = extractBalances(account);

        expect(entries[0]).toMatchObject({ value: 60n, locked: 10n, pool: "public" });
        expect(entries[1]).toMatchObject({ value: 40n, private: true });
        expect(entries[1].locked).toBeUndefined();
        expect(entries).toHaveLength(2);
      });

      it("reflects a pending operation added after the rows were produced", () => {
        const account = pooled();
        const { account: rows } = genericAccountBalances(account);
        const withRows = { ...account, balances: rows } as Account;

        expect(extractBalances(withRows)[0]).toMatchObject({ locked: 5n });
        expect(
          extractBalances({
            ...withRows,
            pendingOperations: [{ type: "OUT", value: BigNumber(4), fee: BigNumber(1) }],
          } as unknown as Account)[0],
        ).toMatchObject({ locked: 10n });
      });

      it("clamps the locked part of the first public row to its value", () => {
        const entries = extractBalances(
          pooled({
            pendingOperations: [{ type: "OUT", value: BigNumber(500), fee: BigNumber(1) }],
          }),
        );

        expect(entries[0]).toMatchObject({ value: 60n, locked: 60n });
      });

      it("leaves private-only rows without a pending lock", () => {
        const entries = extractBalances({
          balance: BigNumber(100),
          spendableBalance: BigNumber(100),
          balances: [{ value: BigNumber(100), private: true }],
          pendingOperations: [{ type: "OUT", value: BigNumber(4), fee: BigNumber(1) }],
        } as unknown as Account);

        expect(entries).toEqual([{ value: 100n, asset: { type: "native" }, private: true }]);
      });

      it("ignores a default row", () => {
        expect(
          extractBalances({
            spendableBalance: BigNumber(10),
            balance: BigNumber(10),
            balances: [{ value: BigNumber(10) }],
          } as unknown as Account),
        ).toEqual([{ value: 10n, locked: 0n, asset: { type: "native" } }]);
      });
    });

    describe("toAccountPoolRows", () => {
      const native = { type: "native" as const };
      const stake = (value: bigint) =>
        ({ value, locked: value, asset: native, stake: { uid: `s${value}` } }) as any;

      it("returns the pool rows as they are without stake", () => {
        expect(
          toAccountPoolRows([{ value: 60n, asset: native, pool: "public" }], [stake(0n)]),
        ).toEqual([{ value: BigNumber(60), pool: "public" }]);
      });

      it("folds the stake total into the first public row, as value and locked", () => {
        expect(
          toAccountPoolRows(
            [
              { value: 40n, asset: native, private: true },
              { value: 60n, locked: 5n, asset: native },
            ],
            [stake(10n), stake(20n)],
          ),
        ).toEqual([
          { value: BigNumber(40), private: true },
          { value: BigNumber(90), locked: BigNumber(35) },
        ]);
      });

      it("adds a public row for the stake when every pool row is private", () => {
        expect(
          toAccountPoolRows([{ value: 40n, asset: native, private: true }], [stake(30n)]),
        ).toEqual([
          { value: BigNumber(40), private: true },
          { value: BigNumber(30), locked: BigNumber(30) },
        ]);
      });
    });

    describe("genericAccountBalances", () => {
      const rows = [
        { value: BigNumber(40), pool: "shielded", private: true },
        { value: BigNumber(60), locked: BigNumber(5), pool: "public" },
      ];
      const withPending = (pendingOperations: unknown[], balances: unknown = rows) =>
        ({ balance: BigNumber(100), balances, pendingOperations }) as unknown as Account;

      it("returns nothing without pool rows, so the default row applies", () => {
        expect(
          genericAccountBalances({
            balance: BigNumber(100),
            pendingOperations: [],
          } as unknown as Account),
        ).toEqual({});
        expect(genericAccountBalances(withPending([], [{ value: BigNumber(100) }]))).toEqual({});
      });

      it("keeps the rows as they are without pending operations", () => {
        expect(genericAccountBalances(withPending([])).account).toEqual(rows);
      });

      it("returns the rows unchanged whatever the pending operations", () => {
        const { account } = genericAccountBalances(
          withPending([{ type: "OUT", value: BigNumber(4), fee: BigNumber(1) }]),
        );

        expect(account).toEqual(rows);
      });
    });

    describe("pool row helpers", () => {
      it("tells a pool breakdown from a default row", () => {
        expect(hasPoolRows(undefined)).toBe(false);
        expect(hasPoolRows([{ value: BigNumber(1) }])).toBe(false);
        expect(hasPoolRows([{ value: BigNumber(1), pool: "a" }])).toBe(true);
        expect(hasPoolRows([{ value: BigNumber(1), private: false }])).toBe(true);
      });

      it("maps a framework balance to an account row", () => {
        expect(
          toAccountBalance({
            value: 5n,
            asset: { type: "native" },
            locked: 2n,
            pool: "a",
            private: true,
          }),
        ).toEqual({ value: BigNumber(5), locked: BigNumber(2), pool: "a", private: true });
        expect(toAccountBalance({ value: 5n, asset: { type: "native" } })).toEqual({
          value: BigNumber(5),
        });
      });
    });

    it("extracts native and token balances", () => {
      expect(
        extractBalances(
          {
            spendableBalance: BigNumber(10),
            balance: BigNumber(10),
            subAccounts: [
              {
                spendableBalance: BigNumber(11),
                balance: BigNumber(20),
                token: {
                  tokenType: "erc20",
                  contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
                },
              },
            ],
          } as unknown as Account,
          token => ({
            type: token.tokenType,
            assetReference: token.contractAddress,
          }),
        ),
      ).toEqual([
        { value: 10n, locked: 0n, asset: { type: "native" } },
        {
          asset: {
            assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            type: "erc20",
          },
          locked: 9n,
          value: 20n,
        },
      ]);
    });

    it("locks native funds committed by a pending send (value + fee)", () => {
      // Balance 10, a pending native send already commits amount 4 + fee 1.
      // Spendable must drop to 5, not stay at 10.
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [{ type: "OUT", value: BigNumber(4), fee: BigNumber(1) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 5n, asset: { type: "native" } }]);
    });

    it("stacks the chain reserve and pending spend, capped at balance", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(8),
          balance: BigNumber(10),
          pendingOperations: [{ type: "OUT", value: BigNumber(3), fee: BigNumber(1) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 6n, asset: { type: "native" } }]);

      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [{ type: "OUT", value: BigNumber(20), fee: BigNumber(1) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 10n, asset: { type: "native" } }]);
    });

    it("locks value + fee for any outgoing (OUT-family) pending op, e.g. DELEGATE", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [{ type: "DELEGATE", value: BigNumber(4), fee: BigNumber(1) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 5n, asset: { type: "native" } }]);
    });

    it("locks the fee even for a zero-value outgoing pending op (e.g. OPT_IN)", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [{ type: "OPT_IN", value: BigNumber(0), fee: BigNumber(1) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 1n, asset: { type: "native" } }]);
    });

    it("locks only the fee on native for staking-family ops (e.g. STAKE)", () => {
      // STAKE is not in OPERATION_TYPE_OUT_FAMILY; only the gas fee leaves the
      // (total) native balance, the value stays staked.
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [{ type: "STAKE", value: BigNumber(4), fee: BigNumber(1) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 1n, asset: { type: "native" } }]);
    });

    it("locks the fee for a self-initiated incoming-family op (e.g. claim REWARD)", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [{ type: "REWARD", value: BigNumber(0), fee: BigNumber(1) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 1n, asset: { type: "native" } }]);

      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [{ type: "REWARD", value: BigNumber(4), fee: BigNumber(1) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 1n, asset: { type: "native" } }]);
    });

    it("locks only the fee on native for a pending token send (FEES op)", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [{ type: "FEES", value: BigNumber(1), fee: BigNumber(1) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 1n, asset: { type: "native" } }]);
    });

    it("locks token funds committed by a pending token send (value only, fee is native)", () => {
      expect(
        extractBalances(
          {
            spendableBalance: BigNumber(10),
            balance: BigNumber(10),
            subAccounts: [
              {
                spendableBalance: BigNumber(20),
                balance: BigNumber(20),
                pendingOperations: [{ type: "OUT", value: BigNumber(5), fee: BigNumber(1) }],
                token: {
                  tokenType: "erc20",
                  contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
                },
              },
            ],
          } as unknown as Account,
          token => ({
            type: token.tokenType,
            assetReference: token.contractAddress,
          }),
        ),
      ).toEqual([
        { value: 10n, locked: 0n, asset: { type: "native" } },
        {
          asset: {
            assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            type: "erc20",
          },
          locked: 5n,
          value: 20n,
        },
      ]);
    });

    it("locks token value for staking-family sub-ops (e.g. STAKE)", () => {
      expect(
        extractBalances(
          {
            spendableBalance: BigNumber(10),
            balance: BigNumber(10),
            subAccounts: [
              {
                spendableBalance: BigNumber(20),
                balance: BigNumber(20),
                pendingOperations: [{ type: "STAKE", value: BigNumber(8), fee: BigNumber(1) }],
                token: {
                  tokenType: "erc20",
                  contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
                },
              },
            ],
          } as unknown as Account,
          token => ({
            type: token.tokenType,
            assetReference: token.contractAddress,
          }),
        ),
      ).toEqual([
        { value: 10n, locked: 0n, asset: { type: "native" } },
        {
          asset: {
            assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            type: "erc20",
          },
          locked: 8n,
          value: 20n,
        },
      ]);
    });

    it("locks token value for non-OUT outgoing sub-ops (e.g. DELEGATE), fee stays native", () => {
      expect(
        extractBalances(
          {
            spendableBalance: BigNumber(10),
            balance: BigNumber(10),
            subAccounts: [
              {
                spendableBalance: BigNumber(20),
                balance: BigNumber(20),
                // buildOptimisticOperation appends the mode's type to the token sub-account.
                pendingOperations: [{ type: "DELEGATE", value: BigNumber(7), fee: BigNumber(1) }],
                token: {
                  tokenType: "erc20",
                  contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
                },
              },
            ],
          } as unknown as Account,
          token => ({
            type: token.tokenType,
            assetReference: token.contractAddress,
          }),
        ),
      ).toEqual([
        { value: 10n, locked: 0n, asset: { type: "native" } },
        {
          asset: {
            assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            type: "erc20",
          },
          locked: 7n,
          value: 20n,
        },
      ]);
    });

    it("ignores pending incoming operations", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [{ type: "IN", value: BigNumber(5), fee: BigNumber(0) }],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 0n, asset: { type: "native" } }]);
    });

    it("does not lock the fee for a sponsored (gasless) pending send, only the value", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [
            {
              type: "OUT",
              value: BigNumber(4),
              fee: BigNumber(1),
              transactionRaw: { sponsored: true },
            },
          ],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 4n, asset: { type: "native" } }]);
    });

    it("locks nothing on native for a sponsored pending token send (FEES op)", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [
            {
              type: "FEES",
              value: BigNumber(1),
              fee: BigNumber(1),
              transactionRaw: { sponsored: true },
            },
          ],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 0n, asset: { type: "native" } }]);
    });

    it.each([
      ["locks the fee a sponsored pending token send still burns", "3", 3n],
      ["locks nothing for a burn that isn't a base-unit amount", "0.5", 0n],
      ["locks nothing for a burn that isn't a string", 3, 0n],
    ])("%s", (_label, sponsoredBurn, locked) => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [
            {
              type: "FEES",
              value: BigNumber(1),
              fee: BigNumber(1),
              transactionRaw: { sponsored: true, sponsoredBurn },
            },
          ],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked, asset: { type: "native" } }]);
    });

    it("locks nothing on native for a sponsored staking-family pending op (e.g. STAKE)", () => {
      expect(
        extractBalances({
          spendableBalance: BigNumber(10),
          balance: BigNumber(10),
          pendingOperations: [
            {
              type: "STAKE",
              value: BigNumber(4),
              fee: BigNumber(1),
              transactionRaw: { sponsored: true },
            },
          ],
        } as unknown as Account),
      ).toEqual([{ value: 10n, locked: 0n, asset: { type: "native" } }]);
    });
  });

  // Copilot warned that getPendingTokenSpent could lock native fees as token amount,
  // because "FEES" is in OPERATION_TYPE_OUT_FAMILY and some fixtures/source data can
  // attach a pending FEES op to a token sub-account.
  // For optimistic ops produced via buildOptimisticOperation, addPendingOperation routes
  // the FEES *parent* op to the native account and the OUT *sub*-op to the token account.
  describe("real pending-op distribution (buildOptimisticOperation + addPendingOperation)", () => {
    const subAccountId = "sub-account-id";
    const buildAccount = (): Account =>
      ({
        id: "parent-account-id",
        freshAddress: "account-address",
        balance: BigNumber(100),
        spendableBalance: BigNumber(100),
        pendingOperations: [],
        subAccounts: [
          {
            id: subAccountId,
            balance: BigNumber(20),
            spendableBalance: BigNumber(20),
            pendingOperations: [],
            token: {
              tokenType: "erc20",
              contractAddress: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
            },
          },
        ],
      }) as unknown as Account;

    it("routes the FEES op to the native account and the OUT op to the token sub-account", () => {
      const account = buildAccount();
      const optimistic = buildOptimisticOperation(
        account,
        {
          mode: "send",
          subAccountId,
          amount: BigNumber(5),
          fees: BigNumber(2),
          recipient: "recipient-address",
        } as unknown as GenericTransaction,
        7n,
      );

      const updated = addPendingOperation(account, optimistic);

      // Parent (native) account holds the FEES op, NOT the sub-account.
      expect(updated.pendingOperations).toEqual([
        expect.objectContaining({ type: "FEES", accountId: "parent-account-id" }),
      ]);
      // The token sub-account holds the OUT sub-op with the token value, no FEES op.
      const subPending = updated.subAccounts![0].pendingOperations;
      expect(subPending).toEqual([
        expect.objectContaining({ type: "OUT", accountId: subAccountId, value: BigNumber(5) }),
      ]);
      expect(subPending.some(op => op.type === "FEES")).toBe(false);
    });

    it("locks only the token amount on the sub-account (native fee is not locked as token)", () => {
      const account = buildAccount();
      const optimistic = buildOptimisticOperation(
        account,
        {
          mode: "send",
          subAccountId,
          amount: BigNumber(5),
          fees: BigNumber(2),
          recipient: "recipient-address",
        } as unknown as GenericTransaction,
        7n,
      );

      const updated = addPendingOperation(account, optimistic);

      expect(
        extractBalances(updated, token => ({
          type: token.tokenType,
          assetReference: token.contractAddress,
        })),
      ).toEqual([
        // Native balance locks the pending fee only (2).
        { value: 100n, locked: 2n, asset: { type: "native" } },
        // Token balance locks the token amount only (5) — the fee (2) is NOT locked here.
        {
          asset: { assetReference: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", type: "erc20" },
          locked: 5n,
          value: 20n,
        },
      ]);
    });
  });

  describe("extractBalance", () => {
    it("extracts an existing balance", () => {
      expect(extractBalance([{ value: 4n, asset: { type: "type1" } }], "type1")).toEqual({
        value: 4n,
        asset: { type: "type1" },
      });
    });

    it("generates an empty balance for a missing type", () => {
      expect(extractBalance([{ value: 4n, asset: { type: "type1" } }], "type2")).toEqual({
        value: 0n,
        asset: { type: "type2" },
      });
    });
  });

  describe("sumBalance", () => {
    it("sums value and locked over every entry of the type", () => {
      expect(
        sumBalance(
          [
            { value: 60n, asset: { type: "native" } },
            { value: 30n, locked: 30n, asset: { type: "native" } },
            { value: 10n, locked: 10n, asset: { type: "native" } },
            { value: 500n, asset: { type: "fa2", assetReference: "KT1:0" } },
          ],
          "native",
        ),
      ).toEqual({ value: 100n, locked: 40n, asset: { type: "native" } });
    });

    it("generates an empty balance for a missing type", () => {
      expect(sumBalance([{ value: 4n, asset: { type: "type1" } }], "type2")).toEqual({
        value: 0n,
        locked: 0n,
        asset: { type: "type2" },
      });
    });
  });

  // No module mock needed: encodeOperationId is deterministic in @ledgerhq/ledger-wallet-framework/operation.

  describe("adaptCoreOperationToLiveOperation", () => {
    const accountId = "acc_123";
    const baseOp: CoreOperation = {
      id: "op_123",
      asset: { type: "native" },
      type: "OUT",
      value: BigInt(100),
      tx: {
        hash: "txhash123",
        fees: BigInt(10),
        block: {
          hash: "blockhash123",
          height: 123456,
          time: new Date("2025-08-29T12:00:00Z"),
        },
        date: new Date("2025-08-29T12:00:00Z"),
        failed: false,
      },
      senders: ["sender1"],
      recipients: ["recipient1"],
    };

    it("does not include fees in non native asset value", () => {
      expect(
        adaptCoreOperationToLiveOperation("account", {
          id: "operation",
          asset: { type: "token", assetOwner: "owner", assetReference: "reference" },
          type: "OUT",
          value: BigInt(100),
          tx: {
            hash: "hash",
            fees: BigInt(10),
            block: {
              hash: "block_hash",
              height: 123456,
              time: new Date("2025-08-29T12:00:00Z"),
            },
            date: new Date("2025-08-29T12:00:00Z"),
            failed: false,
          },
          senders: ["sender"],
          recipients: ["recipient"],
        }),
      ).toEqual({
        id: "account-hash-OUT",
        hash: "hash",
        accountId: "account",
        type: "OUT",
        value: new BigNumber(100), // value only
        fee: new BigNumber(10),
        extra: {
          assetOwner: "owner",
          assetReference: "reference",
        },
        blockHash: "block_hash",
        blockHeight: 123456,
        senders: ["sender"],
        recipients: ["recipient"],
        date: new Date("2025-08-29T12:00:00Z"),
        transactionSequenceNumber: undefined,
        hasFailed: false,
      });
    });

    it.each(["CONTRACT_CALL", "UPDATE_ACCOUNT"])("includes fees in native %s value", type => {
      const result = adaptCoreOperationToLiveOperation(accountId, { ...baseOp, type });

      expect(result.value).toEqual(new BigNumber(110));
    });

    it("adapts a basic OUT operation", () => {
      const result = adaptCoreOperationToLiveOperation(accountId, baseOp);

      expect(result).toEqual({
        id: "acc_123-txhash123-OUT",
        hash: "txhash123",
        accountId,
        type: "OUT",
        value: new BigNumber(110), // value + fee
        fee: new BigNumber(10),
        blockHash: "blockhash123",
        blockHeight: 123456,
        senders: ["sender1"],
        recipients: ["recipient1"],
        date: new Date("2025-08-29T12:00:00Z"),
        transactionSequenceNumber: undefined,
        hasFailed: false,
        extra: {},
      });
    });

    it.each([["FEES"], ["DELEGATE"], ["UNDELEGATE"], ["REDELEGATE"], ["DELEGATE_VOTE"]])(
      "handles %s operation where value = value + fees",
      operationType => {
        const op = {
          ...baseOp,
          type: operationType,
          value: BigInt(5),
          tx: { ...baseOp.tx, fees: BigInt(2) },
        };

        const result = adaptCoreOperationToLiveOperation(accountId, op);

        expect(result.value.toString()).toEqual("7");
      },
    );

    describe("fee payer", () => {
      const rule = { accountAddress: "0xABC" };
      const paidBy = (feesPayer: string | undefined, failed = false): CoreOperation => ({
        ...baseOp,
        tx: { ...baseOp.tx, failed, ...(feesPayer === undefined ? {} : { feesPayer }) },
      });
      const valueOf = (op: CoreOperation, feesPayerRule?: typeof rule) =>
        adaptCoreOperationToLiveOperation(accountId, op, undefined, feesPayerRule).value.toFixed();

      it.each([
        ["the account", "0xAbC"],
        ["the account in another case", "0xabc"],
      ])("should include fees in a native OUT value when paid by %s", (_payer, feesPayer) => {
        expect(valueOf(paidBy(feesPayer), rule)).toBe("110");
      });

      it.each([
        ["another account", "0xPaymaster"],
        ["nobody named", undefined],
      ])("should exclude fees from a native OUT value when paid by %s", (_payer, feesPayer) => {
        expect(valueOf(paidBy(feesPayer), rule)).toBe("100");
      });

      it("should give a zero value to a failed operation another account paid for", () => {
        expect(valueOf(paidBy("0xPaymaster", true), rule)).toBe("0");
      });

      it.each([
        ["another account", "0xPaymaster"],
        ["nobody named", undefined],
      ])("should include fees paid by %s when the family does not opt in", (_payer, feesPayer) => {
        expect(valueOf(paidBy(feesPayer))).toBe("110");
      });
    });

    describe("fee asset", () => {
      const usdt = { type: "erc20", assetReference: "0xUsdt" };
      const paidIn = (feesAsset: CoreOperation["tx"]["feesAsset"], failed = false) =>
        adaptCoreOperationToLiveOperation(accountId, {
          ...baseOp,
          tx: { ...baseOp.tx, failed, feesAsset, feesPayer: "sender1" },
        });

      it.each([
        ["native", { type: "native" as const }],
        ["absent", undefined],
      ])("keeps the native fee when the fee asset is %s", (_case, feesAsset) => {
        const result = paidIn(feesAsset);

        expect(result.value).toEqual(new BigNumber(110));
        expect(result.fee).toEqual(new BigNumber(10));
        expect(result.extra).not.toHaveProperty("feeAsset");
        expect(result.extra).not.toHaveProperty("feeAmount");
      });

      it("leaves a fee paid in a token out of the native value and fee, and keeps it in extra", () => {
        const result = paidIn(usdt);

        expect(result.value).toEqual(new BigNumber(100));
        expect(result.fee).toEqual(new BigNumber(0));
        expect(result.extra).toEqual({
          feePayer: "sender1",
          feeAsset: { type: "erc20", assetReference: "0xUsdt" },
          feeAmount: "10",
        });
      });

      it("gives a failed transaction paid in a token a zero value and no token amount", () => {
        const result = adaptCoreOperationToLiveOperation(accountId, {
          ...baseOp,
          asset: { type: "erc20", assetReference: "0xDai", assetOwner: "sender1" },
          details: { assetAmount: "500" },
          tx: { ...baseOp.tx, failed: true, feesAsset: usdt, feesPayer: "sender1" },
        });

        expect(result.value).toEqual(new BigNumber(0));
        expect(result.fee).toEqual(new BigNumber(0));
        expect(result.extra).not.toHaveProperty("assetAmount");
        expect(result.extra).toMatchObject({ feeAsset: usdt, feeAmount: "10" });
      });

      it("keeps the token amount of a failed transaction paid in the native coin", () => {
        const result = adaptCoreOperationToLiveOperation(accountId, {
          ...baseOp,
          asset: { type: "erc20", assetReference: "0xDai", assetOwner: "sender1" },
          details: { assetAmount: "500" },
          tx: { ...baseOp.tx, failed: true },
        });

        expect(result.extra).toMatchObject({ assetAmount: "500" });
      });

      it("gives a failed token transaction paid in the native coin its attempted amount", () => {
        const result = adaptCoreOperationToLiveOperation(accountId, {
          ...baseOp,
          asset: { type: "erc20", assetReference: "0xDai", assetOwner: "sender1" },
          value: BigInt(500),
          tx: { ...baseOp.tx, failed: true },
        });

        expect(result.value).toEqual(new BigNumber(10));
        expect(result.extra).toMatchObject({ assetAmount: "500" });
      });

      it("gives a failed native transaction no token amount", () => {
        const result = adaptCoreOperationToLiveOperation(accountId, {
          ...baseOp,
          tx: { ...baseOp.tx, failed: true },
        });

        expect(result.extra).not.toHaveProperty("assetAmount");
      });
    });

    it("handles non-FEES/OUT operation where value = value only", () => {
      const op = {
        ...baseOp,
        type: "IN",
        value: BigInt(50),
        tx: { ...baseOp.tx, fees: BigInt(2) },
      };

      const result = adaptCoreOperationToLiveOperation(accountId, op);

      expect(result.value.toString()).toEqual("50");
    });

    it("shows fees in value when transaction has failed", () => {
      const failedOp = {
        ...baseOp,
        type: "OUT",
        value: BigInt(100),
        tx: { ...baseOp.tx, fees: BigInt(25), failed: true },
      };

      const result = adaptCoreOperationToLiveOperation(accountId, failedOp);

      expect(result).toMatchObject({
        hasFailed: true,
        value: new BigNumber(25),
        fee: new BigNumber(25),
      });
    });

    it.each([
      [0, new BigNumber(0)],
      [3, new BigNumber(3)],
      [undefined, undefined],
    ])("adapts a sequence of %s", (sequence, expected) => {
      const op = { ...baseOp, details: { sequence } };

      const result = adaptCoreOperationToLiveOperation(accountId, op);

      expect(result.transactionSequenceNumber).toEqual(expected);
    });

    it("maps details.transferId to extra.transferId", () => {
      const op = { ...baseOp, details: { transferId: "12345" } };
      const result = adaptCoreOperationToLiveOperation(accountId, op);
      expect((result.extra as Record<string, unknown>).transferId).toBe("12345");
    });

    it("does not set extra.transferId when details.transferId is absent", () => {
      const result = adaptCoreOperationToLiveOperation(accountId, baseOp);
      expect("transferId" in (result.extra as Record<string, unknown>)).toBe(false);
    });

    it("maps details.destinationTag to extra.memo", () => {
      const op = { ...baseOp, details: { destinationTag: 42 } };
      const result = adaptCoreOperationToLiveOperation(accountId, op);
      expect((result.extra as Record<string, unknown>).memo).toBe("42");
    });

    it("maps a zero details.destinationTag to extra.memo", () => {
      const op = { ...baseOp, details: { destinationTag: 0 } };
      const result = adaptCoreOperationToLiveOperation(accountId, op);
      expect((result.extra as Record<string, unknown>).memo).toBe("0");
    });

    it("prefers details.memo over details.destinationTag when both are present", () => {
      const op = { ...baseOp, details: { memo: "a-memo", destinationTag: 42 } };
      const result = adaptCoreOperationToLiveOperation(accountId, op);
      expect((result.extra as Record<string, unknown>).memo).toBe("a-memo");
    });

    it("does not set extra.memo when neither memo nor destinationTag is present", () => {
      const op = { ...baseOp, details: {} };
      const result = adaptCoreOperationToLiveOperation(accountId, op);
      expect("memo" in (result.extra as Record<string, unknown>)).toBe(false);
    });
  });

  describe("nextSequenceWithPending", () => {
    const pendingOp = (seq: number | null): Operation =>
      ({
        transactionSequenceNumber: seq === null ? undefined : new BigNumber(seq),
      }) as Operation;

    it("uses the network sequence when there are no pending operations", () => {
      expect(nextSequenceWithPending([], 22n)).toBe(22n);
    });

    it("bumps past a pending op the network source hasn't caught up to yet", () => {
      // Just broadcast nonce 22 (still pending); network source still reports 22 -> next must be 23.
      expect(nextSequenceWithPending([pendingOp(22)], 22n)).toBe(23n);
    });

    it("takes the highest pending sequence + 1 across several pending ops", () => {
      expect(nextSequenceWithPending([pendingOp(22), pendingOp(24), pendingOp(23)], 22n)).toBe(25n);
    });

    it("prefers the network sequence once it has moved ahead of pending ops", () => {
      // Network source caught up (26 > 24+1) -> it wins, self-correcting.
      expect(nextSequenceWithPending([pendingOp(24)], 26n)).toBe(26n);
    });

    it("ignores pending ops without a sequence number", () => {
      expect(nextSequenceWithPending([pendingOp(null), pendingOp(22)], 22n)).toBe(23n);
    });

    it("ignores non-integer pending sequence numbers", () => {
      expect(nextSequenceWithPending([pendingOp(22.5), pendingOp(22)], 22n)).toBe(23n);
    });

    it("handles a large pending sequence without throwing (fixed-point, not exponential)", () => {
      // BigNumber(1e21).toString() is "1e+21", which BigInt() cannot parse; .toFixed() must be used.
      expect(nextSequenceWithPending([pendingOp(1e21)], 5n)).toBe(1000000000000000000001n);
    });
  });

  describe("adaptCoreOperationToLiveOperation family extras", () => {
    // Kept as a precise `CoreOperation` cast rather than `as any`.
    const coreOperation: CoreOperation = {
      id: "op1",
      asset: { type: "native" },
      type: "FREEZE",
      value: BigInt(100),
      senders: ["TSender"],
      recipients: ["TRecipient"],
      tx: {
        hash: "hash1",
        fees: BigInt(1),
        block: {
          hash: "blockhash1",
          height: 1,
          time: new Date("2026-01-01"),
        },
        date: new Date("2026-01-01"),
        failed: false,
      },
      details: { ledgerOpType: "FREEZE", familyExtra: { frozenAmount: "42", votes: [] } },
    };

    it("lands the family's own extras bag flat beside the framework's keys", () => {
      const operation = adaptCoreOperationToLiveOperation("accountId", coreOperation);

      expect(operation.extra).toEqual({
        ledgerOpType: "FREEZE",
        frozenAmount: "42",
        votes: [],
      });
    });

    it("revives the bag through the family's `fromOperationExtraRaw` when one is given", () => {
      const operation = adaptCoreOperationToLiveOperation("accountId", coreOperation, extraRaw => {
        const { frozenAmount, ...rest } = extraRaw as { frozenAmount: string };
        return { ...rest, frozenAmount: new BigNumber(frozenAmount) };
      });

      expect((operation.extra as Record<string, unknown>).frozenAmount).toStrictEqual(
        new BigNumber(42),
      );
    });

    it("never lets the family shadow a framework-owned extra", () => {
      // Including `memo`, which the framework writes only when the coin module supplies one. The
      // reviver spreads its input, so this also pins the strip as running after it.
      const operation = adaptCoreOperationToLiveOperation(
        "accountId",
        {
          ...coreOperation,
          details: {
            ledgerOpType: "FREEZE",
            familyExtra: { ledgerOpType: "HIJACKED", internal: true, memo: "hijacked" },
          },
        },
        extraRaw => ({ ...(extraRaw as Record<string, unknown>) }),
      );
      const extra = operation.extra as Record<string, unknown>;

      expect(extra.ledgerOpType).toBe("FREEZE");
      expect(extra.internal).toBeUndefined();
      expect(extra.memo).toBeUndefined();
    });

    it("leaves the framework's own keys alone when the coin module sends no family bag", () => {
      const operation = adaptCoreOperationToLiveOperation("accountId", {
        ...coreOperation,
        details: { ledgerOpType: "FREEZE" },
      });

      expect(operation.extra).toEqual({ ledgerOpType: "FREEZE" });
    });

    it("normalises bigint/BigNumber inside familyExtra so the persisted operation stays JSON-safe", () => {
      const operation = adaptCoreOperationToLiveOperation("accountId", {
        ...coreOperation,
        details: {
          ledgerOpType: "FREEZE",
          familyExtra: {
            frozenAmount: 42n,
            reward: new BigNumber(1000),
            huge: new BigNumber("1e21"),
            votes: ["v1"],
          },
        },
      } as CoreOperation);

      expect(() => JSON.stringify(operation)).not.toThrow();
      expect(operation.extra).toEqual({
        ledgerOpType: "FREEZE",
        frozenAmount: "42",
        reward: "1000",
        huge: "1000000000000000000000",
        votes: ["v1"],
      });
    });

    it("normalises familyExtra exactly as a JSON round-trip would", () => {
      const operation = adaptCoreOperationToLiveOperation("accountId", {
        ...coreOperation,
        details: {
          ledgerOpType: "FREEZE",
          familyExtra: {
            claimedAt: new Date("2026-01-01T00:00:00.000Z"), // toJSON -> ISO string
            keep: "x",
            ok: true,
            fn: () => {}, // dropped
            sym: Symbol("s"), // dropped
            bad: NaN, // -> null
            gone: undefined, // dropped
            seq: [1, undefined, NaN, "x"], // holes -> null, length preserved
          },
        },
      } as CoreOperation);

      expect(operation.extra).toEqual({
        ledgerOpType: "FREEZE",
        claimedAt: "2026-01-01T00:00:00.000Z",
        keep: "x",
        ok: true,
        bad: null,
        seq: [1, null, null, "x"],
      });
    });

    it("maps each optional operation detail onto its framework extra key", () => {
      const operation = adaptCoreOperationToLiveOperation("accountId", {
        ...coreOperation,
        tx: { ...coreOperation.tx, feesPayer: "TFeePayer" },
        details: {
          ledgerOpType: "FREEZE",
          assetAmount: "500",
          assetSenders: ["TAssetSender"],
          assetRecipients: ["TAssetRecipient"],
          parentSenders: ["TParentSender"],
          parentRecipients: ["TParentRecipient"],
          memo: "a memo",
          internal: true,
          stake: { address: "TValidator", amount: 2_500n },
        },
      } as CoreOperation);

      expect(operation.extra).toEqual({
        ledgerOpType: "FREEZE",
        assetAmount: "500",
        assetSenders: ["TAssetSender"],
        assetRecipients: ["TAssetRecipient"],
        parentSenders: ["TParentSender"],
        parentRecipients: ["TParentRecipient"],
        memo: "a memo",
        internal: true,
        feePayer: "TFeePayer",
        stake: { address: "TValidator", amount: new BigNumber(2_500) },
      });
      // parentSenders/parentRecipients also stand in for the operation's own senders/recipients.
      expect(operation.senders).toEqual(["TParentSender"]);
      expect(operation.recipients).toEqual(["TParentRecipient"]);
    });
  });

  describe("framework extra serialization", () => {
    describe("frameworkExtraToRaw", () => {
      it("returns only the converted stake, never the rest of the bag", () => {
        const converted = frameworkExtraToRaw({
          ledgerOpType: "FREEZE",
          stake: { address: "validator", amount: new BigNumber(2_500) },
        }) as Record<string, unknown>;

        expect(converted).toEqual({ stake: { address: "validator", amount: "2500" } });
      });

      it("returns undefined when there is nothing of its own to convert", () => {
        expect(frameworkExtraToRaw({ ledgerOpType: "FREEZE" })).toBeUndefined();
        expect(frameworkExtraToRaw(undefined)).toBeUndefined();
        expect(frameworkExtraToRaw("not-a-bag")).toBeUndefined();
      });

      it("leaves a stake.amount it did not write alone rather than coercing it", () => {
        expect(frameworkExtraToRaw({ stake: { address: "v", amount: 2500 } })).toBeUndefined();
        expect(frameworkExtraToRaw({ stake: { address: "v", amount: "2500" } })).toBeUndefined();
      });
    });

    describe("frameworkExtraFromRaw", () => {
      it("revives the stake amount as a BigNumber", () => {
        const revived = frameworkExtraFromRaw({
          stake: { address: "validator", amount: "2500" },
        }) as Record<string, any>;

        expect(revived).toEqual({
          stake: { address: "validator", amount: new BigNumber(2_500) },
        });
      });

      it("returns undefined for an amount that is not a persisted string", () => {
        expect(frameworkExtraFromRaw({ stake: { address: "v", amount: 2500 } })).toBeUndefined();
        expect(frameworkExtraFromRaw({ ledgerOpType: "FREEZE" })).toBeUndefined();
        expect(frameworkExtraFromRaw(undefined)).toBeUndefined();
      });
    });

    describe("mergeExtra", () => {
      it("layers passthrough, then the family, then the framework's own keys", () => {
        expect(
          mergeExtra({ memo: "kept", frozen: 1, stake: "raw" }, { frozen: 2 }, { stake: "owned" }),
        ).toEqual({ memo: "kept", frozen: 2, stake: "owned" });
      });

      it("keeps the passthrough when the family maps nothing", () => {
        expect(mergeExtra({ memo: "kept" }, undefined, undefined)).toEqual({ memo: "kept" });
      });

      it("falls back to the family's result when the passthrough is not a bag", () => {
        expect(mergeExtra(undefined, { frozen: 1 }, undefined)).toEqual({ frozen: 1 });
        expect(mergeExtra(undefined, undefined, undefined)).toBeUndefined();
      });

      it("creates own properties, so a __proto__ key cannot reach the prototype", () => {
        const merged = mergeExtra({}, JSON.parse('{"__proto__":{"polluted":true}}'), undefined);

        expect(Object.getPrototypeOf(merged)).toBe(Object.prototype);
        expect(({} as Record<string, unknown>).polluted).toBeUndefined();
      });
    });
  });

  describe("isOperationType", () => {
    it.each([
      "IN",
      "OUT",
      "FEES",
      "NONE",
      "DELEGATE",
      "DELEGATE_VOTE",
      "NFT_IN",
      "STAKE",
      "TOP_UP_NEURON",
    ])("returns true for known type %s", type => {
      expect(isOperationType(type)).toBe(true);
    });

    it.each(["", "in", "CLAIM_REWARD", "transfer", "unknown_type"])(
      "returns false for unknown string %s",
      type => {
        expect(isOperationType(type)).toBe(false);
      },
    );
  });
});

const operationOf = (hash: string, type: string, accountId = "acc") =>
  ({ id: `${accountId}-${hash}-${type}`, accountId, hash, type }) as any;

describe("withDistinctOperationIds", () => {
  it("keeps the first id and numbers each repeat of an account, transaction and type", () => {
    expect(
      withDistinctOperationIds([
        operationOf("h1", "IN"),
        operationOf("h1", "IN"),
        operationOf("h1", "OUT"),
        operationOf("h2", "IN"),
        operationOf("h1", "IN"),
      ]).map(({ id }) => id),
    ).toEqual(["acc-h1-IN", "acc-h1-IN-i1", "acc-h1-OUT", "acc-h2-IN", "acc-h1-IN-i2"]);
  });

  it("leaves operations of other accounts apart", () => {
    expect(
      withDistinctOperationIds([operationOf("h1", "IN", "a"), operationOf("h1", "IN", "b")]).map(
        ({ id }) => id,
      ),
    ).toEqual(["a-h1-IN", "b-h1-IN"]);
  });
});

describe("toTransferFeeFromUnknown", () => {
  const fee = {
    maxTransferFee: 1,
    transferFee: 2,
    feePercent: 3,
    feeBps: 4,
    transferAmountIncludingFee: 5,
    transferAmountExcludingFee: 6,
  };

  it("accepts a fee whose fields are all numbers", () => {
    expect(toTransferFeeFromUnknown(fee)).toBe(fee);
  });

  it.each([
    null,
    undefined,
    42,
    "fee",
    {},
    { ...fee, feeBps: "4" },
    { ...fee, transferFee: NaN },
    { ...fee, maxTransferFee: Infinity },
  ])("rejects %p", (value: unknown) => {
    expect(toTransferFeeFromUnknown(value)).toBeUndefined();
  });
});

const account = {
  balance: new BigNumber(10_000),
  spendableBalance: new BigNumber(10_000),
  freshAddress: "owner",
  stakingResources: {
    delegations: [
      {
        positionId: "stake-acc-1",
        validatorAddress: "vote-acc",
        amount: new BigNumber(1_000),
        pendingRewards: new BigNumber(0),
        status: "bonded",
        activeAmount: new BigNumber(1_000),
        lockedReserve: new BigNumber(2_282_880),
        canStake: true,
        canWithdraw: true,
      },
    ],
    unbondings: [
      {
        positionId: "stake-acc-2",
        validatorAddress: "",
        amount: new BigNumber(500),
        completionDate: new Date(0),
        status: "withdrawable",
        canWithdraw: false,
      },
    ],
  },
} as unknown as Account;

describe("extractBalances", () => {
  describe("pool rows of a partitioned account", () => {
    const delegation = {
      positionId: "stake-1",
      validatorAddress: "validator",
      amount: new BigNumber(30),
      pendingRewards: new BigNumber(0),
      status: "bonded",
    };
    const native = { type: "native" as const };
    const partitioned = (pendingOperations: unknown[] = []) => {
      const balances = toAccountPoolRows(
        [
          { value: 70n, asset: native, pool: "public" },
          { value: 40n, asset: native, private: true },
        ],
        [{ value: 30n, locked: 30n, asset: native, stake: { uid: "stake-1" } } as any],
      );
      return {
        balance: new BigNumber(140),
        spendableBalance: new BigNumber(110),
        freshAddress: "owner",
        balances,
        pendingOperations,
        stakingResources: { delegations: [delegation], unbondings: [] },
      } as unknown as Account;
    };

    it("takes the folded stake out of the public row before appending the stake entry", () => {
      const rows = extractBalances(partitioned(), undefined, true);

      expect(rows).toEqual([
        { value: 70n, asset: native, pool: "public" },
        { value: 40n, asset: native, private: true },
        expect.objectContaining({ value: 30n, locked: 30n, stake: expect.anything() }),
      ]);
      expect(rows.reduce((sum, row) => sum + row.value, 0n)).toBe(140n);
    });

    it("adds the pending spend once, on the liquid part of the public row", () => {
      const pending = { type: "OUT", value: new BigNumber(10), fee: new BigNumber(1) };
      const [publicRow] = extractBalances(partitioned([pending]), undefined, true);

      expect(publicRow).toEqual({ value: 70n, locked: 11n, asset: native, pool: "public" });
    });
  });

  it("reconstructs the staking positions the account carries", () => {
    const [native, delegation, unbonding] = extractBalances(account);

    expect(native.stake).toBeUndefined();
    expect(native.value).toBe(10_000n);

    expect(delegation.stake).toMatchObject({
      uid: "stake-acc-1",
      state: "active",
      delegate: "vote-acc",
      amount: 1_000n,
      details: { activeAmount: 1_000, lockedReserve: 2_282_880, canStake: true, canWithdraw: true },
    });

    expect(unbonding.stake).toMatchObject({ uid: "stake-acc-2", state: "withdrawable" });
    expect(unbonding.stake?.delegate).toBeUndefined();
  });

  it("carries an amount too large for a double as a string, not a rounded number", () => {
    const huge = new BigNumber("9007199254740993"); // Number.MAX_SAFE_INTEGER + 2
    const [, delegation] = extractBalances({
      balance: new BigNumber(10_000),
      spendableBalance: new BigNumber(10_000),
      freshAddress: "owner",
      stakingResources: {
        delegations: [
          {
            positionId: "stake-acc-1",
            validatorAddress: "vote-acc",
            amount: huge,
            pendingRewards: new BigNumber(0),
            status: "bonded",
            activeAmount: huge,
          },
        ],
        unbondings: [],
      },
    } as unknown as Account);

    expect(delegation.stake?.details?.activeAmount).toBe("9007199254740993");
    expect(optionalNumeric(delegation.stake?.details?.activeAmount)?.toFixed()).toBe(
      "9007199254740993",
    );
  });

  it("counts the rent-exempt reserve in the position's value, not in its delegated amount", () => {
    const [, delegation] = extractBalances(account);

    expect(delegation.value).toBe(1_000n + 2_282_880n);
    expect(delegation.stake?.amount).toBe(1_000n);
  });

  it("returns only the native balance for an account with no staking resources", () => {
    expect(extractBalances({ ...account, stakingResources: undefined } as Account)).toHaveLength(1);
  });

  describe("with a stake account that holds lamports outside the wallet account", () => {
    const stakedAccount = {
      balance: new BigNumber(3_002_282_880),
      spendableBalance: new BigNumber(999_099_120),
      freshAddress: "owner",
      stakingResources: {
        delegations: [
          {
            positionId: "stake-acc-1",
            validatorAddress: "vote-acc",
            amount: new BigNumber(2_000_000_000),
            pendingRewards: new BigNumber(0),
            status: "bonded",
            activeAmount: new BigNumber(2_000_000_000),
            lockedReserve: new BigNumber(2_282_880),
          },
        ],
        unbondings: [],
      },
    } as unknown as Account;

    it("keeps the total on the first native entry and repeats the stake when the native balance is not partitioned", () => {
      expect(extractBalances(stakedAccount)).toEqual([
        { value: 3_002_282_880n, locked: 2_003_183_760n, asset: { type: "native" } },
        expect.objectContaining({ value: 2_002_282_880n, stake: expect.anything() }),
      ]);
    });

    it("carves the stake out of the first native entry when the native balance is partitioned", () => {
      expect(extractBalances(stakedAccount, undefined, true)).toEqual([
        { value: 1_000_000_000n, locked: 900_880n, asset: { type: "native" } },
        expect.objectContaining({
          value: 2_002_282_880n,
          locked: 2_002_282_880n,
          stake: expect.anything(),
        }),
      ]);
    });

    it("leaves an account that carries staking positions instead of staking resources untouched, as Tezos is", () => {
      const tezosAccount = {
        balance: new BigNumber(1_000),
        spendableBalance: new BigNumber(600),
        freshAddress: "owner",
        stakingPositions: [{ positionId: "delegation-1", amount: new BigNumber(400) }],
      } as unknown as Account;

      expect(extractBalances(tezosAccount, undefined, true)).toEqual(extractBalances(tezosAccount));
      expect(extractBalances(tezosAccount, undefined, true)).toEqual([
        { value: 1_000n, locked: 400n, asset: { type: "native" } },
      ]);
    });

    const getHeldNativeAmount = (position: StakingDelegation | StakingUnbonding) =>
      position.activeAmount && position.inactiveAmount
        ? position.activeAmount.plus(position.inactiveAmount).plus(position.lockedReserve ?? 0)
        : position.amount.plus(position.lockedReserve ?? 0);

    it.each([
      [
        "active, with rewards above the delegation",
        "delegations",
        "bonded",
        2_000_000_000,
        2_000_000_000,
        5_000_000,
      ],
      ["activating", "delegations", "activating", 1_000_000_000, 300_000_000, 700_000_000],
      ["deactivating", "unbondings", "deactivating", 500_000_000, 500_000_000, 0],
      ["inactive", "unbondings", "withdrawable", 0, 0, 3_000_000_000],
    ])(
      "rebuilds the lamports of a %s stake account exactly",
      (_state, list, status, amount, active, inactive) => {
        const account = {
          balance: new BigNumber(1_000_000_000 + active + inactive + 2_282_880),
          spendableBalance: new BigNumber(999_099_120),
          freshAddress: "owner",
          stakingResources: {
            delegations: [],
            unbondings: [],
            [list]: [
              {
                positionId: "stake-acc-1",
                validatorAddress: "vote-acc",
                amount: new BigNumber(amount),
                pendingRewards: new BigNumber(0),
                completionDate: new Date(0),
                status,
                activeAmount: new BigNumber(active),
                inactiveAmount: new BigNumber(inactive),
                lockedReserve: new BigNumber(2_282_880),
              },
            ],
          },
        } as unknown as Account;

        expect(extractBalances(account, undefined, true, getHeldNativeAmount)).toEqual([
          { value: 1_000_000_000n, locked: 900_880n, asset: { type: "native" } },
          expect.objectContaining({
            value: BigInt(active + inactive + 2_282_880),
            locked: BigInt(active + inactive + 2_282_880),
          }),
        ]);
      },
    );

    it("keeps the native entries adding up to the account balance and spendable once partitioned", () => {
      const natives = extractBalances(stakedAccount, undefined, true, getHeldNativeAmount);

      expect(natives.reduce((total, entry) => total + entry.value, 0n)).toBe(3_002_282_880n);
      expect(natives.reduce((total, entry) => total + entry.value - (entry.locked ?? 0n), 0n)).toBe(
        999_099_120n,
      );
    });
  });
});

describe("isNftCoreOp and isIncomingCoreOp", () => {
  function coreOperation(type: string, ledgerOpType?: unknown): CoreOperation {
    return {
      id: "0xhash",
      type,
      value: 1n,
      asset: { type: "native" },
      senders: [],
      recipients: [],
      details: ledgerOpType === undefined ? undefined : { ledgerOpType },
      tx: {
        hash: "0xhash",
        block: { height: 1, hash: "0xblock", time: new Date(0) },
        fees: 0n,
        date: new Date(0),
        failed: false,
      },
    };
  }

  it.each([
    ["NFT_IN", coreOperation("IN", "NFT_IN"), true],
    ["NFT_OUT", coreOperation("OUT", "NFT_OUT"), true],
    ["an NFT type without ledgerOpType", coreOperation("NFT_IN"), false],
    ["a ledgerOpType that is not an NFT", coreOperation("IN", "IN"), false],
    ["a ledgerOpType that is not a string", coreOperation("IN", 42), false],
    ["no details", coreOperation("OUT"), false],
  ])("isNftCoreOp answers for %s", (_name, operation, expected) => {
    expect(isNftCoreOp(operation)).toBe(expected);
  });

  it.each([
    ["type IN without ledgerOpType", coreOperation("IN"), true],
    ["type OUT without ledgerOpType", coreOperation("OUT"), false],
    ["ledgerOpType IN on another type", coreOperation("CONTRACT_CALL", "IN"), true],
    ["ledgerOpType OUT on type IN", coreOperation("IN", "OUT"), false],
    ["a ledgerOpType that is not a string on type IN", coreOperation("IN", 42), true],
    ["NFT_IN", coreOperation("IN", "NFT_IN"), false],
  ])("isIncomingCoreOp answers for %s", (_name, operation, expected) => {
    expect(isIncomingCoreOp(operation)).toBe(expected);
  });
});
