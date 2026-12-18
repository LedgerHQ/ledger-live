import React from "react";
import { render, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { selectAvatar } from "@domain/entity-avatar";
import { useNavigate } from "react-router";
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

  describe("avatar", () => {
    const openMenu = async (initialState = {}) => {
      const rendered = render(<ContextMenu />, { initialState });
      await rendered.user.click(screen.getByRole("button", { name: "My Wallet" }));
      await waitFor(() => {
        expect(screen.getByTestId("topbar-action-button-settings")).toBeVisible();
      });
      return rendered;
    };

    it("should not offer to edit the avatar when the avatar flag is off", async () => {
      await openMenu();

      expect(screen.queryByTestId("user-avatar-edit-badge")).not.toBeInTheDocument();
    });

    const openPicker = async () => {
      const rendered = await openMenu(withFlagOverrides({ avatar: { enabled: true } }));
      await rendered.user.click(screen.getByRole("button", { name: "Edit your avatar" }));
      await screen.findByTestId("avatar-picker-icon-user");
      return rendered;
    };

    it("should open the avatar picker from the avatar of the menu when the avatar flag is on", async () => {
      await openPicker();

      expect(screen.getByRole("dialog", { name: "Choose your icon" })).toBeVisible();
      expect(mockTrack).toHaveBeenCalledWith("button_clicked", {
        button: "avatar",
        page: MY_WALLET_TRACKING_PAGE_NAME,
      });
    });

    it("should keep the avatar picker open once the menu is closed, with the saved avatar selected", async () => {
      await openPicker();

      await screen.findByRole("dialog", { name: "Choose your icon" });
      expect(screen.queryByTestId("topbar-action-button-settings")).not.toBeInTheDocument();
      expect(screen.getByTestId("avatar-picker-icon-user")).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByTestId("avatar-picker-color-black")).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    });

    it("should offer every icon and colour listed by the CDN manifest", async () => {
      await openPicker();

      expect(screen.getAllByTestId(/^avatar-picker-icon-/)).toHaveLength(13);
      expect(screen.getAllByTestId(/^avatar-picker-color-/)).toHaveLength(6);
    });

    it("should save the chosen icon and colour on apply, then close the picker", async () => {
      const { user, store } = await openPicker();
      await screen.findByRole("dialog", { name: "Choose your icon" });

      await user.click(screen.getByTestId("avatar-picker-icon-beer"));
      await user.click(screen.getByTestId("avatar-picker-color-yellow"));
      await user.click(screen.getByTestId("avatar-picker-apply"));

      expect(selectAvatar(store.getState())).toEqual({ icon: "beer", color: "yellow" });
      await waitFor(() => {
        expect(screen.queryByRole("dialog", { name: "Choose your icon" })).not.toBeInTheDocument();
      });
    });

    it("should not save an avatar when the picker is closed without applying", async () => {
      const { user, store } = await openPicker();
      await screen.findByRole("dialog", { name: "Choose your icon" });

      await user.click(screen.getByTestId("avatar-picker-icon-beer"));
      await user.keyboard("{Escape}");

      await waitFor(() => {
        expect(screen.queryByRole("dialog", { name: "Choose your icon" })).not.toBeInTheDocument();
      });
      expect(selectAvatar(store.getState())).toBeNull();
    });
  });
});
