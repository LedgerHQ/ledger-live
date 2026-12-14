import React from "react";
import type { ComponentProps } from "react";
import { render, screen } from "tests/testSetup";
import { DeviceIntentExecutor } from ".";
import { useDeviceIntentExecutorViewModel } from "./useDeviceIntentExecutorViewModel";

jest.mock("@features/platform-device-intent/react", () => ({
  DeviceIntentExecutor: () => <div data-testid="base-device-intent-executor" />,
}));

jest.mock("./useDeviceIntentExecutorViewModel", () => ({
  useDeviceIntentExecutorViewModel: jest.fn(),
}));

const mockedUseViewModel = jest.mocked(useDeviceIntentExecutorViewModel);

type ExecutorProps = ComponentProps<typeof DeviceIntentExecutor<unknown, unknown, undefined>>;

function renderExecutor(overrides: Partial<ExecutorProps> = {}) {
  const onUserCancel = jest.fn();
  const props = {
    deviceConnectionParams: {},
    deviceInitializationInput: {},
    onExecutorStateChanged: jest.fn(),
    intent: {},
    intentComponentExtraProps: undefined,
    onIntentJobStateChanged: jest.fn(),
    onIntentJobComplete: jest.fn(),
    enabled: true,
    onUserCancel,
    cancelIntentRequestId: undefined,
    sourceFlow: "send",
    ...overrides,
  } as ExecutorProps;
  mockedUseViewModel.mockReturnValue({
    wrappedProps: { ...props, onUserCancel: jest.fn() },
    hasHeaderOverride: false,
    headerContextValue: {},
    trackingContextValue: {},
    onOpenChange: jest.fn(),
    onHeaderClosePressed: jest.fn(),
    onOverlayDismiss: jest.fn(),
    onEscapeKeyDown: jest.fn(),
  } as unknown as ReturnType<typeof useDeviceIntentExecutorViewModel>);
  const view = render(<DeviceIntentExecutor {...props} />);
  return { ...view, onUserCancel };
}

describe("DeviceIntentExecutor", () => {
  it("should run the executor while enabled", () => {
    renderExecutor({ contentWhileDisabled: <p>Transaction sent</p> });

    expect(screen.getByTestId("base-device-intent-executor")).toBeInTheDocument();
    expect(screen.queryByText("Transaction sent")).not.toBeInTheDocument();
  });

  it("should render nothing while disabled without content", () => {
    renderExecutor({ enabled: false });

    expect(screen.queryByTestId("device-intent-executor-dialog")).not.toBeInTheDocument();
  });

  it("should show the given content instead of the executor while disabled", () => {
    renderExecutor({ enabled: false, contentWhileDisabled: <p>Transaction sent</p> });

    expect(screen.getByText("Transaction sent")).toBeInTheDocument();
    expect(screen.queryByTestId("base-device-intent-executor")).not.toBeInTheDocument();
  });

  it("should cancel without a failure when the content is closed", async () => {
    const { user, onUserCancel } = renderExecutor({
      enabled: false,
      contentWhileDisabled: <p>Transaction sent</p>,
    });

    await user.keyboard("{Escape}");

    expect(onUserCancel).toHaveBeenCalledWith(null);
  });
});
