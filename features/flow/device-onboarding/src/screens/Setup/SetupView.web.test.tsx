import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { englishCopy } from "../../__tests__/englishCopy";
import { createFakePorts } from "../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { reconnectSheetTestIds, setupStepperTestIds, setupTestIds } from "../../testIds";
import type { OnboardingDevice } from "../../types";
import { SetupScreen } from "./Setup";
import type { SetupChecksProps, SetupScreenProps } from "./types";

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

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("should label the close button for the keyboard and assistive technologies", () => {
    renderSetup();

    expect(screen.getByTestId(setupTestIds.close)).toHaveAccessibleName("Close");
  });

  it("should show the title and the device name", () => {
    renderSetup();

    expect(screen.getByTestId(setupTestIds.screen)).toBeVisible();
    expect(screen.getByText("Continue on your Ledger device")).toBeVisible();
    expect(screen.getByText("Lily's Stax")).toBeVisible();
  });

  it("should show the stage of the device in the stepper", () => {
    renderSetup({ stage: { index: 1, total: 5, kind: "naming", indicator: "none" } });

    expect(screen.getByTestId(setupStepperTestIds.stepper)).toHaveTextContent("Device name");
    expect(screen.getByTestId(setupStepperTestIds.stepper)).toHaveTextContent(
      "Give your Ledger Stax a unique name",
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
  });

  describe("reconnection dialogs", () => {
    const reconnectDialog = (state: "reconnecting" | "failed") =>
      screen.getByTestId(reconnectSheetTestIds[state]);

    const retry = jest.fn();
    const reconnecting = { state: "reconnecting", retry } as const;
    const failed = { state: "failed", retry } as const;

    it("should show nothing while the device is connected", () => {
      renderSetup({ connection: null });

      expect(screen.queryByTestId(reconnectSheetTestIds.reconnecting)).toBeNull();
      expect(screen.queryByTestId(reconnectSheetTestIds.failed)).toBeNull();
    });

    it("should show the reconnecting dialog over the screen when the connection drops", () => {
      renderSetup({ connection: reconnecting });

      expect(screen.getByTestId(reconnectSheetTestIds.reconnecting)).toBeVisible();
      expect(screen.getByText("Reconnecting to your Ledger Stax")).toBeVisible();
    });

    it("should show the failed dialog with its retry and help actions", () => {
      renderSetup({ connection: failed });

      expect(screen.getByTestId(reconnectSheetTestIds.failed)).toBeVisible();
      expect(screen.getByTestId(reconnectSheetTestIds.retry)).toBeVisible();
      expect(screen.getByTestId(reconnectSheetTestIds.help)).toBeVisible();
    });

    it("should restart the wait when the user presses try again", () => {
      renderSetup({ connection: failed });

      fireEvent.click(screen.getByTestId(reconnectSheetTestIds.retry));

      expect(retry).toHaveBeenCalledTimes(1);
    });

    it.each([reconnecting, failed])(
      "should ask to leave when the $state dialog is closed",
      connection => {
        const { onQuit } = renderSetup({ connection });

        fireEvent.click(
          within(reconnectDialog(connection.state)).getByRole("button", { name: /close/i }),
        );

        expect(onQuit).toHaveBeenCalledTimes(1);
      },
    );

    it("should leave without asking when the dialog is closed during the wait after an OS update", () => {
      const onLeaveReconnection = jest.fn();
      const { onQuit } = renderSetup({ connection: reconnecting, onLeaveReconnection });

      fireEvent.click(
        within(reconnectDialog("reconnecting")).getByRole("button", { name: /close/i }),
      );

      expect(onLeaveReconnection).toHaveBeenCalledTimes(1);
      expect(onQuit).not.toHaveBeenCalled();
    });

    it("should hide the genuine check dialogs while a reconnection dialog is on top", () => {
      renderSetup({ checks: checks({ error: { kind: "unknown" } }), connection: reconnecting });

      expect(screen.queryByTestId(setupTestIds.unknownSheet)).toBeNull();
      expect(screen.getByTestId(reconnectSheetTestIds.reconnecting)).toBeVisible();
    });

    it("should hide the dialog while the quit confirmation is open", () => {
      renderSetup({ connection: failed, suspendSheets: true });

      expect(screen.queryByTestId(reconnectSheetTestIds.failed)).toBeNull();
    });
  });
});
