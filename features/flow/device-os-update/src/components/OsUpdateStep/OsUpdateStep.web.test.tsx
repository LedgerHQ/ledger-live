import React, { type ComponentProps } from "react";
import {
  ApplyUpdatesStateType,
  CreateBackupStateType,
  OsUpdatesSteps,
  PreChecksStateType,
  RestoreBackupStateType,
} from "@features/platform-device-os-update";
import { render, screen } from "../../__tests__/render";
import { isStepDialogOpen } from "../../__tests__/stepLayout";
import { stax } from "../../utils/connectedDevice.mock";
import { OsUpdateStep } from "./OsUpdateStep";

type Props = ComponentProps<typeof OsUpdateStep>;

const baseProps = {
  connectedDevice: stax,
  osUpdates: [],
  onUserClose: jest.fn(),
  isCloseConfirmationOpen: false,
};

const preChecks = (state: Extract<Props, { step: OsUpdatesSteps.PRE_CHECKS }>["state"]): Props => ({
  ...baseProps,
  step: OsUpdatesSteps.PRE_CHECKS,
  state,
});
const createBackup = (
  state: Extract<Props, { step: OsUpdatesSteps.CREATE_BACKUP }>["state"],
): Props => ({ ...baseProps, step: OsUpdatesSteps.CREATE_BACKUP, state });
const applyUpdates = (
  state: Extract<Props, { step: OsUpdatesSteps.APPLY_UPDATES }>["state"],
): Props => ({ ...baseProps, step: OsUpdatesSteps.APPLY_UPDATES, state });
const restoreBackup = (
  state: Extract<Props, { step: OsUpdatesSteps.RESTORE_BACKUP }>["state"],
): Props => ({ ...baseProps, step: OsUpdatesSteps.RESTORE_BACKUP, state });

