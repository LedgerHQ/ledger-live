import React from "react";
import { Text } from "react-native";
import { FirmwareNotRecognized } from "@ledgerhq/live-common/errors";
import { render, screen, withFlagOverrides } from "@tests/test-renderer";
import { BlockingStateType } from "@ledgerhq/live-dmk-shared";
import { DeviceModelId } from "@ledgerhq/types-devices";
import { InvalidProvider } from "LLM/components/DeviceIntentExecutor/ContextInitializer/components/InvalidProvider";
import { DeviceIntentTrackingProvider } from "LLM/components/DeviceIntentExecutor/utils/DeviceIntentTrackingContext";
import GenuineCheckErrorDrawer from "LLM/components/GenuineCheckErrorDrawer";
import { renderError } from "~/components/DeviceAction/rendering";
import { useDeviceOnboardingFlowPortsAdapter } from "LLM/features/DeviceOnboarding/ports/useDeviceOnboardingFlowPortsAdapter";
import { DeviceOnboardingProvider } from "LLM/features/DeviceOnboarding/hooks/DeviceOnboardingProvider";
import { NotificationsPromptProvider } from "LLM/features/NotificationsPrompt";
import { developerToolsUnlockedSelector } from "~/reducers/settings";
import { NavigatorName, ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import ProviderWarning from "~/screens/MyLedgerDevice/ProviderWarning";

const mockNavigate = jest.fn();
jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ navigate: mockNavigate, addListener: () => () => {} }),
}));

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
  const { t } = useTranslation();
  return renderError({ t, error } as never);
}

function DeviceIntentError() {
  return (
    <DeviceIntentTrackingProvider value={{ sourceFlow: "my_ledger" }}>
      <InvalidProvider
        state={{ type: BlockingStateType.InvalidProvider }}
        device={{
          id: "device-id",
          modelId: DeviceModelId.europa,
          name: "Ledger Flex",
          productName: "Ledger Flex",
          wired: false,
        }}
        onCancel={() => {}}
      />
    </DeviceIntentTrackingProvider>
  );
}

function DeviceOnboardingButton() {
  const { onOpenExperimentalSettings } = useDeviceOnboardingFlowPortsAdapter();
  return <Text onPress={onOpenExperimentalSettings}>Go to settings</Text>;
}

const ENTRY_POINTS = [
  { name: "device action error", ui: <DeviceActionError /> },
  { name: "device intent error", ui: <DeviceIntentError /> },
  {
    name: "genuine check error",
    ui: (
      <GenuineCheckErrorDrawer
        isOpen
        onRetry={() => {}}
        onCancel={() => {}}
        productName="Ledger Flex"
        error={error}
      />
    ),
  },
];

const settingsRoute = (params: object) => [
  NavigatorName.Base,
  { screen: NavigatorName.Settings, params },
];

describe("Entry points to the My Ledger provider setting", () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockEnv = {};
  });

  it.each(ENTRY_POINTS)(
    "GIVEN newSettings on, WHEN the button of the $name is pressed, THEN it should unlock and open Debug",
    async ({ ui }) => {
      // GIVEN
      const { user, store } = render(ui, {
        overrideInitialState: withFlagOverrides({ newSettings: { enabled: true } }),
      });
      expect(await screen.findByText('select "Debug"', { exact: false })).toBeVisible();

      // WHEN
      await user.press(screen.getByText("Go to settings"));

      // THEN
      expect(mockNavigate).toHaveBeenCalledWith(
        ...settingsRoute({
          screen: ScreenName.SettingsSection,
          params: { section: "debug", debugSection: "configuration" },
        }),
      );
      expect(developerToolsUnlockedSelector(store.getState())).toBe(true);
    },
  );

  it.each(ENTRY_POINTS)(
    "GIVEN newSettings off, WHEN the button of the $name is pressed, THEN it should open Experimental features",
    async ({ ui }) => {
      // GIVEN
      const { user } = render(ui, {
        overrideInitialState: withFlagOverrides({ newSettings: { enabled: false } }),
      });
      expect(
        await screen.findByText('select "Experimental features"', { exact: false }),
      ).toBeVisible();

      // WHEN
      await user.press(screen.getByText("Go to settings"));

      // THEN
      expect(mockNavigate).toHaveBeenCalledWith(
        ...settingsRoute({ screen: ScreenName.ExperimentalSettings }),
      );
    },
  );

  it.each([
    {
      newSettings: "on",
      enabled: true,
      route: {
        screen: ScreenName.SettingsSection,
        params: { section: "debug", debugSection: "configuration" },
      },
    },
    {
      newSettings: "off",
      enabled: false,
      route: { screen: ScreenName.ExperimentalSettings },
    },
  ])(
    "GIVEN newSettings $newSettings, WHEN the button of the device onboarding error is pressed, THEN it should open the provider setting",
    async ({ enabled, route }) => {
      // GIVEN
      const { user } = render(
        <NotificationsPromptProvider>
          <DeviceOnboardingProvider>
            <DeviceOnboardingButton />
          </DeviceOnboardingProvider>
        </NotificationsPromptProvider>,
        { overrideInitialState: withFlagOverrides({ newSettings: { enabled } }) },
      );

      // WHEN
      await user.press(screen.getByText("Go to settings"));

      // THEN
      expect(mockNavigate).toHaveBeenCalledWith(...settingsRoute(route));
    },
  );

  describe("My Ledger warning", () => {
    const debugRoute = {
      screen: ScreenName.SettingsSection,
      params: { section: "debug", debugSection: "configuration" },
    };

    it.each([
      {
        active: "only developer mode",
        provider: 1,
        devMode: true,
        enabled: true,
        route: { screen: ScreenName.SettingsSection, params: { section: "developer" } },
      },
      {
        active: "only the provider",
        provider: 4,
        devMode: false,
        enabled: true,
        route: debugRoute,
      },
      {
        active: "the provider and developer mode",
        provider: 4,
        devMode: true,
        enabled: true,
        route: debugRoute,
      },
      {
        active: "only developer mode",
        provider: 1,
        devMode: true,
        enabled: false,
        route: { screen: ScreenName.ExperimentalSettings },
      },
    ])(
      "GIVEN newSettings enabled is $enabled and $active active, WHEN the button is pressed, THEN it should open the matching settings",
      async ({ provider, devMode, enabled, route }) => {
        // GIVEN
        mockEnv = { FORCE_PROVIDER: provider, MANAGER_DEV_MODE: devMode };
        const { user } = render(<ProviderWarning />, {
          overrideInitialState: withFlagOverrides({ newSettings: { enabled } }),
        });

        // WHEN
        await user.press(screen.getByText("Go to settings"));

        // THEN
        expect(mockNavigate).toHaveBeenCalledWith(...settingsRoute(route));
      },
    );
  });
});
