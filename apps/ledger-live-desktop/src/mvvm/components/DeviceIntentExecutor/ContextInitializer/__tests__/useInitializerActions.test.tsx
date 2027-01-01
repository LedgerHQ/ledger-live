import React from "react";
import { renderHook } from "tests/testSetup";
import { useNavigate } from "react-router";
import { urls } from "~/config/urls";
import { useLocalizedUrl } from "~/renderer/hooks/useLocalizedUrls";
import { openURL } from "~/renderer/linking";
import { CloseDeviceIntentExecutorContext } from "../CloseDeviceIntentExecutorContext";
import { useInitializerActions } from "../hooks/useInitializerActions";

jest.mock("react-router", () => ({
  ...jest.requireActual("react-router"),
  useNavigate: jest.fn(),
}));

jest.mock("~/renderer/hooks/useLocalizedUrls", () => ({
  useLocalizedUrl: jest.fn(),
}));

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

const mockedUseNavigate = jest.mocked(useNavigate);
const mockedUseLocalizedUrl = jest.mocked(useLocalizedUrl);
const mockedOpenURL = jest.mocked(openURL);
const navigate = jest.fn();
const closeDeviceIntentExecutor = jest.fn();

function renderInitializerActions() {
  return renderHook(() => useInitializerActions(), {
    wrapper: ({ children }) => (
      <CloseDeviceIntentExecutorContext.Provider value={closeDeviceIntentExecutor}>
        {children}
      </CloseDeviceIntentExecutorContext.Provider>
    ),
  });
}

describe("useInitializerActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseNavigate.mockReturnValue(navigate);
    mockedUseLocalizedUrl.mockReturnValue("https://support.ledger.com/en");
  });

  it("GIVEN no search query WHEN opening My Ledger THEN it navigates to Manager and closes", () => {
    // GIVEN
    const { result } = renderInitializerActions();

    // WHEN
    result.current.openMyLedger();

    // THEN
    expect(navigate).toHaveBeenCalledWith("/manager");
    expect(closeDeviceIntentExecutor).toHaveBeenCalledTimes(1);
  });

  it("GIVEN an app search query WHEN opening My Ledger THEN it navigates to Manager with encoded search and closes", () => {
    // GIVEN
    const { result } = renderInitializerActions();

    // WHEN
    result.current.openMyLedger("Ethereum Classic");

    // THEN
    expect(navigate).toHaveBeenCalledWith("/manager?q=Ethereum%20Classic");
    expect(closeDeviceIntentExecutor).toHaveBeenCalledTimes(1);
  });

  it("GIVEN firmware update is required WHEN opening firmware update THEN it navigates to Manager firmware route and closes", () => {
    // GIVEN
    const { result } = renderInitializerActions();

    // WHEN
    result.current.openMyLedgerFirmwareUpdate();

    // THEN
    expect(navigate).toHaveBeenCalledWith("/manager?firmwareUpdate=true");
    expect(closeDeviceIntentExecutor).toHaveBeenCalledTimes(1);
  });

  it("GIVEN a device is not onboarded WHEN opening onboarding THEN it navigates to desktop onboarding entry and closes", () => {
    // GIVEN
    const { result } = renderInitializerActions();

    // WHEN
    result.current.openOnboarding();

    // THEN
    expect(navigate).toHaveBeenCalledWith("/onboarding/select-device");
    expect(closeDeviceIntentExecutor).toHaveBeenCalledTimes(1);
  });

  it("GIVEN experimental settings are requested WHEN opening them THEN it navigates to experimental settings and closes", () => {
    // GIVEN
    const { result } = renderInitializerActions();

    // WHEN
    result.current.openExperimentalSettings();

    // THEN
    expect(navigate).toHaveBeenCalledWith("/settings/experimental");
    expect(closeDeviceIntentExecutor).toHaveBeenCalledTimes(1);
  });

  it("GIVEN contact support is requested WHEN opening support THEN it opens the localized support URL without closing", () => {
    // GIVEN
    const { result } = renderInitializerActions();

    // WHEN
    result.current.openSupport();

    // THEN
    expect(mockedUseLocalizedUrl).toHaveBeenCalledWith(urls.contactSupport);
    expect(mockedOpenURL).toHaveBeenCalledWith("https://support.ledger.com/en");
    expect(closeDeviceIntentExecutor).not.toHaveBeenCalled();
  });

  it("GIVEN a caller outside the context initializer WHEN opening My Ledger THEN it only navigates", () => {
    // GIVEN
    const { result } = renderHook(() => useInitializerActions());

    // WHEN
    result.current.openMyLedger();

    // THEN
    expect(navigate).toHaveBeenCalledWith("/manager");
    expect(closeDeviceIntentExecutor).not.toHaveBeenCalled();
  });
});
