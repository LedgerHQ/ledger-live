import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { render, renderHook, screen, within } from "@testing-library/react-native";
import { SetupStepper } from "./SetupStepper";
import type { SetupStepperProps } from "./types";
import { setupStepperTestIds, stageDescriptionTestId, stageTitleTestId } from "../../../../testIds";
import type { SetupStage } from "../../../../logic/toSetupStage";
import { useSetupStepperViewModel } from "./useSetupStepperViewModel";
import { englishCopy } from "../../../../__tests__/englishCopy";
import { fillCopy } from "../../../../__tests__/fillCopy";

const onboarding = englishCopy.deviceOnboarding;

const COPY = { en: { translation: englishCopy } };

function stage(overrides: Partial<SetupStage>): SetupStage {
  return { index: 0, total: 5, kind: "checks", indicator: "loading", ...overrides };
}

function renderStepper(props: Partial<SetupStepperProps> = {}) {
  render(
    <I18nTestProvider resources={COPY}>
      <SetupStepper
        stage={stage({})}
        checksIdle={false}
        notGenuine={false}
        firmwareDeclined={false}
        firmwareUpToDate
        productName="Ledger Nano X"
        {...props}
      />
    </I18nTestProvider>,
  );
  return within(screen.getByTestId(setupStepperTestIds.stepper));
}

function viewModel(props: Partial<SetupStepperProps>) {
  const { result } = renderHook(
    () =>
      useSetupStepperViewModel({
        stage: stage({}),
        checksIdle: false,
        notGenuine: false,
        firmwareDeclined: false,
        firmwareUpToDate: true,
        productName: "Ledger Nano X",
        ...props,
      }),
    { wrapper: ({ children }) => <I18nTestProvider resources={COPY}>{children}</I18nTestProvider> },
  );
  return result.current;
}

describe("SetupStepper", () => {
  it("should count the steps from one", () => {
    expect(viewModel({ stage: stage({ index: 2, total: 4, kind: "pin" }) })).toMatchObject({
      label: "3/4",
      completedSteps: 2,
      totalSteps: 4,
      title: onboarding.setup.pin.title,
    });
  });

  it("should tag the stage title with the stage kind", () => {
    renderStepper({ stage: stage({ index: 2, kind: "pin" }) });

    expect(screen.getByTestId(stageTitleTestId("pin"))).toHaveTextContent(
      onboarding.setup.pin.title,
    );
  });

  it("should tag the description with the stage detail", () => {
    renderStepper({ stage: stage({ index: 3, kind: "restore", detail: "recoveryPhrase" }) });

    expect(
      screen.getByTestId(stageDescriptionTestId("restore", "recoveryPhrase")),
    ).toHaveTextContent(onboarding.setup.restore.recoveryPhraseDescription);
  });

  it("should show the genuine check alone with its progress", () => {
    const stepper = renderStepper({ stage: stage({ kind: "genuine" }) });

    expect(stepper.getByText(onboarding.setup.genuine.title)).toBeVisible();
    expect(stepper.getByText(onboarding.setup.genuine.description)).toBeVisible();
    expect(screen.getByTestId(setupStepperTestIds.stageLoading)).toBeVisible();
  });

  it("should confirm a passed genuine check", () => {
    const stepper = renderStepper({ stage: stage({ kind: "genuine", indicator: "success" }) });

    expect(stepper.getByText(onboarding.setup.genuine.successDescription)).toBeVisible();
    expect(screen.getByTestId(setupStepperTestIds.stageSuccess)).toBeVisible();
  });

  it("should show the OS version check as the last step", () => {
    const stepper = renderStepper({ stage: stage({ index: 4, kind: "osCheck" }) });

    expect(viewModel({ stage: stage({ index: 4, kind: "osCheck" }) }).label).toBe("5/5");
    expect(stepper.getByText(onboarding.setup.osCheck.title)).toBeVisible();
    expect(stepper.getByText(onboarding.setup.osCheck.description)).toBeVisible();
  });

  it("should end the OS version check without a description once up to date", () => {
    const stepper = renderStepper({
      stage: stage({ index: 4, kind: "osCheck", indicator: "success" }),
    });

    expect(stepper.queryByText(onboarding.setup.osCheck.description)).toBeNull();
    expect(stepper.queryByText(onboarding.setup.checks.notUpToDateDescription)).toBeNull();
  });

  it("should end the OS version check as not up to date when the update was skipped", () => {
    const stepper = renderStepper({
      stage: stage({ index: 4, kind: "osCheck", indicator: "success" }),
      firmwareDeclined: true,
    });

    expect(stepper.getByText(onboarding.setup.checks.notUpToDateDescription)).toBeVisible();
  });

  it("should show no progress while the checks wait for the user", () => {
    renderStepper({ checksIdle: true });

    expect(screen.queryByTestId(setupStepperTestIds.stageLoading)).toBeNull();
    expect(screen.queryByTestId(setupStepperTestIds.stageSuccess)).toBeNull();
  });

  it("should say the device is not genuine once the paused checks found it", () => {
    const stepper = renderStepper({ checksIdle: true, notGenuine: true });

    expect(
      stepper.getByText(
        fillCopy(englishCopy.earlySecurityCheck.genuineCheckNonGenuineDrawer.title, {
          productName: "Ledger Nano X",
        }),
      ),
    ).toBeVisible();
  });

  it("should name the product in the device name step", () => {
    const stepper = renderStepper({ stage: stage({ index: 1, kind: "naming" }) });

    expect(
      stepper.getByText(
        fillCopy(onboarding.setup.naming.description, { productName: "Ledger Nano X" }),
      ),
    ).toBeVisible();
  });

  it("should let the bottom glow show through the card", () => {
    renderStepper();

    expect(screen.getByTestId(setupStepperTestIds.stepper).props.style).toMatchObject({
      backgroundColor: "rgba(0, 0, 0, 0.06)",
    });
  });
});
