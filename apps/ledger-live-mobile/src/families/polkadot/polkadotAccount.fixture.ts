import BigNumber from "bignumber.js";
import type { PolkadotAccount } from "@ledgerhq/live-common/families/polkadot/types";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";

export const DOT = (value: number) => new BigNumber(value).times(1e10);

export const polkadotAccount = (
  resources: Partial<Record<keyof PolkadotAccount["polkadotResources"], unknown>> = {},
  currencyId = "polkadot",
) =>
  ({
    type: "Account",
    id: "polkadot-account",
    currency: getCryptoCurrencyById(currencyId),
    balance: DOT(100),
    spendableBalance: DOT(50),
    pendingOperations: [],
    polkadotResources: {
      controller: null,
      stash: null,
      lockedBalance: DOT(40),
      unlockingBalance: DOT(0),
      unlockedBalance: DOT(0),
      nominations: [],
      unlockings: [],
      ...resources,
    },
  }) as unknown as PolkadotAccount;
