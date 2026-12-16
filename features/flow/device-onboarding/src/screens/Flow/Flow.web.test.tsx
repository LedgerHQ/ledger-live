import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { I18nTestProvider } from "@shared/i18n/testing";
import { LinkingProvider } from "@shared/linking";
import { englishCopy } from "../../__tests__/englishCopy";
import { createFakePorts } from "../../__tests__/fakePorts";
import { DeviceOnboardingFlowPortsProvider } from "../../hooks/DeviceOnboardingFlowPortsProvider";
import { checksTestIds } from "../../testIds";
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

  it("returns null for statuses without a web view yet", () => {
    const { container } = render(
      <FlowScreen
        model={{
          status: "success",
          success: { onFinish: jest.fn() },
          quitConfirmation: null,
        }}
      />,
      { wrapper: Wrapper },
    );

    expect(screen.queryByTestId(checksTestIds.screen)).not.toBeInTheDocument();
    expect(container.querySelector("button")).toBeNull();
  });
});
