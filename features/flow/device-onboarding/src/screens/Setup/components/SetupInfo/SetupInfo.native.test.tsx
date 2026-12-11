import React from "react";
import { Linking } from "react-native";
import { TestProviders } from "../../../../__tests__/TestProviders";
import { render, screen, userEvent } from "@testing-library/react-native";
import { createFakePorts } from "../../../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../../../hooks/DeviceOnboardingFlowPortsProvider";
import { SetupInfo } from "./SetupInfo";
import type { SetupInfoProps } from "./types";
import { setupInfoTestIds } from "../../../../testIds";
import { englishCopy } from "../../../../__tests__/englishCopy";

const onboarding = englishCopy.deviceOnboarding;

const COPY = { en: { translation: englishCopy } };

function renderSetupInfo(props: Partial<SetupInfoProps> = {}) {
  const allProps: SetupInfoProps = {
    card: "setupChoice",
    suspendSheets: false,
    reportsRecoveryKey: true,
    ...props,
  };
  const view = render(
    <TestProviders resources={COPY}>
      <DeviceOnboardingFlowPortsProvider ports={createFakePorts()}>
        <SetupInfo {...allProps} />
      </DeviceOnboardingFlowPortsProvider>
    </TestProviders>,
  );
  const rerender = (next: Partial<SetupInfoProps>) =>
    view.rerender(
      <TestProviders resources={COPY}>
        <DeviceOnboardingFlowPortsProvider ports={createFakePorts()}>
          <SetupInfo {...allProps} {...next} />
        </DeviceOnboardingFlowPortsProvider>
      </TestProviders>,
    );

  return { rerender, user: userEvent.setup() };
}

function sheet() {
  return screen.getByTestId(setupInfoTestIds.sheet);
}

describe("SetupInfo", () => {
  it("should render nothing without a card", () => {
    renderSetupInfo({ card: undefined });

    expect(screen.queryByTestId(setupInfoTestIds.card)).toBeNull();
    expect(screen.queryByTestId(setupInfoTestIds.sheet)).toBeNull();
  });

  it("should show a chevron in the card's trailing slot", () => {
    renderSetupInfo();

    expect(screen.getByTestId(setupInfoTestIds.cardChevron)).toBeVisible();
  });

  it("should open the stage's sheet from its card", async () => {
    const { user } = renderSetupInfo();

    expect(screen.getByText(onboarding.setup.info.cards.setupChoice)).toBeTruthy();
    expect(sheet()).toHaveProp("accessibilityState", { expanded: false });

    await user.press(screen.getByTestId(setupInfoTestIds.card));

    expect(sheet()).toHaveProp("accessibilityState", { expanded: true });
    expect(screen.getByText(onboarding.setup.info.setupChoice.newDevice.title)).toBeTruthy();
  });

  it("should open the Recovery Key sheet from the restore card", async () => {
    const { user } = renderSetupInfo({ card: "restoreRecoveryKey" });

    await user.press(screen.getByText(onboarding.setup.info.cards.restoreRecoveryKey));

    expect(sheet()).toHaveProp("accessibilityState", { expanded: true });
    expect(screen.getByText(onboarding.setup.info.recoveryKey.learnHowToUse)).toBeTruthy();
  });

  it("should list the Recovery Key among the backups when the device supports one", async () => {
    const { user } = renderSetupInfo({ card: "restoreChoice" });

    await user.press(screen.getByTestId(setupInfoTestIds.card));

    expect(screen.getByText(onboarding.setup.info.restoreChoice.recoveryPhrase.title)).toBeTruthy();
    expect(screen.getByText(onboarding.setup.info.restoreChoice.recoveryKey.title)).toBeTruthy();
    expect(screen.getByText(onboarding.setup.info.restoreChoice.recover.title)).toBeTruthy();
  });

  it("should leave the Recovery Key out of the backups when the device has no Recovery Key", async () => {
    const { user } = renderSetupInfo({ card: "restoreChoice", reportsRecoveryKey: false });

    await user.press(screen.getByTestId(setupInfoTestIds.card));

    expect(screen.getByText(onboarding.setup.info.restoreChoice.recoveryPhrase.title)).toBeTruthy();
    expect(screen.queryByText(onboarding.setup.info.restoreChoice.recoveryKey.title)).toBeNull();
    expect(screen.getByText(onboarding.setup.info.restoreChoice.recover.title)).toBeTruthy();
  });

  it("should mention the Recovery Key among restore options when the device supports one", async () => {
    const { user } = renderSetupInfo();

    await user.press(screen.getByTestId(setupInfoTestIds.card));

    expect(screen.getByText(onboarding.setup.info.setupChoice.restore.description)).toBeTruthy();
  });

  it("should leave the Recovery Key out of the restore options when the device has no Recovery Key", async () => {
    const { user } = renderSetupInfo({ reportsRecoveryKey: false });

    await user.press(screen.getByTestId(setupInfoTestIds.card));

    expect(
      screen.getByText(onboarding.setup.info.setupChoice.restore.descriptionWithoutRecoveryKey),
    ).toBeTruthy();
  });

  it("should hide an open sheet while sheets are suspended and bring it back after", async () => {
    const { user, rerender } = renderSetupInfo();

    await user.press(screen.getByTestId(setupInfoTestIds.card));
    expect(sheet()).toHaveProp("accessibilityState", { expanded: true });

    rerender({ suspendSheets: true });
    expect(sheet()).toHaveProp("accessibilityState", { expanded: false });

    rerender({ suspendSheets: false });
    expect(sheet()).toHaveProp("accessibilityState", { expanded: true });
  });

  it("should close the sheet when the stage changes", async () => {
    const { user, rerender } = renderSetupInfo();

    await user.press(screen.getByTestId(setupInfoTestIds.card));
    rerender({ card: "recoveryPhrase" });

    expect(sheet()).toHaveProp("accessibilityState", { expanded: false });
  });

  it("should open the recovery phrase article from its sheet", async () => {
    const openURL = jest.spyOn(Linking, "openURL").mockResolvedValue(true);
    const { user } = renderSetupInfo({ card: "recoveryPhrase" });

    await user.press(screen.getByTestId(setupInfoTestIds.card));
    await user.press(screen.getByTestId(setupInfoTestIds.sheetLink));

    expect(openURL).toHaveBeenCalledWith(expect.stringContaining("what-is-a-recovery-phrase"));
  });
});
