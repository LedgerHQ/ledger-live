import BigNumber from "bignumber.js";
import type { StakingAccount, StakingDelegation } from "@ledgerhq/types-live";
import { evmDefaults, type EvmConfigInfo } from "@ledgerhq/coin-evm/config";
import { STAKING_CONTRACTS } from "@ledgerhq/coin-evm/staking";
import { getCurrencyConfiguration } from "../../../config";
import {
  canCompound,
  canRedelegate,
  getDelegationVisibilityDelayMinutes,
  getMaxRedelegations,
  getUnbondingPeriodDays,
  hasChainRewards,
  hasCompound,
  hasDelegationVisibilityDelay,
  hasRedelegation,
  hasUnbondingPeriod,
} from "./logic";

jest.mock("../../../config", () => ({
  getCurrencyConfiguration: jest.fn(),
}));

const mockedConfig = jest.mocked(getCurrencyConfiguration);

const withStaking = (staking: EvmConfigInfo["staking"]) => {
  const config: EvmConfigInfo = { ...evmDefaults.sei_evm, staking };
  mockedConfig.mockReturnValue(config);
};

const buildAccount = (
  redelegations: NonNullable<StakingAccount["stakingResources"]>["redelegations"],
): StakingAccount =>
  ({
    currency: { id: "sei_evm" },
    stakingResources: { redelegations },
  }) as StakingAccount;

const buildDelegation = (pendingRewards: number): StakingDelegation =>
  ({
    validatorAddress: "0xvalidator",
    pendingRewards: new BigNumber(pendingRewards),
  }) as StakingDelegation;

describe("evm staking logic", () => {
  const account = buildAccount([]);

  afterEach(() => {
    mockedConfig.mockReset();
  });

  describe("with a staking config", () => {
    beforeEach(() => {
      withStaking({
        unbondingPeriodDays: 21,
        maxRedelegations: 7,
        delegationVisibilityDelayMinutes: 30,
        functions: { redelegate: "redelegate", compoundReward: "compound", claimReward: "claim" },
      });
    });

    it("reads the staking parameters", () => {
      expect(getUnbondingPeriodDays("sei_evm")).toEqual(21);
      expect(getMaxRedelegations("sei_evm")).toEqual(7);
      expect(getDelegationVisibilityDelayMinutes("sei_evm")).toEqual(30);
    });

    it("derives the capabilities", () => {
      expect(hasUnbondingPeriod("sei_evm")).toEqual(true);
      expect(hasDelegationVisibilityDelay("sei_evm")).toEqual(true);
      expect(hasRedelegation("sei_evm")).toEqual(true);
      expect(hasCompound("sei_evm")).toEqual(true);
      expect(hasChainRewards("sei_evm")).toEqual(true);
    });

    it("allows a redelegation and a compound", () => {
      expect(canRedelegate(account, buildDelegation(1))).toEqual(true);
      expect(canCompound(account, buildDelegation(1))).toEqual(true);
    });

    it("refuses a redelegation once the cap of active redelegations is reached", () => {
      withStaking({ maxRedelegations: 1, functions: { redelegate: "redelegate" } });
      const capped = buildAccount([
        {
          validatorSrcAddress: "0xsrc",
          validatorDstAddress: "0xother",
          completionDate: new Date(Date.now() + 60_000),
        },
      ] as NonNullable<StakingAccount["stakingResources"]>["redelegations"]);

      expect(canRedelegate(capped, buildDelegation(1))).toEqual(false);
    });

    it("refuses a compound without pending rewards", () => {
      expect(canCompound(account, buildDelegation(0))).toEqual(false);
    });
  });

  describe("with a staking config without values", () => {
    beforeEach(() => {
      withStaking({});
    });

    it("returns no parameter and no capability", () => {
      expect(getUnbondingPeriodDays("sei_evm")).toBeUndefined();
      expect(getMaxRedelegations("sei_evm")).toBeUndefined();
      expect(getDelegationVisibilityDelayMinutes("sei_evm")).toBeUndefined();
      expect(hasUnbondingPeriod("sei_evm")).toEqual(false);
      expect(hasDelegationVisibilityDelay("sei_evm")).toEqual(false);
      expect(hasRedelegation("sei_evm")).toEqual(false);
      expect(hasCompound("sei_evm")).toEqual(false);
      expect(hasChainRewards("sei_evm")).toEqual(false);
      expect(canRedelegate(account, buildDelegation(1))).toEqual(false);
      expect(canCompound(account, buildDelegation(1))).toEqual(false);
    });
  });

  describe("without a staking config", () => {
    beforeEach(() => {
      withStaking(undefined);
    });

    it("returns no parameter and no capability", () => {
      expect(getUnbondingPeriodDays("sei_evm")).toBeUndefined();
      expect(hasRedelegation("sei_evm")).toEqual(false);
    });
  });

  describe("without a currency config", () => {
    beforeEach(() => {
      mockedConfig.mockImplementation(() => {
        throw new Error("no config");
      });
    });

    it("falls back instead of throwing", () => {
      expect(getUnbondingPeriodDays("unknown")).toBeUndefined();
      expect(hasUnbondingPeriod("unknown")).toEqual(false);
      expect(hasCompound("unknown")).toEqual(false);
    });
  });

  describe.each(["sei_evm", "monad", "zero_gravity", "somnia"] as const)(
    "with the %s default config",
    currencyId => {
      const defaults = evmDefaults[currencyId];
      const contract = STAKING_CONTRACTS[defaults.chainId];

      beforeEach(() => {
        mockedConfig.mockReturnValue(defaults);
      });

      it("reads the same parameters as the coin-evm staking contract", () => {
        expect(getUnbondingPeriodDays(currencyId)).toEqual(contract?.unbondingPeriodDays);
        expect(getMaxRedelegations(currencyId)).toEqual(contract?.maxRedelegations);
        expect(getDelegationVisibilityDelayMinutes(currencyId)).toEqual(
          contract?.delegationVisibilityDelayMinutes,
        );
      });

      it("derives the same capabilities as the coin-evm staking contract", () => {
        expect(hasRedelegation(currencyId)).toEqual(
          typeof contract?.functions.redelegate === "string",
        );
        expect(hasCompound(currencyId)).toEqual(
          typeof contract?.functions.compoundReward === "string",
        );
        expect(hasChainRewards(currencyId)).toEqual(
          typeof contract?.functions.claimReward === "string",
        );
      });
    },
  );
});
