import { FeeNotLoaded } from "@ledgerhq/ledger-wallet-framework/errors";
import BigNumber from "bignumber.js";
import { buildTransaction } from "../buildTransaction";
import { cardanoDefaults } from "../config";
import {
  CardanoClaimChangeTooLow,
  CardanoInvalidProtoParams,
  CardanoNoRewardsToClaim,
  CardanoNotEnoughFunds,
  CardanoVoteDelegationRequired,
  CardanoVoteDelegationUnknown,
} from "../errors";
import { getClaimAccountFixture, getClaimRewardTransactionFixture } from "../fixtures/claimReward";
import { createMockContext } from "../fixtures/config";
import { buildGetTransactionStatus } from "./getTransactionStatus";

jest.mock("@ledgerhq/ledger-wallet-framework/sanction/index", () => ({
  isAddressSanctioned: () => Promise.resolve(false),
}));

const config = { ...cardanoDefaults.cardano_testnet };
const getStatus = buildGetTransactionStatus(createMockContext(() => config as never));
const DREP_HEX = "22008e918639050ec8b708e5d8ff5224595098a28f0fc6671c66e292ab";

describe("claim reward transaction status", () => {
  it("reports the fee of the built transaction, not a stale one", async () => {
    const account = getClaimAccountFixture();
    const transaction = getClaimRewardTransactionFixture({ fees: new BigNumber(1) });
    const fee = (await buildTransaction(account, transaction)).getFee();

    expect(await getStatus(account, transaction)).toEqual({
      errors: {},
      warnings: {},
      estimatedFees: fee,
      amount: new BigNumber(0),
      totalSpent: fee,
    });
  });

  it("applies the fee limits to the fee of the built transaction", async () => {
    const limited = buildGetTransactionStatus(
      createMockContext(() => ({ ...config, maxFeesWarning: 100_000 }) as never),
    );

    const { warnings } = await limited(
      getClaimAccountFixture(),
      getClaimRewardTransactionFixture({ fees: new BigNumber(1) }),
    );

    expect(warnings.feeTooHigh?.name).toBe("CardanoFeeHigh");
  });

  it.each([
    ["no rewards", { rewards: 0 }, CardanoNoRewardsToClaim],
    ["no rewards and no UTXO", { rewards: 0, utxos: [] }, CardanoNoRewardsToClaim],
    ["no vote delegation", { delegation: { dRepHex: undefined } }, CardanoVoteDelegationRequired],
    ["no UTXO", { utxos: [] }, CardanoNotEnoughFunds],
    [
      "a change below the minimum",
      { utxos: [{ amount: 1_000_000 }], rewards: 100_000 },
      CardanoClaimChangeTooLow,
    ],
    [
      "a body above the size limit",
      {
        utxos: [
          {
            amount: 100e6,
            tokens: Array.from({ length: 300 }, (_, seed) => ({
              policyId: seed.toString(16).padStart(56, "0"),
              assetName: "ab".repeat(32),
              amount: new BigNumber(1),
            })),
          },
        ],
      },
      CardanoNotEnoughFunds,
    ],
  ])("reports an error with %s", async (_name, params, expected) => {
    const status = await getStatus(
      getClaimAccountFixture(params),
      getClaimRewardTransactionFixture(),
    );

    expect(status.errors.amount).toBeInstanceOf(expected);
    expect(status.totalSpent).toEqual(new BigNumber(0));
  });

  it("warns, without blocking, when the vote delegation status is unknown", async () => {
    const status = await getStatus(
      getClaimAccountFixture({ delegation: { dRepHex: DREP_HEX } }),
      getClaimRewardTransactionFixture(),
    );

    expect(status.errors).toEqual({});
    expect(status.warnings.voteDelegation).toBeInstanceOf(CardanoVoteDelegationUnknown);
    expect(status.estimatedFees.gt(0)).toBe(true);
  });

  it("requires the fees to be loaded", async () => {
    const { errors } = await getStatus(
      getClaimAccountFixture(),
      getClaimRewardTransactionFixture({ fees: undefined }),
    );

    expect(errors.fees).toBeInstanceOf(FeeNotLoaded);
  });

  it("does not hide an unexpected build error", async () => {
    await expect(
      getStatus(
        getClaimAccountFixture(),
        getClaimRewardTransactionFixture({ protocolParams: undefined }),
      ),
    ).rejects.toBeInstanceOf(CardanoInvalidProtoParams);
  });
});
