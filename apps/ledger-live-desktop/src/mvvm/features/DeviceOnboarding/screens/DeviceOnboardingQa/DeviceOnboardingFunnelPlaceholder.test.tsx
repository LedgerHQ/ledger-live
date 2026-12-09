import React from "react";
import { fireEvent, render, screen } from "tests/testSetup";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { DeviceOnboardingFunnelPlaceholder } from "./DeviceOnboardingFunnelPlaceholder";

type FakeRun = DeviceOnboardingQaFunnelProps["run"];

function renderPlaceholder(overrides: Partial<DeviceOnboardingQaFunnelProps> = {}) {
  const props: DeviceOnboardingQaFunnelProps = {
    wasReadOnlyAtEntry: true,
    applyExits: false,
    status: "running",
    error: null,
    run: {
      state: "readingState",
      context: null,
      snapshot: undefined,
      liveDevice: null,
    } as unknown as FakeRun,
    canContinue: false,
    onContinue: jest.fn(),
    onRetry: jest.fn(),
    onClose: jest.fn(),
    ...overrides,
  };
  render(<DeviceOnboardingFunnelPlaceholder {...props} />);
  return props;
}

describe("DeviceOnboardingFunnelPlaceholder", () => {
  it("should show the run status", () => {
    renderPlaceholder({ status: "running" });

    expect(screen.getByTestId("device-onboarding-qa-status")).toHaveTextContent("Status: running");
  });

  it("should show whether the funnel started read-only", () => {
    renderPlaceholder({ wasReadOnlyAtEntry: false });

    expect(screen.getByTestId("device-onboarding-qa-read-only")).toHaveTextContent(
      "Read-only at entry: no",
    );
  });

  it("should send CONTINUE when the machine waits for it", () => {
    const { onContinue } = renderPlaceholder({ canContinue: true });

    fireEvent.click(screen.getByRole("button", { name: "Continue" }));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("should hide the Continue button when the machine does not wait for it", () => {
    renderPlaceholder({ canContinue: false });

    expect(screen.queryByRole("button", { name: "Continue" })).not.toBeInTheDocument();
  });

  it("should show the connection error and retry the connection", () => {
    const { onRetry } = renderPlaceholder({
      status: "idle",
      error: "Unable to connect to the device",
    });

    expect(screen.getByTestId("device-onboarding-qa-error")).toHaveTextContent(
      "Error: Unable to connect to the device",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("should not offer a retry when there is no error", () => {
    renderPlaceholder({ error: null });

    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });

  it("should close the funnel", () => {
    const { onClose } = renderPlaceholder();

    fireEvent.click(screen.getByRole("button", { name: "Close" }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
