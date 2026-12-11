import type { Account, TokenAccount } from "@ledgerhq/types-live";
import { AccountIdSchema, accountsSlice, legacyAccountsSynced } from "@domain/entity-account";
import { computeAccountUUID } from "@domain/entity-account/schema.mock";
import { fromLegacyAccount } from "@ledgerhq/live-common/account/accountDescriptor";
import { TokenCurrencySchema } from "@domain/entity-currency-token";
import {
  BTC_ACCOUNT,
  ETH_ACCOUNT,
  ETH_ACCOUNT_WITH_USDC,
} from "LLD/features/__mocks__/accounts.mock";
import { payCardFeatureTourInitialState } from "@features/flow-pay-feature-tour/state";
import { AFTER_ONBOARDING_STATE } from "~/renderer/reducers/settings";
import { withFlagOverrides } from "tests/testSetup";
import type { PayStablecoins } from "../hooks/usePayStablecoins";
import { USDC, USDT } from "../hooks/__tests__/fixtures";

export const EMPTY_TITLE = "Pay and get paid";
export const EMPTY_DESCRIPTION = "Start by depositing stablecoin to your wallet";
export const FEATURE_TOUR_ROW = "Request payments";
export const FEATURE_TOUR_CTA = "Explore Pay";

export const onboardedState = {
  settings: { ...AFTER_ONBOARDING_STATE },
  settingsCurrency: { counterValue: "USD" },
};

export const tourSeenState = {
  payCardFeatureTour: { ...payCardFeatureTourInitialState, hasSeenFeatureTour: true },
};

/** The account model's entries of legacy accounts, as the app syncs them. */
export function toAccountEntries(accounts: readonly Account[]) {
  return accountsSlice.reducer(
    undefined,
    legacyAccountsSynced(
      accounts.map(account => {
        const descriptor = fromLegacyAccount(account);
        return {
          accountUUID: computeAccountUUID(descriptor),
          descriptor,
          legacyId: AccountIdSchema.parse(account.id),
        };
      }),
    ),
  );
}

export const fundedState = {
  ...onboardedState,
  ...tourSeenState,
  accounts: [BTC_ACCOUNT, ETH_ACCOUNT_WITH_USDC],
  accountEntries: toAccountEntries([BTC_ACCOUNT, ETH_ACCOUNT_WITH_USDC]),
};

export const newSendFlowEnabledState = {
  ...fundedState,
  ...withFlagOverrides({
    newSendFlow: { enabled: true, params: { families: ["evm"], excludedCurrencyIds: [] } },
  }),
};

export const defaultPayStablecoins: PayStablecoins = {
  stablecoins: [],
  defaultStablecoins: [USDC, USDT],
  isLoading: false,
  isError: false,
};

export const USDC_TOKEN = ETH_ACCOUNT_WITH_USDC.subAccounts![0] as TokenAccount;

export const UNISWAP = TokenCurrencySchema.parse({
  type: "TokenCurrency",
  id: "ethereum/erc20/uniswap",
  parentCurrencyId: ETH_ACCOUNT.currency.id,
  contractAddress: "0x1f9840a85d5aF5bf1D1762F925BDADdC4201F984",
  tokenType: "erc20",
  ticker: "UNI",
  name: "Uniswap",
  units: [{ name: "Uniswap", code: "UNI", magnitude: 18 }],
});
