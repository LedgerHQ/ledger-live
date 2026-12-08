import BigNumber from "bignumber.js";
import { getCryptoCurrencyById } from "@ledgerhq/ledger-wallet-framework/currencies";
import type { StakingAccount } from "@ledgerhq/types-live";
import { AccountDataNotServedError } from "@domain/api-account-data";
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

  it("maps stakingPositions for Tezos-style accounts and normalizes finalizable positions", () => {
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
        {
          uid: "finalizable-tz1",
          delegate: "tz1baker",
          state: "inactive" as const,
          actions: ["withdraw" as const],
          amount: new BigNumber("120000"),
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
        {
          id: "finalizable-tz1",
          assetId: "tezos",
          validatorAddress: "tz1baker",
          state: "withdrawable",
          actions: ["withdraw"],
          amount: "120000",
        },
      ],
      redelegations: [],
    });
  });

  it("keeps claim_reward and undelegate for Cosmos delegations including unbonding validators", () => {
    const base = genAccount("cosmos-staking", { currency: getCryptoCurrencyById("cosmos") });
    const account: StakingAccount = {
      ...base,
      stakingResources: {
        delegations: [
          {
            positionId: "cosmos-val-1",
            validatorAddress: "cosmosvaloper1abc",
            amount: new BigNumber("2000"),
            pendingRewards: new BigNumber("50"),
            status: "unbonding",
          },
        ],
        unbondings: [],
        redelegations: [],
        delegatedBalance: new BigNumber("2000"),
        pendingRewardsBalance: new BigNumber("50"),
        unbondingBalance: new BigNumber("0"),
      },
    };

    expect(toAccountStaking(account).positions[0]).toMatchObject({
      state: "active",
      actions: ["undelegate", "claim_reward"],
      pendingRewards: "50",
    });
  });

  it("omits placeholder epoch completion dates, respects canStake=false, and preserves withdrawId", () => {
    const base = genAccount("evm-staking", { currency: getCryptoCurrencyById("solana") });
    const account: StakingAccount = {
      ...base,
      stakingResources: {
        delegations: [
          {
            positionId: "stake-no-auth",
            validatorAddress: "LedgerValidator111",
            amount: new BigNumber("500"),
            pendingRewards: new BigNumber("0"),
            status: "bonded",
            canStake: false,
            canWithdraw: true,
            withdrawableAmount: new BigNumber("0"),
          },
        ],
        unbondings: [
          {
            positionId: "unbond-epoch",
            validatorAddress: "LedgerValidator111",
            amount: new BigNumber("200"),
            completionDate: new Date(0),
            withdrawId: 7,
            status: "deactivating",
          },
        ],
        redelegations: [],
        delegatedBalance: new BigNumber("500"),
        pendingRewardsBalance: new BigNumber("0"),
        unbondingBalance: new BigNumber("200"),
      },
    };

    const result = toAccountStaking(account);
    expect(result.positions[0]?.actions).toEqual([]);
    expect(result.positions[1]).toMatchObject({
      id: "unbond-epoch",
      withdrawId: 7,
    });
    expect(result.positions[1]?.completionDate).toBeUndefined();
  });

  it("is not served when stakingResources is explicitly undefined", () => {
    const account = {
      ...genAccount("sol-undef", { currency: getCryptoCurrencyById("solana") }),
      stakingResources: undefined,
    };
    expect(() => toAccountStaking(account)).toThrow(AccountDataNotServedError);
  });

  it("is not served for an account without staking data, so another source can answer", () => {
    const account = genAccount("eth-plain", { currency: getCryptoCurrencyById("ethereum") });
    expect(() => toAccountStaking(account)).toThrow(AccountDataNotServedError);
  });

  it("is an empty answer for an account that has staking positions but none open", () => {
    const account = {
      ...genAccount("tezos-none", { currency: getCryptoCurrencyById("tezos") }),
      stakingPositions: [],
    };
    expect(toAccountStaking(account)).toEqual({ positions: [], redelegations: [] });
  });
});
