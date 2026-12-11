import React from "react";
import { render, screen } from "tests/testSetup";
import { useExecutorDialogOpen } from "~/renderer/components/DeviceAction/ExecutorDialogOpen";
import { DeviceIntentExecutor } from ".";

const mockViewModel = jest.fn();

jest.mock("./useDeviceIntentExecutorViewModel", () => ({
  useDeviceIntentExecutorViewModel: () => mockViewModel(),
}));
jest.mock("@features/platform-device-intent/react", () => ({
  DeviceIntentExecutor: () => <div data-testid="base-executor" />,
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

const renderExecutor = (enabled: boolean) => {
  mockViewModel.mockReturnValue(viewModel(enabled));
  return (
    <>
      <DeviceIntentExecutor {...({} as React.ComponentProps<typeof DeviceIntentExecutor>)} />
      <DialogOpenProbe />
    </>
  );
};

describe("DeviceIntentExecutor", () => {
  it("tells the app a dialog is open while it shows, and not once it is gone", () => {
    const { rerender } = render(renderExecutor(true));

    expect(screen.getByTestId("probe")).toHaveTextContent("true");

    rerender(renderExecutor(false));

    expect(screen.getByTestId("probe")).toHaveTextContent("false");
  });
});
