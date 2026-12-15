import React from "react";
import { render, screen } from "tests/testSetup";
import userEvent from "@testing-library/user-event";
import { getBrazeWebSdkJestMock as mockGetBrazeWebSdkJestMock } from "tests/mocks/brazeWebSdk";
import TopBar from "../index";
import { BTC_ACCOUNT } from "LLD/features/__mocks__/accounts.mock";

jest.mock("~/renderer/families", () => ({
  useLLDCoinFamily: () => ({}),
}));

jest.mock("electron-store", () => {
  return jest.fn().mockImplementation(() => ({
    get: jest.fn(),
    set: jest.fn(),
    clear: jest.fn(),
  }));
});

jest.mock("@braze/web-sdk", () => mockGetBrazeWebSdkJestMock());

describe("TopBar", () => {
  const getDefaultInitialState = (overrides = {}) => ({
    application: { hasPassword: false },
    accounts: [],
    devices: { currentDevice: null, devices: [] },
    dynamicContent: {
      desktopCards: [],
      portfolioCards: [],
      bottomPortfolioCards: [],
      actionCards: [],
      notificationsCards: [],
    },
    settings: {
      devicesModelList: [],
      anonymousUserNotifications: {},
    },
    settingsSecurity: { hideBalance: false },
    ...overrides,
  });

  it("renders ActivityIndicator when hasAccounts is true", () => {
    render(<TopBar />, {
      initialState: getDefaultInitialState({
        accounts: [BTC_ACCOUNT],
      }),
    });

    expect(screen.getByTestId("topbar-action-button-synchronize")).toBeVisible();
  });

  it("does not render ActivityIndicator when hasAccounts is false", () => {
    render(<TopBar />, {
      initialState: getDefaultInitialState(),
    });

    expect(screen.queryByTestId("topbar-action-button-synchronize")).toBeNull();
  });

  it("renders all slot actions when hasAccounts is true", () => {
    render(<TopBar />, {
      initialState: getDefaultInitialState({
        accounts: [BTC_ACCOUNT],
      }),
    });

    expect(screen.getByTestId("topbar-action-button-synchronize")).toBeVisible();
    expect(screen.getByTestId("topbar-action-button-discreet")).toBeVisible();
    expect(screen.queryByTestId("topbar-action-button-my-ledger")).toBeNull();
    expect(screen.queryByTestId("topbar-action-button-notifications")).toBeNull();
    expect(screen.queryByTestId("topbar-action-button-settings")).toBeNull();
  });

  describe("discreetMode", () => {
    it("toggles discreetMode when clicking the button", async () => {
      const user = userEvent.setup();
      const { store } = render(<TopBar />, {
        initialState: getDefaultInitialState(),
      });

      const discreetButton = screen.getByTestId("topbar-action-button-discreet");
      expect(discreetButton).toBeVisible();
      expect(store.getState().settingsSecurity.hideBalance).toBe(false);

      await user.click(discreetButton);
      expect(store.getState().settingsSecurity.hideBalance).toBe(true);

      await user.click(discreetButton);
      expect(store.getState().settingsSecurity.hideBalance).toBe(false);
    });
  });
});
