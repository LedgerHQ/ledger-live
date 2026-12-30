import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { englishCopy } from "../../__tests__/englishCopy";
import { createFakePorts } from "../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { checksTestIds, recoverRestoreTestIds } from "../../testIds";
import { FlowScreen } from "./Flow";
import type { FlowModel } from "./types";

jest.mock("@ledgerhq/lumen-ui-react", () => {
  const lumen = jest.requireActual("@ledgerhq/lumen-ui-react");
  return new Proxy(lumen, {
    get: (target, name: string) =>
      name === "useTheme" ? () => ({ colorScheme: "dark" }) : Reflect.get(target, name),
  });
});

function Wrapper({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <I18nTestProvider resources={{ en: { translation: englishCopy } }}>
      <LinkingProvider config={{ openExternal: jest.fn() }}>
        <DeviceOnboardingFlowPortsProvider ports={createFakePorts()}>
          {children}
        </DeviceOnboardingFlowPortsProvider>
      </LinkingProvider>
    </I18nTestProvider>
  );
}

const checksModel: Extract<FlowModel, { status: "checks" }> = {
  status: "checks",
  checks: {
    device: { id: "d1", name: "Nano X", modelId: DeviceModelId.NANO_X, wired: true },
    state: "checking",
    error: null,
    update: null,
    firmwareUpToDate: true,
    onStart: jest.fn(),
    onRetry: jest.fn(),
    onAcceptUpdate: jest.fn(),
    onDeclineUpdate: jest.fn(),
    onQuit: jest.fn(),
    onContinue: jest.fn(),
    onCloseSheet: jest.fn(),
  },
  unlockSheet: null,
  powerOnSheet: null,
  reconnectSheet: null,
  quitConfirmation: null,
};

describe("FlowScreen (web)", () => {
  it("renders checks screen and holds it across transient connecting/synchronizing states (US-04)", () => {
    const { rerender } = render(<FlowScreen model={checksModel} />, { wrapper: Wrapper });

    expect(screen.getByTestId(checksTestIds.screen)).toBeVisible();

    rerender(
      <FlowScreen
        model={{
          status: "connecting",
          title: "Connecting to your device",
          closeLabel: "Close",
          onQuit: jest.fn(),
          quitConfirmation: null,
        }}
      />,
    );

    expect(screen.getByTestId(checksTestIds.screen)).toBeVisible();
    expect(screen.queryByText("Connecting to your device")).not.toBeInTheDocument();
  });

  it("renders failed screen with retry and close button", () => {
    const onRetry = jest.fn();
    const onQuit = jest.fn();

    render(
      <FlowScreen
        model={{
          status: "failed",
          title: "Connection failed",
          retryLabel: "Retry",
          closeLabel: "Close",
          onRetry,
          onQuit,
          quitConfirmation: null,
        }}
      />,
      { wrapper: Wrapper },
    );

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetry).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("renders the Recover restore screen and wires its close and continue", () => {
    const onClose = jest.fn();
    const onContinue = jest.fn();

    render(
      <FlowScreen
        model={{
          status: "recoverRestore",
          recoverRestore: {
            deviceType: DeviceModelId.STAX,
            deviceVersions: {},
            onClose,
            onContinue,
          },
          unlockSheet: null,
          quitConfirmation: null,
        }}
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByTestId(recoverRestoreTestIds.screen)).toBeVisible();
    fireEvent.click(screen.getByTestId(recoverRestoreTestIds.continue));
    fireEvent.click(screen.getByTestId(recoverRestoreTestIds.close));
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  const { karaoke } = englishCopy.deviceOnboarding;
  it.each(["success", "unseededSuccessKaraoke"] as const)(
    "should finish %s only when the user presses the final action",
    status => {
      const finish = jest.fn();
      const model: FlowModel =
        status === "success"
          ? { status, success: { onFinish: finish }, quitConfirmation: null }
          : { status, unseededSuccessKaraoke: { onDone: finish }, quitConfirmation: null };
      render(<FlowScreen model={model} />, { wrapper: Wrapper });

      fireEvent.click(screen.getByRole("button", { name: karaoke.clickToContinue }));
      expect(finish).not.toHaveBeenCalled();
      fireEvent.click(screen.getByRole("button", { name: karaoke.success.cta }));
      expect(finish).toHaveBeenCalledTimes(1);
    },
  );
});