describe("OsUpdateStep", () => {
  beforeEach(() => {
    baseProps.onUserClose.mockClear();
  });

  describe("what each step shows", () => {
    it("shows the preparing screen for the pre-checks", () => {
      render(<OsUpdateStep {...preChecks({ type: PreChecksStateType.LOADING })} />);

      expect(screen.getByTestId("os-update-preparing-screen")).toBeVisible();
    });

    it("shows the preparing screen for the backup creation", () => {
      render(<OsUpdateStep {...createBackup({ type: CreateBackupStateType.LOADING })} />);

      expect(screen.getByTestId("os-update-preparing-screen")).toBeVisible();
    });

    it("shows the update progress while applying the updates", () => {
      render(
        <OsUpdateStep
          {...applyUpdates({
            type: ApplyUpdatesStateType.UPDATING,
            progress: 0.3,
            updateIndex: 1,
            updateCount: 2,
          })}
        />,
      );

      expect(screen.getByTestId("os-update-progress-screen")).toBeVisible();
      expect(screen.queryByTestId("os-update-preparing-screen")).toBeNull();
    });

    it("shows the restore progress while restoring the backup", () => {
      render(
        <OsUpdateStep
          {...restoreBackup({ type: RestoreBackupStateType.RESTORING, progress: 0.4 })}
        />,
      );

      expect(screen.getByText("Reinstalling your apps and settings...")).toBeVisible();
    });
  });

  describe("the device", () => {
    it("names the product of the connected device in what it shows", () => {
      render(
        <OsUpdateStep
          {...applyUpdates({
            type: ApplyUpdatesStateType.UPDATING,
            progress: 0.3,
            updateIndex: 1,
            updateCount: 1,
          })}
        />,
      );

      expect(screen.getByText(/Your Ledger Stax will restart automatically/)).toBeVisible();
    });

    it("asks to unlock the connected device instead of showing the screen", () => {
      render(<OsUpdateStep {...preChecks({ type: PreChecksStateType.DEVICE_LOCKED })} />);

      expect(screen.getByTestId("os-update-device-locked")).toBeVisible();
      expect(screen.queryByTestId("os-update-preparing-screen")).toBeNull();
    });
  });

  describe("the name of the modal", () => {
    it("is the title of the screen it shows", () => {
      render(<OsUpdateStep {...preChecks({ type: PreChecksStateType.LOADING })} />);

      expect(screen.getByTestId("os-update-step-layout")).toHaveAccessibleName(
        "Preparing update...",
      );
    });

    it("is the title of the sheet it shows", () => {
      render(
        <OsUpdateStep
          {...preChecks({
            type: PreChecksStateType.UNEXPECTED_ERROR,
            error: new Error("Preview"),
            cancel: jest.fn(),
          })}
        />,
      );

      expect(screen.getByTestId("os-update-step-layout")).toHaveAccessibleName(
        "Something went wrong",
      );
    });

    it("is the update count while several updates apply", () => {
      render(
        <OsUpdateStep
          {...applyUpdates({
            type: ApplyUpdatesStateType.UPDATING,
            progress: 0.3,
            updateIndex: 1,
            updateCount: 2,
          })}
        />,
      );

      expect(screen.getByTestId("os-update-step-layout")).toHaveAccessibleName("Update 1/2");
    });

    it("names the progress bar after the title of the progress screen", () => {
      render(
        <OsUpdateStep
          {...applyUpdates({
            type: ApplyUpdatesStateType.UPDATING,
            progress: 0.3,
            updateIndex: 1,
            updateCount: 2,
          })}
        />,
      );

      expect(screen.getByRole("progressbar")).toHaveAccessibleName("Update 1/2");
    });

    it("is the description of the screen when it has no title", () => {
      render(
        <OsUpdateStep
          {...applyUpdates({
            type: ApplyUpdatesStateType.UPDATING,
            progress: 0.3,
            updateIndex: 1,
            updateCount: 1,
          })}
        />,
      );

      expect(screen.getByTestId("os-update-step-layout")).toHaveAccessibleName(
        /Your Ledger Stax will restart automatically/,
      );
    });
  });

  describe("closing", () => {
    it("asks the user to close when the close button is clicked", async () => {
      const { user } = render(
        <OsUpdateStep {...preChecks({ type: PreChecksStateType.LOADING })} />,
      );

      await user.click(screen.getByRole("button", { name: "Close" }));

      expect(baseProps.onUserClose).toHaveBeenCalledTimes(1);
    });

    it("hands the modal over to the close confirmation while it is open", () => {
      const props = preChecks({ type: PreChecksStateType.DEVICE_LOCKED });
      const { rerender } = render(<OsUpdateStep {...props} />);
      expect(isStepDialogOpen()).toBe(true);

      rerender(<OsUpdateStep {...props} isCloseConfirmationOpen />);

      expect(isStepDialogOpen()).toBe(false);
    });

    it("brings the modal back once the close confirmation is dismissed", () => {
      const props = preChecks({ type: PreChecksStateType.DEVICE_LOCKED });
      const { rerender } = render(<OsUpdateStep {...props} isCloseConfirmationOpen />);

      rerender(<OsUpdateStep {...props} />);

      expect(screen.getByTestId("os-update-device-locked")).toBeVisible();
    });

    it("lets the user close from the success screen once the updates are applied", async () => {
      const { user } = render(
        <OsUpdateStep
          {...applyUpdates({
            type: ApplyUpdatesStateType.UPDATES_APPLIED,
            osVersion: "2.0.0",
            restoreResult: undefined,
          })}
        />,
      );

      await user.click(screen.getByText("Finish"));

      expect(baseProps.onUserClose).toHaveBeenCalledTimes(1);
    });
  });

  describe("moving from one step to the next", () => {
    it("replaces the sheet of the previous step by the screen when the next one has none", () => {
      const { rerender } = render(
        <OsUpdateStep {...preChecks({ type: PreChecksStateType.DEVICE_LOCKED })} />,
      );
      expect(screen.getByTestId("os-update-device-locked")).toBeVisible();

      rerender(
        <OsUpdateStep
          {...applyUpdates({
            type: ApplyUpdatesStateType.UPDATING,
            progress: 0.1,
            updateIndex: 1,
            updateCount: 1,
          })}
        />,
      );

      expect(screen.queryByTestId("os-update-device-locked")).toBeNull();
      expect(screen.getByTestId("os-update-progress-screen")).toBeVisible();
    });
  });
});
