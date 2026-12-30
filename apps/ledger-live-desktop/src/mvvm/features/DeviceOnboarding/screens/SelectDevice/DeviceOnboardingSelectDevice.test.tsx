import React from "react";
import { Route, Routes, useLocation } from "react-router";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { urls } from "~/config/urls";
import { t } from "~/renderer/i18n/init";
import { openURL } from "~/renderer/linking";
import DeviceOnboardingSelectDevice from "./index";

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

function SelectDeviceProbe() {
  const { state } = useLocation();
  return <p data-testid="nano-selection">{JSON.stringify(state)}</p>;
}

const DEVICE_ONBOARDING_ON = withFlagOverrides({
  deviceOnboarding: { enabled: true, params: { connectSeededDevice: true } },
});

function renderSelectDevice(initialState = DEVICE_ONBOARDING_ON) {
  return render(
    <Routes>
      <Route
        path="/onboarding/device-onboarding/select-device"
        element={<DeviceOnboardingSelectDevice />}
      />
      <Route path="/onboarding/device-onboarding" element={<p data-testid="connect" />} />
      <Route path="/onboarding/select-device" element={<SelectDeviceProbe />} />
      <Route path="/onboarding/welcome" element={<p data-testid="welcome" />} />
    </Routes>,
    { initialRoute: "/onboarding/device-onboarding/select-device", initialState },
  );
}

describe("DeviceOnboardingSelectDevice", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should keep the old device selection when the flag is off", () => {
    renderSelectDevice(withFlagOverrides({ deviceOnboarding: { enabled: false } }));

    expect(screen.getByTestId("nano-selection")).toBeInTheDocument();
  });

  it("should keep Continue off until a device group is picked", () => {
    renderSelectDevice();

    expect(screen.getByRole("heading", { name: "Select your Ledger device" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("should open the USB help for touchscreen devices", async () => {
    const { user } = renderSelectDevice();

    await user.click(
      screen.getByRole("radio", { name: t("deviceOnboarding.selectDevice.touchscreen") }),
    );
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(openURL).toHaveBeenCalledWith(urls.troubleshootingUSB);
  });

  it("should open the Nano selection of the old onboarding for Nano classics", async () => {
    const { user } = renderSelectDevice();

    await user.click(screen.getByRole("radio", { name: t("deviceOnboarding.selectDevice.nano") }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(screen.getByTestId("nano-selection")).toHaveTextContent('{"missingDevice":true}');
  });

  it("should go back to the connect screen", async () => {
    const { user } = renderSelectDevice();

    await user.click(screen.getByRole("button", { name: "Back" }));

    expect(screen.getByTestId("connect")).toBeInTheDocument();
  });

  it("should leave to the welcome screen from close when the onboarding is not done", async () => {
    const { user } = renderSelectDevice();

    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByTestId("welcome")).toBeInTheDocument();
  });
});
