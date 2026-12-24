import BigNumber from "bignumber.js";
import type { CeloValidatorGroup } from "../../types/types";
import {
  accountFixture,
  accountWithTokenAccountFixture,
  transactionFixture,
  tokenTransactionFixture,
  transactionWithUsdcFeeFixture,
  tokenTransactionWithUsdcFeeFixture,
  usdcTokenAccount,
} from "../../bridge/fixtures";
import { makeGetTransactionStatus } from "../../bridge/getTransactionStatus";
import { CeloInvalidConfigError } from "../../errors";
import { celoCoinConfig, createMockContext } from "../../fixtures/config";

const mockGetCurrentCeloPreloadData = jest.fn(() => ({
  validatorGroups: [] as CeloValidatorGroup[],
}));

jest.mock("../../bridge/preload", () => ({
  getCurrentCeloPreloadData: () => mockGetCurrentCeloPreloadData(),
}));

// readContract is dispatched by functionName: `isBlocked` (the epoch-processing
// probe) defaults to false; every other read (e.g. getAccountNonvotingLockedGold)
// returns a balance. Tests override mockReadContract to simulate a blocked epoch.
const defaultReadContract = async ({ functionName }: { functionName?: string }) =>
  functionName === "isBlocked" ? false : BigInt(100);
const mockReadContract = jest.fn<Promise<unknown>, [{ functionName?: string }]>(
  defaultReadContract,
);

jest.mock("../../network/client", () => ({
  getCeloClient: jest.fn(() => ({
    readContract: (args: { functionName?: string }) => mockReadContract(args),
  })),
}));

jest.mock("../../network/registry", () => ({
  getRegistryAddressFor: jest.fn(
    async (_config: unknown, _name: string) => "0x0000000000000000000000000000000000001d00",
  ),
}));

