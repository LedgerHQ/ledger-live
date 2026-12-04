import React from "react";
import {
  ApplyUpdatesStateType,
  CreateBackupStateType,
  OsUpdatesSteps,
  PreChecksStateType,
  RestoreBackupStateType,
} from "@features/platform-device-os-update";
import { RestoreStatus } from "@domain/entity-device-os-update";
import { render, screen } from "tests/testSetup";
import { previewGroups } from "./previews";
import { progressPresets, updateCounts } from "./fixtures";
import OsUpdateGallery from "./index";

jest.mock("@ledgerhq/live-dmk-desktop", () => ({
  ...jest.requireActual("@ledgerhq/live-dmk-desktop"),
  useDeviceManagementKit: () => ({ listConnectedDevices: () => [] }),
}));

const stateTypesByStep = {
  [OsUpdatesSteps.PRE_CHECKS]: Object.values(PreChecksStateType),
  [OsUpdatesSteps.CREATE_BACKUP]: Object.values(CreateBackupStateType),
  [OsUpdatesSteps.APPLY_UPDATES]: Object.values(ApplyUpdatesStateType),
  [OsUpdatesSteps.RESTORE_BACKUP]: Object.values(RestoreBackupStateType),
};

const previewedStates = new Set(
  previewGroups.flatMap(group =>
    group.previews.flatMap(preview =>
      preview.kind === "step"
        ? updateCounts
            .flatMap(updateCount =>
              progressPresets.map(progress => {
                const { step, state } = preview.build({
                  updateCount,
                  progress,
                  onClose: () => undefined,
                });
                const restoreStatus =
                  "restoreResult" in state ? state.restoreResult?.restoreStatus : undefined;
                return [`${step}.${state.type}`, `${step}.${state.type}.${restoreStatus}`];
              }),
            )
            .flat()
        : [],
    ),
  ),
);

describe("OsUpdateGallery", () => {
  it.each(
    Object.entries(stateTypesByStep).flatMap(([step, types]) =>
      types.map(type => `${step}.${type}`),
    ),
  )("should preview the %s state", stepState => {
    expect(previewedStates).toContain(stepState);
  });

  it.each(
    [
      `${OsUpdatesSteps.APPLY_UPDATES}.${ApplyUpdatesStateType.UPDATES_APPLIED}`,
      `${OsUpdatesSteps.RESTORE_BACKUP}.${RestoreBackupStateType.BACKUP_RESTORED}`,
    ].flatMap(success => Object.values(RestoreStatus).map(status => `${success}.${status}`)),
  )("should preview the %s success", success => {
    expect(previewedStates).toContain(success);
  });

  it("should tell on the success screen that the device ran out of memory", async () => {
    const { user } = render(<OsUpdateGallery />);

    await user.click(screen.getByRole("button", { name: "100%" }));
    await user.click(screen.getAllByRole("button", { name: "Success: out of memory" })[0]);

    expect(screen.getByTestId("os-update-applied-screen")).toBeVisible();
    expect(screen.getByTestId("os-update-restore-banner")).toHaveTextContent(/Not enough storage/);
  });

  it("should leave the preview when the user cancels from a modal", async () => {
    const { user } = render(<OsUpdateGallery />);
    await user.click(screen.getAllByRole("button", { name: "Unexpected error" })[0]);
    expect(screen.getByTestId("os-update-unexpected-error")).toBeVisible();

    await user.click(screen.getByText("Cancel OS update"));

    expect(screen.queryByTestId("os-update-unexpected-error")).toBeNull();
  });

  it("should show the device locked modal", async () => {
    const { user } = render(<OsUpdateGallery />);

    await user.click(screen.getAllByRole("button", { name: "Device locked" })[0]);

    expect(screen.getByTestId("os-update-device-locked")).toBeVisible();
  });

  it("should only show the update index with several updates", async () => {
    const { user } = render(<OsUpdateGallery />);

    await user.click(screen.getByRole("button", { name: "Updating" }));
    expect(screen.getByTestId("os-update-progress-screen")).toBeVisible();
    expect(screen.queryByText("Update 1/1")).toBeNull();

    await user.click(screen.getByRole("button", { name: /close/i }));
    await user.click(screen.getByRole("button", { name: "3 updates" }));
    await user.click(screen.getByRole("button", { name: "Updating" }));

    expect(screen.getByText("Update 2/3")).toBeVisible();
  });
});
