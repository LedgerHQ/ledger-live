import React from "react";
import { render, screen } from "@tests/test-renderer";
import { i18n } from "~/context/Locale";
import DeviceOnboardingDebug from "./index";

jest.mock("@ledgerhq/lumen-ui-rnative", () => {
  const actual = jest.requireActual("@ledgerhq/lumen-ui-rnative");
  const RN = jest.requireActual("react-native");

  return {
    ...actual,
    BottomSheetHeader: () => null,
    BottomSheetView: ({ children }: { children?: React.ReactNode }) => (
      <RN.View>{children}</RN.View>
    ),
  };
});

jest.mock("@shared/ui-queued-bottom-sheet", () => {
  const { QueuedBottomSheet: QueuedBottomSheetMock } = jest.requireActual(
    "@shared/ui-queued-bottom-sheet/testing/module-mock",
  );

  function QueuedBottomSheet(props: React.ComponentProps<typeof QueuedBottomSheetMock>) {
    const isOpen = Boolean(props.isRequestingToBeOpened || props.isForcingToBeOpened);
    return (
      <QueuedBottomSheetMock {...props}>{isOpen ? props.children : null}</QueuedBottomSheetMock>
    );
  }

  return {
    ...jest.requireActual("@shared/ui-queued-bottom-sheet"),
    QueuedBottomSheet,
  };
});

jest.mock("~/components/QueuedDrawer", () => {
  const { View } = jest.requireActual("react-native");

  return function QueuedDrawerMock({
    isRequestingToBeOpened,
    children,
  }: {
    isRequestingToBeOpened?: boolean;
    children?: React.ReactNode;
  }) {
    return isRequestingToBeOpened ? <View>{children}</View> : null;
  };
});

const mockGoBack = jest.fn();

jest.mock("@react-navigation/native", () => ({
  ...jest.requireActual("@react-navigation/native"),
  useNavigation: () => ({ goBack: mockGoBack }),
}));

const copy = {
  close: () => i18n.t("deviceOnboarding.checks.close"),
  idleCta: () => i18n.t("deviceOnboarding.checks.idle.cta"),
  checkingTitle: () => i18n.t("deviceOnboarding.checks.checking.title"),
  idleDescription: () => i18n.t("deviceOnboarding.checks.idle.description"),
  succeededTitle: () => i18n.t("deviceOnboarding.checks.succeeded.title"),
  declinedTitle: () => i18n.t("deviceIntentExecutor.initialization.retryable.userRefused.title"),
  retry: () => i18n.t("common.retry"),
  syncOfferTitle: () => i18n.t("deviceOnboarding.syncOffer.title"),
  syncOfferSkip: () => i18n.t("deviceOnboarding.syncOffer.skip"),
  outroTitle: () => i18n.t("deviceOnboarding.karaoke.success.allSet"),
  outroTap: () => i18n.t("deviceOnboarding.karaoke.tapToContinue"),
  outroCta: () => i18n.t("deviceOnboarding.karaoke.success.cta"),
};

describe("DeviceOnboardingDebug", () => {
  it("should open on the idle checks screen", () => {
    render(<DeviceOnboardingDebug />);

    expect(screen.getByText(copy.idleDescription())).toBeVisible();
  });

  it("should show the succeeded screen when that state is selected", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: copy.close() }));
    await user.press(screen.getByRole("button", { name: "succeeded" }));

    expect(screen.getByText(copy.succeededTitle())).toBeVisible();
  });

  it("should show the sync offer when that preview is selected", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: copy.close() }));

    expect(screen.getByText("Checks")).toBeVisible();
    expect(screen.getByText("Ledger Sync")).toBeVisible();

    await user.press(screen.getByRole("button", { name: "offer" }));

    expect(screen.getByText(copy.syncOfferTitle())).toBeVisible();
    expect(screen.getByRole("button", { name: copy.syncOfferSkip() })).toBeVisible();
  });

  it("should preview the unseeded outro karaoke and close it from its action", async () => {
    const { user, store } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: copy.close() }));
    await user.press(screen.getByRole("button", { name: "unseededOutro" }));

    expect(screen.getByText(copy.outroTitle())).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: copy.outroTap() }));
    await user.press(screen.getByRole("button", { name: copy.outroCta() }));

    expect(screen.getByText("Karaoke")).toBeVisible();
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
  });

  it("should leave the preview from the state list back button", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: copy.close() }));
    await user.press(screen.getByRole("button", { name: "Back" }));

    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it("should open the declined error over the checking screen", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: copy.close() }));

    expect(screen.getByText("Errors")).toBeVisible();

    await user.press(screen.getByRole("button", { name: "declined" }));

    expect(screen.getByText(copy.checkingTitle())).toBeVisible();
    expect(screen.getByText(copy.declinedTitle())).toBeVisible();
  });

  it("should return to the checking screen when retry is pressed", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: copy.close() }));
    await user.press(screen.getByRole("button", { name: "declined" }));
    await user.press(screen.getByRole("button", { name: copy.retry() }));

    expect(screen.getByText(copy.checkingTitle())).toBeVisible();
    expect(screen.queryByText(copy.declinedTitle())).toBeNull();
  });

  it("should move to the checking screen when the call to action is pressed", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: copy.idleCta() }));

    expect(screen.getByText(copy.checkingTitle())).toBeVisible();
  });
});
