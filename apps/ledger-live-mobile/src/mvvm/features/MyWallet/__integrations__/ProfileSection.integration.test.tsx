import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import type { State } from "~/reducers/types";
import { ProfileSection } from "../views/ProfileSection";

const withNanoProfileUpsell = withFlagOverrides(
  { largeScreenUpsell: { enabled: true } },
  (state: State): State => ({
    ...state,
    settings: {
      ...state.settings,
      knownDeviceModelIds: {
        ...state.settings.knownDeviceModelIds,
        [DeviceModelId.nanoS]: true,
      },
    },
    settingsPrivacy: {
      ...state.settingsPrivacy,
      personalizedRecommendations: true,
    },
  }),
);

describe("ProfileSection", () => {
  it("should render the avatar without the profile upsell banner", () => {
    render(<ProfileSection />, { overrideInitialState: withNanoProfileUpsell });

    expect(screen.getByTestId("my-wallet-avatar")).toBeVisible();
    expect(screen.queryByText("Upgrade my Ledger")).toBeNull();
  });

  it("should not offer to edit the avatar when the avatar flag is off", () => {
    render(<ProfileSection />);

    expect(screen.queryByTestId("user-avatar-edit-badge")).toBeNull();
  });

  describe("with the avatar flag on", () => {
    const withAvatar = withFlagOverrides({ avatar: { enabled: true } });

    it("should show the edit badge on the avatar", () => {
      render(<ProfileSection />, { overrideInitialState: withAvatar });

      expect(screen.getByTestId("user-avatar-edit-badge")).toBeVisible();
    });

    it("should apply the chosen icon and colour", async () => {
      const { user, store } = render(<ProfileSection />, { overrideInitialState: withAvatar });

      await user.press(screen.getByTestId("my-wallet-avatar"));
      await user.press(await screen.findByTestId("avatar-picker-icon-beer"));
      await user.press(screen.getByTestId("avatar-picker-color-yellow"));
      await user.press(screen.getByTestId("avatar-picker-apply"));

      expect(store.getState().avatar).toEqual({ icon: "beer", color: "yellow" });
    });

    it("should not save an avatar when the picker is left without applying", async () => {
      const { user, store } = render(<ProfileSection />, { overrideInitialState: withAvatar });

      await user.press(screen.getByTestId("my-wallet-avatar"));
      await user.press(await screen.findByTestId("avatar-picker-icon-beer"));

      expect(store.getState().avatar).toBeNull();
    });
  });
});
