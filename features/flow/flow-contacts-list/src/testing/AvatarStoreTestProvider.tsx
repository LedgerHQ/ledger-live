import React, { useState, type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import avatarReducer from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import featureFlagsReducer from "@shared/feature-flags";
import { ContactsI18nTestProvider } from "@features/platform-contacts/testing";

export const CHOSEN_AVATAR_URL =
  "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/yellow/beer.png";

function createStore() {
  const featureFlags = featureFlagsReducer(undefined, { type: "@@INIT" });

  return configureStore({
    reducer: { featureFlags: featureFlagsReducer, avatar: avatarReducer },
    preloadedState: {
      featureFlags: {
        ...featureFlags,
        resolved: { ...featureFlags.resolved, avatar: { enabled: true } },
      },
      avatar: mockAvatar({ icon: "beer", color: "yellow" }),
    },
  });
}

export function AvatarStoreTestProvider({ children }: { children: ReactNode }): React.JSX.Element {
  const [store] = useState(createStore);

  return (
    <Provider store={store}>
      <ContactsI18nTestProvider>{children}</ContactsI18nTestProvider>
    </Provider>
  );
}
