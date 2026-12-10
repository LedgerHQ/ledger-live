import React, { type ReactElement, type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { render } from "@testing-library/react-native";
import { Provider } from "react-redux";
import {
  mockAgentIntentApiExtraArgument,
  mockAgentIntentAuthMiddleware,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import { countervaluesReducer } from "@features/platform-market-countervalues";
import { agentIntentApi } from "@shared/api-services";
import { I18nTestProvider } from "@shared/i18n/testing";

const RESOURCES = {
  en: {
    translation: {
      common: {
        cancel: "Cancel",
        retry: "Retry",
      },
      agentIntent: {
        error: {
          title: "Something went wrong",
          description: "We could not load your agents.",
          retry: "Try again",
        },
        hub: {
          empty: {
            title: "Add your first agent",
            description: "Ensure your agent never moves your funds without your approval.",
            copy: "Copy prompt",
            copyHint: "Copy and paste this prompt to your agent chat.",
            howItWorks: "See how it works",
          },
          agentSubtitle: "{{source}} · Active since {{date}}",
          unreadable_one: "{{count}} agent could not be displayed.",
          unreadable_other: "{{count}} agents could not be displayed.",
        },
        detail: {
          agentId: "ID: {{id}}",
          loadFailed: "We could not load this agent.",
          approvalRate: "Approval rate",
          approvalRateValue: "{{percent}}%",
          approvalRateUndecided: "—",
          acceptanceBar: "{{approved}} accepted, {{rejected}} rejected",
          about: "About this agent",
          activeSince: "Active since {{date}}",
          proposals: "Pending intents",
          viewHistory: "View history",
          noProposals: "No pending proposals",
          unavailableProposals_one: "{{count}} proposal could not be displayed.",
          unavailableProposals_other: "{{count}} proposals could not be displayed.",
          moreProposals: "Show more",
          moreProposalsFailed: "Could not load more proposals.",
          removeAgent: "Remove agent",
        },
        removal: {
          title: "Remove {{name}}? (step {{step}}/2)",
          access: {
            description:
              "Confirm on your Ledger to remove this agent’s read access to your accounts and its Agent Intent access.",
            cta: "Remove access",
          },
          accountAccessUnknown: {
            description:
              "Couldn’t check account access: Ledger Sync is off or can’t be read in this wallet. Continue only if this agent never had access to your accounts.",
            confirm: "This agent never had access to my accounts",
          },
          removingAccess: "Removing this agent’s access…",
          finish: {
            withAccountAccess:
              "Your agent’s read access to your accounts and its Agent Intent access have been removed. Tap “Finish removal” to delete its profile.",
            withoutAccountAccess:
              "Your agent’s Agent Intent access has been removed. Tap “Finish removal” to delete its profile.",
            cta: "Finish removal",
          },
          deletingProfile: "Deleting the agent profile…",
          failedTitle: "Remove agent",
          accessFailed:
            "Removing access failed. The profile was kept; retry to remove access and delete it.",
          profileFailed:
            "Deleting the profile failed. Agent access is removed; retry deletes only the profile.",
        },
        intent: {
          send: "Send {{ticker}}",
          swap: "Swap {{from}} / {{to}}",
          agent: "Agent",
          state: "State",
        },
        status: {
          created: "Pending your approval",
          crafted: "Pending your approval",
          signed: "Signed",
          broadcast: "Broadcasted",
          success: "Accepted",
          failed: "Failed",
          rejected: "Rejected",
          expired: "Expired",
          cancelled: "Cancelled by the agent",
        },
        history: {
          title: "Resolved requests history",
          loadFailed: "We could not load the history of this agent.",
          empty: "No resolved requests yet",
          unavailable_one: "{{count}} request could not be displayed.",
          unavailable_other: "{{count}} requests could not be displayed.",
        },
        request: {
          swapTitle: "Swap request",
          sendTitle: "Send request",
          loadFailed: "We could not load this request.",
          send: "Send",
          receive: "Receive",
          provider: "with {{provider}}",
          recipient: "To {{address}}",
          recipientAccount: "To {{account}}",
          memo: "Memo: {{memo}}",
          writtenByAgent: "Written by the agent",
          review: "Review",
          reject: "Reject",
          viewInExplorer: "View in explorer",
          estimatedFees: "Estimated fees: {{fee}}",
          unsupported: "This request type is not supported yet.",
        },
        swap: {
          block: {
            no_route: "No route available",
            quote_unavailable: "Quote unavailable",
            insufficient_balance: "Balance no longer sufficient",
            approval_required: "Token approval required before this swap",
            value_mismatch:
              "The provider's transaction would send a different amount than this swap states",
          },
          unofferedApproval: {
            sold_token_unavailable: "The details of the token to approve couldn't be loaded.",
            allowance_left: "Reset your {{ticker}} allowance to 0 first, then come back.",
          },
          retryDescription:
            "This is usually temporary. Try again in a moment, or reject this swap.",
          tryAgain: "Try again",
          quoteUpdated: {
            title: "Quote updated",
            description: "You would now receive {{refreshed}}. The agent proposed {{proposed}}.",
            descriptionWithChange:
              "You would now receive {{refreshed}}. The agent proposed {{proposed}} ({{change}}).",
          },
          standing: "Amounts may vary and your quote will be refreshed when signing.",
          disclaimer: "Crypto transaction services are provided by third-party service providers.",
        },
      },
    },
  },
};

const stores: ReturnType<typeof makeStore>[] = [];

afterEach(() => {
  for (const store of stores.splice(0)) store.dispatch(agentIntentApi.util.resetApiState());
});

type AppState = Record<string, unknown>;

function makeStore(state: AppState = {}) {
  const staticReducers = Object.fromEntries(
    Object.entries(state).map(([key, value]) => [key, () => value]),
  );
  return configureStore({
    reducer: {
      countervalues: countervaluesReducer,
      ...staticReducers,
      [agentIntentApi.reducerPath]: agentIntentApi.reducer,
    },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({
        serializableCheck: false,
        immutableCheck: false,
        thunk: { extraArgument: mockAgentIntentApiExtraArgument() },
      })
        .concat(mockAgentIntentAuthMiddleware())
        .concat(agentIntentApi.middleware),
  });
}

export function renderWithProviders(ui: ReactElement, { state }: { state?: AppState } = {}) {
  const store = makeStore(state);
  stores.push(store);
  function Wrapper({ children }: Readonly<{ children: ReactNode }>) {
    return (
      <Provider store={store}>
        <I18nTestProvider resources={RESOURCES}>{children}</I18nTestProvider>
      </Provider>
    );
  }
  return render(ui, { wrapper: Wrapper });
}
