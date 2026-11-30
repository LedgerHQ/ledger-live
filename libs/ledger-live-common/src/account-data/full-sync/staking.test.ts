import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import type { StakingAccount } from "@ledgerhq/types-live";
import { genAccount } from "../../mock/account";
import { toAccountStaking } from "./staking";

describe("toAccountStaking", () => {
  it("maps stakingResources (delegations, unbondings, redelegations, fee reserve)", () => {
    const base = genAccount("solana-staking", { currency: getCryptoCurrencyById("solana") });
    const account: StakingAccount = {
      ...base,
      stakingResources: {
        delegations: [
          {
            positionId: "stake-acc-1",
            validatorAddress: "LedgerValidator111",
            validatorName: "Ledger",
            amount: new BigNumber("1000"),
            pendingRewards: new BigNumber("25"),
            status: "bonded",
            activeAmount: new BigNumber("800"),
            inactiveAmount: new BigNumber("200"),
            withdrawableAmount: new BigNumber("100"),
            canWithdraw: true,
          },
        ],
        unbondings: [
          {
            positionId: "unbond-1",
            validatorAddress: "LedgerValidator111",
            amount: new BigNumber("300"),
            completionDate: new Date("2026-12-31T00:00:00.000Z"),
            status: "withdrawable",
          },
        ],
        redelegations: [
          {
            validatorSrcAddress: "val-src",
            validatorDstAddress: "val-dst",
            amount: new BigNumber("150"),
            completionDate: new Date("2026-12-20T00:00:00.000Z"),
          },
        ],
        delegatedBalance: new BigNumber("1000"),
        pendingRewardsBalance: new BigNumber("25"),
        unbondingBalance: new BigNumber("300"),
        actionFeeReserve: new BigNumber("5000"),
      },
    };

    expect(toAccountStaking(account)).toEqual({
      positions: [
        {
          id: "stake-acc-1",
          assetId: "solana",
          validatorAddress: "LedgerValidator111",
          validatorName: "Ledger",
          state: "active",
          actions: ["undelegate", "withdraw"],
          amount: "1000",
          pendingRewards: "25",
          activeAmount: "800",
          inactiveAmount: "200",
          withdrawableAmount: "100",
        },
        {
          id: "unbond-1",
          assetId: "solana",
          validatorAddress: "LedgerValidator111",
          state: "withdrawable",
          actions: ["withdraw"],
          amount: "300",
          completionDate: "2026-12-31T00:00:00.000Z",
        },
      ],
      redelegations: [
        {
          validatorSrcAddress: "val-src",
          validatorDstAddress: "val-dst",
          amount: "150",
          completionDate: "2026-12-20T00:00:00.000Z",
        },
      ],
      actionFeeReserve: "5000",
    });
  });

  it("maps stakingPositions for Tezos-style accounts", () => {
    const base = genAccount("tezos-staking", { currency: getCryptoCurrencyById("tezos") });
    const account = {
      ...base,
      stakingPositions: [
        {
          uid: "stake-tz1",
          delegate: "tz1baker",
          state: "active" as const,
          actions: ["undelegate" as const],
          amount: new BigNumber("500000"),
        },
      ],
    };

    expect(toAccountStaking(account)).toEqual({
      positions: [
        {
          id: "stake-tz1",
          assetId: "tezos",
          validatorAddress: "tz1baker",
          state: "active",
          actions: ["undelegate"],
          amount: "500000",
        },
      ],
      redelegations: [],
    });
  });

  it("returns empty staking data for an account without staking resources", () => {
    const account = genAccount("eth-plain", { currency: getCryptoCurrencyById("ethereum") });
    expect(toAccountStaking(account)).toEqual({ positions: [], redelegations: [] });
  });
});
