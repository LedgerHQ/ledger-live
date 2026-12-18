import { FeeNotLoaded } from "@ledgerhq/ledger-wallet-framework/errors";
import { genericGetTransactionStatus } from "../getTransactionStatus";
import { genericPrepareTransaction } from "../prepareTransaction";
import { getCoinModuleApi } from "../api";
import { getBridgeApi } from "../bridge";
import { transactionToIntent } from "../utils";
import BigNumber from "bignumber.js";
import { GenericTransaction } from "../types";
import { setCryptoAssetsStore } from "@ledgerhq/ledger-wallet-framework/cryptoAssetsStore";
import { TokenCurrency } from "@domain/entity-currency-token";
import { decodeTokenAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { asCoinModule } from "./coinModuleStub";

// A listed currency: every step goes through the account module.
jest.mock("../account-module/config", () => ({
  ...jest.requireActual("../account-module/config"),
  isListedAccountModuleCurrency: () => true,
}));

jest.mock("../api", () => ({
  getCoinModuleApi: jest.fn(),
}));
jest.mock("../bridge", () => ({
  getBridgeApi: jest.fn(),
}));
jest.mock("@ledgerhq/ledger-wallet-framework/account/index", () => {
  const actual = jest.requireActual("@ledgerhq/ledger-wallet-framework/account/index");
  return {
    ...actual,
    decodeTokenAccountId: jest.fn(actual.decodeTokenAccountId),
  };
});

jest.mock("../utils", () => ({
  ...jest.requireActual("../utils"),
  transactionToIntent: jest.fn(),
  extractBalances: jest.fn(),
}));

describe("genericPrepareTransaction", () => {
  const account = {
    id: "test-account",
    address: "0xabc",
    currency: { id: "ethereum" },
  } as any;

  const baseTransaction = {
    amount: new BigNumber(100_000),
    fees: new BigNumber(500),
    recipient: "0xrecipient",
    family: "family",
  };

  beforeEach(() => {
    jest.clearAllMocks();
    setCryptoAssetsStore({
      findTokenById: () => Promise.resolve(undefined),
      findTokenByAddressInCurrency: async () => undefined,
      getTokensSyncHash: async () => "",
    });
    (transactionToIntent as jest.Mock).mockReturnValue({ mock: "intent" });
    (getBridgeApi as jest.Mock).mockResolvedValue({
      getAssetFromToken: jest.fn().mockReturnValue(undefined),
    });
  });

  it("updates fees if they differ", async () => {
    const newFee = new BigNumber(700);

    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({ value: newFee }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, { ...baseTransaction });

    expect((result as any).fees.toString()).toBe(newFee.toString());
    expect(transactionToIntent).toHaveBeenCalledWith(
      account,
      expect.objectContaining(baseTransaction),
      undefined,
      expect.any(Function), // craftTransactionData closure (framework v6)
      undefined,
    );
  });

  it("estimates fees and forwards memoType and memoValue fields to transactionToIntent", async () => {
    const fee = new BigNumber(100_000_000);
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({ value: fee }),
      }),
    );

    const txWithMemo = {
      amount: new BigNumber(2_500_000_000),
      fees: new BigNumber(1),
      recipient: "0xrecipient",
      family: "family",
      memoType: "transferId",
      memoValue: "42",
    };

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, txWithMemo as any);

    expect((result as any).fees.toString()).toBe(fee.toString());
    expect(transactionToIntent).toHaveBeenCalledTimes(1);
    expect(transactionToIntent).toHaveBeenCalledWith(
      account,
      expect.objectContaining({ memoType: "transferId", memoValue: "42" }),
      undefined,
      expect.any(Function),
      undefined,
    );
  });

  it("returns original transaction if fees are the same", async () => {
    const sameFee = baseTransaction.fees;

    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({ value: sameFee }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, baseTransaction);

    expect(result).toBe(baseTransaction);
  });

  it("fills the memo the estimation returns on a transaction without one", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: baseTransaction.fees,
          parameters: { memoType: "text", memoValue: "Ledger Live" },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, baseTransaction);

    expect(result).toEqual(expect.objectContaining({ memoType: "text", memoValue: "Ledger Live" }));
    expect(result).not.toHaveProperty("memo");
    expect(result).not.toBe(baseTransaction);
  });

  it("fills the memo value and keeps the memo type when the estimation returns no memo type", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: baseTransaction.fees,
          parameters: { memoValue: "Ledger Live" },
        }),
      }),
    );
    const transaction = { ...baseTransaction, memoType: "custom" };

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, transaction);

    expect(result).toEqual(
      expect.objectContaining({ memoType: "custom", memoValue: "Ledger Live" }),
    );
  });

  it("keeps an existing memo and the reference over repeated preparations", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(700),
          parameters: { memoType: "text", memoValue: "Ledger Live" },
        }),
      }),
    );
    const transaction = { ...baseTransaction, memoType: "text", memoValue: "my memo" };

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const first = await prepareTransaction(account, transaction);
    const second = await prepareTransaction(account, first);

    expect(first).toEqual(expect.objectContaining({ memoType: "text", memoValue: "my memo" }));
    expect(second).toBe(first);
  });

  it("sets fee if original fees are undefined", async () => {
    const newFee = new BigNumber(1234);
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({ value: newFee }),
      }),
    );

    const txWithoutFees = { ...baseTransaction, fees: undefined as any };
    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, txWithoutFees);

    expect((result as any).fees.toString()).toBe(newFee.toString());
    expect(result).not.toBe(txWithoutFees);
  });

  it("returns original if fees are BigNumber-equal but different instance", async () => {
    const sameValue = new BigNumber(baseTransaction.fees.toString()); // different instance
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({ value: sameValue }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, baseTransaction);

    expect(result).toBe(baseTransaction); // still same reference
  });

  it("propagates gasOptions from estimation parameters", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(491),
          parameters: {
            gasOptions: {
              slow: { maxFeePerGas: 20n, maxPriorityFeePerGas: 2n, nextBaseFee: 15n },
              medium: { maxFeePerGas: 24n, maxPriorityFeePerGas: 3n, nextBaseFee: 18n },
              fast: { maxFeePerGas: 30n, maxPriorityFeePerGas: 5n, nextBaseFee: 22n },
            },
          },
        }),
      }),
    );

    const txWithoutCustomFees = { ...baseTransaction, customFees: undefined };
    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, txWithoutCustomFees);

    expect(result).toEqual(
      expect.objectContaining({
        fees: new BigNumber(491),
        gasOptions: {
          slow: {
            gasPrice: null,
            maxFeePerGas: new BigNumber(20),
            maxPriorityFeePerGas: new BigNumber(2),
            nextBaseFee: new BigNumber(15),
          },
          medium: {
            gasPrice: null,
            maxFeePerGas: new BigNumber(24),
            maxPriorityFeePerGas: new BigNumber(3),
            nextBaseFee: new BigNumber(18),
          },
          fast: {
            gasPrice: null,
            maxFeePerGas: new BigNumber(30),
            maxPriorityFeePerGas: new BigNumber(5),
            nextBaseFee: new BigNumber(22),
          },
        },
      }),
    );
  });

  it("does not set gasOptions when estimation parameters omit them", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(491),
          parameters: { gasLimit: 21000n },
        }),
      }),
    );

    const txWithoutCustomFees = { ...baseTransaction, customFees: undefined };
    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, txWithoutCustomFees);

    expect(result).toEqual(
      expect.objectContaining({
        fees: new BigNumber(491),
        gasLimit: new BigNumber(21000),
      }),
    );
    expect(result).not.toHaveProperty("gasOptions");
  });

  it.each([
    ["type", 2, 2],
    ["storageLimit", 300n, new BigNumber(300)],
    ["gasLimit", 300n, new BigNumber(300)],
    ["gasPrice", 300n, new BigNumber(300)],
    ["maxFeePerGas", 300n, new BigNumber(300)],
    ["maxPriorityFeePerGas", 300n, new BigNumber(300)],
    ["additionalFees", 300n, new BigNumber(300)],
  ])(
    "propagates %s from estimation parameters",
    async (parameterName, parameterValue, expectedValue) => {
      (getCoinModuleApi as jest.Mock).mockReturnValue(
        asCoinModule({
          estimateFees: jest.fn().mockResolvedValue({
            value: new BigNumber(491),
            parameters: { [parameterName]: parameterValue },
          }),
        }),
      );

      const txWithoutCustomFees = { ...baseTransaction, customFees: undefined };
      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(account, txWithoutCustomFees);

      expect(result).toEqual(
        expect.objectContaining({
          fees: new BigNumber(491),
          [parameterName]: expectedValue,
          customFees: {
            parameters: {
              fees: undefined,
            },
          },
        }),
      );
    },
  );

  it("clears orphaned EIP-1559 fee fields when estimation returns null", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(491),
          parameters: {
            type: 0,
            gasPrice: 20_000_000_000n,
            maxFeePerGas: null,
            maxPriorityFeePerGas: null,
          },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      type: 2,
      maxFeePerGas: new BigNumber(0),
      maxPriorityFeePerGas: new BigNumber(0),
      customFees: undefined,
    } as GenericTransaction);

    expect(result).toEqual(
      expect.objectContaining({
        type: 0,
        gasPrice: new BigNumber(20_000_000_000),
        maxFeePerGas: null,
        maxPriorityFeePerGas: null,
      }),
    );
  });

  it("does not clear fee fields when estimation omits them", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(491),
          parameters: { gasLimit: 21000n },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      maxFeePerGas: new BigNumber(24),
      maxPriorityFeePerGas: new BigNumber(3),
      customFees: undefined,
    } as GenericTransaction);

    expect(result).toEqual(
      expect.objectContaining({
        maxFeePerGas: new BigNumber(24),
        maxPriorityFeePerGas: new BigNumber(3),
        gasLimit: new BigNumber(21000),
      }),
    );
  });

  const transferFee = {
    maxTransferFee: 1000,
    transferFee: 10,
    feePercent: 1,
    feeBps: 100,
    transferAmountIncludingFee: 1010,
    transferAmountExcludingFee: 1000,
  };

  it("propagates a transfer fee from estimation parameters", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(491),
          parameters: { transferFee },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      customFees: undefined,
    } as GenericTransaction);

    expect(result).toEqual(expect.objectContaining({ transferFee }));
  });

  it("clears a transfer fee kept from a previously selected asset", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(491),
          parameters: { gasLimit: 21000n },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      transferFee,
      customFees: undefined,
    } as GenericTransaction);

    expect(result.transferFee).toBeUndefined();
  });

  it("clears a transfer fee the estimation reports in an unusable shape", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(491),
          parameters: { transferFee: { ...transferFee, transferFee: "10" } },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      transferFee,
      customFees: undefined,
    } as GenericTransaction);

    expect(result.transferFee).toBeUndefined();
  });

  it("propagates an owner token account and a stake account rent", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(491),
          parameters: {
            ownerTokenAccount: "ata1",
            stakeAccountRent: 2282880n,
            recipientTokenAccount: "ata2",
            userInputType: "sol",
          },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      customFees: undefined,
    } as GenericTransaction);

    expect(result).toEqual(
      expect.objectContaining({
        ownerTokenAccount: "ata1",
        stakeAccountRent: new BigNumber(2282880),
        recipientTokenAccount: "ata2",
        userInputType: "sol",
      }),
    );
  });

  it("clears an owner token account and a stake account rent the estimation no longer reports", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: new BigNumber(491),
          parameters: { gasLimit: 21000n },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      ownerTokenAccount: "ata1",
      stakeAccountRent: new BigNumber(2282880),
      recipientTokenAccount: "ata2",
      userInputType: "sol",
      customFees: undefined,
    } as GenericTransaction);

    expect(result.ownerTokenAccount).toBeUndefined();
    expect(result.stakeAccountRent).toBeUndefined();
    expect(result.recipientTokenAccount).toBeUndefined();
    expect(result.userInputType).toBeUndefined();
  });

  it("does not propagate the custom gas limit", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: 100000n,
          parameters: { gasLimit: 22000n }, // custom gasLimit in parameter
        }),
      }),
    );

    const txWithoutCustomFees = {
      ...baseTransaction,
      gasLimit: new BigNumber(21000),
      customGasLimit: new BigNumber(22000),
    };
    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, txWithoutCustomFees);

    expect(result).toEqual(
      expect.objectContaining({
        fees: new BigNumber(100000),
        gasLimit: new BigNumber(21000),
        customGasLimit: new BigNumber(22000),
      }),
    );
  });

  it("carries fee parameters the framework does not model onto feeParameters", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: 700n,
          parameters: { gasLimit: 21000n, energyRequired: "1200", bandwidthRequired: "268" },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, { ...baseTransaction });

    // The whole bag rides through, including the keys `propagateField` recognises — the framework
    // does not curate what a family's fee descriptor is allowed to read. `bigint` values are
    // normalised to decimal strings so the bag stays JSON-safe (see the serialization test below).
    expect((result as any).feeParameters).toEqual({
      gasLimit: "21000",
      energyRequired: "1200",
      bandwidthRequired: "268",
    });
  });

  it("keeps the prepared transaction JSON-serializable when the estimation returns bigint fees", async () => {
    // The regression that crashed EVM swaps (LIVE-35482): `estimation.parameters` holds native
    // `bigint`, and storing it raw on `feeParameters` made `JSON.stringify(transaction)` throw
    // "Do not know how to serialize a BigInt" the moment the swap flow serialised the transaction.
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: 700n,
          parameters: {
            gasLimit: 21000n,
            maxFeePerGas: 30_000_000_000n,
            gasOptions: { fast: { maxFeePerGas: 30n, maxPriorityFeePerGas: 5n } },
          },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, { ...baseTransaction });

    expect(() => JSON.stringify(result)).not.toThrow();
    expect((result as any).feeParameters).toEqual({
      gasLimit: "21000",
      maxFeePerGas: "30000000000",
      gasOptions: { fast: { maxFeePerGas: "30", maxPriorityFeePerGas: "5" } },
    });
  });

  it("still hits the early return when a bigint estimation stringifies to the stored feeParameters", async () => {
    // The identity check compares a previously-stored (already string) `feeParameters` against a
    // fresh estimation whose values are `bigint`. Normalising the fresh bag to strings first keeps
    // the two comparable, so an unchanged breakdown does not churn referential equality.
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: BigInt(baseTransaction.fees.toFixed()),
          parameters: { gasLimit: 21000n },
        }),
      }),
    );

    const original = { ...baseTransaction, feeParameters: { gasLimit: "21000" } } as any;
    const prepareTransaction = genericPrepareTransaction("testnet", "local");

    expect(await prepareTransaction(account, original)).toBe(original);
  });

  it("refreshes feeParameters when the fee value is unchanged but the breakdown is not", async () => {
    // `fees`/`amount`/asset all match here, so this isolates the `feeParameters` term of the
    // early-return identity check: the total can hold while the breakdown behind it moves.
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: BigInt(baseTransaction.fees.toFixed()),
          parameters: { energyRequired: "2400" },
        }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      feeParameters: { energyRequired: "1200" },
    } as any);

    expect((result as any).feeParameters).toEqual({ energyRequired: "2400" });
  });

  it("returns the original transaction when the breakdown is unchanged too", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({
          value: BigInt(baseTransaction.fees.toFixed()),
          parameters: { energyRequired: "1200" },
        }),
      }),
    );

    const original = { ...baseTransaction, feeParameters: { energyRequired: "1200" } } as any;
    const prepareTransaction = genericPrepareTransaction("testnet", "local");

    // Identity, not equality: the early return exists so an unchanged estimation does not churn
    // referential equality for consumers that memoise on it.
    expect(await prepareTransaction(account, original)).toBe(original);
  });

  it("clears stale feeParameters when a re-estimation returns none", async () => {
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: jest.fn().mockResolvedValue({ value: 900n }),
      }),
    );

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      feeParameters: { energyRequired: "1200" },
    } as any);

    expect((result as any).feeParameters).toBeUndefined();
  });

  it("uses customFees.parameters.fees without calling estimateFees", async () => {
    const estimateFees = jest.fn();
    (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(account, {
      ...baseTransaction,
      customFees: { parameters: { fees: new BigNumber(900) } },
    } as GenericTransaction);

    expect(estimateFees).not.toHaveBeenCalled();
    expect((result as any).fees.toString()).toBe("900");
  });

  it("hands the sponsoring context to estimateFees so a sponsored send is estimated as sponsored", async () => {
    const estimateFees = jest.fn().mockResolvedValue({ value: new BigNumber(700) });
    (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    await prepareTransaction(account, { ...baseTransaction, sponsored: true });

    expect(estimateFees).toHaveBeenCalledTimes(1);
    const { customFeesParameters } = estimateFees.mock.calls[0][2];
    expect(customFeesParameters).toHaveProperty("sponsored", true);
  });

  it("leaves the sponsored key out of the fee parameters when the transaction carries no sponsoring context", async () => {
    const estimateFees = jest.fn().mockResolvedValue({ value: new BigNumber(700) });
    (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    await prepareTransaction(account, { ...baseTransaction });

    expect(estimateFees).toHaveBeenCalledTimes(1);
    const { customFeesParameters } = estimateFees.mock.calls[0][2];
    expect(customFeesParameters).not.toHaveProperty("sponsored");
  });

  it("keeps the custom fee value but still fetches coin parameters on send-max", async () => {
    // a custom total fee overrides only the value; additionalFees still come from estimateFees
    const estimateFees = jest
      .fn()
      .mockResolvedValue({ value: 50n, parameters: { additionalFees: 100n } });
    (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));

    const prepareTransaction = genericPrepareTransaction("testnet", "local");
    const result = await prepareTransaction(
      { ...account, spendableBalance: new BigNumber(1_000_000) },
      {
        ...baseTransaction,
        customFees: { parameters: { fees: new BigNumber(900) } },
        mode: "send",
        useAllAmount: true,
      } as GenericTransaction,
    );

    expect(estimateFees).toHaveBeenCalled();
    expect((result as any).amount.toString()).toBe("999000");
  });

  describe("useAllAmount (send-max) amount", () => {
    const fundedAccount = {
      ...account,
      spendableBalance: new BigNumber(1_000_000_000),
    };

    it("computes delegate send-max from reserve/amountScale params, without validateIntent", async () => {
      const estimateFees = jest.fn().mockResolvedValue({
        value: new BigNumber(100),
        parameters: { reserve: 5500n, amountScale: 1000n },
      });
      const validateIntent = jest.fn();
      (getCoinModuleApi as jest.Mock).mockReturnValue(
        asCoinModule({ estimateFees, validateIntent }),
      );

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(fundedAccount, {
        ...baseTransaction,
        mode: "delegate",
        useAllAmount: true,
      } as GenericTransaction);

      expect((result as any).amount.toString()).toBe("999994000");
      expect(validateIntent).not.toHaveBeenCalled();
    });

    it("computes the send-max amount for non-delegation modes with useAllAmount", async () => {
      const estimateFees = jest.fn().mockResolvedValue({ value: new BigNumber(1_200_000) });
      (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(fundedAccount, {
        ...baseTransaction,
        mode: "send",
        useAllAmount: true,
      } as GenericTransaction);

      expect((result as any).amount.toString()).toBe("998800000");
    });

    it("uses parameters.amount when the coin module provides it", async () => {
      const estimateFees = jest.fn().mockResolvedValue({
        value: new BigNumber(100),
        parameters: { amount: 12345n },
      });
      (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(fundedAccount, {
        ...baseTransaction,
        mode: "send",
        useAllAmount: true,
      } as GenericTransaction);

      expect((result as any).amount.toString()).toBe("12345");
    });

    it("subtracts funds committed by pending native operations from the send-max", async () => {
      const estimateFees = jest.fn().mockResolvedValue({ value: new BigNumber(1_200_000) });
      (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(
        {
          ...fundedAccount,
          // pending OUT send commits its value + fee against the native balance until next sync
          pendingOperations: [
            { type: "OUT", value: new BigNumber(10_000_000), fee: new BigNumber(1_200_000) },
          ],
        },
        {
          ...baseTransaction,
          mode: "send",
          useAllAmount: true,
        } as GenericTransaction,
      );

      // 1000000000 - (10000000 + 1200000) pending - 1200000 fee
      expect((result as any).amount.toString()).toBe("987600000");
    });

    it("refreshes the send-max amount even when fees are unchanged", async () => {
      // fees already equal the estimation, so the early return path must still set the amount
      const estimateFees = jest.fn().mockResolvedValue({ value: new BigNumber(500) });
      (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(fundedAccount, {
        ...baseTransaction,
        fees: new BigNumber(500),
        amount: new BigNumber(0),
        mode: "send",
        useAllAmount: true,
      } as GenericTransaction);

      expect((result as any).amount.toString()).toBe("999999500");
    });
  });

  it("uses the token account spendable balance when sending all amount", async () => {
    (getBridgeApi as jest.Mock).mockResolvedValue({
      getAssetFromToken: jest.fn().mockImplementation((token: TokenCurrency, owner: string) => ({
        assetOwner: owner,
        assetReference: token.id,
      })),
    });
    const estimateFees = jest.fn().mockResolvedValue({ value: new BigNumber(50) });
    (transactionToIntent as jest.Mock).mockImplementation((_, transaction) => ({
      amount: BigInt(transaction.amount.toFixed()),
    }));
    (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));
    const prepareTransaction = genericPrepareTransaction("testnet", "local");

    const result = await prepareTransaction(
      {
        ...account,
        subAccounts: [
          {
            id: "test-sub-account",
            token: { id: "test-token" },
            spendableBalance: new BigNumber(100),
          },
        ],
      },
      {
        subAccountId: "test-sub-account",
        useAllAmount: true,
        amount: new BigNumber(0),
      } as GenericTransaction,
    );

    expect(estimateFees).toHaveBeenCalledWith(
      expect.anything(), // context (framework v6)
      expect.objectContaining({ amount: 100n }),
      { customFeesParameters: {} },
    );
    expect((result as any).amount.toString()).toBe("100");
  });

  it("subtracts pending token operations from the token send-max", async () => {
    (getBridgeApi as jest.Mock).mockResolvedValue({
      getAssetFromToken: jest.fn().mockImplementation((token: TokenCurrency, owner: string) => ({
        assetOwner: owner,
        assetReference: token.id,
      })),
    });
    const estimateFees = jest.fn().mockResolvedValue({ value: new BigNumber(50) });
    (transactionToIntent as jest.Mock).mockImplementation((_, transaction) => ({
      amount: BigInt(transaction.amount.toFixed()),
    }));
    (getCoinModuleApi as jest.Mock).mockReturnValue(asCoinModule({ estimateFees }));
    const prepareTransaction = genericPrepareTransaction("testnet", "local");

    const result = await prepareTransaction(
      {
        ...account,
        subAccounts: [
          {
            id: "test-sub-account",
            token: { id: "test-token" },
            spendableBalance: new BigNumber(100),
            pendingOperations: [{ type: "OUT", value: new BigNumber(30) }],
          },
        ],
      },
      {
        subAccountId: "test-sub-account",
        useAllAmount: true,
        amount: new BigNumber(0),
      } as GenericTransaction,
    );

    // 100 token spendable - 30 committed by the pending token send
    expect((result as any).amount.toString()).toBe("70");
  });

  it("fills 'assetOwner' and 'assetReference' from 'subAccountId' for retro compatibility", async () => {
    setCryptoAssetsStore({
      findTokenById: tokenId =>
        Promise.resolve(tokenId === "usdc" ? ({ id: tokenId } as TokenCurrency) : undefined),
      findTokenByAddressInCurrency: async () => undefined,
      getTokensSyncHash: async () => "",
    });
    (getCoinModuleApi as jest.Mock).mockReturnValue(
      asCoinModule({
        estimateFees: () => Promise.resolve({ value: 0n }),
      }),
    );
    (getBridgeApi as jest.Mock).mockResolvedValue({
      getAssetFromToken: jest.fn().mockImplementation((token: TokenCurrency, owner: string) => ({
        assetOwner: owner,
        assetReference: token.id,
      })),
    });
    const prepareTransaction = genericPrepareTransaction("testnet", "local");

    await prepareTransaction(
      {
        ...account,
        freshAddress: "test-account-address",
        subAccounts: [{ id: "test-sub-account+usdc" }],
      },
      {
        subAccountId: "test-sub-account+usdc",
        amount: new BigNumber(10),
      } as GenericTransaction,
    );

    expect(transactionToIntent).toHaveBeenCalledWith(
      {
        ...account,
        freshAddress: "test-account-address",
        subAccounts: [{ id: "test-sub-account+usdc" }],
      },
      {
        subAccountId: "test-sub-account+usdc",
        amount: new BigNumber(10),
        assetOwner: "test-account-address",
        assetReference: "usdc",
      },
      undefined,
      expect.any(Function), // craftTransactionData closure (framework v6)
      undefined,
    );
  });

  describe("failed estimation", () => {
    const refusal = new Error(
      "Fees estimation failed: proto.025-PsUshuai.contract.balance_too_low",
    );

    function mockRefusedEstimation(validatesRefusedEstimation: boolean) {
      (getBridgeApi as jest.Mock).mockResolvedValue({ validatesRefusedEstimation });
      (getCoinModuleApi as jest.Mock).mockReturnValue(
        asCoinModule({
          estimateFees: jest.fn().mockRejectedValue(refusal),
        }),
      );
    }

    it("rejects when the family does not opt in", async () => {
      mockRefusedEstimation(false);

      const prepareTransaction = genericPrepareTransaction("testnet", "local");

      await expect(prepareTransaction(account, baseTransaction)).rejects.toBe(refusal);
    });

    it("resolves with the fees cleared and the failure marked when the family opts in", async () => {
      mockRefusedEstimation(true);
      const transaction = { ...baseTransaction, feeParameters: { burn: "1" } };

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(account, transaction);

      expect(result).toEqual({
        ...baseTransaction,
        fees: undefined,
        feeParameters: undefined,
        assetReference: "",
        assetOwner: "",
        feesEstimationFailed: true,
      });
    });

    it("keeps the reference when the failure is already marked", async () => {
      mockRefusedEstimation(true);

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const failed = await prepareTransaction(account, baseTransaction);
      const result = await prepareTransaction(account, failed);

      expect(result).toBe(failed);
    });

    it("clears the marker on the next successful estimation", async () => {
      const fee = new BigNumber(500);
      (getCoinModuleApi as jest.Mock).mockReturnValue(
        asCoinModule({
          estimateFees: jest.fn().mockResolvedValue({ value: fee }),
        }),
      );
      const failed = {
        ...baseTransaction,
        fees: undefined,
        assetReference: "",
        assetOwner: "",
        feesEstimationFailed: true,
      };

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(account, failed);

      expect(result).not.toBe(failed);
      expect(result.feesEstimationFailed).toBeUndefined();
      expect(result.fees).toEqual(fee);
    });

    it("clears the marker even when the estimated fee equals the one on the transaction", async () => {
      (getCoinModuleApi as jest.Mock).mockReturnValue(
        asCoinModule({
          estimateFees: jest.fn().mockResolvedValue({ value: baseTransaction.fees }),
        }),
      );
      const failed = { ...baseTransaction, feesEstimationFailed: true };

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(account, failed);

      expect(result).not.toBe(failed);
      expect(result.feesEstimationFailed).toBeUndefined();
    });

    it("keeps the token send-max amount the estimation refused", async () => {
      mockRefusedEstimation(true);

      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const result = await prepareTransaction(
        {
          ...account,
          subAccounts: [
            {
              id: "test-sub-account",
              token: { id: "test-token" },
              spendableBalance: new BigNumber(100),
            },
          ],
        },
        {
          subAccountId: "test-sub-account",
          useAllAmount: true,
          amount: new BigNumber(0),
        } as GenericTransaction,
      );

      expect(result.amount).toEqual(new BigNumber(100));
      expect(result.feesEstimationFailed).toBe(true);
    });

    it("recovers once a transient failure clears: the status rejects, the retry estimates", async () => {
      const fee = new BigNumber(500);
      (getBridgeApi as jest.Mock).mockResolvedValue({ validatesRefusedEstimation: true });
      (getCoinModuleApi as jest.Mock).mockReturnValue(
        asCoinModule({
          estimateFees: jest.fn().mockRejectedValueOnce(new Error("timeout")).mockResolvedValue({
            value: fee,
          }),
          validateIntent: jest.fn().mockResolvedValue({
            errors: {},
            warnings: {},
            estimatedFees: 500n,
            amount: 100_000n,
            totalSpent: 100_500n,
          }),
        }),
      );
      const prepareTransaction = genericPrepareTransaction("testnet", "local");
      const getTransactionStatus = genericGetTransactionStatus("testnet", "local");

      const failed = await prepareTransaction(account, baseTransaction);
      await expect(getTransactionStatus(account, failed)).rejects.toThrow(FeeNotLoaded);

      const recovered = await prepareTransaction(account, failed);
      const status = await getTransactionStatus(account, recovered);

      expect(recovered.fees).toEqual(fee);
      expect(recovered.feesEstimationFailed).toBeUndefined();
      expect(status.errors).toEqual({});
    });
  });

  describe("NEAR: computeIntentType forwarding", () => {
    it("forwards NEAR's computeIntentType to transactionToIntent", async () => {
      const { computeIntentType } = await import("../../../families/near/bridge/api");
      (getBridgeApi as jest.Mock).mockResolvedValue({ computeIntentType });
      (getCoinModuleApi as jest.Mock).mockReturnValue(
        asCoinModule({
          estimateFees: jest.fn().mockResolvedValue({ value: 500n }),
        }),
      );

      const nearAccount = { ...account, currency: { id: "near" } } as any;
      const nearTx = { ...baseTransaction, family: "near", mode: "withdraw" } as any;
      const prepareTransaction = genericPrepareTransaction("mainnet", "near");
      await prepareTransaction(nearAccount, nearTx);

      expect(transactionToIntent).toHaveBeenCalledWith(
        nearAccount,
        expect.objectContaining({ mode: "withdraw" }),
        computeIntentType,
        expect.any(Function),
        undefined,
      );
    });
  });

  describe("Cosmos: memo and validator addresses reach the fee estimation", () => {
    const cosmos = getCryptoCurrencyById("cosmos");
    const cosmosAccount = {
      ...account,
      freshAddress: "cosmos1sender",
      currency: cosmos,
    } as any;
    const cosmosTransaction = {
      amount: new BigNumber(1_000_000),
      fees: new BigNumber(1),
      recipient: "cosmos1recipient",
      family: "cosmos",
    };
    const craftTransactionData = () => ({ type: "none" });

    const setupCosmos = async (fee: bigint) => {
      const { default: cosmosBridge } = await import("../../../families/cosmos/bridge/api");
      const estimateFees = jest.fn().mockResolvedValue({ value: fee });
      (getBridgeApi as jest.Mock).mockResolvedValue(cosmosBridge(cosmos));
      (getCoinModuleApi as jest.Mock).mockReturnValue(
        asCoinModule({ estimateFees, craftTransactionData }),
      );
      // run the real intent builder so the intent handed to estimateFees is the one a coin module sees
      (transactionToIntent as jest.Mock).mockImplementation(
        jest.requireActual("../utils").transactionToIntent,
      );
      return estimateFees;
    };

    it("passes the text memo to estimateFees and applies the estimated fee", async () => {
      const estimateFees = await setupCosmos(7_500n);

      const prepareTransaction = genericPrepareTransaction("cosmos", "cosmos");
      const result = await prepareTransaction(cosmosAccount, {
        ...cosmosTransaction,
        mode: "send",
        memoType: "text",
        memoValue: "hello cosmos",
      } as GenericTransaction);

      expect(estimateFees).toHaveBeenCalledWith(
        expect.anything(), // context
        expect.objectContaining({
          type: "send",
          intentType: "transaction",
          sender: "cosmos1sender",
          recipient: "cosmos1recipient",
          amount: 1_000_000n,
          memo: { type: "string", kind: "text", value: "hello cosmos" },
        }),
        { customFeesParameters: {} },
      );
      expect((result as any).fees.toString()).toBe("7500");
      expect((result as any).memoValue).toBe("hello cosmos");
    });

    it("passes valAddress to estimateFees for a delegation", async () => {
      const estimateFees = await setupCosmos(9_000n);

      const prepareTransaction = genericPrepareTransaction("cosmos", "cosmos");
      const result = await prepareTransaction(cosmosAccount, {
        ...cosmosTransaction,
        mode: "delegate",
        valAddress: "cosmosvaloper1validator",
        memoType: "text",
        memoValue: "staking memo",
      } as GenericTransaction);

      expect(estimateFees).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          type: "delegate",
          intentType: "staking",
          mode: "delegate",
          valAddress: "cosmosvaloper1validator",
          memo: { type: "string", kind: "text", value: "staking memo" },
        }),
        { customFeesParameters: {} },
      );
      expect((result as any).fees.toString()).toBe("9000");
    });

    it("passes valAddress and dstValAddress to estimateFees for a redelegation", async () => {
      const estimateFees = await setupCosmos(11_000n);

      const prepareTransaction = genericPrepareTransaction("cosmos", "cosmos");
      const result = await prepareTransaction(cosmosAccount, {
        ...cosmosTransaction,
        mode: "redelegate",
        valAddress: "cosmosvaloper1source",
        dstValAddress: "cosmosvaloper1destination",
      } as GenericTransaction);

      expect(estimateFees).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          type: "redelegate",
          intentType: "staking",
          mode: "redelegate",
          valAddress: "cosmosvaloper1source",
          dstValAddress: "cosmosvaloper1destination",
          memo: { type: "none" },
        }),
        { customFeesParameters: {} },
      );
      expect((result as any).fees.toString()).toBe("11000");
    });
  });
});
