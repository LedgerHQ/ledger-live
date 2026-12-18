import { Balance, TransactionIntent } from "@ledgerhq/coin-module-framework/api/types";
import BigNumber from "bignumber.js";
import * as network from "../network";
import type { AlgorandMemo } from "../types";
import { computeMinimumBalance } from "./common";
import { validateIntent } from "./validateIntent";
import { mockAlgorandContext } from "../test/context";

jest.mock("../network");
jest.mock("algosdk", () => ({
  isValidAddress: jest.fn().mockReturnValue(true),
}));

const mockGetAccount = network.getAccount as jest.MockedFunction<typeof network.getAccount>;

const holdOnChain = (assetCount: number) =>
  mockGetAccount.mockResolvedValue({
    balance: new BigNumber("0"),
    assets: Array.from({ length: assetCount }, (_, i) => ({
      assetId: String(i + 1),
      balance: new BigNumber("5"),
    })),
  });

describe("validateIntent", () => {
  const validSender = "SENDER_ADDRESS_AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";
  const validRecipient = "RECIPIENT_ADDRESS_BBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";

  const defaultBalances: Balance[] = [
    {
      value: 10000000n, // 10 ALGO
      asset: { type: "native" },
      locked: 100000n, // 0.1 ALGO minimum
    },
  ];

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetAccount.mockResolvedValue({
      balance: new BigNumber("1000000"),
      pendingRewards: new BigNumber("0"),
      assets: [],
    });
  });

  describe("recipient validation", () => {
    it("should error when recipient is empty", async () => {
      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: "",
        amount: 1000000n,
        asset: { type: "native" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances);

      expect(result.errors.recipient).not.toBeUndefined();
      expect(result.errors.recipient?.message).toBe("RecipientRequired");
    });

    it("should error when sender equals recipient", async () => {
      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validSender,
        amount: 1000000n,
        asset: { type: "native" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances);

      expect(result.errors.recipient).not.toBeUndefined();
      expect(result.errors.recipient?.message).toBe("InvalidAddressBecauseDestinationIsAlsoSource");
    });
  });

  describe("amount validation", () => {
    it("should error when amount is 0 and not useAllAmount", async () => {
      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 0n,
        asset: { type: "native" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances);

      expect(result.errors.amount).not.toBeUndefined();
      expect(result.errors.amount?.message).toBe("AmountRequired");
    });

    it("should error when amount exceeds spendable balance", async () => {
      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 100000000n, // 100 ALGO
        asset: { type: "native" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances, {
        value: 1000n,
      });

      expect(result.errors.amount).not.toBeUndefined();
      expect(result.errors.amount?.message).toBe("NotEnoughBalance");
    });

    it("should calculate max spendable when useAllAmount is true", async () => {
      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 0n,
        asset: { type: "native" },
        useAllAmount: true,
      };

      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances, {
        value: 1000n,
      });

      // 10 ALGO - 0.1 ALGO locked - 0.001 ALGO fees = 9.899 ALGO
      expect(result.amount).toBe(9899000n);
    });
  });

  describe("token transfer validation", () => {
    it("should error when token not found in account", async () => {
      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 100n,
        asset: { type: "asa", assetReference: "unknown_token" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances);

      expect(result.errors.amount).not.toBeUndefined();
      expect(result.errors.amount?.message).toBe("NotEnoughBalance");
    });

    it("should validate token transfer with sufficient balance", async () => {
      mockGetAccount.mockResolvedValue({
        balance: new BigNumber("1000000"),
        pendingRewards: new BigNumber("0"),
        assets: [{ assetId: "123", amount: new BigNumber("1000") }],
      });

      const balancesWithToken: Balance[] = [
        ...defaultBalances,
        {
          value: 1000n,
          asset: { type: "asa", assetReference: "123" },
        },
      ];

      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 500n,
        asset: { type: "asa", assetReference: "123" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, balancesWithToken, {
        value: 1000n,
      });

      expect(result.errors.amount).toBeUndefined();
      expect(result.errors.recipient).toBeUndefined();
    });

    it("should error when token balance is insufficient", async () => {
      mockGetAccount.mockResolvedValue({
        balance: new BigNumber("1000000"),
        pendingRewards: new BigNumber("0"),
        assets: [{ assetId: "123", amount: new BigNumber("100") }],
      });

      const balancesWithToken: Balance[] = [
        ...defaultBalances,
        {
          value: 100n,
          asset: { type: "asa", assetReference: "123" },
        },
      ];

      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 500n,
        asset: { type: "asa", assetReference: "123" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, balancesWithToken, {
        value: 1000n,
      });

      expect(result.errors.amount).not.toBeUndefined();
      expect(result.errors.amount?.message).toBe("NotEnoughBalance");
    });

    it("should error when recipient has not opted in to ASA token", async () => {
      mockGetAccount.mockResolvedValue({
        balance: new BigNumber("1000000"),
        pendingRewards: new BigNumber("0"),
        assets: [], // Recipient has no assets - not opted in
      });

      const balancesWithToken: Balance[] = [
        ...defaultBalances,
        {
          value: 1000n,
          asset: { type: "asa", assetReference: "123" },
        },
      ];

      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 500n,
        asset: { type: "asa", assetReference: "123" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, balancesWithToken, {
        value: 1000n,
      });

      expect(result.errors.recipient).not.toBeUndefined();
      expect(result.errors.recipient?.message).toBe("AlgorandASANotOptInInRecipient");
    });

    it("should error when recipient has opted in to different ASA token", async () => {
      mockGetAccount.mockResolvedValue({
        balance: new BigNumber("1000000"),
        pendingRewards: new BigNumber("0"),
        assets: [{ assetId: "456", amount: new BigNumber("1000") }], // Different token
      });

      const balancesWithToken: Balance[] = [
        ...defaultBalances,
        {
          value: 1000n,
          asset: { type: "asa", assetReference: "123" },
        },
      ];

      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 500n,
        asset: { type: "asa", assetReference: "123" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, balancesWithToken, {
        value: 1000n,
      });

      expect(result.errors.recipient).not.toBeUndefined();
      expect(result.errors.recipient?.message).toBe("AlgorandASANotOptInInRecipient");
    });

    it("rejects when the recipient lookup fails for an ASA transfer", async () => {
      mockGetAccount.mockRejectedValue(new Error("Too Many Requests"));

      const balancesWithToken: Balance[] = [
        ...defaultBalances,
        {
          value: 1000n,
          asset: { type: "asa", assetReference: "123" },
        },
      ];

      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 500n,
        asset: { type: "asa", assetReference: "123" },
        useAllAmount: false,
      };

      await expect(
        validateIntent(mockAlgorandContext, intent, balancesWithToken, { value: 1000n }),
      ).rejects.toThrow("Too Many Requests");
    });

    it("reports both a short token balance and a recipient that has not opted in", async () => {
      mockGetAccount.mockResolvedValue({ balance: new BigNumber("1000000"), assets: [] });

      const result = await validateIntent(
        mockAlgorandContext,
        {
          sender: validSender,
          recipient: validRecipient,
          amount: 5000n,
          asset: { type: "asa", assetReference: "123" },
        },
        [...defaultBalances, { value: 1000n, asset: { type: "asa", assetReference: "123" } }],
        { value: 1000n },
      );

      expect(result.errors.amount?.name).toBe("NotEnoughBalance");
      expect(result.errors.recipient?.name).toBe("AlgorandASANotOptInInRecipient");
    });

    it("reports a short token balance before a short fee balance", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        {
          sender: validSender,
          recipient: validRecipient,
          amount: 5000n,
          asset: { type: "asa", assetReference: "123" },
        },
        [
          { value: 100500n, asset: { type: "native" }, locked: 100000n },
          { value: 1000n, asset: { type: "asa", assetReference: "123" } },
        ],
        { value: 1000n },
      );

      expect(result.errors.amount?.name).toBe("NotEnoughBalance");
    });

    it("reports a token the account does not hold before a missing amount", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        {
          sender: validSender,
          recipient: validRecipient,
          amount: 0n,
          asset: { type: "asa", assetReference: "unknown_token" },
        },
        defaultBalances,
        { value: 1000n },
      );

      expect(result.errors.amount?.name).toBe("NotEnoughBalance");
    });
  });

  describe("new account validation", () => {
    it("rejects when the recipient lookup fails for a native transfer", async () => {
      mockGetAccount.mockRejectedValue(new Error("Too Many Requests"));

      await expect(
        validateIntent(
          mockAlgorandContext,
          {
            sender: validSender,
            recipient: validRecipient,
            amount: 50000n,
            asset: { type: "native" },
          },
          defaultBalances,
          { value: 1000n },
        ),
      ).rejects.toThrow("Too Many Requests");
    });

    it("reports insufficient funds rather than an inactive recipient", async () => {
      mockGetAccount.mockResolvedValue({ balance: new BigNumber("0"), assets: [] });

      const result = await validateIntent(
        mockAlgorandContext,
        {
          sender: validSender,
          recipient: validRecipient,
          amount: 50000n,
          asset: { type: "native" },
        },
        [{ value: 100000n, asset: { type: "native" }, locked: 100000n }],
        { value: 1000n },
      );

      expect(result.errors.amount?.name).toBe("NotEnoughBalance");
    });

    it("should error when sending less than minimum to new account", async () => {
      mockGetAccount.mockResolvedValue({
        balance: new BigNumber("0"),
        pendingRewards: new BigNumber("0"),
        assets: [],
      });

      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 50000n, // Less than 0.1 ALGO
        asset: { type: "native" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances, {
        value: 1000n,
      });

      expect(result.errors.amount).not.toBeUndefined();
      expect(result.errors.amount?.message).toBe("NotEnoughBalanceBecauseDestinationNotCreated");
    });
  });

  describe("memo validation", () => {
    it("should error when memo exceeds max size", async () => {
      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 1000000n,
        asset: { type: "native" },
        useAllAmount: false,
        memo: { type: "string", kind: "note", value: "a".repeat(2000) },
      };

      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances);

      expect(result.errors.transaction).not.toBeUndefined();
      expect(result.errors.transaction?.message).toBe("AlgorandMemoExceededSizeError");
    });
  });

  describe("result structure", () => {
    it("should return correct totalSpent for native transfer", async () => {
      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 1000000n,
        asset: { type: "native" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances, {
        value: 1000n,
      });

      expect(result.totalSpent).toBe(1001000n); // amount + fees
      expect(result.amount).toBe(1000000n);
      expect(result.estimatedFees).toBe(1000n);
    });

    it("should return correct totalSpent for token transfer", async () => {
      const balancesWithToken: Balance[] = [
        ...defaultBalances,
        {
          value: 1000n,
          asset: { type: "asa", assetReference: "123" },
        },
      ];

      const intent: TransactionIntent<AlgorandMemo> = {
        sender: validSender,
        recipient: validRecipient,
        amount: 500n,
        asset: { type: "asa", assetReference: "123" },
        useAllAmount: false,
      };

      const result = await validateIntent(mockAlgorandContext, intent, balancesWithToken, {
        value: 1000n,
      });

      expect(result.totalSpent).toBe(500n); // Only token amount, fees are in ALGO
    });
  });

  describe("intent type", () => {
    const sendIntent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      sender: validSender,
      recipient: validRecipient,
      amount: 1000000n,
      asset: { type: "native" },
    };

    it("validates an intent without a type as a send", async () => {
      const withoutType = await validateIntent(mockAlgorandContext, sendIntent, defaultBalances, {
        value: 1000n,
      });
      const withSendType = await validateIntent(
        mockAlgorandContext,
        { ...sendIntent, type: "send" },
        defaultBalances,
        { value: 1000n },
      );

      expect(withoutType).toEqual(withSendType);
    });

    it("throws on an unsupported intent type", async () => {
      await expect(
        validateIntent(mockAlgorandContext, { ...sendIntent, type: "stake" }, defaultBalances),
      ).rejects.toThrow("Unsupported Algorand intent type: stake");
    });
  });

  describe("opt-in", () => {
    const optIn: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "optIn",
      sender: validSender,
      recipient: validSender,
      amount: 0n,
      asset: { type: "asa", assetReference: "31566704", assetOwner: validSender },
    };

    it("accepts a zero-value self-transfer of an asset the account does not hold", async () => {
      const result = await validateIntent(mockAlgorandContext, optIn, defaultBalances, {
        value: 1000n,
      });

      expect(result.errors).toEqual({});
      expect(result.totalSpent).toBe(1000n);
      expect(mockGetAccount).toHaveBeenCalledWith(expect.anything(), validSender);
    });

    it("accepts an opt-in whose asset has the generic token type", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        { ...optIn, asset: { type: "token", assetReference: "31566704", assetOwner: validSender } },
        defaultBalances,
        { value: 1000n },
      );

      expect(result.errors).toEqual({});
    });

    it("rejects when the sender lookup fails", async () => {
      mockGetAccount.mockRejectedValue(new Error("Too Many Requests"));

      await expect(
        validateIntent(mockAlgorandContext, optIn, defaultBalances, { value: 1000n }),
      ).rejects.toThrow("Too Many Requests");
    });

    it("errors when the ALGO balance cannot cover the fees and the new minimum balance", async () => {
      const balances: Balance[] = [{ value: 200000n, asset: { type: "native" }, locked: 100000n }];

      const result = await validateIntent(mockAlgorandContext, optIn, balances, { value: 1000n });

      expect(result.errors.amount?.message).toBe("NotEnoughBalance");
    });

    it("errors when the memo is too long", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        { ...optIn, memo: { type: "string", kind: "note", value: "a".repeat(1025) } },
        defaultBalances,
        { value: 1000n },
      );

      expect(result.errors.transaction?.name).toBe("AlgorandMemoExceededSizeError");
    });

    it("errors when no asset is set", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        { ...optIn, asset: { type: "native" } },
        defaultBalances,
        { value: 1000n },
      );

      expect(result.errors.assetId?.name).toBe("AlgorandAssetIdNotSet");
    });

    it("errors when the token has no asset reference", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        {
          ...optIn,
          asset: {
            type: "token",
            assetReference: "",
            assetOwner: validSender,
          },
        },
        defaultBalances,
        { value: 1000n },
      );

      expect(result.errors.assetId?.name).toBe("AlgorandAssetIdNotSet");
    });

    it("still requires a recipient", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        { ...optIn, recipient: "" },
        defaultBalances,
        { value: 1000n },
      );

      expect(result.errors.recipient?.message).toBe("RecipientRequired");
    });

    it("errors when the recipient is not the sender", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        { ...optIn, recipient: validRecipient },
        defaultBalances,
        { value: 1000n },
      );

      expect(result.errors.recipient?.message).toBe("InvalidAddress");
    });

    describe("reserve for the new asset", () => {
      const fees = 1000n;
      const heldAsset: Balance = { value: 5n, asset: { type: "asa", assetReference: "1" } };
      const balancesWith = (value: bigint): Balance[] => [
        {
          value,
          asset: { type: "native" },
          locked: computeMinimumBalance(1),
        },
        heldAsset,
      ];
      beforeEach(() => holdOnChain(1));

      it("errors when the balance covers the current reserve but not the opt-in one", async () => {
        const result = await validateIntent(
          mockAlgorandContext,
          optIn,
          balancesWith(computeMinimumBalance(1) + fees),
          { value: fees },
        );

        expect(result.errors.amount?.message).toBe("NotEnoughBalance");
      });

      it("accepts a balance covering the opt-in reserve and the fee", async () => {
        const result = await validateIntent(
          mockAlgorandContext,
          optIn,
          balancesWith(computeMinimumBalance(1, true) + fees),
          { value: fees },
        );

        expect(result.errors).toEqual({});
      });

      it("errors when the balance is below the minimum and locked is capped at it", async () => {
        holdOnChain(3);
        const balanceBelowMinimum = computeMinimumBalance(3) - fees;

        const result = await validateIntent(
          mockAlgorandContext,
          optIn,
          [{ value: balanceBelowMinimum, asset: { type: "native" }, locked: balanceBelowMinimum }],
          { value: fees },
        );

        expect(result.errors.amount?.name).toBe("NotEnoughBalance");
      });

      it("keeps the funds locked by pending operations out of the opt-in reserve", async () => {
        holdOnChain(0);

        const result = await validateIntent(
          mockAlgorandContext,
          optIn,
          [{ value: 400000n, asset: { type: "native" }, locked: 350000n }],
          { value: fees },
        );

        expect(result.errors.amount?.name).toBe("NotEnoughBalance");
      });

      it("counts every asset held on chain, including those without a balance row", async () => {
        holdOnChain(2);

        const result = await validateIntent(
          mockAlgorandContext,
          optIn,
          [{ value: computeMinimumBalance(1, true) + fees, asset: { type: "native" } }],
          { value: fees },
        );

        expect(result.errors.amount?.name).toBe("NotEnoughBalance");
      });

      it("accepts a balance covering the opt-in reserve when locked is absent", async () => {
        const result = await validateIntent(
          mockAlgorandContext,
          optIn,
          [{ value: computeMinimumBalance(1, true) + fees, asset: { type: "native" } }],
          { value: fees },
        );

        expect(result.errors).toEqual({});
      });
    });
  });

  describe("token send without an asset id", () => {
    it("errors instead of validating it as a native send", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        {
          intentType: "transaction",
          type: "send",
          sender: validSender,
          recipient: validRecipient,
          amount: 1000000n,
          asset: { type: "asa", assetReference: "" },
        },
        defaultBalances,
        { value: 1000n },
      );

      expect(result.errors.assetId?.name).toBe("AlgorandAssetIdNotSet");
    });
  });

  describe("send max", () => {
    const fees = 1000n;
    const locked = 100000n;
    const maxIntent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: validSender,
      recipient: validRecipient,
      amount: 0n,
      asset: { type: "native" },
      useAllAmount: true,
    };

    it("errors when the balance only covers the reserve and the fee", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        maxIntent,
        [{ locked, value: locked + fees, asset: { type: "native" } }],
        { value: fees },
      );

      expect(result.errors.amount?.message).toBe("NotEnoughBalance");
      expect(result.amount).toBe(0n);
    });

    it("sends the one microalgo above the reserve and the fee", async () => {
      mockGetAccount.mockResolvedValue({
        balance: new BigNumber("1000000"),
        assets: [],
      });

      const result = await validateIntent(
        mockAlgorandContext,
        maxIntent,
        [
          {
            locked,
            value: locked + fees + 1n,
            asset: { type: "native" },
          },
        ],
        { value: fees },
      );

      expect(result.errors.amount).toBeUndefined();
      expect(result.amount).toBe(1n);
    });
  });

  describe("fee too high", () => {
    it("warns on a native send whose fee is more than a tenth of the amount", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        {
          intentType: "transaction",
          type: "send",
          sender: validSender,
          recipient: validRecipient,
          amount: 9999n,
          asset: { type: "native" },
        },
        defaultBalances,
        { value: 1000n },
      );

      expect(result.warnings.feeTooHigh?.message).toBe("FeeTooHigh");
      expect(result.errors).toEqual({});
    });

    it("does not warn on a token send", async () => {
      mockGetAccount.mockResolvedValue({
        balance: new BigNumber("1000000"),
        assets: [{ assetId: "123", balance: new BigNumber("0") }],
      });

      const result = await validateIntent(
        mockAlgorandContext,
        {
          intentType: "transaction",
          type: "send",
          sender: validSender,
          recipient: validRecipient,
          amount: 9999n,
          asset: { type: "asa", assetReference: "123" },
        },
        [...defaultBalances, { value: 10000n, asset: { type: "asa", assetReference: "123" } }],
        { value: 1000n },
      );

      expect(result.warnings).toEqual({});
      expect(result.errors).toEqual({});
    });
  });

  describe("token send fees", () => {
    it("errors when the native balance cannot pay the fee", async () => {
      const result = await validateIntent(
        mockAlgorandContext,
        {
          intentType: "transaction",
          type: "send",
          sender: validSender,
          recipient: validRecipient,
          amount: 500n,
          asset: { type: "asa", assetReference: "123" },
        },
        [
          {
            value: 100500n,
            asset: { type: "native" },
            locked: 100000n,
          },
          { value: 1000n, asset: { type: "asa", assetReference: "123" } },
        ],
        { value: 1000n },
      );

      expect(result.errors.amount?.message).toBe("NotEnoughBalanceInParentAccount");
    });
  });

  describe("fee too low", () => {
    const intent: TransactionIntent<AlgorandMemo> = {
      intentType: "transaction",
      type: "send",
      sender: validSender,
      recipient: validRecipient,
      amount: 1000000n,
      asset: { type: "native" },
    };

    it("errors on a fee below the protocol minimum", async () => {
      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances, {
        value: 999n,
      });

      expect(result.errors.fees?.message).toBe("FeeTooLow");
    });

    it("accepts the protocol minimum", async () => {
      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances, {
        value: 1000n,
      });

      expect(result.errors.fees).toBeUndefined();
    });

    it("reports a zero fee as not loaded, as for a transaction that was never prepared", async () => {
      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances, {
        value: 0n,
      });

      expect(result.errors.fees?.message).toBe("FeeNotLoaded");
    });

    it("raises no fee error when no fee is passed", async () => {
      const result = await validateIntent(mockAlgorandContext, intent, defaultBalances);

      expect(result.errors.fees).toBeUndefined();
    });
  });
});
