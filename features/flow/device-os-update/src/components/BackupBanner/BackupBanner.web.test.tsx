import React from "react";
import { DeviceModelId } from "@ledgerhq/device-management-kit";
import { render, screen } from "../../__tests__/render";
import { BackupBanner } from "./BackupBanner";
import type { BackupBannerProps } from "./useBackupBannerViewModel";

const removeBackup = jest.fn();

function setup(hasBackup = true, disabled = false) {
  const onRestore = jest.fn();
  const props: BackupBannerProps = {
    modelId: DeviceModelId.STAX,
    wired: true,
    analyticsModelId: "stax",
    backupStorage: { getBackup: jest.fn(), saveBackup: jest.fn(), removeBackup },
    onRestore,
    disabled,
  };
  const utils = render(<BackupBanner {...props} />, {
    deviceOsUpdate: { osUpdates: [], hasBackup },
  });
  return { ...utils, onRestore };
}

describe("BackupBanner (web)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    removeBackup.mockResolvedValue(undefined);
  });

  it("renders nothing without a backup", () => {
    setup(false);

    expect(screen.queryByTestId("backup-banner")).toBeNull();
  });

  it("disables the actions while the device is busy", () => {
    setup(true, true);

    expect(screen.getByTestId("backup-banner-restore")).toBeDisabled();
    expect(screen.getByTestId("backup-banner-delete")).toBeDisabled();
  });

  it("asks for confirmation before restoring, then opens the restore", async () => {
    const { user, onRestore } = setup();

    await user.click(screen.getByTestId("backup-banner-restore"));
    expect(screen.getByText("Reinstall your saved settings?")).toBeVisible();
    expect(onRestore).not.toHaveBeenCalled();

    await user.click(screen.getByTestId("backup-restore-confirmation-confirm"));
    expect(onRestore).toHaveBeenCalledTimes(1);
  });

  it("asks for confirmation before discarding, then removes the backup", async () => {
    const { user } = setup();

    await user.click(screen.getByTestId("backup-banner-delete"));
    expect(screen.getByText("Discard your saved settings?")).toBeVisible();
    expect(removeBackup).not.toHaveBeenCalled();

    await user.click(screen.getByTestId("backup-delete-confirmation-confirm"));
    expect(removeBackup).toHaveBeenCalledWith(DeviceModelId.STAX);
  });

  it("keeps the backup when the confirmation is cancelled", async () => {
    const { user, onRestore } = setup();

    await user.click(screen.getByTestId("backup-banner-delete"));
    await user.click(screen.getByTestId("backup-delete-confirmation-cancel"));

    expect(removeBackup).not.toHaveBeenCalled();
    expect(onRestore).not.toHaveBeenCalled();
    expect(screen.queryByTestId("backup-delete-confirmation")).toBeNull();
  });
});
