import { FilecoinFeeEstimationFailed } from "../errors";
import { FILECOIN_ESTIMATION_FAILED_PARAMETER } from "./transaction/estimateFees";
import { validateIntent } from "./validateIntent";

jest.mock("@ledgerhq/logs");
// Mock the iso-filecoin-backed validator so synthetic test addresses pass.
// validateAddress.unit.test.ts exercises the real delegation path.
jest.mock("../network/addresses", () => ({
  validateAddress: (input: string) => ({
    isValid: input !== "NOT-VALID",
    parsedAddress: { toString: () => input },
  }),
  isRecipientValidForTokenTransfer: () => true,
}));

const NATIVE_BALANCES = [
  { value: 5_000_000_000_000_000_000n, asset: { type: "native" as const }, locked: 0n },
];

const baseIntent = {
  intentType: "transaction" as const,
  type: "send" as const,
  sender: "f1abjxfbp274xpdqcpuaykwkfb43omjotacm2p3za",
  recipient: "f1z4nykg7q6q5qnxs7h4zknhlqbqhq5jxcqm5qw4y",
  amount: 1_000_000_000_000_000_000n,
  asset: { type: "native" as const },
  useAllAmount: false,
};

describe("validateIntent", () => {
  it("returns no errors for valid native intent with sufficient balance", async () => {
    const result = await validateIntent(baseIntent, NATIVE_BALANCES);
    expect(result.errors).toEqual({});
  });

  it("returns recipient error for invalid address", async () => {
    const intent = { ...baseIntent, recipient: "NOT-VALID" };
    const result = await validateIntent(intent, NATIVE_BALANCES);
    expect(result.errors.recipient).toBeInstanceOf(Error);
  });

  it("returns amount error when amount exceeds balance", async () => {
    const intent = { ...baseIntent, amount: 100_000_000_000_000_000_000n };
    const result = await validateIntent(intent, NATIVE_BALANCES);
    expect(result.errors.amount).toBeInstanceOf(Error);
  });

  it("returns NotEnoughBalance (not AmountRequired) for send-max when fees consume the balance", async () => {
    const intent = { ...baseIntent, useAllAmount: true };
    const result = await validateIntent(intent, NATIVE_BALANCES, {
      value: 5_000_000_000_000_000_000n,
    });
    expect(result.errors.amount?.name).toBe("NotEnoughBalance");
  });

  it("emits feeTooHigh warning when fees exceed balance", async () => {
    const lowBalance = [{ value: 100n, asset: { type: "native" as const }, locked: 0n }];
    const smallIntent = { ...baseIntent, amount: 1n };
    const result = await validateIntent(smallIntent, lowBalance, { value: 200n });
    expect(result.warnings.feeTooHigh).toBeInstanceOf(Error);
  });

  it("checks token balance for erc20 intent", async () => {
    const tokenIntent = {
      ...baseIntent,
      amount: 5_000n,
      asset: {
        type: "erc20" as const,
        assetReference: "0xcontract",
      },
    };
    const tokenBalances = [
      ...NATIVE_BALANCES,
      {
        value: 3_000n,
        asset: { type: "erc20" as const, assetReference: "0xcontract" },
      },
    ];
    const result = await validateIntent(tokenIntent, tokenBalances);
    expect(result.errors.amount).toBeInstanceOf(Error); // 5000 > 3000
  });

  it("computes send-max amount as the full token balance for erc20 intent", async () => {
    const tokenIntent = {
      ...baseIntent,
      amount: 0n,
      useAllAmount: true,
      asset: { type: "erc20" as const, assetReference: "0xcontract" },
    };
    const tokenBalances = [
      ...NATIVE_BALANCES,
      { value: 3_000n, asset: { type: "erc20" as const, assetReference: "0xcontract" } },
    ];
    const result = await validateIntent(tokenIntent, tokenBalances);
    expect(result.errors.amount).toBeUndefined();
    expect(result.amount).toBe(3_000n);
  });

  it("rejects erc20 intent when native balance is insufficient to cover fees", async () => {
    const tokenIntent = {
      ...baseIntent,
      amount: 100n,
      asset: {
        type: "erc20" as const,
        assetReference: "0xcontract",
      },
    };
    const balancesWithLowNative = [
      { value: 10n, asset: { type: "native" as const }, locked: 0n },
      { value: 1_000n, asset: { type: "erc20" as const, assetReference: "0xcontract" } },
    ];
    const result = await validateIntent(tokenIntent, balancesWithLowNative, { value: 500n });
    expect(result.errors.amount).toBeInstanceOf(Error); // fees 500 > native 10
  });
  describe("locked funds", () => {
    const lockedBalances = [{ value: 5_000n, asset: { type: "native" as const }, locked: 1_000n }];

    it("rejects a send that only the locked funds would cover", async () => {
      const result = await validateIntent({ ...baseIntent, amount: 4_500n }, lockedBalances, {
        value: 100n,
      });
      expect(result.errors.amount).toBeInstanceOf(Error);
    });

    it("sends the spendable funds minus fees on send-max", async () => {
      const result = await validateIntent(
        { ...baseIntent, amount: 0n, useAllAmount: true },
        lockedBalances,
        { value: 100n },
      );
      expect(result.errors.amount).toBeUndefined();
      expect(result.amount).toBe(3_900n);
    });

    it("sends only the spendable token funds on send-max", async () => {
      const result = await validateIntent(
        {
          ...baseIntent,
          amount: 0n,
          useAllAmount: true,
          asset: { type: "erc20" as const, assetReference: "0xcontract" },
        },
        [
          ...NATIVE_BALANCES,
          {
            value: 3_000n,
            locked: 500n,
            asset: { type: "erc20" as const, assetReference: "0xcontract" },
          },
        ],
      );
      expect(result.amount).toBe(2_500n);
    });
  });

  describe("fee estimation fallback", () => {
    const fallbackFees = {
      value: 100_000_000_000n,
      parameters: { [FILECOIN_ESTIMATION_FAILED_PARAMETER]: true },
    };

    it("rejects the fallback fee on a funded account", async () => {
      await expect(
        validateIntent(baseIntent, NATIVE_BALANCES, fallbackFees),
      ).rejects.toBeInstanceOf(FilecoinFeeEstimationFailed);
    });

    it("reports the recipient error instead of rejecting", async () => {
      const result = await validateIntent(
        { ...baseIntent, recipient: "NOT-VALID" },
        NATIVE_BALANCES,
        fallbackFees,
      );
      expect(result.errors.recipient).toBeInstanceOf(Error);
      expect(result.errors.fees).toBeUndefined();
    });

    it("reports only the balance error when funds are insufficient", async () => {
      const result = await validateIntent(
        baseIntent,
        [{ value: 10n, asset: { type: "native" as const }, locked: 0n }],
        fallbackFees,
      );
      expect(result.errors.amount).toBeInstanceOf(Error);
      expect(result.errors.fees).toBeUndefined();
    });
  });
});
