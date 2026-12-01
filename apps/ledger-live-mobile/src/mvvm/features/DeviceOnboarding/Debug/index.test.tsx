import React from "react";
import { render, screen } from "@tests/test-renderer";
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

describe("DeviceOnboardingDebug", () => {
  it("should open on the idle checks screen", () => {
    render(<DeviceOnboardingDebug />);

    expect(
      screen.getByText(
        "This cryptographic check verifies the authenticity of Ledger OS™ installed on this device.",
      ),
    ).toBeVisible();
  });

  it("should show the succeeded screen when that state is selected", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: "Close" }));
    await user.press(screen.getByRole("button", { name: "succeeded" }));

    expect(screen.getByText("Ledger OS is authentic and up to date")).toBeVisible();
  });

  it("should show the sync offer when that preview is selected", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByText("Checks")).toBeVisible();
    expect(screen.getByText("Ledger Sync")).toBeVisible();

    await user.press(screen.getByRole("button", { name: "offer" }));

    expect(screen.getByText("Sync your wallet")).toBeVisible();
    expect(screen.getByRole("button", { name: "Skip for now" })).toBeVisible();
  });

  it("should preview the unseeded outro karaoke and close it from its action", async () => {
    const { user, store } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: "Close" }));
    await user.press(screen.getByRole("button", { name: "unseededOutro" }));

    expect(screen.getByText("You’re in control.")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Tap to continue" }));
    await user.press(screen.getByRole("button", { name: "Start exploring" }));

    expect(screen.getByText("Karaoke")).toBeVisible();
    expect(store.getState().settings.hasCompletedOnboarding).toBe(false);
  });

  it("should leave the preview from the state list back button", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: "Close" }));
    await user.press(screen.getByRole("button", { name: "Back" }));

    expect(mockGoBack).toHaveBeenCalledTimes(1);
  });

  it("should open the declined error over the checking screen", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: "Close" }));

    expect(screen.getByText("Errors")).toBeVisible();

    await user.press(screen.getByRole("button", { name: "declined" }));

    expect(screen.getByText("Ledger Genuine Check")).toBeVisible();
    expect(screen.getByText("Operation rejected on Ledger device")).toBeVisible();
  });

  it("should return to the checking screen when retry is pressed", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: "Close" }));
    await user.press(screen.getByRole("button", { name: "declined" }));
    await user.press(screen.getByRole("button", { name: "Retry" }));

    expect(screen.getByText("Ledger Genuine Check")).toBeVisible();
    expect(screen.queryByText("Operation rejected on Ledger device")).toBeNull();
  });

  it("should move to the checking screen when the call to action is pressed", async () => {
    const { user } = render(<DeviceOnboardingDebug />);

    await user.press(screen.getByRole("button", { name: "Start Genuine Check" }));

    expect(screen.getByText("Ledger Genuine Check")).toBeVisible();
  });
});