describe("getTransactionStatus", () => {
  const getTransactionStatus = makeGetTransactionStatus(createMockContext());

  it("should return an InvalidAddressBecauseDestinationIsAlsoSource error in case the recipient is also the sender", async () => {
    const transactionStatus = await getTransactionStatus(
      { ...accountFixture, balance: BigNumber(123), spendableBalance: BigNumber(123) },
      {
        ...transactionFixture,
        recipient: accountFixture.freshAddress,
        fees: BigNumber(2),
      },
    );

    expect(transactionStatus.errors["recipient"].name).toEqual(
      "InvalidAddressBecauseDestinationIsAlsoSource",
    );
    expect(transactionStatus.errors).not.toHaveProperty("fees");
    expect(transactionStatus.errors).not.toHaveProperty("amount");
    expect(Object.keys(transactionStatus.warnings).length).toEqual(0);
  });

  it("should return an FeeNotLoaded error in case the transaction is missing fees", async () => {
    const transactionStatus = await getTransactionStatus(
      { ...accountFixture, balance: BigNumber(123), spendableBalance: BigNumber(123) },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
      },
    );

    expect(transactionStatus.errors["fees"].name).toEqual("FeeNotLoaded");
    expect(transactionStatus.errors).not.toHaveProperty("recipient");
    expect(transactionStatus.errors).not.toHaveProperty("amount");
    expect(Object.keys(transactionStatus.warnings).length).toEqual(0);
  });

  it("should return NotEnoughBalance for send when totalSpent exceeds totalSpendableBalance", async () => {
    const transactionStatus = await getTransactionStatus(
      { ...accountFixture, balance: BigNumber(123), spendableBalance: BigNumber(123) },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        mode: "send",
        fees: BigNumber(2),
        amount: BigNumber(88888),
      },
    );

    expect(transactionStatus.errors["amount"].name).toEqual("NotEnoughBalance");
    expect(transactionStatus.errors).not.toHaveProperty("recipient");
    expect(transactionStatus.errors).not.toHaveProperty("fees");
    expect(Object.keys(transactionStatus.warnings).length).toEqual(0);
  });

  it("should return NotEnoughBalance for send when totalSpendableBalance is below estimated fees", async () => {
    const balanceBelowFees = new BigNumber(10);
    const estimatedFees = new BigNumber(24);

    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: balanceBelowFees,
        spendableBalance: balanceBelowFees,
      },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        mode: "send",
        useAllAmount: true,
        fees: estimatedFees,
      },
    );

    expect(transactionStatus.errors["amount"].name).toEqual("NotEnoughBalance");
  });

  it("should return an RecipientRequired error in case the transaction does not have a recipient address", async () => {
    const transactionStatus = await getTransactionStatus(
      { ...accountFixture, balance: BigNumber(123), spendableBalance: BigNumber(123) },
      {
        ...transactionFixture,
        recipient: "",
        fees: BigNumber(2),
      },
    );

    expect(transactionStatus.errors["recipient"].name).toEqual("RecipientRequired");
    expect(transactionStatus.errors).not.toHaveProperty("amount");
    expect(transactionStatus.errors).not.toHaveProperty("fees");
    expect(Object.keys(transactionStatus.warnings).length).toEqual(0);
  });

  it("should return an InvalidAddress error in case the transaction does not have a valid recipient address", async () => {
    const transactionStatus = await getTransactionStatus(
      { ...accountFixture, balance: BigNumber(123), spendableBalance: BigNumber(123) },
      {
        ...transactionFixture,
        fees: BigNumber(2),
      },
    );

    expect(transactionStatus.errors["recipient"].name).toEqual("InvalidAddress");
    expect(transactionStatus.errors).not.toHaveProperty("amount");
    expect(transactionStatus.errors).not.toHaveProperty("fees");
    expect(Object.keys(transactionStatus.warnings).length).toEqual(0);
  });

  it("should return a CeloAllFundsWarning warning in case of a send or lock transaction is using all the balance above the safety buffer", async () => {
    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: BigNumber(10000000000000000),
        spendableBalance: BigNumber(10000000000000000),
        celoResources: {
          ...accountFixture.celoResources,
          lockedBalance: BigNumber(44444),
        },
      },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        amount: BigNumber(9000000000000000),
        fees: BigNumber(2),
      },
    );

    expect(transactionStatus.warnings["amount"].name).toEqual("CeloAllFundsWarning");
    expect(transactionStatus.errors).not.toHaveProperty("amount");
    expect(transactionStatus.errors).not.toHaveProperty("fees");
    expect(transactionStatus.errors).not.toHaveProperty("recipient");
  });

  it("uses the configured fees safety buffer for the all funds warning", async () => {
    const getStatusWithSmallBuffer = makeGetTransactionStatus(
      createMockContext(() => ({
        ...celoCoinConfig,
        fees: { safetyBuffer: "1000" },
      })),
    );
    const account = {
      ...accountFixture,
      balance: BigNumber(10000000000000000),
      spendableBalance: BigNumber(10000000000000000),
      celoResources: {
        ...accountFixture.celoResources,
        lockedBalance: BigNumber(44444),
      },
    };
    const transaction = {
      ...transactionFixture,
      recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
      amount: BigNumber(9000000000000000),
      fees: BigNumber(2),
    };

    const defaultStatus = await getTransactionStatus(account, transaction);
    const configuredStatus = await getStatusWithSmallBuffer(account, transaction);

    expect(defaultStatus.warnings).toHaveProperty("amount");
    expect(configuredStatus.warnings).not.toHaveProperty("amount");
  });

  it("reads the fees safety buffer only for send and lock", async () => {
    const context = createMockContext(() => ({
      ...celoCoinConfig,
      fees: { safetyBuffer: "invalid" },
    }));
    const account = {
      ...accountFixture,
      balance: BigNumber(10000000000000000),
      spendableBalance: BigNumber(10000000000000000),
      celoResources: { ...accountFixture.celoResources, lockedBalance: BigNumber(44444) },
    };
    const transaction = {
      ...transactionFixture,
      recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
      fees: BigNumber(2),
      amount: BigNumber(1),
    };

    await expect(
      makeGetTransactionStatus(context)(account, { ...transaction, mode: "vote" }),
    ).resolves.toBeDefined();
    await expect(
      makeGetTransactionStatus(context)(account, { ...transaction, mode: "send" }),
    ).rejects.toThrow(CeloInvalidConfigError);
  });

  it("should not return any error or warning", async () => {
    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: BigNumber(10000000000000000),
        spendableBalance: BigNumber(10000000000000000),
        celoResources: {
          ...accountFixture.celoResources,
          lockedBalance: BigNumber(44444),
        },
      },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        fees: BigNumber(2),
        useAllAmount: true,
        mode: "vote",
      },
    );

    expect(transactionStatus.errors).not.toHaveProperty("amount");
    expect(transactionStatus.errors).not.toHaveProperty("fees");
    expect(transactionStatus.errors).not.toHaveProperty("recipient");
    expect(Object.keys(transactionStatus.warnings).length).toEqual(0);
  });

  it("should return an AmountRequired error", async () => {
    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: BigNumber(10000000000000000),
        spendableBalance: BigNumber(10000000000000000),
        celoResources: {
          ...accountFixture.celoResources,
          lockedBalance: BigNumber(44444),
        },
      },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        fees: BigNumber(2),
        amount: BigNumber(0),
      },
    );

    expect(transactionStatus.errors["amount"].name).toEqual("AmountRequired");
    expect(transactionStatus.errors).not.toHaveProperty("fees");
    expect(transactionStatus.errors).not.toHaveProperty("recipient");
    expect(Object.keys(transactionStatus.warnings).length).toEqual(0);
  });

  it("should return an NotEnoughBalance error for a vote transaction where the amount is higher than the total non-voting locked balance", async () => {
    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: BigNumber(10000000000000000),
        spendableBalance: BigNumber(10000000000000000),
        celoResources: {
          ...accountFixture.celoResources,
          lockedBalance: BigNumber(44444),
        },
      },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        fees: BigNumber(2),
        amount: BigNumber(200),
        mode: "vote",
      },
    );

    expect(transactionStatus.errors["amount"].name).toEqual("NotEnoughBalance");
    expect(transactionStatus.errors).not.toHaveProperty("fees");
    expect(transactionStatus.errors).not.toHaveProperty("recipient");
    expect(Object.keys(transactionStatus.warnings).length).toEqual(0);
  });

  it("should return an NotEnoughBalance error for a revoke transaction where the amount is higher than the total non-voting locked balance", async () => {
    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: BigNumber(10000000000000000),
        spendableBalance: BigNumber(10000000000000000),
        celoResources: {
          ...accountFixture.celoResources,
          lockedBalance: BigNumber(44444),
          votes: [
            {
              activatable: true,
              amount: BigNumber(109),
              index: 0,
              revokable: true,
              type: "active",
              validatorGroup: transactionFixture.recipient,
            },
          ],
        },
      },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        useAllAmount: true,
        fees: BigNumber(2),
        mode: "revoke",
      },
    );

    expect(transactionStatus.errors).not.toHaveProperty("amount");
    expect(transactionStatus.errors).not.toHaveProperty("fees");
    expect(transactionStatus.errors).not.toHaveProperty("recipient");
    expect(Object.keys(transactionStatus.warnings).length).toEqual(0);
  });

  it("should not return amount error for send when amount is less than gas fee", async () => {
    const twoCelo = new BigNumber(10).pow(18).times(2);
    const amountLessThanFee = new BigNumber(10);
    const gasFee = new BigNumber(24);

    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: twoCelo,
        spendableBalance: twoCelo,
      },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        mode: "send",
        amount: amountLessThanFee,
        fees: gasFee,
      },
    );

    expect(transactionStatus.errors).not.toHaveProperty("amount");
    expect(transactionStatus.totalSpent).toEqual(amountLessThanFee.plus(gasFee));
  });

  it("should not return amount error for send when amount is less than 1 CELO but greater than gas fee", async () => {
    const oneCelo = new BigNumber(10).pow(18);
    const pointOneCelo = new BigNumber(10).pow(17);
    const gasFee = new BigNumber(24);

    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: oneCelo,
        spendableBalance: oneCelo,
      },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        mode: "send",
        amount: pointOneCelo,
        fees: gasFee,
      },
    );

    expect(transactionStatus.errors).not.toHaveProperty("amount");
    expect(transactionStatus.estimatedFees).toEqual(gasFee);
  });

  it("should convert fees from 18 decimals to 6 decimals when using USDC fee currency", async () => {
    const feeInWei = new BigNumber("1000000000000000000"); // 1 CELO in Wei (18 decimals)
    const expectedFeeInUsdc = new BigNumber("1000000"); // 1 USDC in 6 decimals

    const transactionStatus = await getTransactionStatus(
      {
        ...accountWithTokenAccountFixture,
        balance: BigNumber(123),
        spendableBalance: BigNumber(123),
      },
      {
        ...transactionWithUsdcFeeFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        amount: BigNumber(10),
        fees: feeInWei,
      },
    );

    // Fees should be converted to 6 decimals for display
    expect(transactionStatus.estimatedFees).toEqual(expectedFeeInUsdc);
  });

  it("should calculate totalSpent correctly when paying fees in same currency (native CELO)", async () => {
    const amount = new BigNumber("1000000000000000000"); // 1 CELO
    const fees = new BigNumber("100000000000000000"); // 0.1 CELO
    const expectedTotalSpent = amount.plus(fees);

    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: BigNumber("10000000000000000000"),
        spendableBalance: BigNumber("10000000000000000000"),
      },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        amount,
        fees,
      },
    );

    expect(transactionStatus.totalSpent).toEqual(expectedTotalSpent);
  });

  it("should calculate totalSpent as just amount when paying fees in different currency", async () => {
    const amount = new BigNumber("1000000000000000000"); // 1 CELO
    const fees = new BigNumber("100000000000000000"); // 0.1 CELO in Wei

    const transactionStatus = await getTransactionStatus(
      {
        ...accountFixture,
        balance: BigNumber("10000000000000000000"),
        spendableBalance: BigNumber("10000000000000000000"),
      },
      {
        ...transactionWithUsdcFeeFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        amount,
        fees,
      },
    );

    // When paying fees in USDC, totalSpent should be just the amount (can't add different currencies)
    expect(transactionStatus.totalSpent).toEqual(amount);
  });

  it("should calculate totalSpent correctly for token transfer with fees paid in same token", async () => {
    const amount = new BigNumber("1000000"); // 1 USDC in 6 decimals
    const feeInWei = new BigNumber("100000000000000000"); // 0.1 USDC in Wei
    const feeInUsdc = new BigNumber("100000"); // 0.1 USDC in 6 decimals
    const expectedTotalSpent = amount.plus(feeInUsdc);

    const transactionStatus = await getTransactionStatus(accountWithTokenAccountFixture, {
      ...tokenTransactionWithUsdcFeeFixture,
      subAccountId: usdcTokenAccount.id, // Use USDC token account so fees are in same token
      recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
      amount,
      fees: feeInWei,
    });

    // Fees should be converted to 6 decimals and added to amount
    expect(transactionStatus.totalSpent).toEqual(expectedTotalSpent);
    expect(transactionStatus.estimatedFees).toEqual(feeInUsdc);
  });

  it("should keep fees in Wei (18 decimals) when no fee currency is specified", async () => {
    const feeInWei = new BigNumber("100000000000000000"); // 0.1 CELO in Wei

    const transactionStatus = await getTransactionStatus(
      { ...accountFixture, balance: BigNumber(123), spendableBalance: BigNumber(123) },
      {
        ...transactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        amount: BigNumber(10),
        fees: feeInWei,
      },
    );

    // Fees should remain in Wei when no fee currency is specified
    expect(transactionStatus.estimatedFees).toEqual(feeInWei);
  });

  it("should not warn about all funds spent for a token send, even with locked CELO", async () => {
    const transactionStatus = await getTransactionStatus(
      {
        ...accountWithTokenAccountFixture,
        celoResources: {
          ...accountWithTokenAccountFixture.celoResources,
          lockedBalance: BigNumber(44444),
        },
      },
      {
        ...tokenTransactionFixture,
        recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
        fees: BigNumber(2),
        useAllAmount: true,
      },
    );

    expect(transactionStatus.warnings).not.toHaveProperty("amount");
  });

  it("should handle token transfer with fees paid in different token (USDC)", async () => {
    const amount = new BigNumber("500000"); // 0.5 USDT in 6 decimals
    const feeInWei = new BigNumber("100000000000000000"); // 0.1 USDC in Wei
    const feeInUsdc = new BigNumber("100000"); // 0.1 USDC in 6 decimals

    const transactionStatus = await getTransactionStatus(accountWithTokenAccountFixture, {
      ...tokenTransactionFixture,
      feeCurrency: "0xceba9300f2b948710d2653dd7b07f33a8b32118c" as `0x${string}`,
      feeCurrencyUnwrapped: "0xceba9300f2b948710d2653dd7b07f33a8b32118c" as `0x${string}`,
      feeCurrencyAccountId: usdcTokenAccount.id,
      recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
      amount,
      fees: feeInWei,
    });

    // When sending USDT and paying with USDC, totalSpent should be just the USDT amount
    expect(transactionStatus.totalSpent).toEqual(amount);
    expect(transactionStatus.estimatedFees).toEqual(feeInUsdc);
    expect(transactionStatus.feeCurrencyAccountId).toEqual(usdcTokenAccount.id);
  });

  it("should return NotEnoughBalanceFees error when fee token balance is insufficient", async () => {
    const amount = new BigNumber("100000"); // 0.1 USDT in 6 decimals
    const feeInWei = new BigNumber("2000000000000000000000"); // 2000 USDC in Wei (18 decimals)

    const transactionStatus = await getTransactionStatus(accountWithTokenAccountFixture, {
      ...tokenTransactionFixture,
      subAccountId: "usdtTokenAccountId", // Use USDT account which has sufficient balance
      feeCurrency: "0xceba9300f2b948710d2653dd7b07f33a8b32118c" as `0x${string}`,
      feeCurrencyUnwrapped: "0xceba9300f2b948710d2653dd7b07f33a8b32118c" as `0x${string}`,
      feeCurrencyAccountId: usdcTokenAccount.id,
      recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
      amount,
      fees: feeInWei,
    });

    // Should return NotEnoughBalanceFees error since USDC balance is 1000 USDC but fee requires 2000 USDC
    expect(transactionStatus.errors["fees"].name).toEqual("NotEnoughBalanceFees");
    expect(transactionStatus.errors).not.toHaveProperty("amount");
  });

  it("treats token fee as same-token using feeCurrencyUnwrapped when feeCurrency is adapter", async () => {
    const transactionStatus = await getTransactionStatus(accountWithTokenAccountFixture, {
      ...tokenTransactionFixture,
      subAccountId: usdcTokenAccount.id,
      feeCurrency: "0x2F25deB3848C207fc8E0c34035B3Ba7fC157602B" as `0x${string}`,
      feeCurrencyUnwrapped: usdcTokenAccount.token.contractAddress as `0x${string}`,
      feeCurrencyAccountId: usdcTokenAccount.id,
      recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
      amount: new BigNumber("900000000"), // 900 USDC
      fees: new BigNumber("200000000000000000000"), // 200 USDC in wei precision
    });

    expect(transactionStatus.errors["amount"]?.name).toEqual("NotEnoughBalance");
  });

  describe("vote mode - CeloGroupNotVotable", () => {
    const voteAccount = {
      ...accountFixture,
      balance: BigNumber(10000000000000000),
      spendableBalance: BigNumber(10000000000000000),
      celoResources: {
        ...accountFixture.celoResources,
        nonvotingLockedBalance: BigNumber(100),
      },
    };
    const voteTransaction = {
      ...transactionFixture,
      mode: "vote" as const,
      recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
      fees: BigNumber(2),
      amount: BigNumber(50),
    };

    beforeEach(() => {
      mockGetCurrentCeloPreloadData.mockReset();
    });

    it("should return CeloGroupNotVotable when recipient is not in the preload validator groups list", async () => {
      mockGetCurrentCeloPreloadData.mockReturnValue({
        validatorGroups: [{ address: "0xOtherGroup", name: "Other", votes: BigNumber(0) }],
      });

      const status = await getTransactionStatus(voteAccount, voteTransaction);

      expect(status.errors["recipient"].name).toEqual("CeloGroupNotVotable");
    });

    it("should not return CeloGroupNotVotable when recipient is in the preload validator groups list", async () => {
      mockGetCurrentCeloPreloadData.mockReturnValue({
        validatorGroups: [
          { address: voteTransaction.recipient, name: "Eligible Group", votes: BigNumber(0) },
        ],
      });

      const status = await getTransactionStatus(voteAccount, voteTransaction);

      expect(status.errors).not.toHaveProperty("recipient");
    });

    it("should not return CeloGroupNotVotable when preload list is empty (preload not yet run)", async () => {
      mockGetCurrentCeloPreloadData.mockReturnValue({ validatorGroups: [] });

      const status = await getTransactionStatus(voteAccount, voteTransaction);

      expect(status.errors).not.toHaveProperty("recipient");
    });
  });

  describe("vote mode - epoch processing block (LIVE-32861)", () => {
    const voteAccount = {
      ...accountFixture,
      balance: BigNumber(10000000000000000),
      spendableBalance: BigNumber(10000000000000000),
      celoResources: {
        ...accountFixture.celoResources,
        nonvotingLockedBalance: BigNumber(100),
      },
    };
    const voteTransaction = {
      ...transactionFixture,
      mode: "vote" as const,
      recipient: "0x79D5A290D7ba4b99322d91b577589e8d0BF87072",
      fees: BigNumber(2),
      amount: BigNumber(50),
    };

    const blockedReadContract = async ({ functionName }: { functionName?: string }) =>
      functionName === "isBlocked" ? true : BigInt(100);

    beforeEach(() => {
      // Recipient is eligible so the votable check stays quiet; the probe reset
      // guards against a blocked implementation leaking from a previous test.
      mockGetCurrentCeloPreloadData.mockReturnValue({
        validatorGroups: [
          { address: voteTransaction.recipient, name: "Eligible Group", votes: BigNumber(0) },
        ],
      });
      mockReadContract.mockImplementation(defaultReadContract);
    });

    it("sets CeloEpochProcessingActive on amount when Election.isBlocked() is true", async () => {
      mockReadContract.mockImplementation(blockedReadContract);

      const status = await getTransactionStatus(voteAccount, voteTransaction);

      expect(status.errors["amount"].name).toEqual("CeloEpochProcessingActive");
    });

    it("does not set CeloEpochProcessingActive when Election.isBlocked() is false", async () => {
      const status = await getTransactionStatus(voteAccount, voteTransaction);

      expect(status.errors).not.toHaveProperty("amount");
    });

    it("takes precedence over NotEnoughBalance when the epoch is blocked", async () => {
      mockReadContract.mockImplementation(blockedReadContract);

      const status = await getTransactionStatus(voteAccount, {
        ...voteTransaction,
        amount: BigNumber(100000), // exceeds the non-voting locked balance (100)
      });

      expect(status.errors["amount"].name).toEqual("CeloEpochProcessingActive");
    });

    it("does not block when the isBlocked() probe fails transiently", async () => {
      mockReadContract.mockImplementation(async ({ functionName }: { functionName?: string }) => {
        if (functionName === "isBlocked") throw new Error("network error");
        return BigInt(100);
      });

      const status = await getTransactionStatus(voteAccount, voteTransaction);

      expect(status.errors).not.toHaveProperty("amount");
    });

    it("logs the failure of the isBlocked() probe", async () => {
      const error = new Error("network error");
      mockReadContract.mockImplementation(async ({ functionName }: { functionName?: string }) => {
        if (functionName === "isBlocked") throw error;
        return BigInt(100);
      });
      const logger = jest.fn();

      await makeGetTransactionStatus(createMockContext(undefined, logger))(
        voteAccount,
        voteTransaction,
      );

      expect(logger).toHaveBeenCalledWith("celo/getTransactionStatus", "isBlocked probe failed", {
        error,
      });
    });
  });

  describe("staking modes", () => {
    const recipient = "0x79D5A290D7ba4b99322d91b577589e8d0BF87072";
    const account = {
      ...accountFixture,
      balance: BigNumber("10000000000000000"),
      spendableBalance: BigNumber("10000000000000000"),
      celoResources: {
        ...accountFixture.celoResources,
        lockedBalance: BigNumber(44444),
      },
    };
    const accountWithVote = {
      ...account,
      celoResources: {
        ...account.celoResources,
        votes: [
          {
            activatable: true,
            amount: BigNumber(109),
            index: 0,
            revokable: true,
            type: "active" as const,
            validatorGroup: recipient,
          },
        ],
      },
    };
    const transaction = { ...transactionFixture, recipient, fees: BigNumber(2) };

    beforeEach(() => {
      mockReadContract.mockImplementation(defaultReadContract);
    });

    it("returns NotEnoughBalance for an unlock when the amount exceeds the non-voting locked balance", async () => {
      const status = await getTransactionStatus(account, {
        ...transaction,
        mode: "unlock",
        amount: BigNumber(200),
      });

      expect(status.errors["amount"].name).toEqual("NotEnoughBalance");
      expect(status.warnings).toEqual({});
    });

    it("returns no error for an unlock when the amount is within the non-voting locked balance", async () => {
      const status = await getTransactionStatus(account, {
        ...transaction,
        mode: "unlock",
        amount: BigNumber(50),
      });

      expect(status.errors).toEqual({});
      expect(status.warnings).toEqual({});
      expect(status.amount).toEqual(BigNumber(50));
      expect(status.totalSpent).toEqual(BigNumber(52));
    });

    it("returns AmountRequired for an unlock with a zero amount", async () => {
      const status = await getTransactionStatus(account, {
        ...transaction,
        mode: "unlock",
        amount: BigNumber(0),
      });

      expect(status.errors["amount"].name).toEqual("AmountRequired");
    });

    it("returns no error and the amount for a lock with a valid amount", async () => {
      const status = await getTransactionStatus(account, {
        ...transaction,
        mode: "lock",
        amount: BigNumber(5000),
      });

      expect(status.errors).toEqual({});
      expect(status.amount).toEqual(BigNumber(5000));
    });

    it("returns AmountRequired for a lock with a zero amount", async () => {
      const status = await getTransactionStatus(account, {
        ...transaction,
        mode: "lock",
        amount: BigNumber(0),
      });

      expect(status.errors["amount"].name).toEqual("AmountRequired");
    });

    it("returns NotEnoughBalance for a revoke when the amount exceeds the vote amount", async () => {
      const status = await getTransactionStatus(accountWithVote, {
        ...transaction,
        mode: "revoke",
        index: 0,
        amount: BigNumber(200),
      });

      expect(status.errors["amount"].name).toEqual("NotEnoughBalance");
    });

    it("returns no error for a revoke when the amount is within the vote amount", async () => {
      const status = await getTransactionStatus(accountWithVote, {
        ...transaction,
        mode: "revoke",
        index: 0,
        amount: BigNumber(100),
      });

      expect(status.errors).toEqual({});
      expect(status.amount).toEqual(BigNumber(100));
    });

    it("uses the voted amount when revoking with useAllAmount", async () => {
      const status = await getTransactionStatus(accountWithVote, {
        ...transaction,
        mode: "revoke",
        index: 0,
        useAllAmount: true,
        amount: BigNumber(0),
      });

      expect(status.amount).toEqual(BigNumber(109));
      expect(status.errors).toEqual({});
    });

    it("matches the revoke vote regardless of the recipient address casing", async () => {
      const lowercaseVoteAccount = {
        ...accountWithVote,
        celoResources: {
          ...accountWithVote.celoResources,
          votes: accountWithVote.celoResources.votes.map(vote => ({
            ...vote,
            validatorGroup: recipient.toLowerCase(),
          })),
        },
      };

      const status = await getTransactionStatus(lowercaseVoteAccount, {
        ...transaction,
        mode: "revoke",
        index: 0,
        useAllAmount: true,
        amount: BigNumber(0),
      });

      expect(status.amount).toEqual(BigNumber(109));
    });

    describe("withdraw", () => {
      const accountWithPendingWithdrawals = {
        ...account,
        spendableBalance: BigNumber(10),
        celoResources: {
          ...account.celoResources,
          pendingWithdrawals: [
            { value: BigNumber("6013619235567183811"), time: BigNumber(1), index: 1 },
            { value: BigNumber(500), time: BigNumber(2), index: 0 },
          ],
        },
      };
      const withdrawTransaction = {
        ...transaction,
        mode: "withdraw" as const,
        recipient: "",
        amount: BigNumber(0),
      };

      it.each([
        [1, "6013619235567183811"],
        [0, "500"],
        [undefined, "500"],
      ])(
        "returns the pending withdrawal the contract releases for index %s",
        async (index, value) => {
          const status = await getTransactionStatus(accountWithPendingWithdrawals, {
            ...withdrawTransaction,
            index,
          });

          expect(status.amount).toEqual(BigNumber(value));
        },
      );

      it("spends only the fees, even when the withdrawal exceeds the spendable balance", async () => {
        const status = await getTransactionStatus(accountWithPendingWithdrawals, {
          ...withdrawTransaction,
          index: 1,
        });

        expect(status.errors).toEqual({});
        expect(status.totalSpent).toEqual(BigNumber(2));
      });

      it("returns NotEnoughBalance when the spendable balance does not cover the fees", async () => {
        const status = await getTransactionStatus(accountWithPendingWithdrawals, {
          ...withdrawTransaction,
          index: 1,
          fees: BigNumber(11),
        });

        expect(status.errors.amount?.name).toBe("NotEnoughBalance");
      });

      it("returns a zero amount when the pending withdrawal is unknown", async () => {
        const status = await getTransactionStatus(accountWithPendingWithdrawals, {
          ...withdrawTransaction,
          index: 7,
        });

        expect(status.amount).toEqual(BigNumber(0));
        expect(status.errors).toEqual({});
      });
    });
  });
});
