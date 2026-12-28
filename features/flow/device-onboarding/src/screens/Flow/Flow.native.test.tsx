import React from "react";
import { render, screen, userEvent } from "@testing-library/react-native";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { TestProviders } from "../../__tests__/TestProviders";
import { englishCopy } from "../../__tests__/englishCopy";
import { createFakePorts } from "../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { FlowScreen } from "./Flow";
import type { FlowModel } from "./types";

function renderFlow(model: FlowModel) {
  const user = userEvent.setup();
  return {
    user,
    ...render(
      <TestProviders resources={{ en: { translation: englishCopy } }}>
        <DeviceOnboardingFlowPortsProvider ports={createFakePorts()}>
          <FlowScreen model={model} />
        </DeviceOnboardingFlowPortsProvider>
      </TestProviders>,
    ),
  };
}

const quitConfirmation = {
  isOpen: true,
  stepName: "Pin",
  onContinue: jest.fn(),
  onLeave: jest.fn(),
};

describe("FlowScreen", () => {
  it("should show the connection title and leave from the close button", async () => {
    const onQuit = jest.fn();
    const { user } = renderFlow({
      status: "connecting",
      title: "Connecting to your device",
      closeLabel: "Close",
      onQuit,
      quitConfirmation: null,
    });

    expect(screen.getByText("Connecting to your device")).toBeOnTheScreen();
    expect(screen.queryByText("Retry")).toBeNull();

    await user.press(screen.getByText("Close"));

    expect(onQuit).toHaveBeenCalledTimes(1);
  });

  it("should offer to retry when the connection failed", async () => {
    const onRetry = jest.fn();
    const onQuit = jest.fn();
    const { user } = renderFlow({
      status: "failed",
      title: "Connection failed",
      retryLabel: "Retry",
      closeLabel: "Close",
      onRetry,
      onQuit,
      quitConfirmation: null,
    });

    await user.press(screen.getByText("Retry"));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(onQuit).not.toHaveBeenCalled();
  });

  it("should draw the quit confirmation from the ports over any screen", async () => {
    const { user } = renderFlow({
      status: "connecting",
      title: "Connecting",
      closeLabel: "Close",
      onQuit: jest.fn(),
      quitConfirmation,
    });

    expect(screen.getByText("quit-confirmation: Pin")).toBeOnTheScreen();

    await user.press(screen.getByText("Continue setup"));

    expect(quitConfirmation.onContinue).toHaveBeenCalledTimes(1);
  });

  it("should draw no quit confirmation when there is none", () => {
    renderFlow({
      status: "connecting",
      title: "Connecting",
      closeLabel: "Close",
      onQuit: jest.fn(),
      quitConfirmation: null,
    });

    expect(screen.queryByText(/quit-confirmation/)).toBeNull();
  });

  it("should show the unlock sheet over the recover restore screen when the model holds one", () => {
    renderFlow({
      status: "recoverRestore",
      recoverRestore: {
        deviceType: "stax",
        deviceVersions: { firmwareVersion: "1.8.0" },
        onClose: jest.fn(),
        onContinue: jest.fn(),
      },
      unlockSheet: { deviceModelId: DeviceModelId.STAX, deviceName: "Ledger Stax" },
      quitConfirmation: null,
    });

    expect(screen.getByText(englishCopy.deviceOnboarding.recover.restore.title)).toBeOnTheScreen();
    expect(screen.getByText("unlock-sheet")).toBeOnTheScreen();
  });

  it("should close the reconnecting screen's way out after a held checks screen is replaced", async () => {
    const preUpdateQuit = jest.fn();
    const reconnectAbort = jest.fn();
    const checks: FlowModel = {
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
        onQuit: preUpdateQuit,
        onContinue: jest.fn(),
        onCloseSheet: jest.fn(),
      },
      unlockSheet: null,
      powerOnSheet: null,
      reconnectSheet: null,
      quitConfirmation: null,
    };
    const reconnecting: FlowModel = {
      status: "connecting",
      title: "Reconnecting to your device",
      closeLabel: "Close",
      onQuit: reconnectAbort,
      quitConfirmation: null,
    };
    const { user, rerender } = renderFlow(checks);

    rerender(
      <TestProviders resources={{ en: { translation: englishCopy } }}>
        <DeviceOnboardingFlowPortsProvider ports={createFakePorts()}>
          <FlowScreen model={reconnecting} />
        </DeviceOnboardingFlowPortsProvider>
      </TestProviders>,
    );
    await user.press(screen.getByLabelText("Close"));

    expect(reconnectAbort).toHaveBeenCalledTimes(1);
    expect(preUpdateQuit).not.toHaveBeenCalled();
  });

  it("should show no unlock sheet when the model has none", () => {
    renderFlow({
      status: "recoverRestore",
      recoverRestore: {
        deviceType: "stax",
        deviceVersions: { firmwareVersion: "1.8.0" },
        onClose: jest.fn(),
        onContinue: jest.fn(),
      },
      unlockSheet: null,
      quitConfirmation: null,
    });

    expect(screen.queryByText("unlock-sheet")).toBeNull();
  });
});
