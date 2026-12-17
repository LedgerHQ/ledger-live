import BigNumber from "bignumber.js";
import { computeAlgoMaxSpendable } from "../bridgeLogic";
import * as network from "../network";
import { getBalance } from "./getBalance";
import { mockAlgorandContext } from "../test/context";

jest.mock("../network");

const mockGetAccount = network.getAccount as jest.MockedFunction<typeof network.getAccount>;

describe("getBalance", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return native balance for account with no assets", async () => {
    mockGetAccount.mockResolvedValue({
      balance: new BigNumber("1000000"),
      pendingRewards: new BigNumber("0"),
      assets: [],
    });

    const result = await getBalance(mockAlgorandContext, "ALGO_ADDRESS");

    expect(result).toEqual([
      {
        value: 1000000n,
        asset: { type: "native" },
        locked: 100000n, // min balance for 0 assets
      },
    ]);
  });

  it("should include ASA token balances", async () => {
    mockGetAccount.mockResolvedValue({
      balance: new BigNumber("2000000"),
      pendingRewards: new BigNumber("0"),
      assets: [
        { assetId: "123", balance: new BigNumber("500"), isFrozen: false },
        { assetId: "456", balance: new BigNumber("1000"), isFrozen: false },
      ],
    });

    const result = await getBalance(mockAlgorandContext, "ALGO_ADDRESS");

    // Native balance with locked amount accounting for 2 assets
    expect(result).toEqual([
      {
        value: 2000000n,
        asset: { type: "native" },
        locked: 300000n, // 0.1 ALGO base + 0.2 ALGO for 2 assets
      },
      {
        value: 500n,
        asset: { type: "asa", assetReference: "123" },
      },
      {
        value: 1000n,
        asset: { type: "asa", assetReference: "456" },
      },
    ]);
  });

  it("should calculate correct locked amount based on number of assets", async () => {
    mockGetAccount.mockResolvedValue({
      balance: new BigNumber("5000000"),
      pendingRewards: new BigNumber("0"),
      assets: [
        { assetId: "1", balance: new BigNumber("100"), isFrozen: false },
        { assetId: "2", balance: new BigNumber("200"), isFrozen: false },
        { assetId: "3", balance: new BigNumber("300"), isFrozen: false },
        { assetId: "4", balance: new BigNumber("400"), isFrozen: false },
        { assetId: "5", balance: new BigNumber("500"), isFrozen: false },
      ],
    });

    const result = await getBalance(mockAlgorandContext, "ALGO_ADDRESS");

    // 0.1 ALGO base + 0.5 ALGO for 5 assets = 600000 microAlgos
    expect(result[0].locked).toEqual(600000n);
  });

  it("should handle zero balance account", async () => {
    mockGetAccount.mockResolvedValue({
      balance: new BigNumber("0"),
      pendingRewards: new BigNumber("0"),
      assets: [],
    });

    const result = await getBalance(mockAlgorandContext, "ALGO_ADDRESS");

    expect(result[0].value).toEqual(0n);
    expect(result[0].locked).toEqual(0n);
  });

  it("locks the whole balance when it is below the minimum balance", async () => {
    mockGetAccount.mockResolvedValue({
      balance: new BigNumber("150000"),
      pendingRewards: new BigNumber("0"),
      assets: [
        {
          assetId: "1",
          balance: new BigNumber("100"),
          isFrozen: false,
        },
      ],
    });

    const result = await getBalance(mockAlgorandContext, "ALGO_ADDRESS");

    expect(result[0].locked).toEqual(150000n);
  });

  it.each([
    ["0", 0],
    ["50000", 0],
    ["100000", 0],
    ["150000", 1],
    ["200000", 1],
    ["1000000", 0],
    ["1000000", 2],
    ["2000000", 5],
  ])(
    "leaves the legacy max spendable as spendable for a balance of %s with %i assets",
    async (balance, nbAssets) => {
      const accountBalance = new BigNumber(balance);

      mockGetAccount.mockResolvedValue({
        balance: accountBalance,
        pendingRewards: new BigNumber("0"),
        assets: Array.from({ length: nbAssets }, (_, i) => {
          return {
            assetId: `${i}`,
            balance: new BigNumber("1"),
            isFrozen: false,
          };
        }),
      });

      const result = await getBalance(mockAlgorandContext, "ALGO_ADDRESS");

      const legacy = computeAlgoMaxSpendable({
        accountBalance,
        nbAccountAssets: nbAssets,
        mode: "send",
      });

      expect(result[0].value - (result[0].locked ?? 0n)).toBe(BigInt(legacy.toFixed()));
    },
  );

  it("should handle large balances", async () => {
    mockGetAccount.mockResolvedValue({
      balance: new BigNumber("1000000000000"), // 1M ALGO
      pendingRewards: new BigNumber("0"),
      assets: [],
    });

    const result = await getBalance(mockAlgorandContext, "ALGO_ADDRESS");

    expect(result[0].value).toEqual(1000000000000n);
  });

  it("should propagate network errors", async () => {
    mockGetAccount.mockRejectedValue(new Error("Account not found"));

    await expect(getBalance(mockAlgorandContext, "INVALID_ADDRESS")).rejects.toThrow(
      "Account not found",
    );
  });
});
