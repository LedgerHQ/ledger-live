import React from "react";
import { render, screen } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import { quitConfirmationTestIds } from "@features/flow-device-onboarding/testing";
import { QuitConfirmation } from "./index";

jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const actual = jest.requireActual("@ledgerhq/lumen-ui-rnative");
  const RN = jest.requireActual("react-native");

  return {
    ...actual,
    BottomSheetHeader: ({ title, description }: { title?: string; description?: string }) => (
      <>
        {title ? <RN.Text>{title}</RN.Text> : null}
        {description ? <RN.Text>{description}</RN.Text> : null}
      </>
    ),
    BottomSheetView: ({ children }: { children?: React.ReactNode }) => (
      <RN.View>{children}</RN.View>
    ),
  };
});

jest.mock("@shared/ui-queued-bottom-sheet", () => ({
  ...jest.requireActual("@shared/ui-queued-bottom-sheet"),
  QueuedBottomSheet: jest.requireActual("@shared/ui-queued-bottom-sheet/testing/module-mock")
    .QueuedBottomSheet,
}));

const stepName = i18n.t("deviceOnboarding.quitConfirmation.steps.intro");

describe("QuitConfirmation", () => {
  it("should continue setup without leaving", async () => {
    const onContinue = jest.fn();
    const onLeave = jest.fn();
    const { user } = render(
      <QuitConfirmation isOpen stepName={stepName} onContinue={onContinue} onLeave={onLeave} />,
    );

    expect(screen.getByText(i18n.t("deviceOnboarding.quitConfirmation.title"))).toBeVisible();
    expect(
      screen.getByText(
        [
          i18n.t("deviceOnboarding.quitConfirmation.description"),
          i18n.t("deviceOnboarding.quitConfirmation.restart", { step: stepName }),
        ].join("\n"),
      ),
    ).toBeVisible();
    expect(screen.getByText(i18n.t("deviceOnboarding.quitConfirmation.leave"))).toBeVisible();
    expect(screen.getByText(i18n.t("deviceOnboarding.quitConfirmation.continue"))).toBeVisible();

    await user.press(screen.getByTestId(quitConfirmationTestIds.continue));

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onLeave).not.toHaveBeenCalled();
  });

  it("should leave without saving", async () => {
    const onContinue = jest.fn();
    const onLeave = jest.fn();
    const { user } = render(
      <QuitConfirmation isOpen stepName={stepName} onContinue={onContinue} onLeave={onLeave} />,
    );

    await user.press(screen.getByTestId(quitConfirmationTestIds.leave));

    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(onContinue).not.toHaveBeenCalled();
  });

  it("should keep going when the sheet is dismissed", async () => {
    const onContinue = jest.fn();
    const { user } = render(
      <QuitConfirmation isOpen stepName={stepName} onContinue={onContinue} onLeave={jest.fn()} />,
    );

    await user.press(screen.getByTestId(`${quitConfirmationTestIds.sheet}-dismiss`));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
