import React from "react";
import {
  OsUpdatesSteps,
  RestoreBackupStateType,
  type RestoreBackupState,
} from "@features/platform-device-os-update";
import { RestoreStatus } from "@domain/entity-device-os-update";
import { render, screen } from "../../__tests__/render";
import { getProgressValue, isStepDialogOpen, isStepHeaderHidden } from "../../__tests__/stepLayout";
import { OsUpdateStep } from "./OsUpdateStep";
import { stax } from "../../utils/connectedDevice.mock";

function renderView(
  state: RestoreBackupState,
  { onClose = jest.fn(), isCloseConfirmationOpen = false } = {},
) {
  return render(
    <OsUpdateStep
      step={OsUpdatesSteps.RESTORE_BACKUP}
      state={state}
      connectedDevice={stax}
      osUpdates={[]}
      onUserClose={onClose}
      isCloseConfirmationOpen={isCloseConfirmationOpen}
    />,
  );
}

describe("RestoreBackup step", () => {
  it("never shows the preparing screen, and does nothing while loading", () => {
    renderView({ type: RestoreBackupStateType.LOADING });

    expect(screen.queryByTestId("os-update-preparing-screen")).toBeNull();
    expect(screen.getByTestId("os-update-progress-screen")).toBeVisible();
  });

  it("shows the restore progress", () => {
    renderView({ type: RestoreBackupStateType.RESTORING, progress: 0.4 });

    expect(screen.getByText("Reinstalling your apps and settings...")).toBeVisible();
    expect(getProgressValue()).toBe(40);
  });

  it("shows the restored summary and closes on click", async () => {
    const onClose = jest.fn();
    const { user } = renderView(
      { type: RestoreBackupStateType.BACKUP_RESTORED, restoreResult: undefined },
      { onClose },
    );

    expect(screen.getByText("Apps and settings reinstalled on your Ledger Stax")).toBeVisible();

    await user.click(screen.getByText("Finish"));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("tells on the restored summary that the restore was partial", () => {
    renderView({
      type: RestoreBackupStateType.BACKUP_RESTORED,
      restoreResult: {
        restoreStatus: RestoreStatus.partial,
        restoredLanguage: undefined,
        restoredCLS: undefined,
        restoredApps: undefined,
      },
    });

    expect(screen.getByTestId("os-update-restore-banner")).toHaveTextContent(
      /You didn't reinstall your apps and lock screen/,
    );
  });

  it.each([
    RestoreBackupStateType.AWAITING_ALLOW_SECURE_CONNECTION,
    RestoreBackupStateType.AWAITING_GRANT_CONSENT,
    RestoreBackupStateType.AWAITING_ALLOW_LIST_APPS,
    RestoreBackupStateType.AWAITING_CONFIRM_LOAD_IMAGE,
    RestoreBackupStateType.AWAITING_CONFIRM_COMMIT_IMAGE,
  ] as const)("asks to continue on the device for %s", type => {
    renderView({ type });

    expect(screen.getByTestId("os-update-continue-on-device")).toBeVisible();
  });

  it("offers retry and cancel when the secure connection is refused", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: RestoreBackupStateType.ALLOW_SECURE_CONNECTION_REFUSED,
      retry,
      cancel,
    });

    expect(isStepHeaderHidden()).toBe(true);

    await user.click(screen.getByText("Retry secure connection"));
    await user.click(screen.getByText("Cancel secure connection"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it("only offers cancel for the unexpected error", async () => {
    const cancel = jest.fn();
    const { user } = renderView({
      type: RestoreBackupStateType.UNEXPECTED_ERROR,
      error: new Error("boom"),
      cancel,
    });

    expect(screen.getByTestId("os-update-unexpected-error")).toBeVisible();
    expect(isStepHeaderHidden()).toBe(true);

    await user.click(screen.getByText("Cancel OS update"));

    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it.each([
    [RestoreBackupStateType.DEVICE_LOCKED, "os-update-device-locked"],
    [RestoreBackupStateType.DEVICE_DISCONNECTED, "os-update-device-disconnected"],
  ] as const)("shows the recoverable %s state", (type, testID) => {
    renderView({ type });

    expect(screen.getByTestId(testID)).toBeVisible();
  });

  it("restarts or cancels the update from the connection timeout", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: RestoreBackupStateType.CONNECTION_TIMED_OUT,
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

  describe("closing", () => {
    it("asks to close from the modal header", async () => {
      const onClose = jest.fn();
      const { user } = renderView({ type: RestoreBackupStateType.LOADING }, { onClose });

      await user.click(screen.getByRole("button", { name: "Close" }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("keeps its modal while the close confirmation is closed", () => {
      renderView({ type: RestoreBackupStateType.DEVICE_LOCKED });

      expect(isStepHeaderHidden()).toBe(false);
      expect(isStepDialogOpen()).toBe(true);
    });

    it("yields its modal while the close confirmation is open", () => {
      renderView({ type: RestoreBackupStateType.DEVICE_LOCKED }, { isCloseConfirmationOpen: true });

      expect(isStepDialogOpen()).toBe(false);
    });
  });
});
