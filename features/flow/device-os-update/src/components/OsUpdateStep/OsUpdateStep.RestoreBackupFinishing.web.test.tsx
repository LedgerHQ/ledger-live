import React from "react";
import {
  OsUpdatesSteps,
  RestoreBackupStateType,
  type RestoreBackupState,
} from "@features/platform-device-os-update";
import { RestoreStatus } from "@domain/entity-device-os-update";
import { act, render, screen } from "../../__tests__/render";
import { getProgressValue } from "../../__tests__/stepLayout";
import { FINISHING_ANIMATION_MS } from "../../screens/UpdateProgress/components/ProgressBar";
import { stax } from "../../utils/connectedDevice.mock";
import { OsUpdateStep } from "./OsUpdateStep";

const restoring = (progress: number): RestoreBackupState => ({
  type: RestoreBackupStateType.RESTORING,
  progress,
});
const restoredWith = (restoreStatus: RestoreStatus | undefined): RestoreBackupState => ({
  type: RestoreBackupStateType.BACKUP_RESTORED,
  restoreResult: restoreStatus && {
    restoreStatus,
    restoredLanguage: undefined,
    restoredCLS: undefined,
    restoredApps: undefined,
  },
});
const restored = restoredWith(undefined);
const RESTORED_TITLE = "Apps and settings reinstalled on your Ledger Stax";

const element = (state: RestoreBackupState) => (
  <OsUpdateStep
    step={OsUpdatesSteps.RESTORE_BACKUP}
    state={state}
    connectedDevice={stax}
    osUpdates={[]}
    onUserClose={jest.fn()}
    isCloseConfirmationOpen={false}
  />
);

describe("RestoreBackup finishing progress", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it.each([RestoreStatus.full, RestoreStatus.partial, RestoreStatus.outOfMemory, undefined])(
    "fills the bar up to 100%% before showing the restored screen (restore: %s)",
    restoreStatus => {
      const { rerender } = render(element(restoring(0.8)));

      rerender(element(restoredWith(restoreStatus)));

      expect(getProgressValue()).toBe(100);
      expect(screen.queryByText(RESTORED_TITLE)).toBeNull();

      act(() => {
        jest.advanceTimersByTime(FINISHING_ANIMATION_MS + 50);
      });

      expect(screen.getByText(RESTORED_TITLE)).toBeVisible();
    },
  );

  it("goes straight to the restored screen when no progress was ever shown", () => {
    render(element(restored));

    expect(screen.getByText(RESTORED_TITLE)).toBeVisible();
  });
});
