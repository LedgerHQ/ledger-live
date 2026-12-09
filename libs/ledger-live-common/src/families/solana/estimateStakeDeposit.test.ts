import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import { createFixtureAccount } from "../../mock/fixtures/cryptoCurrencies";
import estimateStakeDeposit from "./estimateStakeDeposit";
import {
  estimateSolanaStakeDepositMax,
  SolanaStakeDepositEstimateError,
} from "./stakeDepositEstimate";

jest.mock("./stakeDepositEstimate", () => ({
  ...jest.requireActual("./stakeDepositEstimate"),
  estimateSolanaStakeDepositMax: jest.fn(),
}));

const mockEstimate = jest.mocked(estimateSolanaStakeDepositMax);
const account = createFixtureAccount("sol", getCryptoCurrencyById("solana"));

describe("estimateStakeDeposit", () => {
  beforeEach(() => {
    mockEstimate.mockReset();
  });

  it("answers the maximum that the estimate found", async () => {
    mockEstimate.mockResolvedValue(new BigNumber("9997696120"));

    await expect(estimateStakeDeposit(account)).resolves.toEqual({
      kind: "estimated",
      maxAmount: new BigNumber("9997696120"),
    });
    expect(mockEstimate).toHaveBeenCalledWith(account);
  });

  it.each(["fee_unavailable", "unstake_reserve_unavailable"] as const)(
    "answers its reason when the estimate is unavailable by design: %s",
    async reason => {
      mockEstimate.mockRejectedValue(new SolanaStakeDepositEstimateError(reason));

      await expect(estimateStakeDeposit(account)).resolves.toEqual({
        kind: "unavailable",
        reason,
      });
    },
  );

  it("throws a failure that the estimate does not report itself, as it is", async () => {
    const failure = new Error(`getBalance failed for ${account.freshAddress}`);
    mockEstimate.mockRejectedValue(failure);

    await expect(estimateStakeDeposit(account)).rejects.toBe(failure);
  });
});
