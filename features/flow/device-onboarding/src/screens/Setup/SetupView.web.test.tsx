import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { englishCopy } from "../../__tests__/englishCopy";
import { createFakePorts } from "../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { setupStepperTestIds, setupTestIds, updateOfferTestIds } from "../../testIds";
import type { OnboardingDevice } from "../../types";
import { SetupScreen } from "./Setup";
import type { SetupChecksProps, SetupScreenProps } from "./types";
import { fillCopy } from "../../__tests__/fillCopy";
import { trackUpdateOfferEvent } from "../../logic/updateOfferTracking";

jest.mock("../../logic/updateOfferTracking", () => ({
  trackUpdateOfferEvent: jest.fn(),
}));

const onboarding = englishCopy.deviceOnboarding;

// The Lumen stub's dialog header closes nothing; this one closes the dialog like the real one.
jest.mock("@ledgerhq/lumen-ui-react", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const lumen = jest.requireActual("../../__tests__/mocks/lumenStepper");
  const RequestClose = React.createContext<(open: boolean) => void>(() => undefined);

  function Dialog(props: { open: boolean; onOpenChange: (open: boolean) => void }) {
    return (
      <RequestClose.Provider value={props.onOpenChange}>
        <lumen.Dialog {...props} />
      </RequestClose.Provider>
    );
  }

  function DialogHeader({ onClose }: { onClose?: () => void }) {
    const requestClose = React.useContext(RequestClose);
    return (
      <button
        type="button"
        aria-label="Close"
        onClick={() => {
          onClose?.();
          requestClose(false);
        }}
      />
    );
  }

  const overrides: Record<string, unknown> = { Dialog, DialogHeader };
  return new Proxy(lumen, {
    get: (target, name: string) =>
      name in overrides ? overrides[name] : Reflect.get(target, name),
  });
});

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

function checks(overrides: Partial<SetupChecksProps> = {}): SetupChecksProps {
  return {
    state: "checking",
    error: null,
    deviceNotGenuine: false,
    update: null,
    confirmSkipUpdate: false,
    onStart: jest.fn(),
    onRetry: jest.fn(),
    onCloseSheet: jest.fn(),
    onAcceptUpdate: jest.fn(),
    onDeclineUpdate: jest.fn(),
    ...overrides,
  };
}

function renderSetup(overrides: Partial<SetupScreenProps> = {}) {
  const onQuit = jest.fn();
  const props: SetupScreenProps = {
    device: stax,
    stage: { index: 0, total: 5, kind: "checks", indicator: "loading" },
    checks: null,
    onQuit,
    onOpenExperimentalSettings: jest.fn(),
    ...overrides,
  };
  const { rerender } = render(<SetupScreen {...props} />, { wrapper: Providers });
  return { onQuit, rerender, props };
}

