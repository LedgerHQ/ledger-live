import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { track } from "@shared/analytics";
import { TrackScreen } from "@shared/analytics-react";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { englishCopy } from "../../__tests__/englishCopy";
import { createFakePorts } from "../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import type { DeviceOnboardingFlowPorts } from "../../model/ports";
import { checksTestIds } from "../../testIds";
import type { ChecksScreenState, GenuineErrorKind, OnboardingDevice } from "../../types";
import { ChecksScreen } from "./Checks";
import type { ChecksScreenProps } from "./types";
import { fillCopy } from "../../__tests__/fillCopy";

const onboarding = englishCopy.deviceOnboarding;
const earlySecurityCheck = englishCopy.earlySecurityCheck;
const deviceIntentExecutor = englishCopy.deviceIntentExecutor;
const common = englishCopy.common;

const openExternal = jest.fn();

jest.mock("@shared/analytics-react", () => ({
  ...jest.requireActual("@shared/analytics-react"),
  TrackScreen: jest.fn(() => null),
}));

jest.mock("@shared/analytics", () => ({
  ...jest.requireActual("@shared/analytics"),
  track: jest.fn(),
  trackPage: jest.fn(),
  getPreviousTrackingPage: jest.fn(() => ""),
}));

// The Lumen stub turns every export into a component, so the theme hook needs its own value. Its
// dialog header closes nothing: here it closes the dialog like the real one, which runs `onClose`
// and asks the dialog to close.
jest.mock("@ledgerhq/lumen-ui-react", () => {
  const React = jest.requireActual<typeof import("react")>("react");
  const lumen = jest.requireActual("@ledgerhq/lumen-ui-react");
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

  const overrides: Record<string, unknown> = {
    useTheme: () => ({ colorScheme: "light" }),
    Dialog,
    DialogHeader,
  };
  return new Proxy(lumen, {
    get: (target, name: string) =>
      name in overrides ? overrides[name] : Reflect.get(target, name),
  });
});

const device: OnboardingDevice = {
  id: "device-id",
  name: "Lily's Stax",
  modelId: DeviceModelId.STAX,
  wired: false,
};

const notGenuineSupportUrl = "https://support.ledger.com/article/4423020306705-zd";

const update = { current: "1.0.0", available: "1.1.0" };

const errorSheetIds: Record<GenuineErrorKind, string> = {
  declined: checksTestIds.declinedSheet,
  network: checksTestIds.networkSheet,
  unknown: checksTestIds.unknownSheet,
  provider: checksTestIds.providerSheet,
  notGenuine: checksTestIds.notGenuineSheet,
};

function renderChecks(
  state: ChecksScreenState,
  overrides: Partial<ChecksScreenProps> = {},
  ports: Partial<DeviceOnboardingFlowPorts> = {},
) {
  const handlers = {
    onStart: jest.fn(),
    onRetry: jest.fn(),
    onAcceptUpdate: jest.fn(),
    onDeclineUpdate: jest.fn(),
    onCloseSheet: jest.fn(),
    onQuit: jest.fn(),
    onOpenExperimentalSettings: jest.fn(),
  };
  const props: ChecksScreenProps = {
    device,
    state,
    error: null,
    update: null,
    firmwareUpToDate: true,
    ...handlers,
    ...overrides,
  };
  const tree = (next: ChecksScreenProps) => (
    <I18nTestProvider resources={{ en: { translation: englishCopy } }}>
      <LinkingProvider config={{ openExternal }}>
        <DeviceOnboardingFlowPortsProvider ports={createFakePorts(ports)}>
          <ChecksScreen {...next} />
        </DeviceOnboardingFlowPortsProvider>
      </LinkingProvider>
    </I18nTestProvider>
  );
  const view = render(tree(props));

  return {
    ...view,
    ...handlers,
    rerender(next: Partial<ChecksScreenProps> = {}) {
      Object.assign(props, next);
      view.rerender(tree(props));
    },
  };
}

