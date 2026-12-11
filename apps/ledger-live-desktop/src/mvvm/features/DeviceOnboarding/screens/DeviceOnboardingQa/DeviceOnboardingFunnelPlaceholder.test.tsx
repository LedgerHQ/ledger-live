import React from "react";
import { render, screen } from "tests/testSetup";
import type { DeviceOnboardingQaFunnelProps } from "@features/flow-settings-debug/web";
import { DeviceOnboardingFunnelPlaceholder } from "./DeviceOnboardingFunnelPlaceholder";
import { COPY } from "./copy";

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
  const { user } = render(<DeviceOnboardingFunnelPlaceholder {...props} />);
  return { ...props, user };
}

describe("DeviceOnboardingFunnelPlaceholder", () => {
  it("should show the run status", () => {
    renderPlaceholder({ status: "running" });

    expect(screen.getByTestId("device-onboarding-qa-status")).toHaveTextContent(
      `${COPY.status}: running`,
    );
  });

  it("should show whether the funnel started read-only", () => {
    renderPlaceholder({ wasReadOnlyAtEntry: false });

    expect(screen.getByTestId("device-onboarding-qa-read-only")).toHaveTextContent(
      `${COPY.readOnlyAtEntry}: ${COPY.no}`,
    );
  });

  it("should send CONTINUE when the machine waits for it", async () => {
    const { onContinue, user } = renderPlaceholder({ canContinue: true });

    await user.click(screen.getByRole("button", { name: COPY.continue }));

    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("should hide the Continue button when the machine does not wait for it", () => {
    renderPlaceholder({ canContinue: false });

    expect(screen.queryByRole("button", { name: COPY.continue })).not.toBeInTheDocument();
  });

  it("should show the connection error and retry the connection", async () => {
    const { onRetry, user } = renderPlaceholder({
      status: "idle",
      error: "Unable to connect to the device",
    });

    expect(screen.getByTestId("device-onboarding-qa-error")).toHaveTextContent(
      `${COPY.error}: Unable to connect to the device`,
    );
    await user.click(screen.getByRole("button", { name: COPY.retry }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("should not offer a retry when there is no error", () => {
    renderPlaceholder({ error: null });

    expect(screen.queryByRole("button", { name: COPY.retry })).not.toBeInTheDocument();
  });

  it("should close the funnel", async () => {
    const { onClose, user } = renderPlaceholder();

    await user.click(screen.getByRole("button", { name: COPY.close }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