describe("SetupScreen on the web", () => {
  it("should keep the same glow when the device moves to the next stage", () => {
    const { rerender, props } = renderSetup();
    const glow = screen.getByTestId(setupTestIds.glow);

    rerender(
      <SetupScreen
        {...props}
        stage={{ index: 1, total: 5, kind: "naming", indicator: "none" }}
        checks={null}
      />,
    );

    expect(screen.getByText("Device name")).toBeVisible();
    expect(screen.getByTestId(setupTestIds.glow)).toBe(glow);
  });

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

  describe("genuine check", () => {
    it("should show the spinner and no dialog while the device asks to allow the check", () => {
      renderSetup({ checks: checks({ state: "awaitingAllow" }) });

      expect(screen.getByText("Continue on your Ledger device")).toBeVisible();
      expect(screen.getByTestId(setupTestIds.stageLoading)).toBeVisible();
      expect(screen.queryByTestId(setupTestIds.allowSheet)).toBeNull();
    });

    it("should show the spinner and the verification while the check runs", () => {
      renderSetup({ checks: checks() });

      expect(screen.getByTestId(setupTestIds.stageLoading)).toBeVisible();
      expect(screen.getByText("Verifying your device…")).toBeVisible();
      expect(screen.queryByTestId(setupTestIds.start)).toBeNull();
    });

    it("should show the check mark and no button once the device is genuine", () => {
      renderSetup({
        stage: { index: 0, total: 5, kind: "checks", indicator: "success" },
        checks: null,
      });

      expect(screen.getByTestId(setupTestIds.stageSuccess)).toBeVisible();
      expect(screen.queryByTestId(setupTestIds.stageLoading)).toBeNull();
    });

    it.each([
      { kind: "declined" as const, testId: setupTestIds.declinedSheet, retry: "Retry" },
      { kind: "unknown" as const, testId: setupTestIds.unknownSheet, retry: "Try again" },
    ])("should retry the check from the $kind dialog", ({ kind, testId, retry }) => {
      const props = checks({ error: { kind } });
      renderSetup({ checks: props });

      fireEvent.click(within(screen.getByTestId(testId)).getByText(retry));

      expect(props.onRetry).toHaveBeenCalledTimes(1);
    });

    it("should open the network dialog with its support and close buttons", () => {
      renderSetup({ checks: checks({ error: { kind: "network" } }) });

      const dialog = within(screen.getByTestId(setupTestIds.networkSheet));
      expect(dialog.getByText("Network error")).toBeVisible();
      expect(dialog.getByText("Contact Ledger support")).toBeVisible();
      expect(dialog.getByText("Close")).toBeVisible();
    });

    it.each([
      { kind: "declined" as const, testId: setupTestIds.declinedSheet },
      { kind: "network" as const, testId: setupTestIds.networkSheet },
      { kind: "unknown" as const, testId: setupTestIds.unknownSheet },
    ])("should give the $kind dialog no close control", ({ kind, testId }) => {
      renderSetup({ checks: checks({ error: { kind } }) });

      expect(within(screen.getByTestId(testId)).queryByLabelText("Close")).toBeNull();
    });

    it("should pause the check and ask to leave when the unknown dialog is cancelled", () => {
      const props = checks({ error: { kind: "unknown" } });
      const { onQuit } = renderSetup({ checks: props });

      fireEvent.click(
        within(screen.getByTestId(setupTestIds.unknownSheet)).getByText("Cancel set up"),
      );

      expect(props.onCloseSheet).toHaveBeenCalledTimes(1);
      expect(onQuit).toHaveBeenCalledTimes(1);
    });

    it("should hide the error dialog while the sheets are suspended", () => {
      renderSetup({ checks: checks({ error: { kind: "unknown" } }), suspendSheets: true });

      expect(screen.queryByTestId(setupTestIds.unknownSheet)).toBeNull();
    });

    it("should open the not genuine dialog and pause the check from its close control", () => {
      const props = checks({ error: { kind: "notGenuine" } });
      const { onQuit } = renderSetup({ checks: props });

      const dialog = within(screen.getByTestId(setupTestIds.notGenuineSheet));
      expect(dialog.getByText("This Ledger Stax failed the Ledger Genuine Check")).toBeVisible();

      fireEvent.click(dialog.getByLabelText("Close"));

      expect(props.onCloseSheet).toHaveBeenCalledTimes(1);
      expect(onQuit).not.toHaveBeenCalled();
    });

    it("should show the start button when checks are paused on idle", () => {
      const props = checks({ state: "idle" });
      renderSetup({ checks: props });

      fireEvent.click(screen.getByTestId(setupTestIds.start));

      expect(props.onStart).toHaveBeenCalledTimes(1);
    });

    it("should show the support button instead of start when the device failed genuine check", () => {
      renderSetup({ checks: checks({ state: "idle", deviceNotGenuine: true }) });

      expect(screen.queryByTestId(setupTestIds.start)).toBeNull();
      expect(screen.getByTestId(setupTestIds.contactSupport)).toBeVisible();
    });

    it("should render the update offer and skip confirmation dialogs", () => {
      const props = checks({
        state: "updating",
        update: { current: "2.1.0", available: "5.4.3" },
      });
      renderSetup({ checks: props });

      const offerDialog = screen.getByTestId("device-onboarding-update-offer-sheet");
      expect(offerDialog).toBeVisible();

      fireEvent.click(within(offerDialog).getByRole("button", { name: /close/i }));
      const skipDialog = screen.getByTestId("device-onboarding-update-skip-sheet");
      expect(skipDialog).toBeVisible();

      fireEvent.click(screen.getByTestId("device-onboarding-update-skip-confirm"));
      expect(props.onDeclineUpdate).toHaveBeenCalledTimes(1);
    });

    it("should render the reconnect sheet when connection is reconnecting or failed", () => {
      const retry = jest.fn();
      renderSetup({ connection: { state: "failed", retry } });

      expect(screen.getByTestId("device-onboarding-reconnect-failed-sheet")).toBeVisible();
      fireEvent.click(screen.getByTestId("device-onboarding-reconnect-retry"));
      expect(retry).toHaveBeenCalledTimes(1);
    });
  });

  describe("OS update offer", () => {
    const offered = { current: "1.0.0", available: "1.1.0" };

    it("should accept an OS update from the offer dialog", () => {
      const props = checks({ state: "updating", update: offered });
      const { onQuit } = renderSetup({ checks: props });

      expect(screen.getByTestId(updateOfferTestIds.offerSheet)).toBeVisible();
      expect(screen.getByText(/OS 1\.0\.0 → OS 1\.1\.0/)).toBeVisible();

      fireEvent.click(screen.getByTestId(updateOfferTestIds.offerUpdate));

      expect(props.onAcceptUpdate).toHaveBeenCalledTimes(1);
      expect(props.onDeclineUpdate).not.toHaveBeenCalled();
      expect(onQuit).not.toHaveBeenCalled();
    });

    it("should skip the OS update only after confirming in the skip dialog", () => {
      const props = checks({ state: "updating", update: offered });
      renderSetup({ checks: props });

      fireEvent.click(
        within(screen.getByTestId(updateOfferTestIds.offerSheet)).getByLabelText("Close"),
      );

      expect(screen.getByTestId(updateOfferTestIds.skipSheet)).toBeVisible();
      expect(props.onDeclineUpdate).not.toHaveBeenCalled();

      fireEvent.click(screen.getByTestId(updateOfferTestIds.skipConfirm));

      expect(props.onDeclineUpdate).toHaveBeenCalledTimes(1);
      expect(props.onAcceptUpdate).not.toHaveBeenCalled();
    });

    it("should start the update from the skip confirmation dialog after closing the offer", () => {
      const props = checks({ state: "updating", update: offered });
      renderSetup({ checks: props });

      fireEvent.click(
        within(screen.getByTestId(updateOfferTestIds.offerSheet)).getByLabelText("Close"),
      );
      fireEvent.click(screen.getByTestId(updateOfferTestIds.skipUpdate));

      expect(props.onAcceptUpdate).toHaveBeenCalledTimes(1);
      expect(props.onDeclineUpdate).not.toHaveBeenCalled();
    });

    it("should open on the skip confirmation right away after an abandoned update", () => {
      renderSetup({
        checks: checks({ state: "updating", update: offered, confirmSkipUpdate: true }),
      });

      expect(screen.queryByTestId(updateOfferTestIds.offerSheet)).toBeNull();
      expect(screen.getByTestId(updateOfferTestIds.skipSheet)).toBeVisible();
    });

    it("should hide the OS update dialog while sheets are suspended and restore it afterwards", () => {
      const { rerender, props } = renderSetup({
        checks: checks({ state: "updating", update: offered }),
      });

      rerender(<SetupScreen {...props} suspendSheets />);
      expect(screen.queryByTestId(updateOfferTestIds.offerSheet)).toBeNull();

      rerender(<SetupScreen {...props} suspendSheets={false} />);
      expect(screen.getByTestId(updateOfferTestIds.offerSheet)).toBeVisible();
    });

    it("should send no update offer tracking events without funnelProps", () => {
      const mockedTrack = jest.mocked(trackUpdateOfferEvent);
      mockedTrack.mockClear();

      renderSetup({ checks: checks({ state: "updating", update: offered }) });
      fireEvent.click(
        within(screen.getByTestId(updateOfferTestIds.offerSheet)).getByLabelText("Close"),
      );
      fireEvent.click(screen.getByTestId(updateOfferTestIds.skipConfirm));

      expect(mockedTrack).not.toHaveBeenCalled();
    });

    it("should send update offer tracking events when funnelProps is set", () => {
      const mockedTrack = jest.mocked(trackUpdateOfferEvent);
      mockedTrack.mockClear();

      const funnelProps: NonNullable<SetupScreenProps["funnelProps"]> = {
        deviceType: "stax",
        "onboarding type": "unseeded device",
        source: "onboarding",
        sourceFlow: "onboarding",
      };

      renderSetup({
        checks: checks({ state: "updating", update: offered }),
        funnelProps,
      });

      fireEvent.click(
        within(screen.getByTestId(updateOfferTestIds.offerSheet)).getByLabelText("Close"),
      );
      fireEvent.click(screen.getByTestId(updateOfferTestIds.skipConfirm));

      expect(mockedTrack.mock.calls.map(([event]) => event)).toEqual([
        { type: "shown", sheet: "offer" },
        { type: "pressed", sheet: "offer", button: "close" },
        { type: "shown", sheet: "confirmSkip" },
        { type: "pressed", sheet: "confirmSkip", button: "skip" },
      ]);
    });
  });
});
