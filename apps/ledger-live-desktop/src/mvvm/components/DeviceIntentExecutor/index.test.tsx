import React from "react";
import { fireEvent, render, screen } from "tests/testSetup";
import { useExecutorDialogOpen } from "~/renderer/components/DeviceAction/ExecutorDialogOpen";
import { DeviceIntentExecutor } from ".";

const mockViewModel = jest.fn();

jest.mock("./useDeviceIntentExecutorViewModel", () => ({
  useDeviceIntentExecutorViewModel: () => mockViewModel(),
}));
const mockExecutorUi = jest.fn();

jest.mock("@features/platform-device-intent/react", () => ({
  useDeviceIntentExecutorUi: () => mockExecutorUi(),
}));

function viewModel(enabled: boolean) {
  return {
    wrappedProps: { enabled },
    hasHeaderOverride: true,
    headerContextValue: {},
    trackingContextValue: {},
    onOpenChange: jest.fn(),
    onHeaderClosePressed: undefined,
    onOverlayDismiss: jest.fn(),
    onEscapeKeyDown: jest.fn(),
  };
}

function DialogOpenProbe() {
  return <span data-testid="probe">{String(useExecutorDialogOpen())}</span>;
}

const renderExecutor = (enabled: boolean, props: { hidden?: boolean } = {}) => {
  mockViewModel.mockReturnValue(viewModel(enabled));
  return (
    <>
      <DeviceIntentExecutor
        {...({ ...props } as React.ComponentProps<typeof DeviceIntentExecutor>)}
      />
      <DialogOpenProbe />
    </>
  );
};

describe("DeviceIntentExecutor", () => {
  beforeEach(() => {
    mockExecutorUi.mockReturnValue({
      element: <div data-testid="executor-screen" />,
      phase: "deviceConnection",
    });
  });

  it("tells the app a dialog is open while it shows, and not once it is gone", () => {
    const { rerender } = render(renderExecutor(true));

    expect(screen.getByTestId("probe")).toHaveTextContent("true");

    rerender(renderExecutor(false));

    expect(screen.getByTestId("probe")).toHaveTextContent("false");
  });

  it("closes the dialog when Escape is pressed", () => {
    const model = viewModel(true);
    mockViewModel.mockReturnValue(model);
    render(<DeviceIntentExecutor {...({} as React.ComponentProps<typeof DeviceIntentExecutor>)} />);

    fireEvent.keyDown(screen.getByTestId("device-intent-executor-dialog"), { key: "Escape" });

    expect(model.onEscapeKeyDown).toHaveBeenCalledTimes(1);
    expect(model.onOpenChange).toHaveBeenCalledWith(false);
  });

  it("hides the dialog while the intent runs but keeps the executor running", () => {
    mockExecutorUi.mockReturnValue({
      element: <div data-testid="executor-screen" />,
      phase: "intentExecution",
    });

    render(renderExecutor(true, { hidden: true }));

    expect(screen.queryByTestId("executor-screen")).toBeNull();
    expect(screen.getByTestId("probe")).toHaveTextContent("false");
    expect(mockExecutorUi).toHaveBeenCalled();
  });

  it("keeps the dialog hidden once the hidden intent has ended", () => {
    mockExecutorUi.mockReturnValue({
      element: <div data-testid="executor-screen" />,
      phase: "idle",
    });

    render(renderExecutor(true, { hidden: true }));

    expect(screen.queryByTestId("executor-screen")).toBeNull();
    expect(screen.getByTestId("probe")).toHaveTextContent("false");
  });

  it("shows the dialog again when a hidden executor leaves the intent", () => {
    mockExecutorUi.mockReturnValue({
      element: <div data-testid="executor-screen" />,
      phase: "intentError",
    });

    render(renderExecutor(true, { hidden: true }));

    expect(screen.queryByTestId("executor-screen")).not.toBeNull();
    expect(screen.getByTestId("probe")).toHaveTextContent("true");
  });
});
