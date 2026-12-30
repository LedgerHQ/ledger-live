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
        close: "Close",
        retry: "Retry",
      },
      walletSync: {
        walletSyncActivated: {
          synchronizedInstances: {
            unsecuredError: {
              title: "Connect the same Ledger device you used for enabling Ledger Sync",
              cta: "Connect another Ledger",
            },
          },
        },
      },
      agentIntent: {
        error: {
          title: "Something went wrong",
          description: "We could not load your agents.",
          retry: "Try again",
        },
        hub: {
          register: {
            title: "Register a new agent",
            description: "Use this prompt to enroll a new agent",
          },
          existingAgents: {
            link: "Already have agents? Connect your Ledger",
            title: "Already have agents?",
            description:
              "Connect your Ledger to find the agents you registered on the web. No prompt needed.",
            connect: "Connect device",
            notNow: "Not now",
          },
          noAgentsFound: {
            title: "No agents found",
            description:
              "We couldn’t find any agents linked to this Ledger. Copy the prompt and paste it into your agent’s chat to register one.",
            tryAnother: "Try another Ledger",
          },
          empty: {
            title: "Use your agents in Ledger Wallet",
            description: "Ensure your agent never moves your funds without your approval.",
            intro:
              "You can onboard any agent to analyse your portfolio, prepare swaps and pay invoices. Nothing moves until you approve it on your Ledger.",
            copy: "Copy prompt",
            howItWorks: "See how it works",
            showMore: "Show more",
            showLess: "Show less",
            examples: {
              title: "What it can do",
              copy: "Copy the {{title}} prompt",
              readOnly: "Read-only",
              needsApproval: "Needs approval",
              analyzePortfolio: {
                title: "Analyze my portfolio",
                prompt:
                  "Analyze my portfolio allocation, flag any asset I’m overexposed to, explain what changed in the last 90 days, and total fees I paid in that period.",
              },
              swapOnPriceMove: {
                title: "Prepare a swap on a price move",
                prompt:
                  "Watch [asset]. If its price moves [up/down] by more than [percent], prepare a swap of [percent] to [asset] I can review in Ledger Agent Intent.",
              },
              recurringBuy: {
                title: "Prepare a recurring buy",
                prompt:
                  "Every [day/week], prepare a swap of [amount] from my stablecoins to [asset] for me to review in Ledger Agent Intent. Don’t prepare a new one while the last is unreviewed.",
              },
              topUpPayShAgent: {
                title: "Top up my pay.sh agent",
                prompt:
                  "If my pay.sh agent wallet balance on Solana drops below [amount] [asset], propose a [amount] [asset] top-up from my Ledger account via Ledger Agent Intent.",
              },
              payInvoices: {
                title: "Pay my invoices",
                prompt:
                  "When an invoice arrives in my inbox, prepare the payment in [asset] via Ledger Agent Intent. Include the sender and invoice number so I can double-check.",
              },
              buyGiftCard: {
                title: "Buy a gift card",
                prompt:
                  "Get me a $[amount] Amazon gift card on Bitrefill or CoinGate and propose the payment in [asset] via Ledger Agent Intent.",
              },
            },
            guide: {
              title: "How it works",
              approval: {
                title: "Agent proposes. You decide",
                description: "Nothing executes without your approval on your Ledger device.",
              },
              threats: {
                title: "Threats flagged before you sign",
                description: "Transactions on supported chains are scanned for risks.",
              },
              registeredAgents: {
                title: "Onboard agents with Ledger security",
                description: "You only receive proposals from your registered agent.",
              },
              securityModel: "Ledger Agent Intent security model",
              ledgerSync: {
                title: "Ledger Agent Intent relies on Ledger Sync",
                description:
                  "Ledger Agent Intent uses Ledger Sync to securely retrieve your crypto accounts.",
                activated: {
                  title: "Already activated Ledger Sync?",
                  description: "You're ready to go!",
                },
                firstTime: {
                  title: "First time using Ledger Sync?",
                  description:
                    "You'll be guided through a one-time setup that takes just a few minutes.",
                },
              },
            },
          },
          agentSubtitle: "{{source}} · Active since {{date}}",
          unreadable_one: "{{count}} agent could not be displayed.",
          unreadable_other: "{{count}} agents could not be displayed.",
        },
        enrollment: {
          newTitle: "New agent",
          recoverTitle: "Recover agent",
          cannotDo: {
            title: "This agent cannot",
            funds: "Move your funds without your approval",
            keys: "Access your private keys",
          },
          canDo: {
            title: "This agent can",
            accounts: "View synced accounts",
            intents: "Push intent for your verification",
          },
          agentId: "Agent ID",
          agentIdInfo: "About the agent ID",
          generatedByAgent: "Generated by agent",
          edit: "Edit",
          editDescription: "Edit role description",
          editProfile: {
            nameTitle: "Agent name",
            descriptionTitle: "Role description",
            save: "Save",
            cancel: "Cancel",
          },
          agentIdDescription:
            "When you approve, your agent's ID is registered by your Ledger device, ensuring only your agent can send you proposals. A unique cryptographic identity created during onboarding. It appears on every proposal to verify its authenticity.",
          disclaimer:
            "Any AI agent used in connection with Ledger Agent Intent is a third-party tool and is not provided, operated, or endorsed by Ledger. Ledger provides no recommendations on the use of any AI agent.",
          intentPath: "Intent path",
          proposedBy: "Proposed by",
          approveStep: "Approve or reject adding agent",
          recoverStep: "Review and approve agent",
          deviceAction: "Device action",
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
            title: "Rejected on Ledger device",
            description: "You have rejected adding this agent on your Ledger device.",
            recoveryDescription: "You have rejected recovering this agent on your Ledger device.",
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
              expired: "This enrollment link has expired. Ask your agent for a new link.",
              invalid: "This enrollment link is not valid. Ask your agent for a new link.",
            },
            recovery: {
              outdated:
                "This recovery link comes from an outdated agent CLI. Update your agent's wallet-cli, then start recovery again.",
              incomplete: "This recovery link is incomplete. Ask your agent for a new link.",
              unsupportedKey:
                "This recovery link has an agent key Ledger Wallet can't add. Ask your agent for a new link.",
              expired: "This recovery link has expired. Ask your agent for a new link.",
              invalid: "This recovery link is not valid. Ask your agent for a new link.",
            },
          },
          alreadyAdded: {
            title: "Agent already added",
            description: "{{name}} is already one of your agents.",
            goToAgent: "Go to {{name}}",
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
          noIntentsYet: "No intents yet. Start by trying one of the example prompts.",
          nothingPending: "Nothing pending now",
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
          senderAccountMissing: {
            title: "This account isn't in Ledger Wallet",
            description:
              "To review this request, add its sending account to Ledger Wallet or turn on Ledger Sync.",
          },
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
