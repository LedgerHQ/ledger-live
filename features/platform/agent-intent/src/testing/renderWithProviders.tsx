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
          register: "Register a new agent",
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
        enrollment: {
          newTitle: "New agent",
          recoverTitle: "Recover agent",
          pending: "Pending your approval",
          role: "Role",
          cannotDo: {
            title: "What this agent cannot do",
            funds: "Agent cannot move your funds without your signature.",
            keys: "Agent cannot access your private keys.",
          },
          agentId: "Agent ID: {{id}}",
          agentIdDescription:
            "This is your agent's unique cryptographic identity. Every proposal is authenticated against this ID, ensuring only your agent can send you proposals.",
          accounts: {
            title: "Accounts shared with the agent",
            description:
              "Your agent can see your Ledger Sync accounts, so it can propose payments from them. You still sign every payment on your Ledger.",
          },
          disclaimer:
            "Any AI agent used in connection with Ledger Agent Intent is a third-party tool and is not provided, operated, or endorsed by Ledger. Ledger provides no recommendations on the use of any AI agent.",
          nextSteps: "Next steps:",
          proposedBy: "Proposed by",
          approveStep: "Approve or reject adding agent",
          recoverStep: "Review and approve agent",
          deviceAction: "Device action",
          approveDescription:
            "When you approve, your agent's ID is registered by your Ledger device, ensuring only your agent can send you proposals.",
          recoverDescription:
            "Approving restores this existing agent key in its dedicated trust chain scope. It can then propose payments from the listed wallets - you still sign every payment on your Ledger.",
          review: "Review",
          connecting: "Connecting to agent…",
          confirmOnDevice: "Confirm on Ledger…",
          savingProfile: "Saving the agent profile…",
          reject: "Reject",
          rejecting: "Rejecting…",
          unavailable: "Approving agents in Ledger Wallet is coming soon.",
          unreachable: {
            title: "Your agent isn't reachable",
            description: "Make sure its enroll command is still running, then approve again.",
          },
          declined: {
            title: "Declined on your Ledger",
            description: "Reject this agent, or try again to approve it.",
            recoveryDescription: "Reject this recovery, or try again to recover the agent.",
          },
          failed: {
            expired: "This request has expired. Start again from your agent.",
            otherTrustchain:
              "This recovery link belongs to a different Agent Intent Trustchain. Open a recovery link created for the currently connected Ledger Sync identity.",
            unknown: "The agent could not be added. Check your connection and try again.",
          },
          profileFailed: {
            title: "Your agent is added and ready to use.",
            description: "Its name and description could not be saved.",
            continue: "Continue",
            retry: "Retry",
          },
          rejectRefused: {
            title: "This agent can no longer be rejected",
            description: "Your Ledger may have added it already. Approve it to finish adding it.",
          },
          delivery: {
            enrolled: "Agent enrolled",
            recovered: "Agent recovered",
            delivering:
              "Your Ledger approved the agent. Sending the encrypted result to your agent…",
            delivered: "The encrypted result was delivered and acknowledged by your agent.",
            failed:
              "Your agent hasn't confirmed the result yet. Make sure its enroll command is still running, then retry. Your agent can't send intents until it receives this result. If you leave now, remove the agent and enroll it again.",
            expiredTitle: "Agent not confirmed",
            expiredEnrolled:
              "Your agent is enrolled, but it never confirmed the result and this request has expired. Remove the agent, then start a new enrollment from your agent.",
            expiredRecovered:
              "Your agent is recovered, but it never confirmed the result and this request has expired. Remove the agent, then start a new enrollment from your agent.",
            continue: "Continue",
            retry: "Retry delivery",
            goToAgent: "Go to agent",
          },
          invalidTitle: "Agent link not valid",
          invalidReason: {
            enrollment: {
              outdated:
                "This enrollment link comes from an outdated agent CLI. Update your agent's wallet-cli, then start enrollment again.",
              incomplete: "This enrollment link is incomplete. Ask your agent for a new link.",
              unsupportedKey:
                "This enrollment link has an agent key Ledger Wallet can't add. Ask your agent for a new link.",
              expired: "This enrollment link has expired. Start enrollment again from your agent.",
              invalid: "This enrollment link isn't valid. Ask your agent for a new link.",
            },
            recovery: {
              outdated:
                "This recovery link comes from an outdated agent CLI. Update your agent's wallet-cli, then start recovery again.",
              incomplete: "This recovery link is incomplete. Ask your agent for a new link.",
              unsupportedKey:
                "This recovery link has an agent key Ledger Wallet can't add. Ask your agent for a new link.",
              expired: "This recovery link has expired. Start recovery again from your agent.",
              invalid: "This recovery link isn't valid. Ask your agent for a new link.",
            },
          },
          goToAgents: "Go to Agents",
          alreadyAdded: {
            title: "Agent already added",
            description: "{{name}} is already one of your agents, so this link can't add it again.",
          },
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
          allowanceReset: {
            title: "Reset {{ticker}} approval",
            description: "{{ticker}} must be reset to 0 before a new amount can be approved.",
            state: {
              current: "Step in progress",
              unconfirmed: "Step not confirmed",
              done: "Step completed",
            },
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
