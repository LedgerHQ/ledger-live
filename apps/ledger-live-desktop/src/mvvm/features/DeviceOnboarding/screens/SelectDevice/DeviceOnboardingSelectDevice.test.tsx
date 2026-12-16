import React from "react";
import { act } from "@testing-library/react";
import { setOverride } from "@shared/feature-flags";
import { Route, Routes, useLocation } from "react-router";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { urls } from "~/config/urls";
import { openURL } from "~/renderer/linking";
import DeviceOnboardingSelectDevice from "./index";

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

function SelectDeviceProbe() {
  const { state } = useLocation();
  return <p data-testid="nano-selection">{JSON.stringify(state)}</p>;
}

const ATOM_URL = "https://www.ledger.com/atom";

const withAtom = (enabled: boolean, url = ATOM_URL) =>
  withFlagOverrides({
    deviceOnboarding: {
      enabled: true,
      params: { connectSeededDevice: true, atom: { enabled, url } },
    },
  });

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

  it("should open the USB help for Touchscreen signers", async () => {
    const { user } = renderSelectDevice();

    await user.click(screen.getByRole("radio", { name: "Touchscreen signers" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(openURL).toHaveBeenCalledWith(urls.troubleshootingUSB);
  });

  it("should hide Ledger Atom until the flag turns it on with a link", () => {
    renderSelectDevice(withAtom(false));

    expect(screen.getByRole("radio", { name: "Touchscreen signers" })).toBeVisible();
    expect(screen.queryByRole("radio", { name: "Ledger Atom" })).not.toBeInTheDocument();
  });

  it.each(["", "https://", "file:///etc/passwd"])(
    "should hide Ledger Atom when the flag link %p cannot open",
    url => {
      renderSelectDevice(withAtom(true, url));

      expect(screen.getByRole("radio", { name: "Touchscreen signers" })).toBeVisible();
      expect(screen.queryByRole("radio", { name: "Ledger Atom" })).not.toBeInTheDocument();
    },
  );

  it("should open the Ledger Atom link of the flag", async () => {
    const { user } = renderSelectDevice(withAtom(true));

    await user.click(screen.getByRole("radio", { name: "Ledger Atom" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));

    expect(openURL).toHaveBeenCalledWith(ATOM_URL);
  });

  it("should turn Continue off when the flag hides the picked Ledger Atom", async () => {
    const view = renderSelectDevice(withAtom(true));

    await view.user.click(screen.getByRole("radio", { name: "Ledger Atom" }));
    act(() => {
      view.store.dispatch(
        setOverride({
          key: "deviceOnboarding",
          value: {
            enabled: true,
            params: { connectSeededDevice: true, atom: { enabled: false, url: ATOM_URL } },
          },
        }),
      );
    });

    expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
  });

  it("should open the Nano selection of the old onboarding for Nano classics", async () => {
    const { user } = renderSelectDevice();

    await user.click(screen.getByRole("radio", { name: "Ledger Nano classics" }));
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
