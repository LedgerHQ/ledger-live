import React from "react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { render, screen, within } from "@testing-library/react";
import { englishCopy } from "../../../../__tests__/englishCopy";
import { setupStepperTestIds, stageDescriptionTestId, stageTitleTestId } from "../../../../testIds";
import type { SetupStage } from "../../../../logic/toSetupStage";
import { SetupStepper } from "./SetupStepper";
import type { SetupStepperProps } from "./types";
import { fillCopy } from "../../../../__tests__/fillCopy";

const onboarding = englishCopy.deviceOnboarding;
const earlySecurityCheck = englishCopy.earlySecurityCheck;

jest.mock("@ledgerhq/lumen-ui-react", () => require("../../../../__tests__/mocks/lumenStepper"));

function stage(overrides: Partial<SetupStage>): SetupStage {
  return { index: 0, total: 5, kind: "checks", indicator: "loading", ...overrides };
}

function renderStepper(props: Partial<SetupStepperProps> = {}) {
  render(
    <I18nTestProvider resources={{ en: { translation: englishCopy } }}>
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

describe("SetupStepper", () => {
  it("should count the steps from one on a touchscreen device", () => {
    renderStepper({ stage: stage({ index: 2, total: 5, kind: "pin", indicator: "none" }) });

    expect(screen.getByTestId("stepper")).toHaveTextContent("3/5");
    expect(screen.getByTestId("stepper")).toHaveAttribute("data-current-step", "2");
    expect(screen.getByTestId("stepper")).toHaveAttribute("data-total-steps", "5");
    expect(screen.getByTestId(stageTitleTestId("pin"))).toHaveTextContent(
      onboarding.setup.pin.title,
    );
    expect(screen.getByTestId(stageDescriptionTestId("pin"))).toHaveTextContent(
      onboarding.setup.pin.description,
    );
  });

  it("should count four steps on a Nano that asks no device name", () => {
    renderStepper({ stage: stage({ index: 1, total: 4, kind: "setupChoice", indicator: "none" }) });

    expect(screen.getByTestId("stepper")).toHaveTextContent("2/4");
    expect(screen.getByTestId("stepper")).toHaveAttribute("data-total-steps", "4");
    expect(screen.getByTestId(stageTitleTestId("setupChoice"))).toHaveTextContent(
      onboarding.setup.setupChoice.title,
    );
    expect(screen.queryByTestId(stageDescriptionTestId("setupChoice"))).toBeNull();
  });

  it("should name the device with the product name", () => {
    renderStepper({ stage: stage({ index: 1, kind: "naming", indicator: "none" }) });

    expect(screen.getByTestId(stageDescriptionTestId("naming"))).toHaveTextContent(
      fillCopy(onboarding.setup.naming.description, { productName: "Ledger Nano X" }),
    );
  });

  it("should show a spinner and no check mark while the checks run", () => {
    const stepper = renderStepper();

    expect(stepper.getByText(onboarding.setup.checks.title)).toBeVisible();
    expect(stepper.getByText(onboarding.setup.checks.description)).toBeVisible();
    expect(screen.getByTestId(setupStepperTestIds.stageLoading)).toBeVisible();
    expect(screen.queryByTestId(setupStepperTestIds.stageSuccess)).toBeNull();
  });

  it("should show a check mark and no spinner once the checks are done", () => {
    const stepper = renderStepper({ stage: stage({ indicator: "success" }) });

    expect(stepper.getByText(onboarding.setup.checks.successDescription)).toBeVisible();
    expect(screen.getByTestId(setupStepperTestIds.stageSuccess)).toBeVisible();
    expect(screen.queryByTestId(setupStepperTestIds.stageLoading)).toBeNull();
  });

  it("should show no indicator on the other stages", () => {
    renderStepper({ stage: stage({ index: 1, kind: "naming", indicator: "none" }) });

    expect(screen.queryByTestId(setupStepperTestIds.stageLoading)).toBeNull();
    expect(screen.queryByTestId(setupStepperTestIds.stageSuccess)).toBeNull();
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
        fillCopy(earlySecurityCheck.genuineCheckNonGenuineDrawer.title, {
          productName: "Ledger Nano X",
        }),
      ),
    ).toBeVisible();
  });

  it("should show the Secret Recovery Phrase on the security stage", () => {
    renderStepper({ stage: stage({ index: 4, kind: "security", indicator: "none" }) });

    expect(screen.getByTestId(stageTitleTestId("security"))).toHaveTextContent(
      onboarding.setup.security.title,
    );
    expect(screen.getByTestId(stageDescriptionTestId("security"))).toHaveTextContent(
      onboarding.setup.security.description,
    );
  });

  it("should show the Recovery Key during the Recovery Key backup", () => {
    renderStepper({
      stage: stage({ index: 4, kind: "security", indicator: "none", detail: "recoveryKey" }),
    });

    expect(screen.getByTestId(stageDescriptionTestId("security", "recoveryKey"))).toHaveTextContent(
      onboarding.setup.security.recoveryKeyDescription,
    );
  });

  it("should show Restore access in place of the security setup on the restore path", () => {
    renderStepper({ stage: stage({ index: 4, kind: "restore", indicator: "none" }) });

    expect(screen.getByTestId(stageTitleTestId("restore"))).toHaveTextContent(
      onboarding.setup.restore.title,
    );
    expect(screen.queryByTestId(stageDescriptionTestId("restore"))).toBeNull();
  });

  it("should show the Secret Recovery Phrase while the restore words are entered", () => {
    renderStepper({
      stage: stage({ index: 4, kind: "restore", indicator: "none", detail: "recoveryPhrase" }),
    });

    expect(
      screen.getByTestId(stageDescriptionTestId("restore", "recoveryPhrase")),
    ).toHaveTextContent(onboarding.setup.restore.recoveryPhraseDescription);
  });

  it("should end the OS version check as not up to date when the update was skipped", () => {
    const stepper = renderStepper({
      stage: stage({ index: 4, kind: "osCheck", indicator: "success" }),
      firmwareDeclined: true,
    });

    expect(stepper.getByText(onboarding.setup.checks.notUpToDateDescription)).toBeVisible();
  });

  it("should say the OS is up to date once the checks confirmed it", () => {
    const stepper = renderStepper({
      stage: stage({ kind: "checks", indicator: "success" }),
    });

    expect(stepper.getByText(onboarding.setup.checks.successDescription)).toBeVisible();
  });

  it("should not claim the OS is up to date when its version check was skipped", () => {
    const stepper = renderStepper({
      stage: stage({ kind: "checks", indicator: "success" }),
      firmwareUpToDate: false,
    });

    expect(stepper.getByText(onboarding.setup.genuine.successDescription)).toBeVisible();
    expect(stepper.queryByText(onboarding.setup.checks.successDescription)).toBeNull();
  });
});
