import React, { type ReactNode } from "react";
import { configureStore } from "@reduxjs/toolkit";
import { renderHook } from "@testing-library/react";
import { Provider } from "react-redux";
import avatarReducer, { type StoredAvatar } from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import featureFlagsReducer from "@shared/feature-flags";
import { useMyAvatarUrl } from "./useMyAvatarUrl";

const DEFAULT_URL = "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/black/user.png";
const BEER_URL = "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/yellow/beer.png";

function makeWrapper({ isEnabled, avatar }: { isEnabled: boolean; avatar: StoredAvatar }) {
  const featureFlags = featureFlagsReducer(undefined, { type: "@@INIT" });
  const store = configureStore({
    reducer: { featureFlags: featureFlagsReducer, avatar: avatarReducer },
    preloadedState: {
      featureFlags: {
        ...featureFlags,
        resolved: { ...featureFlags.resolved, avatar: { enabled: isEnabled } },
      },
      avatar,
    },
  });
  return ({ children }: { children: ReactNode }) => <Provider store={store}>{children}</Provider>;
}

describe("useMyAvatarUrl", () => {
  it("returns the default avatar when the avatar flag is off", () => {
    const wrapper = makeWrapper({
      isEnabled: false,
      avatar: mockAvatar({ icon: "beer", color: "yellow" }),
    });

    expect(renderHook(() => useMyAvatarUrl(), { wrapper }).result.current).toBe(DEFAULT_URL);
  });

  it("returns the chosen avatar when the avatar flag is on", () => {
    const wrapper = makeWrapper({
      isEnabled: true,
      avatar: mockAvatar({ icon: "beer", color: "yellow" }),
    });

    expect(renderHook(() => useMyAvatarUrl(), { wrapper }).result.current).toBe(BEER_URL);
  });

  it("keeps ids it does not know, the CDN being the one that lists them", () => {
    const wrapper = makeWrapper({
      isEnabled: true,
      avatar: mockAvatar({ icon: "robot", color: "pink" }),
    });

    expect(renderHook(() => useMyAvatarUrl(), { wrapper }).result.current).toBe(
      "https://lw-icons.ledger.com/cdn/Avatars/v1/192x192/pink/robot.png",
    );
  });

  it("returns the default avatar when the user never chose one", () => {
    const wrapper = makeWrapper({ isEnabled: true, avatar: null });

    expect(renderHook(() => useMyAvatarUrl(), { wrapper }).result.current).toBe(DEFAULT_URL);
  });
});
