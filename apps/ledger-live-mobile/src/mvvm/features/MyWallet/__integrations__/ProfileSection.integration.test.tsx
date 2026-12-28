import React from "react";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { selectAvatar } from "@domain/entity-avatar";
import { avatarManifestHandlers } from "@features/platform-avatar/mock";
import { server } from "@tests/server";
import { render, screen, waitFor, withFlagOverrides } from "@tests/test-renderer";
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

const withAvatarFlag = (isEnabled: boolean) =>
  withFlagOverrides({ avatar: { enabled: isEnabled } });

describe("ProfileSection", () => {
  beforeEach(() => {
    server.use(...avatarManifestHandlers);
  });

  it("should render the avatar without the profile upsell banner", () => {
    render(<ProfileSection />, { overrideInitialState: withNanoProfileUpsell });

    expect(screen.getByTestId("my-wallet-avatar")).toBeVisible();
    expect(screen.queryByText("Upgrade my Ledger")).toBeNull();
  });

  it("should not offer to edit the avatar when the avatar flag is off", () => {
    render(<ProfileSection />, { overrideInitialState: withAvatarFlag(false) });

    expect(screen.getByTestId("my-wallet-avatar")).toBeVisible();
    expect(screen.queryByTestId("user-avatar-edit-badge")).toBeNull();
    expect(screen.queryByTestId("avatar-picker-sheet")).toBeNull();
  });

  it("should show the edit badge on the avatar when the avatar flag is on", () => {
    render(<ProfileSection />, { overrideInitialState: withAvatarFlag(true) });

    expect(screen.getByTestId("my-wallet-avatar")).toBeVisible();
    expect(screen.getByTestId("user-avatar-edit-badge")).toBeVisible();
  });

  it("should save the avatar chosen in the picker when the user applies it", async () => {
    const { user, store } = render(<ProfileSection />, {
      overrideInitialState: withAvatarFlag(true),
    });

    await user.press(screen.getByTestId("my-wallet-avatar"));
    await user.press(await screen.findByTestId("avatar-picker-icon-beer"));
    await user.press(screen.getByTestId("avatar-picker-color-yellow"));
    await user.press(screen.getByTestId("avatar-picker-apply"));

    await waitFor(() => {
      expect(selectAvatar(store.getState())).toEqual({ icon: "beer", color: "yellow" });
    });
  });

  it("should keep the saved avatar when the user closes the picker without applying", async () => {
    const { user, store } = render(<ProfileSection />, {
      overrideInitialState: withAvatarFlag(true),
    });

    await user.press(screen.getByTestId("my-wallet-avatar"));
    await user.press(await screen.findByTestId("avatar-picker-icon-beer"));
    await user.press(screen.getByTestId("bottom-sheet-header-close-button"));

    expect(selectAvatar(store.getState())).toBeNull();
  });
});
