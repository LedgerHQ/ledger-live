import React from "react";
import { act, render, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { useNavigate } from "react-router";
import { selectAvatar, setAvatar } from "@domain/entity-avatar";
import { mockAvatar } from "@domain/entity-avatar/schema.mock";
import { resetTrackingPages, setTrackingSource, track } from "@shared/analytics";
import { ContextMenu } from "../components/ContextMenu";
import { MY_WALLET_TRACKING_BUTTON, MY_WALLET_TRACKING_PAGE_NAME } from "../constants";

const mockNavigate = jest.fn();
const SEEDED_TRACKING_PAGE = "Portfolio";

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: jest.fn(() => mockNavigate),
  useLocation: jest.fn(() => ({
    pathname: "/",
    state: null,
    key: "default",
    search: "",
    hash: "",
  })),
}));

jest.mock("@shared/analytics", () => {
  const actual = jest.requireActual<typeof import("@shared/analytics")>("@shared/analytics");
  return {
    ...actual,
    track: jest.fn(),
    trackPage: jest.fn(),
    setTrackingSource: jest.fn((source?: string) => actual.setTrackingSource(source)),
  };
});

jest.mock("~/renderer/store", () => ({
  getStoreValue: jest.fn(),
  setStoreValue: jest.fn(),
  resetStore: jest.fn(),
}));

const mockedUseNavigate = jest.mocked(useNavigate);
const mockSetTrackingSource = jest.mocked(setTrackingSource);
const mockTrack = jest.mocked(track);

describe("MyWallet ContextMenu", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseNavigate.mockReturnValue(mockNavigate);
    setTrackingSource(SEEDED_TRACKING_PAGE);
  });

  afterEach(() => {
    resetTrackingPages();
  });

  it("should render My Wallet trigger button", () => {
    render(<ContextMenu />);

    expect(screen.getByRole("button", { name: "My Wallet" })).toBeVisible();
    expect(screen.getByTestId("my-wallet-avatar")).toBeVisible();
  });

  it("should show settings and notifications buttons inside the popover when opened", async () => {
    const { user } = render(<ContextMenu />);

    await user.click(screen.getByRole("button", { name: "My Wallet" }));

    await waitFor(() => {
      expect(screen.getByTestId("topbar-action-button-settings")).toBeVisible();
      expect(screen.getByTestId("topbar-action-button-notifications")).toBeVisible();
    });

    expect(mockTrack).toHaveBeenCalledWith("button_clicked", {
      button: MY_WALLET_TRACKING_BUTTON.menu,
      page: SEEDED_TRACKING_PAGE,
    });
  });

  it("should navigate to /settings with 'My Wallet' tracking source when clicking settings", async () => {
    const { user } = render(<ContextMenu />);

    await user.click(screen.getByRole("button", { name: "My Wallet" }));

    await waitFor(() => {
      expect(screen.getByTestId("topbar-action-button-settings")).toBeVisible();
    });

    await user.click(screen.getByTestId("topbar-action-button-settings"));

    expect(mockSetTrackingSource).toHaveBeenCalledWith("My Wallet");
    expect(mockNavigate).toHaveBeenCalledWith("/settings");
    expect(mockTrack).toHaveBeenCalledWith("button_clicked", {
      button: MY_WALLET_TRACKING_BUTTON.settings,
      page: MY_WALLET_TRACKING_PAGE_NAME,
    });
  });

  describe("avatar picker", () => {
    const withAvatarFlag = (isEnabled: boolean) =>
      withFlagOverrides({ avatar: { enabled: isEnabled } });

    const openMenu = async (user: ReturnType<typeof render>["user"]) => {
      await user.click(screen.getByRole("button", { name: "My Wallet" }));
      await waitFor(() => {
        expect(screen.getByTestId("topbar-action-button-settings")).toBeVisible();
      });
    };

    it("should not offer to edit the avatar when the avatar flag is off", async () => {
      const { user } = render(<ContextMenu />, { initialState: withAvatarFlag(false) });

      await openMenu(user);

      expect(screen.queryByTestId("user-avatar-edit-badge")).not.toBeInTheDocument();
      expect(screen.queryByRole("button", { name: "Edit your avatar" })).not.toBeInTheDocument();
    });

    it("should open the avatar picker and track it when the avatar is clicked", async () => {
      const { user } = render(<ContextMenu />, { initialState: withAvatarFlag(true) });

      await openMenu(user);
      expect(screen.getByTestId("user-avatar-edit-badge")).toBeVisible();

      await user.click(screen.getByRole("button", { name: "Edit your avatar" }));

      expect(await screen.findByTestId("avatar-picker-dialog")).toBeVisible();
      expect(mockTrack).toHaveBeenCalledWith("button_clicked", {
        button: MY_WALLET_TRACKING_BUTTON.avatar,
        page: MY_WALLET_TRACKING_PAGE_NAME,
      });
    });

    it("should keep the picker open with the saved avatar selected once the menu is closed", async () => {
      const { user, store } = render(<ContextMenu />, { initialState: withAvatarFlag(true) });
      act(() => {
        store.dispatch(setAvatar(mockAvatar({ icon: "beer", color: "yellow" })));
      });

      await openMenu(user);
      await user.click(screen.getByRole("button", { name: "Edit your avatar" }));

      expect(await screen.findByTestId("avatar-picker-dialog")).toBeVisible();
      expect(screen.queryByTestId("topbar-action-button-settings")).not.toBeInTheDocument();
      expect(await screen.findByRole("button", { name: "beer" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(screen.getByRole("button", { name: "yellow" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("should save the chosen avatar and close the picker when the user applies it", async () => {
      const { user, store } = render(<ContextMenu />, { initialState: withAvatarFlag(true) });

      await openMenu(user);
      await user.click(screen.getByRole("button", { name: "Edit your avatar" }));
      await user.click(await screen.findByRole("button", { name: "beer" }));
      await user.click(screen.getByRole("button", { name: "yellow" }));
      await user.click(screen.getByTestId("avatar-picker-apply"));

      await waitFor(() => {
        expect(screen.queryByTestId("avatar-picker-dialog")).not.toBeInTheDocument();
      });
      expect(selectAvatar(store.getState())).toEqual({ icon: "beer", color: "yellow" });
    });

    it("should save nothing when the user closes the picker without applying", async () => {
      const { user, store } = render(<ContextMenu />, { initialState: withAvatarFlag(true) });

      await openMenu(user);
      await user.click(screen.getByRole("button", { name: "Edit your avatar" }));
      await user.click(await screen.findByRole("button", { name: "beer" }));
      await user.keyboard("{Escape}");

      await waitFor(() => {
        expect(screen.queryByTestId("avatar-picker-dialog")).not.toBeInTheDocument();
      });
      expect(selectAvatar(store.getState())).toBeNull();
    });
  });
});
