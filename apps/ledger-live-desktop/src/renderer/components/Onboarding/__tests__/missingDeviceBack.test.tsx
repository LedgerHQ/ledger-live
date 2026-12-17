import React, { useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router";
import { DeviceModelId } from "@ledgerhq/devices";
import { render, screen } from "tests/testSetup";
import { OnboardingContext, type NullableDeviceModelId } from "../OnboardingContext";
import { SelectDevice } from "../Screens/SelectDevice";
import { SelectUseCase } from "../Screens/SelectUseCase";
import { useOnboardingNavigate } from "../useOnboardingNavigate";

function TutorialPreviousProbe() {
  const navigate = useOnboardingNavigate();
  return (
    <>
      <button type="button" onClick={() => navigate("/onboarding/select-use-case")}>
        Leave the tutorial
      </button>
      <button type="button" onClick={() => navigate("/recover/protect?redirectTo=restore")}>
        Open Recover
      </button>
      <button type="button" onClick={() => navigate("/onboarding/connect-device/next-step")}>
        Next tutorial step
      </button>
      <button type="button" onClick={() => navigate("/USBTroubleshooting")}>
        Open USB troubleshooting
      </button>
    </>
  );
}

function RecoverProbe() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Close Recover
    </button>
  );
}

function UsbTroubleshootingProbe() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate(-1)}>
      Close USB troubleshooting
    </button>
  );
}

function WelcomeProbe() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => navigate("/start")}>
      Get started
    </button>
  );
}

function DeviceGroupsProbe() {
  const navigate = useNavigate();
  const { state } = useLocation();
  return (
    <button
      type="button"
      data-testid="device-group-selection"
      data-state={JSON.stringify(state)}
      onClick={() => navigate(-1)}
    >
      Leave the device groups
    </button>
  );
}

function MissingDeviceOnboarding() {
  const [deviceModelId, setDeviceModelId] = useState<NullableDeviceModelId>(null);
  return (
    <OnboardingContext.Provider value={{ deviceModelId, setDeviceModelId }}>
      <Routes>
        <Route path="/welcome" element={<p data-testid="welcome" />} />
        <Route
          path="/start"
          element={
            <Navigate to="/onboarding/select-device" state={{ missingDevice: true }} replace />
          }
        />
        <Route
          path="/quick-action"
          element={
            <Navigate
              to="/onboarding/select-device"
              state={{ missingDevice: true, fromQuickAction: true }}
              replace
            />
          }
        />
        <Route path="/onboarding/select-device" element={<SelectDevice />} />
        <Route path="/onboarding/device-onboarding/select-device" element={<DeviceGroupsProbe />} />
        <Route
          path="/onboarding/connect-device/*"
          element={deviceModelId ? <TutorialPreviousProbe /> : <SelectDevice />}
        />
        <Route
          path="/onboarding/select-use-case"
          element={<SelectUseCase setUseCase={() => {}} setOpenedPedagogyModal={() => {}} />}
        />
      </Routes>
      <WelcomeProbe />
    </OnboardingContext.Provider>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/USBTroubleshooting" element={<UsbTroubleshootingProbe />} />
      <Route path="/recover/*" element={<RecoverProbe />} />
      <Route path="*" element={<MissingDeviceOnboarding />} />
    </Routes>
  );
}

describe("Nano list of I don't see my device", () => {
  it("should show the Nano list again when the user goes back from the use cases", async () => {
    const { user } = render(<MissingDeviceOnboarding />, {
      initialRoute: "/start",
    });

    await user.click(screen.getByTestId(`v3-device-${DeviceModelId.nanoX}`));
    await user.click(screen.getByRole("button", { name: /previous/i }));

    expect(screen.getByTestId(`v3-device-${DeviceModelId.nanoX}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`v3-device-${DeviceModelId.stax}`)).not.toBeInTheDocument();
  });

  it("should still show the Nano list after the user comes back from a tutorial", async () => {
    const { user } = render(<MissingDeviceOnboarding />, { initialRoute: "/start" });

    await user.click(screen.getByTestId(`v3-device-${DeviceModelId.nanoX}`));
    await user.click(screen.getByTestId("v3-onboarding-initialized-device"));
    await user.click(screen.getByRole("button", { name: "Leave the tutorial" }));
    await user.click(screen.getByRole("button", { name: /previous/i }));

    expect(screen.getByTestId(`v3-device-${DeviceModelId.nanoX}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`v3-device-${DeviceModelId.stax}`)).not.toBeInTheDocument();
  });

  it("should go back to welcome after a tutorial round trip", async () => {
    const { user } = render(<MissingDeviceOnboarding />, { initialRoute: "/welcome" });

    await user.click(screen.getByRole("button", { name: "Get started" }));
    await user.click(screen.getByTestId(`v3-device-${DeviceModelId.nanoX}`));
    await user.click(screen.getByTestId("v3-onboarding-initialized-device"));
    await user.click(screen.getByRole("button", { name: "Leave the tutorial" }));
    await user.click(screen.getByRole("button", { name: /previous/i }));
    await user.click(screen.getByRole("button", { name: /previous/i }));
    await user.click(screen.getByRole("button", { name: "Leave the device groups" }));

    expect(screen.getByTestId("welcome")).toBeInTheDocument();
  });

  it("should go back to the device group selection from the Nano list", async () => {
    const { user } = render(<MissingDeviceOnboarding />, { initialRoute: "/start" });

    await user.click(screen.getByRole("button", { name: /previous/i }));

    expect(screen.getByTestId("device-group-selection")).toBeInTheDocument();
  });

  it("should keep the quick action origin when going back to the device group selection", async () => {
    const { user } = render(<MissingDeviceOnboarding />, { initialRoute: "/quick-action" });

    await user.click(screen.getByRole("button", { name: /previous/i }));

    expect(screen.getByTestId("device-group-selection")).toHaveAttribute(
      "data-state",
      '{"fromQuickAction":true}',
    );
  });

  it("should show the Nano list again when Recover closes", async () => {
    const { user } = render(<AppRoutes />, { initialRoute: "/welcome" });

    await user.click(screen.getByRole("button", { name: "Get started" }));
    await user.click(screen.getByTestId(`v3-device-${DeviceModelId.nanoX}`));
    await user.click(screen.getByTestId("v3-onboarding-initialized-device"));
    await user.click(screen.getByRole("button", { name: "Open Recover" }));
    await user.click(screen.getByRole("button", { name: "Close Recover" }));

    expect(screen.getByTestId(`v3-device-${DeviceModelId.nanoX}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`v3-device-${DeviceModelId.stax}`)).not.toBeInTheDocument();
  });

  it("should show the Nano list again when the user comes back from USB troubleshooting", async () => {
    const { user } = render(<AppRoutes />, { initialRoute: "/welcome" });

    await user.click(screen.getByRole("button", { name: "Get started" }));
    await user.click(screen.getByTestId(`v3-device-${DeviceModelId.nanoX}`));
    await user.click(screen.getByTestId("v3-onboarding-initialized-device"));
    await user.click(screen.getByRole("button", { name: "Next tutorial step" }));
    await user.click(screen.getByRole("button", { name: "Open USB troubleshooting" }));
    await user.click(screen.getByRole("button", { name: "Close USB troubleshooting" }));

    expect(screen.getByTestId(`v3-device-${DeviceModelId.nanoX}`)).toBeInTheDocument();
    expect(screen.queryByTestId(`v3-device-${DeviceModelId.stax}`)).not.toBeInTheDocument();
  });
});
