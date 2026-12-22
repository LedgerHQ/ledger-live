import { isCantonAccount } from "@ledgerhq/coin-canton/bridge/serialization";
import { ScreenName } from "~/const";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import type { CustomAddAccountFlow } from "LLM/features/Accounts/utils/customAddAccountFlow";

export default {
  addAccountExecutor: {
    onboarding: {
      needsOnboarding: account => !isCantonAccount(account) || !account.cantonResources.isOnboarded,
      onboard: ({ navigation, accountsToAdd, currency }) => {
        navigation.replace(ScreenName.CantonOnboardAccount, {
          accountsToAdd,
          currency,
          addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
        });
      },
    },
  },
} satisfies CustomAddAccountFlow;
