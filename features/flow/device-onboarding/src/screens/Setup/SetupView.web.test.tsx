import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { fireEvent, render, screen } from "@testing-library/react";
import { englishCopy } from "../../__tests__/englishCopy";
import { createFakePorts } from "../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { setupStepperTestIds, setupTestIds } from "../../testIds";
import type { OnboardingDevice } from "../../types";
import { SetupScreen } from "./Setup";
import type { SetupScreenProps } from "./types";
import { fillCopy } from "../../__tests__/fillCopy";

const onboarding = englishCopy.deviceOnboarding;

jest.mock("@ledgerhq/lumen-ui-react", () => require("../../__tests__/mocks/lumenStepper"));

jest.mock("@shared/lottie/web", () => ({
  Lottie: () => <div data-testid="lottie" />,
}));

const stax: OnboardingDevice = {
  id: "device-id",
  name: "Lily's Stax",
  modelId: DeviceModelId.STAX,
  wired: true,
};

const linking = { openExternal: jest.fn() };

function Providers({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <I18nTestProvider resources={{ en: { translation: englishCopy } }}>
      <LinkingProvider config={linking}>
        <DeviceOnboardingFlowPortsProvider ports={createFakePorts()}>
          {children}
        </DeviceOnboardingFlowPortsProvider>
      </LinkingProvider>
    </I18nTestProvider>
  );
}

function renderSetup(overrides: Partial<SetupScreenProps> = {}) {
  const onQuit = jest.fn();
  render(
    <SetupScreen
      device={stax}
      stage={{ index: 0, total: 5, kind: "checks", indicator: "loading" }}
      checks={null}
      onQuit={onQuit}
      onOpenExperimentalSettings={jest.fn()}
      {...overrides}
    />,
    { wrapper: Providers },
  );
  return { onQuit };
}

describe("SetupScreen on the web", () => {
  it("should ask to leave when the close button is pressed", () => {
    const { onQuit } = renderSetup();

    fireEvent.click(screen.getByRole("button", { name: onboarding.checks.close }));

    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("should label the close button for the keyboard and assistive technologies", () => {
    renderSetup();

    expect(screen.getByTestId(setupTestIds.close)).toHaveAccessibleName(onboarding.checks.close);
  });

  it("should show the title and the device name", () => {
    renderSetup();

    expect(screen.getByTestId(setupTestIds.screen)).toBeVisible();
    expect(screen.getByText(onboarding.setup.title)).toBeVisible();
    expect(screen.getByText("Lily's Stax")).toBeVisible();
  });

  it("should show the stage of the device in the stepper", () => {
    renderSetup({ stage: { index: 1, total: 5, kind: "naming", indicator: "none" } });

    expect(screen.getByTestId(setupStepperTestIds.stepper)).toHaveTextContent(
      onboarding.setup.naming.title,
    );
    expect(screen.getByTestId(setupStepperTestIds.stepper)).toHaveTextContent(
      fillCopy(onboarding.setup.naming.description, { productName: "Ledger Stax" }),
    );
  });
});
