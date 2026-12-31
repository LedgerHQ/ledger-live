import { isCantonAccount } from "@ledgerhq/coin-canton/bridge/serialization";
import { ScreenName } from "~/const";
import { NEW_ADD_ACCOUNT_FLOW } from "~/analytics/addAccountFlow";
import type { CustomAddAccountFlow } from "LLM/features/Accounts/utils/customAddAccountFlow";
import { leaveExecutorScreen } from "LLM/features/Accounts/utils/leaveExecutorScreen";

export default {
  addAccountExecutor: {
    onboarding: {
      needsOnboarding: account => !isCantonAccount(account) || !account.cantonResources.isOnboarded,
      onboard: ({ navigation, accountsToAdd, currency, renamings }) => {
        leaveExecutorScreen(navigation, {
          screen: ScreenName.CantonOnboardAccount,
          params: {
            accountsToAdd,
            currency,
            addAccountFlow: NEW_ADD_ACCOUNT_FLOW,
            ...(renamings && Object.keys(renamings).length > 0 ? { renamings } : {}),
          },
        });
      },
    },
  },
} satisfies CustomAddAccountFlow;
