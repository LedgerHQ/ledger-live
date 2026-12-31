import { genAccount } from "@ledgerhq/ledger-wallet-framework/mocks/account";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type {
  MultiversXAccount,
  MultiversXDelegation,
} from "@ledgerhq/live-common/families/multiversx/types";
import { DELEGATION_CONTRACT } from "./providers.mock";

export const ONE_EGLD = "1000000000000000000";

export const makeMultiversXAccount = (
  delegations: MultiversXDelegation[] = [],
): MultiversXAccount => {
  return {
    ...genAccount("multiversx-1", { currency: getCryptoCurrencyById("elrond") }),
    multiversxResources: { nonce: 0, delegations, isGuarded: false },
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
