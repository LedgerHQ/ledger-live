import React from "react";
import {
  OsUpdatesSteps,
  PreChecksStateType,
  type PreChecksState,
} from "@features/platform-device-os-update";
import { render, screen } from "../../__tests__/render";
import { isStepDialogOpen, isStepHeaderHidden } from "../../__tests__/stepLayout";
import { OsUpdateStep } from "./OsUpdateStep";
import { stax } from "../../utils/connectedDevice.mock";

function renderView(
  state: PreChecksState,
  { onClose = jest.fn(), isCloseConfirmationOpen = false } = {},
) {
  return render(
    <OsUpdateStep
      step={OsUpdatesSteps.PRE_CHECKS}
      state={state}
      connectedDevice={stax}
      osUpdates={[]}
      onUserClose={onClose}
      isCloseConfirmationOpen={isCloseConfirmationOpen}
    />,
  );
}

describe("PreChecks step", () => {
  it("shows the preparing screen without a sheet while pre-checks run", () => {
    renderView({ type: PreChecksStateType.LOADING });

    expect(screen.getByTestId("os-update-preparing-screen")).toBeVisible();
    expect(isStepHeaderHidden()).toBe(false);
  });

  it("asks to unlock the device when it is locked", () => {
    renderView({ type: PreChecksStateType.DEVICE_LOCKED });

    expect(isStepHeaderHidden()).toBe(false);
    expect(screen.getByTestId("os-update-device-locked")).toBeVisible();
  });

  it("shows the disconnected state without any action", () => {
    renderView({ type: PreChecksStateType.DEVICE_DISCONNECTED });

    expect(screen.getByTestId("os-update-device-disconnected")).toBeVisible();
    expect(screen.queryByText("Cancel")).toBeNull();
  });

  it("restarts or cancels the update from the connection timeout", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({ type: PreChecksStateType.CONNECTION_TIMED_OUT, retry, cancel });

    expect(screen.getByTestId("os-update-connection-timed-out")).toBeVisible();
    expect(isStepHeaderHidden()).toBe(true);

    await user.click(screen.getByText("Restart OS update"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();

    await user.click(screen.getByText("Cancel OS update"));

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("asks to plug the device in, shows its battery level and cancels on click", async () => {
    const cancel = jest.fn();
    const { user } = renderView({
      type: PreChecksStateType.BATTERY_TOO_LOW,
      currentPercentage: 12,
      cancel,
    });

    expect(isStepHeaderHidden()).toBe(true);
    expect(screen.getByText("Plug in your Ledger Stax to continue")).toBeVisible();
    expect(screen.getByText("Battery level: 12%")).toBeVisible();

    await user.click(screen.getByText("Cancel OS update"));

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("asks to continue on the device while the secure connection is awaited", () => {
    renderView({ type: PreChecksStateType.AWAITING_ALLOW_SECURE_CONNECTION });

    expect(screen.getByTestId("os-update-continue-on-device")).toBeVisible();
  });

  it("offers retry and cancel when the secure connection is refused", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: PreChecksStateType.ALLOW_SECURE_CONNECTION_REFUSED,
      retry,
      cancel,
    });

    await user.click(screen.getByText("Retry secure connection"));
    await user.click(screen.getByText("Cancel secure connection"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("lists the deprecated apps and lets the user continue or cancel", async () => {
    const onContinue = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: PreChecksStateType.DEPRECATED_APPS_WARNING,
      appNames: ["Bitcoin Cash", "Zcash"],
      continue: onContinue,
      cancel,
    });

    expect(screen.getByText("Some apps will be removed")).toBeVisible();
    expect(screen.getByText("maintained")).toBeVisible();
    expect(screen.getByText("accessible")).toBeVisible();
    expect(screen.getByText(/Before you continue/)).toBeVisible();
    expect(screen.getByText("Bitcoin Cash")).toBeVisible();
    expect(screen.getByText("Zcash")).toBeVisible();

    await user.click(screen.getByText("Continue OS update"));

    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();

    await user.click(screen.getByText("Cancel OS update"));

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("cancels from the unexpected error state", async () => {
    const cancel = jest.fn();
    const { user } = renderView({
      type: PreChecksStateType.UNEXPECTED_ERROR,
      error: new Error("boom"),
      cancel,
    });

    expect(isStepHeaderHidden()).toBe(true);

    await user.click(screen.getByText("Cancel OS update"));

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  describe("closing", () => {
    it("asks to close from the modal header", async () => {
      const onClose = jest.fn();
      const { user } = renderView({ type: PreChecksStateType.LOADING }, { onClose });

      await user.click(screen.getByRole("button", { name: "Close" }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("keeps its modal while the close confirmation is closed", () => {
      renderView({ type: PreChecksStateType.DEVICE_LOCKED });

      expect(isStepDialogOpen()).toBe(true);
    });

    it("yields its modal while the close confirmation is open", () => {
      renderView({ type: PreChecksStateType.DEVICE_LOCKED }, { isCloseConfirmationOpen: true });

      expect(isStepDialogOpen()).toBe(false);
    });
  });
});
