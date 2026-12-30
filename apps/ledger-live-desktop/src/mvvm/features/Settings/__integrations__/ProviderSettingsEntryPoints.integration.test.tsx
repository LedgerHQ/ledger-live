import React from "react";
import { useLocation } from "react-router";
import { FirmwareNotRecognized } from "@ledgerhq/live-common/errors";
import { render, screen, withFlagOverrides } from "tests/testSetup";
import { BlockingStateType } from "@ledgerhq/live-dmk-shared";
import { DeviceIntentTrackingProvider } from "@ledgerhq/live-dmk-shared/react";
import { CloseDeviceIntentExecutorContext } from "LLD/components/DeviceIntentExecutor/ContextInitializer/CloseDeviceIntentExecutorContext";
import { InvalidProvider } from "LLD/components/DeviceIntentExecutor/ContextInitializer/components/InvalidProvider";
import { initializerDevice } from "LLD/components/DeviceIntentExecutor/ContextInitializer/testUtils";
import { useDeviceOnboardingFlowPortsAdapter } from "LLD/features/DeviceOnboarding/ports/useDeviceOnboardingFlowPortsAdapter";
import { renderError } from "~/renderer/components/DeviceAction/rendering";
import ErrorDrawer from "~/renderer/components/SyncOnboarding/Manual/EarlySecurityChecks/ErrorDrawer";
import ProviderWarning from "~/renderer/screens/manager/DeviceDashboard/ProviderWarning";
import { developerModeSelector } from "~/renderer/reducers/settings";

let mockEnv: Record<string, unknown> = {};
jest.mock("@features/platform-env", () => {
  const actual = jest.requireActual("@features/platform-env");
  const useEnv = (name: string) => {
    const value = actual.useEnv(name);
    return name in mockEnv ? mockEnv[name] : value;
  };
  return { ...actual, __esModule: true, useEnv, default: useEnv };
});

const error = new FirmwareNotRecognized();

function DeviceActionError() {
  return renderError({ error, t: ((key: string) => key) as never });
}

const closeDeviceIntentExecutor = jest.fn();

function DeviceIntentError() {
  return (
    <DeviceIntentTrackingProvider value={{ sourceFlow: "my_ledger" }}>
      <CloseDeviceIntentExecutorContext.Provider value={closeDeviceIntentExecutor}>
        <InvalidProvider
          state={{ type: BlockingStateType.InvalidProvider }}
          device={initializerDevice}
          onCancel={() => {}}
        />
      </CloseDeviceIntentExecutorContext.Provider>
    </DeviceIntentTrackingProvider>
  );
}

function DeviceOnboardingError() {
  const { onOpenExperimentalSettings } = useDeviceOnboardingFlowPortsAdapter();
  return <button onClick={onOpenExperimentalSettings}>Go to settings</button>;
}

function CurrentPath() {
  return <output>{useLocation().pathname}</output>;
}

const ENTRY_POINTS = [
  { name: "device action error", ui: <DeviceActionError />, cta: "Go to settings" },
  {
    name: "genuine check error",
    ui: <ErrorDrawer error={error} onClickRetry={() => {}} />,
    cta: "Go to settings",
  },
  { name: "device intent error", ui: <DeviceIntentError />, cta: "Go to settings" },
  { name: "device onboarding error", ui: <DeviceOnboardingError />, cta: "Go to settings" },
  { name: "My Ledger warning", ui: <ProviderWarning />, cta: "Go to settings" },
];

const ERRORS_WITH_DESCRIPTION = ENTRY_POINTS.filter(({ name }) =>
  ["device action error", "genuine check error", "device intent error"].includes(name),
);

function renderEntryPoint(ui: React.JSX.Element, enabled: boolean) {
  return render(
    <>
      {ui}
      <CurrentPath />
    </>,
    { initialState: withFlagOverrides({ newSettings: { enabled } }) },
  );
}

describe("Entry points to the My Ledger provider setting", () => {
  beforeEach(() => {
    closeDeviceIntentExecutor.mockClear();
    mockEnv = { FORCE_PROVIDER: 4 };
  });

  it.each(ENTRY_POINTS)(
    "GIVEN newSettings on, WHEN the button of the $name is clicked, THEN it should unlock and open Debug",
    async ({ ui, cta }) => {
      // GIVEN
      const { user, store } = renderEntryPoint(ui, true);

      // WHEN
      await user.click(screen.getByText(cta));

      // THEN
      expect(screen.getByRole("status")).toHaveTextContent("/settings/debug/configuration");
      expect(developerModeSelector(store.getState())).toBe(true);
    },
  );

  it.each(ENTRY_POINTS)(
    "GIVEN newSettings off, WHEN the button of the $name is clicked, THEN it should open Experimental features",
    async ({ ui, cta }) => {
      // GIVEN
      const { user } = renderEntryPoint(ui, false);

      // WHEN
      await user.click(screen.getByText(cta));

      // THEN
      expect(screen.getByRole("status")).toHaveTextContent("/settings/experimental");
    },
  );

  it.each([
    { newSettings: "on", enabled: true, path: "/settings/developer" },
    { newSettings: "off", enabled: false, path: "/settings/experimental" },
  ])(
    "GIVEN newSettings $newSettings and only developer mode active, WHEN the button of the My Ledger warning is clicked, THEN it should open $path",
    async ({ enabled, path }) => {
      // GIVEN
      mockEnv = { FORCE_PROVIDER: 1, MANAGER_DEV_MODE: true };
      const { user } = renderEntryPoint(<ProviderWarning />, enabled);

      // WHEN
      await user.click(screen.getByText("Go to settings"));

      // THEN
      expect(screen.getByRole("status")).toHaveTextContent(path);
    },
  );

  it.each(ERRORS_WITH_DESCRIPTION)(
    "GIVEN newSettings on, WHEN the $name is displayed, THEN it should name Debug and Configuration",
    ({ ui }) => {
      // GIVEN
      const enabled = true;

      // WHEN
      renderEntryPoint(ui, enabled);

      // THEN
      expect(screen.getByText(/select ["“]Debug["”], then ["“]Configuration["”]/)).toBeVisible();
    },
  );

  it.each(ERRORS_WITH_DESCRIPTION)(
    "GIVEN newSettings off, WHEN the $name is displayed, THEN it should name Experimental features",
    ({ ui }) => {
      // GIVEN
      const enabled = false;

      // WHEN
      renderEntryPoint(ui, enabled);

      // THEN
      expect(screen.getByText(/select ["“]Experimental features["”]/)).toBeVisible();
    },
  );

  it("GIVEN newSettings on, WHEN the button of the device intent error is clicked, THEN it should close the executor", async () => {
    // GIVEN
    const { user } = renderEntryPoint(<DeviceIntentError />, true);

    // WHEN
    await user.click(screen.getByText("Go to settings"));

    // THEN
    expect(closeDeviceIntentExecutor).toHaveBeenCalledTimes(1);
  });
});
