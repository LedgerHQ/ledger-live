import React from "react";
import {
  OsUpdatesSteps,
  CreateBackupStateType,
  type CreateBackupState,
} from "@features/platform-device-os-update";
import { render, screen } from "../../__tests__/render";
import { isStepDialogOpen, isStepHeaderHidden } from "../../__tests__/stepLayout";
import { OsUpdateStep } from "./OsUpdateStep";
import { stax } from "../../utils/connectedDevice.mock";

function renderView(
  state: CreateBackupState,
  { onClose = jest.fn(), isCloseConfirmationOpen = false } = {},
) {
  return render(
    <OsUpdateStep
      step={OsUpdatesSteps.CREATE_BACKUP}
      state={state}
      connectedDevice={stax}
      osUpdates={[]}
      onUserClose={onClose}
      isCloseConfirmationOpen={isCloseConfirmationOpen}
    />,
  );
}

describe("CreateBackup step", () => {
  it("shows the preparing screen without a sheet while loading", () => {
    renderView({ type: CreateBackupStateType.LOADING });

    expect(screen.getByTestId("os-update-preparing-screen")).toBeVisible();
    expect(screen.queryByTestId("os-update-backup-selection")).toBeNull();
  });

  it("lets the user reuse the existing backup or create a new one", async () => {
    const useExistingBackup = jest.fn();
    const createNewBackup = jest.fn();
    const { user } = renderView({
      type: CreateBackupStateType.AWAITING_BACKUP_SELECTION,
      backupCreatedAt: new Date(2026, 8, 12, 0, 30),
      useExistingBackup,
      createNewBackup,
    });

    expect(isStepHeaderHidden()).toBe(true);
    expect(screen.getByTestId("os-update-backup-selection-last-save")).toHaveTextContent(
      "Last saveSeptember 12, 12:30AM",
    );

    await user.click(screen.getByTestId("os-update-use-existing-backup"));
    await user.click(screen.getByTestId("os-update-create-new-backup"));

    expect(useExistingBackup).toHaveBeenCalledTimes(1);
    expect(createNewBackup).toHaveBeenCalledTimes(1);
  });

  it("asks to continue on the device while waiting for the secure connection", () => {
    renderView({ type: CreateBackupStateType.AWAITING_ALLOW_SECURE_CONNECTION });

    expect(screen.getByTestId("os-update-continue-on-device")).toBeVisible();
    expect(isStepHeaderHidden()).toBe(false);
  });

  it("offers retry and cancel when the secure connection is refused", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: CreateBackupStateType.ALLOW_SECURE_CONNECTION_REFUSED,
      retry,
      cancel,
    });

    expect(isStepHeaderHidden()).toBe(true);

    await user.click(screen.getByText("Retry secure connection"));
    await user.click(screen.getByText("Cancel secure connection"));

    expect(retry).toHaveBeenCalledTimes(1);
    expect(cancel).toHaveBeenCalledTimes(1);
  });

  it.each([
    [CreateBackupStateType.DEVICE_LOCKED, "os-update-device-locked"],
    [CreateBackupStateType.DEVICE_DISCONNECTED, "os-update-device-disconnected"],
  ] as const)("shows the recoverable %s state", (type, testID) => {
    renderView({ type });

    expect(screen.getByTestId(testID)).toBeVisible();
  });

  it("restarts or cancels the update from the connection timeout", async () => {
    const retry = jest.fn();
    const cancel = jest.fn();
    const { user } = renderView({
      type: CreateBackupStateType.CONNECTION_TIMED_OUT,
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

  it("cancels from the unexpected error state", async () => {
    const cancel = jest.fn();
    const { user } = renderView({
      type: CreateBackupStateType.UNEXPECTED_ERROR,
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
      const { user } = renderView({ type: CreateBackupStateType.LOADING }, { onClose });

      await user.click(screen.getByRole("button", { name: "Close" }));

      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it("keeps its modal while the close confirmation is closed", () => {
      renderView({ type: CreateBackupStateType.DEVICE_LOCKED });

      expect(isStepHeaderHidden()).toBe(false);
      expect(isStepDialogOpen()).toBe(true);
    });

    it("yields its modal while the close confirmation is open", () => {
      renderView({ type: CreateBackupStateType.DEVICE_LOCKED }, { isCloseConfirmationOpen: true });

      expect(isStepDialogOpen()).toBe(false);
    });
  });
});
