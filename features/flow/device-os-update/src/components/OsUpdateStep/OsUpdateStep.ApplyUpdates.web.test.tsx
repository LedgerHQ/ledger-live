import React from "react";
import {
  OsUpdatesSteps,
  ApplyUpdatesStateType,
  type ApplyUpdatesState,
} from "@features/platform-device-os-update";
import { render, screen } from "../../__tests__/render";
import { getProgressValue, isStepDialogOpen, isStepHeaderHidden } from "../../__tests__/stepLayout";
import { OsUpdateStep } from "./OsUpdateStep";
import { stax } from "../../utils/connectedDevice.mock";

function renderView(
  state: ApplyUpdatesState,
  { onClose = jest.fn(), isCloseConfirmationOpen = false } = {},
) {
  return render(
    <OsUpdateStep
      step={OsUpdatesSteps.APPLY_UPDATES}
      state={state}
      connectedDevice={stax}
      osUpdates={[]}
      onUserClose={onClose}
      isCloseConfirmationOpen={isCloseConfirmationOpen}
    />,
  );
}

describe("ApplyUpdates step", () => {
  it("never shows the preparing screen, and does nothing while loading", () => {
    renderView({ type: ApplyUpdatesStateType.LOADING });

    expect(screen.queryByTestId("os-update-preparing-screen")).toBeNull();
    expect(screen.getByTestId("os-update-progress-screen")).toBeVisible();
  });

  it("shows a sheet instead of the progress screen", () => {
    renderView({ type: ApplyUpdatesStateType.DEVICE_LOCKED });

    expect(isStepHeaderHidden()).toBe(false);
    expect(screen.getByTestId("os-update-device-locked")).toBeVisible();
    expect(screen.queryByTestId("os-update-preparing-screen")).toBeNull();
    expect(screen.queryByTestId("os-update-progress-screen")).toBeNull();
  });

  it("shows the update progress with the update index and count", () => {
    renderView({
      type: ApplyUpdatesStateType.UPDATING,
      progress: 0.5,
      updateIndex: 2,
      updateCount: 3,
    });

    expect(screen.getByTestId("os-update-progress-screen")).toBeVisible();
    expect(screen.getByText(/Your Ledger Stax will restart automatically/)).toBeVisible();
    expect(screen.getByText("Update 2/3")).toBeVisible();
    expect(getProgressValue()).toBe(50);
  });

  it("hides the update index when the orchestrator reports a single update", () => {
    renderView({
      type: ApplyUpdatesStateType.UPDATING,
      progress: 0.5,
      updateIndex: 1,
      updateCount: 1,
    });

    expect(screen.getByTestId("os-update-progress-bar")).toBeVisible();
    expect(screen.queryByText(/Update \d+\/\d+/)).toBeNull();
  });

  it("explains why there are several updates", () => {
    renderView({
      type: ApplyUpdatesStateType.UPDATING,
      progress: 0.5,
      updateIndex: 1,
      updateCount: 2,
    });

    expect(screen.getByTestId("os-update-why-updates-banner")).toHaveTextContent("Why 2 updates?");
  });

  it("shows the restore progress without an update count", () => {
    renderView({ type: ApplyUpdatesStateType.RESTORING, progress: 0.25 });

    expect(screen.getByText("Reinstalling your apps and settings...")).toBeVisible();
    expect(screen.queryByText(/Update \d+\/\d+/)).toBeNull();
  });

  it("shows the summary once the updates are applied and closes on click", async () => {
    const onClose = jest.fn();
    const { user } = renderView(
      { type: ApplyUpdatesStateType.UPDATES_APPLIED, osVersion: "2.0.0", restoreResult: undefined },
      { onClose },
    );

    expect(screen.getByText("Your Ledger Stax is now up to date")).toBeVisible();
    expect(screen.getByText("OS version: 2.0.0")).toBeVisible();

    await user.click(screen.getByText("Finish"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it.each([
    ApplyUpdatesStateType.AWAITING_UPDATE_COMPLETE,
    ApplyUpdatesStateType.AWAITING_ALLOW_SECURE_CONNECTION,
    ApplyUpdatesStateType.AWAITING_ALLOW_INSTALL_FIRMWARE,
    ApplyUpdatesStateType.AWAITING_GRANT_CONSENT,
    ApplyUpdatesStateType.AWAITING_ALLOW_LIST_APPS,
    ApplyUpdatesStateType.AWAITING_CONFIRM_LOAD_IMAGE,
    ApplyUpdatesStateType.AWAITING_CONFIRM_COMMIT_IMAGE,
  ] as const)("asks to continue on the device for %s", type => {
    renderView({ type });

    expect(screen.getByTestId("os-update-continue-on-device")).toBeVisible();
  });

  it("offers retry and cancel when the secure connection is refused", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: ApplyUpdatesStateType.ALLOW_SECURE_CONNECTION_REFUSED,
      retry,
      cancel,
    });

    expect(isStepHeaderHidden()).toBe(true);

    await user.click(screen.getByText("Retry secure connection"));
    await user.click(screen.getByText("Cancel secure connection"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("offers to restart or cancel the update when the install is refused", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: ApplyUpdatesStateType.ALLOW_INSTALL_FIRMWARE_REFUSED,
      error: new Error("refused"),
      retry,
      cancel,
    });

    expect(isStepHeaderHidden()).toBe(true);
    expect(screen.getByText("OS update installation cancelled on Ledger Stax")).toBeVisible();

    await user.click(screen.getByText("Restart OS update"));
    await user.click(screen.getByText("Cancel OS update"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("only offers cancel for the unexpected error", async () => {
    const cancel = jest.fn();
    const { user } = renderView({
      type: ApplyUpdatesStateType.UNEXPECTED_ERROR,
      error: new Error("boom"),
      cancel,
    });

    expect(screen.getByTestId("os-update-unexpected-error")).toBeVisible();
    expect(isStepHeaderHidden()).toBe(true);
    expect(screen.queryByText("Retry")).toBeNull();

    await user.click(screen.getByText("Cancel OS update"));

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it.each([
    [ApplyUpdatesStateType.DEVICE_LOCKED, "os-update-device-locked"],
    [ApplyUpdatesStateType.DEVICE_DISCONNECTED, "os-update-device-disconnected"],
  ] as const)("shows the recoverable %s state", (type, testID) => {
    renderView({ type });

    expect(screen.getByTestId(testID)).toBeVisible();
  });

  it("restarts or cancels the update from the connection timeout", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: ApplyUpdatesStateType.CONNECTION_TIMED_OUT,
      retry,
      cancel,
    });

    expect(screen.getByTestId("os-update-connection-timed-out")).toBeVisible();
    expect(isStepHeaderHidden()).toBe(true);

    await user.click(screen.getByText("Restart OS update"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();

    await user.click(screen.getByText("Cancel OS update"));

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("continues or cancels the update from the reboot timeout", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: ApplyUpdatesStateType.REBOOT_TIMED_OUT,
      retry,
      cancel,
    });

    expect(screen.getByTestId("os-update-reboot-timed-out")).toBeVisible();
    expect(isStepHeaderHidden()).toBe(true);

    await user.click(screen.getByText("Continue OS update"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();

    await user.click(screen.getByText("Cancel OS update"));

    expect(cancel).toHaveBeenCalledTimes(1);
    expect(retry).toHaveBeenCalledTimes(1);
  });

  describe("closing", () => {
    it("asks to close from the modal header", async () => {
      const onClose = jest.fn();
      const { user } = renderView({ type: ApplyUpdatesStateType.LOADING }, { onClose });

      await user.click(screen.getByRole("button", { name: "Close" }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("keeps its modal while the close confirmation is closed", () => {
      renderView({ type: ApplyUpdatesStateType.DEVICE_LOCKED });

      expect(isStepDialogOpen()).toBe(true);
    });

    it("yields its modal while the close confirmation is open", () => {
      renderView({ type: ApplyUpdatesStateType.DEVICE_LOCKED }, { isCloseConfirmationOpen: true });

      expect(isStepDialogOpen()).toBe(false);
    });
  });
});