function sheet(testId: string) {
  return within(screen.getByTestId(testId));
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe("ChecksScreen (web)", () => {
  it("should only let the user leave while the device is synchronizing", () => {
    const { onQuit, onStart } = renderChecks("synchronizing");

    expect(screen.getByText(onboarding.checks.synchronizing.title)).toBeVisible();
    expect(screen.queryByTestId(checksTestIds.start)).toBeNull();
    expect(screen.queryByTestId(checksTestIds.continue)).toBeNull();

    fireEvent.click(screen.getByTestId(checksTestIds.quit));

    expect(onQuit).toHaveBeenCalledTimes(1);
    expect(onStart).not.toHaveBeenCalled();
  });

  it("should wait for the user to start the genuine check", () => {
    const { onStart } = renderChecks("idle");

    expect(screen.getByText(onboarding.checks.idle.title)).toBeVisible();
    expect(screen.getByText(onboarding.checks.idle.description)).toBeVisible();
    expect(screen.getByTestId(checksTestIds.start)).toHaveTextContent(onboarding.checks.idle.cta);
    expect(screen.queryByTestId(checksTestIds.allowSheet)).toBeNull();
    expect(onStart).not.toHaveBeenCalled();

    fireEvent.click(screen.getByTestId(checksTestIds.start));

    expect(onStart).toHaveBeenCalledTimes(1);
  });

  it("should show the running check without a call to action and let the user leave", () => {
    const { onQuit, onStart } = renderChecks("checking");

    expect(screen.getByText(onboarding.checks.checking.title)).toBeVisible();
    expect(screen.getByText(onboarding.checks.checking.description)).toBeVisible();
    expect(screen.getByText(onboarding.checks.checking.cta)).toBeVisible();
    expect(screen.queryByTestId(checksTestIds.start)).toBeNull();

    fireEvent.click(screen.getByTestId(checksTestIds.quit));

    expect(onQuit).toHaveBeenCalledTimes(1);
    expect(onStart).not.toHaveBeenCalled();
  });

  it("should hide the close button while the onboarding cannot be left", () => {
    const { rerender } = renderChecks("checking");
    expect(screen.getByTestId(checksTestIds.quit)).toBeVisible();

    rerender({ onQuit: undefined });

    expect(screen.queryByTestId(checksTestIds.quit)).toBeNull();
  });

  describe("allow on device dialog", () => {
    it("should ask the user to continue on the device", () => {
      renderChecks("awaitingAllow");

      const dialog = sheet(checksTestIds.allowSheet);
      expect(
        dialog.getByText(
          fillCopy(onboarding.continueOnDevice.title, { productName: "Ledger Stax" }),
        ),
      ).toBeVisible();
      expect(
        dialog.getByText("Follow the instructions displayed on your Secure Screen."),
      ).toBeVisible();
      expect(dialog.getByText("Lily's Stax")).toBeVisible();
    });

    it("should quit once from the dialog header without telling the machine the dialog closed", () => {
      const { onCloseSheet, onQuit, onStart } = renderChecks("awaitingAllow");

      fireEvent.click(sheet(checksTestIds.allowSheet).getByLabelText("Close"));

      expect(onQuit).toHaveBeenCalledTimes(1);
      expect(onCloseSheet).not.toHaveBeenCalled();
      expect(onStart).not.toHaveBeenCalled();
    });

    it("should stay closed while a confirmation suspends the sheets", () => {
      const { onQuit, rerender } = renderChecks("awaitingAllow");

      rerender({ suspendSheets: true });

      expect(screen.queryByTestId(checksTestIds.allowSheet)).toBeNull();
      expect(onQuit).not.toHaveBeenCalled();

      rerender({ suspendSheets: false });

      expect(screen.getByTestId(checksTestIds.allowSheet)).toBeVisible();
    });
  });

  describe("success", () => {
    it("should keep continue waiting while the success screen cannot be left yet", () => {
      renderChecks("succeeded");

      expect(screen.getByText(onboarding.checks.succeeded.title)).toBeVisible();
      expect(screen.queryByTestId(checksTestIds.continue)).toBeNull();
    });

    it("should continue when the user leaves the success screen", () => {
      const onContinue = jest.fn();
      const { onQuit, onStart, onRetry } = renderChecks("succeeded", { onContinue });

      fireEvent.click(screen.getByTestId(checksTestIds.continue));

      expect(onContinue).toHaveBeenCalledTimes(1);
      expect(onStart).not.toHaveBeenCalled();
      expect(onRetry).not.toHaveBeenCalled();
      expect(onQuit).not.toHaveBeenCalled();
    });

    it("should not claim the device is up to date when the firmware is not", () => {
      renderChecks("succeeded", { firmwareUpToDate: false });

      expect(screen.getByText(onboarding.checks.succeeded.genuineTitle)).toBeVisible();
      expect(screen.queryByText(onboarding.checks.succeeded.title)).toBeNull();
    });
  });

  describe("firmware update", () => {
    it("should offer to install or skip the update", () => {
      const { onAcceptUpdate, onDeclineUpdate, onQuit } = renderChecks("updating", { update });

      expect(screen.getByText(onboarding.checks.updating.title)).toBeVisible();
      expect(screen.getByTestId(checksTestIds.installUpdate)).toHaveTextContent(
        onboarding.checks.updating.installCta,
      );
      expect(screen.getByTestId(checksTestIds.skipUpdate)).toHaveTextContent(
        onboarding.checks.updating.skipCta,
      );
      expect(onAcceptUpdate).not.toHaveBeenCalled();
      expect(onDeclineUpdate).not.toHaveBeenCalled();
      expect(onQuit).not.toHaveBeenCalled();
    });

    it("should decline the update once from the skip action", () => {
      const { onAcceptUpdate, onDeclineUpdate } = renderChecks("updating", { update });

      fireEvent.click(screen.getByTestId(checksTestIds.skipUpdate));

      expect(onDeclineUpdate).toHaveBeenCalledTimes(1);
      expect(onAcceptUpdate).not.toHaveBeenCalled();
    });

    it("should hand the update offer to the host through its slot", () => {
      const renderFirmwareUpdateAvailable = jest.fn(() => <p>Firmware slot</p>);
      renderChecks("updating", { update }, { renderFirmwareUpdateAvailable });

      expect(screen.getByText("Firmware slot")).toBeVisible();
    });

    it("should keep the checks screen unchanged when no update is offered", () => {
      renderChecks("updating", { update: null });

      expect(screen.getByText(onboarding.checks.checking.cta)).toBeVisible();
      expect(screen.queryByTestId(checksTestIds.installUpdate)).toBeNull();
      expect(screen.queryByTestId(checksTestIds.skipUpdate)).toBeNull();
    });
  });

  describe("genuine check errors", () => {
    it.each<{ kind: GenuineErrorKind; title: string; cancelLabel: string }>([
      {
        kind: "declined",
        title: deviceIntentExecutor.initialization.retryable.userRefused.title,
        cancelLabel: common.close,
      },
      { kind: "network", title: onboarding.checks.network.title, cancelLabel: common.close },
      {
        kind: "unknown",
        title: earlySecurityCheck.genuineCheckErrorDrawer.title,
        cancelLabel: earlySecurityCheck.genuineCheckErrorDrawer.cancelCta,
      },
      {
        kind: "provider",
        title: earlySecurityCheck.genuineCheckErrorDrawer.notFoundEntity.title,
        cancelLabel: earlySecurityCheck.genuineCheckErrorDrawer.cancelCta,
      },
    ])(
      "should leave onboarding when cancelling the $kind dialog",
      ({ kind, title, cancelLabel }) => {
        const { onCloseSheet, onQuit } = renderChecks("checking", { error: { kind } });

        expect(screen.getByText(title)).toBeVisible();

        fireEvent.click(sheet(errorSheetIds[kind]).getByText(cancelLabel));

        expect(onQuit).toHaveBeenCalledTimes(1);
        expect(onCloseSheet).not.toHaveBeenCalled();
      },
    );

    it.each<GenuineErrorKind>(["declined", "network", "unknown", "provider"])(
      "should tell the machine the %s dialog was closed without a button",
      kind => {
        const { onCloseSheet, onQuit } = renderChecks("checking", { error: { kind } });

        fireEvent.click(sheet(errorSheetIds[kind]).getByLabelText("Close"));

        expect(onCloseSheet).toHaveBeenCalledTimes(1);
        expect(onQuit).not.toHaveBeenCalled();
      },
    );

    it("should show only the dialog of the current error", () => {
      renderChecks("checking", { error: { kind: "network" } });

      expect(screen.getByTestId(checksTestIds.networkSheet)).toBeVisible();
      expect(screen.queryByTestId(checksTestIds.declinedSheet)).toBeNull();
      expect(screen.queryByTestId(checksTestIds.unknownSheet)).toBeNull();
      expect(screen.queryByTestId(checksTestIds.providerSheet)).toBeNull();
      expect(screen.queryByTestId(checksTestIds.notGenuineSheet)).toBeNull();
    });

    it("should hide the error dialog while a confirmation suspends the sheets", () => {
      const { rerender } = renderChecks("checking", {
        error: { kind: "network" },
        suspendSheets: true,
      });

      expect(screen.queryByTestId(checksTestIds.networkSheet)).toBeNull();

      rerender({ suspendSheets: false });

      expect(screen.getByTestId(checksTestIds.networkSheet)).toBeVisible();
    });

    it("should retry the genuine check from the declined dialog", () => {
      const { onRetry, onQuit } = renderChecks("checking", { error: { kind: "declined" } });

      fireEvent.click(sheet(checksTestIds.declinedSheet).getByText(common.retry));

      expect(onRetry).toHaveBeenCalledTimes(1);
      expect(onQuit).not.toHaveBeenCalled();
      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Try again",
        page: "Error: unknown error",
      });
    });

    it("should track the declined dialog as a drawer page", () => {
      renderChecks("checking", { error: { kind: "declined" } });

      expect(jest.mocked(TrackScreen)).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Error: unknown error",
          type: "drawer",
          refreshSource: false,
        }),
        undefined,
      );
    });

    it("should not offer a retry on the network dialog and send support to the help center", () => {
      renderChecks("checking", { error: { kind: "network" } });
      const dialog = sheet(checksTestIds.networkSheet);

      expect(dialog.queryByText(common.retry)).toBeNull();

      fireEvent.click(
        dialog.getByText(deviceIntentExecutor.initialization.cta.contactLedgerSupport),
      );

      expect(openExternal).toHaveBeenCalledWith("https://support.ledger.com/");
      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Contact Ledger Support",
        page: "Error: unknown error",
      });
    });

    it("should retry the genuine check from the unknown dialog", () => {
      const { onRetry, onQuit } = renderChecks("checking", { error: { kind: "unknown" } });

      fireEvent.click(sheet(checksTestIds.unknownSheet).getByText("Try again"));

      expect(onRetry).toHaveBeenCalledTimes(1);
      expect(onQuit).not.toHaveBeenCalled();
    });

    it("should skip the failed firmware check from the unknown dialog after setup", () => {
      const onSkipFirmwareCheck = jest.fn();
      const { onQuit } = renderChecks("checking", {
        error: { kind: "unknown" },
        onSkipFirmwareCheck,
      });
      const dialog = sheet(checksTestIds.unknownSheet);

      expect(dialog.queryByText(earlySecurityCheck.genuineCheckErrorDrawer.cancelCta)).toBeNull();

      fireEvent.click(dialog.getByText(onboarding.checks.updating.skipCta));

      expect(onSkipFirmwareCheck).toHaveBeenCalledTimes(1);
      expect(onQuit).not.toHaveBeenCalled();
    });

    it.each([
      { newSettings: "on", isNewSettingsEnabled: true, key: "descriptionNewSettings" },
      { newSettings: "off", isNewSettingsEnabled: false, key: "description" },
    ] as const)(
      "GIVEN newSettings $newSettings, WHEN the provider dialog opens, THEN it should show its $key",
      ({ isNewSettingsEnabled, key }) => {
        // GIVEN
        const ports = { isNewSettingsEnabled };

        // WHEN
        renderChecks("checking", { error: { kind: "provider" } }, ports);

        // THEN
        expect(
          sheet(checksTestIds.providerSheet).getByText(
            earlySecurityCheck.genuineCheckErrorDrawer.notFoundEntity[key],
          ),
        ).toBeVisible();
      },
    );

    it("should open experimental settings from the provider dialog", () => {
      const { onOpenExperimentalSettings } = renderChecks("checking", {
        error: { kind: "provider" },
      });

      fireEvent.click(
        sheet(checksTestIds.providerSheet).getByText(
          earlySecurityCheck.genuineCheckErrorDrawer.notFoundEntity.settingsCta,
        ),
      );

      expect(onOpenExperimentalSettings).toHaveBeenCalledTimes(1);
      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Go to settings",
        page: "Error: Ledger Stax OS version not recognized",
      });
    });

    it("should name the non genuine device and send support to the article", () => {
      renderChecks(
        "checking",
        { error: { kind: "notGenuine" } },
        { getContactSupportUrl: () => notGenuineSupportUrl },
      );
      const dialog = sheet(checksTestIds.notGenuineSheet);

      expect(
        dialog.getByText(
          fillCopy(earlySecurityCheck.genuineCheckNonGenuineDrawer.title, {
            productName: "Ledger Stax",
          }),
        ),
      ).toBeVisible();
      expect(
        dialog.queryByText(earlySecurityCheck.genuineCheckErrorDrawer.notFoundEntity.settingsCta),
      ).toBeNull();

      fireEvent.click(dialog.getByText(earlySecurityCheck.genuineCheckNonGenuineDrawer.supportCta));

      expect(openExternal).toHaveBeenCalledWith(notGenuineSupportUrl);
      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "Contacting support about non genuine device",
      });
    });

    it("should leave onboarding from the non genuine dialog header", () => {
      const { onCloseSheet, onQuit } = renderChecks("checking", {
        error: { kind: "notGenuine" },
      });
      expect(
        sheet(checksTestIds.notGenuineSheet).getByText(
          fillCopy(earlySecurityCheck.genuineCheckNonGenuineDrawer.description, {
            productName: "Ledger Stax",
          }),
        ),
      ).toBeVisible();

      fireEvent.click(sheet(checksTestIds.notGenuineSheet).getByLabelText("Close"));

      expect(onQuit).toHaveBeenCalledTimes(1);
      expect(onCloseSheet).not.toHaveBeenCalled();
    });
  });
});
