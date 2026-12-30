import BigNumber from "bignumber.js";
import { createFixtureAccount } from "@ledgerhq/live-common/mock/fixtures/cryptoCurrencies";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  MultiversXAccount,
  MultiversXDelegation,
} from "@ledgerhq/live-common/families/multiversx/types";
import { DELEGATION_CONTRACT } from "./providers.mock";

export const ONE_EGLD = "1000000000000000000";

export const makeMultiversXAccount = (
  delegations: MultiversXDelegation[] = [],
  balance = new BigNumber(ONE_EGLD).times(10),
): MultiversXAccount => {
  return {
    ...createFixtureAccount("01", getCryptoCurrencyById("elrond")),
    balance,
    spendableBalance: balance,
    multiversxResources: { delegations, nonce: 0, isGuarded: false },
  };
};

export const makeDelegation = (): MultiversXDelegation => {
  return {
    address: "erd1address",
    contract: DELEGATION_CONTRACT,
    userUnBondable: "0",
    userActiveStake: ONE_EGLD,
    claimableRewards: ONE_EGLD,
    userUndelegatedList: [],
  };
};
