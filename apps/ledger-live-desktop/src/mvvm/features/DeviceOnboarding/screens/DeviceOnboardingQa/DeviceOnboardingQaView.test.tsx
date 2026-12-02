import React from "react";
import { fireEvent, render, screen } from "tests/testSetup";
import { DeviceOnboardingQaView } from "./DeviceOnboardingQaView";
import type { DeviceOnboardingQaViewModel } from "./useDeviceOnboardingQaViewModel";

function viewModel(
  overrides: Partial<DeviceOnboardingQaViewModel> = {},
): DeviceOnboardingQaViewModel {
  return {
    machineInputs: { offerSync: false, connectSeededDevice: false, connectUnseededDevice: false },
    applyExits: false,
    exit: null,
    funnel: null,
    runStatus: "idle",
    onToggleMachineInput: jest.fn(),
    onToggleApplyExits: jest.fn(),
    onStart: jest.fn(),
    onCloseFunnel: jest.fn(),
    onBack: jest.fn(),
    ...overrides,
  };
}

describe("DeviceOnboardingQaView", () => {
  it("should show the exit reason, model and session id when the funnel has ended", () => {
    render(
      <DeviceOnboardingQaView
        {...viewModel({
          exit: { reason: "userQuit", deviceModelId: "nanoX", sessionId: "session-9" },
        })}
      />,
    );

    const exit = screen.getByTestId("device-onboarding-qa-exit");
    expect(exit).toHaveTextContent("Reason: userQuit");
    expect(exit).toHaveTextContent("Model: nanoX");
    expect(exit).toHaveTextContent("Session: session-9");
  });

  it("should report the machine input that the switch changes", () => {
    const onToggleMachineInput = jest.fn();
    render(<DeviceOnboardingQaView {...viewModel({ onToggleMachineInput })} />);

    fireEvent.click(screen.getAllByRole("switch")[1]);

    expect(onToggleMachineInput).toHaveBeenCalledWith("connectSeededDevice", true);
  });

  it("should name each switch after its visible label", () => {
    render(<DeviceOnboardingQaView {...viewModel()} />);

    expect(screen.getByRole("switch", { name: "Offer Ledger Sync" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Connect a seeded device" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Connect an unseeded device" })).toBeInTheDocument();
    expect(screen.getByRole("switch", { name: "Apply exits" })).toBeInTheDocument();
  });

  it("should report the apply exits switch as off by default", () => {
    render(<DeviceOnboardingQaView {...viewModel()} />);

    expect(screen.getAllByRole("switch")[3]).not.toBeChecked();
  });

  it("should show the run status on the funnel placeholder", () => {
    render(
      <DeviceOnboardingQaView
        {...viewModel({
          funnel: { wasReadOnlyAtEntry: true },
          runStatus: "running",
        })}
      />,
    );

    expect(screen.getByTestId("device-onboarding-qa-status")).toHaveTextContent("Status: running");
  });
});
