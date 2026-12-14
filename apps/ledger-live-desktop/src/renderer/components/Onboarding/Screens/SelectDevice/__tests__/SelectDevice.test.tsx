import React from "react";
import { DeviceModelId } from "@ledgerhq/devices";
import { render, screen, waitFor, withFlagOverrides } from "tests/testSetup";
import { track } from "@shared/analytics";
import { COUNTERFEIT_WARNING_PAGE } from "LLD/features/Onboarding/components/CounterfeitWarningDialog/analytics";

const mockNavigate = jest.fn();
let mockLocationState: unknown = null;

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
}));

jest.mock("react-router", () => ({
  ...jest.requireActual<typeof import("react-router")>("react-router"),
  useNavigate: () => mockNavigate,
  useLocation: () => ({
    ...jest.requireActual<typeof import("react-router")>("react-router").useLocation(),
    state: mockLocationState,
  }),
}));

jest.mock("~/renderer/linking", () => ({
  openURL: jest.fn(),
}));

jest.mock("~/renderer/hooks/useLocalizedUrls", () => ({
  useLocalizedUrl: (url: string) => url,
}));

import { openURL } from "~/renderer/linking";
import { urls } from "~/config/urls";
import { OnboardingContext } from "../../../OnboardingContext";
import { SelectDevice } from "../index";

const renderSelectDevice = (featureFlags: Parameters<typeof withFlagOverrides>[0] = {}) => {
  const setDeviceModelId = jest.fn();

  const view = render(
    <OnboardingContext.Provider value={{ deviceModelId: null, setDeviceModelId }}>
      <SelectDevice />
    </OnboardingContext.Provider>,
    {
      initialState: withFlagOverrides(featureFlags),
    },
  );

  return { ...view, setDeviceModelId };
};

const TOUCHSCREEN_WARNING_ON = {
  lwdOnboardingCounterfeitWarningTouchscreens: { enabled: true },
};

describe("SelectDevice counterfeit warning gate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocationState = null;
  });

  it.each([DeviceModelId.stax, DeviceModelId.europa, DeviceModelId.apex])(
    "should show the dialog on %s when the touchscreen flag is on",
    async deviceModelId => {
      const { user } = renderSelectDevice(TOUCHSCREEN_WARNING_ON);

      await user.click(screen.getByTestId(`v3-device-${deviceModelId}`));

      await waitFor(() => {
        expect(screen.getByTestId("counterfeit-warning-dialog")).toBeVisible();
      });
      expect(track).toHaveBeenCalledWith("page_viewed", {
        page: COUNTERFEIT_WARNING_PAGE,
        deviceModelId,
      });
      expect(mockNavigate).not.toHaveBeenCalled();
    },
  );

  it("should go to the sync onboarding after continuing from the dialog", async () => {
    const { user } = renderSelectDevice(TOUCHSCREEN_WARNING_ON);

    await user.click(screen.getByTestId(`v3-device-${DeviceModelId.stax}`));
    await user.click(await screen.findByTestId("counterfeit-warning-continue-button"));

    await waitFor(() => {
      expect(screen.queryByTestId("counterfeit-warning-dialog")).not.toBeInTheDocument();
    });
    expect(mockNavigate).toHaveBeenCalledWith(`/onboarding/sync/${DeviceModelId.stax}`);
  });

  it("should stay on device selection after closing the dialog", async () => {
    const { user } = renderSelectDevice(TOUCHSCREEN_WARNING_ON);

    await user.click(screen.getByTestId(`v3-device-${DeviceModelId.stax}`));
    await screen.findByTestId("counterfeit-warning-dialog");
    await user.keyboard("{Escape}");

    await waitFor(() => {
      expect(screen.queryByTestId("counterfeit-warning-dialog")).not.toBeInTheDocument();
    });
    expect(screen.getByTestId(`v3-device-${DeviceModelId.stax}`)).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it("should go straight to the sync onboarding when the touchscreen flag is off", async () => {
    const { user } = renderSelectDevice({
      lwdOnboardingCounterfeitWarningTouchscreens: { enabled: false },
      lwdOnboardingCounterfeitWarning: { enabled: true },
    });

    await user.click(screen.getByTestId(`v3-device-${DeviceModelId.stax}`));

    expect(screen.queryByTestId("counterfeit-warning-dialog")).not.toBeInTheDocument();
    expect(mockNavigate).toHaveBeenCalledWith(`/onboarding/sync/${DeviceModelId.stax}`);
  });

  it.each([DeviceModelId.nanoS, DeviceModelId.nanoSP, DeviceModelId.nanoX])(
    "should not gate %s on device selection",
    async deviceModelId => {
      const { user, setDeviceModelId } = renderSelectDevice({
        ...TOUCHSCREEN_WARNING_ON,
        lwdOnboardingCounterfeitWarning: { enabled: true },
      });

      await user.click(screen.getByTestId(`v3-device-${deviceModelId}`));

      expect(screen.queryByTestId("counterfeit-warning-dialog")).not.toBeInTheDocument();
      expect(setDeviceModelId).toHaveBeenCalledWith(deviceModelId);
      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-use-case");
    },
  );
});

describe("SelectDevice in missing device mode", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocationState = { missingDevice: true };
  });

  it.each([DeviceModelId.stax, DeviceModelId.europa, DeviceModelId.apex])(
    "should open the pairing help and stay on the list for %s",
    async deviceModelId => {
      const { user } = renderSelectDevice(TOUCHSCREEN_WARNING_ON);

      await user.click(screen.getByTestId(`v3-device-${deviceModelId}`));

      expect(openURL).toHaveBeenCalledWith(urls.pairingIssues);
      expect(screen.queryByTestId("counterfeit-warning-dialog")).not.toBeInTheDocument();
      expect(mockNavigate).not.toHaveBeenCalled();
    },
  );

  it.each([DeviceModelId.nanoS, DeviceModelId.nanoSP, DeviceModelId.nanoX])(
    "should start the old onboarding for %s without a way back to the new one",
    async deviceModelId => {
      const { user, setDeviceModelId } = renderSelectDevice();

      await user.click(screen.getByTestId(`v3-device-${deviceModelId}`));

      expect(setDeviceModelId).toHaveBeenCalledWith(deviceModelId);
      expect(mockNavigate).toHaveBeenCalledWith("/onboarding/select-use-case", { replace: true });
      expect(openURL).not.toHaveBeenCalled();
    },
  );

  it("should go back to the connect screen", async () => {
    const { user } = renderSelectDevice();

    await user.click(screen.getByRole("button", { name: /previous/i }));

    expect(mockNavigate).toHaveBeenCalledWith(-1);
  });
});
