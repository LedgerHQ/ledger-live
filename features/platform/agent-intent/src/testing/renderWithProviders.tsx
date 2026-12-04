import React, { type ReactElement, type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { render } from "@testing-library/react-native";
import { Provider } from "react-redux";
import {
  mockAgentIntentApiExtraArgument,
  mockAgentIntentAuthMiddleware,
} from "@domain/api-agent-intent/mock/agent-intent-api";
import { agentIntentApi } from "@shared/api-services";
import { I18nTestProvider } from "@shared/i18n/testing";

const RESOURCES = {
  en: {
    translation: {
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
          agentId: "Agent ID",
          verifiedSince: "Verified since",
          source: "Agent Source",
          loadFailed: "We could not load this agent.",
          stats: "Total proposals: {{total}} · Total accepted: {{percent}}%",
          statsUndecided: "Total proposals: {{total}} · Total accepted: —",
          acceptanceBar: "{{approved}} accepted, {{rejected}} rejected",
          about: "About this agent",
          editDescription: "Edit description",
          proposals: "Proposals",
          noProposals: "No pending proposals",
          unavailableProposals_one: "{{count}} proposal could not be displayed.",
          unavailableProposals_other: "{{count}} proposals could not be displayed.",
          moreProposals: "Show more",
          moreProposalsFailed: "Could not load more proposals.",
        },
        intent: { send: "Send {{ticker}}", swap: "Swap {{from}} / {{to}}", agent: "Agent" },
        request: {
          swapTitle: "Swap request",
          sendTitle: "Send request",
          loadFailed: "We could not load this request.",
          send: "Send",
          receive: "Receive",
          provider: "with {{provider}}",
          recipient: "To {{address}}",
          memo: "Memo: {{memo}}",
          writtenByAgent: "Written by the agent",
          review: "Review",
          reject: "Reject",
          unsupported: "This request type is not supported yet.",
        },
      },
    },
  },
};

const stores: ReturnType<typeof makeStore>[] = [];

afterEach(() => {
  for (const store of stores.splice(0)) store.dispatch(agentIntentApi.util.resetApiState());
});

function makeStore() {
  return configureStore({
    reducer: { [agentIntentApi.reducerPath]: agentIntentApi.reducer },
    middleware: getDefaultMiddleware =>
      getDefaultMiddleware({ thunk: { extraArgument: mockAgentIntentApiExtraArgument() } })
        .concat(mockAgentIntentAuthMiddleware())
        .concat(agentIntentApi.middleware),
  });
}

export function renderWithProviders(ui: ReactElement) {
  const store = makeStore();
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
