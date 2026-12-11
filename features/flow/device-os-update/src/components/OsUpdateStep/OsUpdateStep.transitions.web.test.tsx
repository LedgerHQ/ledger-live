import React from "react";
import { act } from "@testing-library/react";
import {
  ApplyUpdatesStateType,
  CreateBackupStateType,
  OsUpdatesOrchestrator,
  OsUpdatesOrchestratorUseCase,
  OsUpdatesSteps,
  PreChecksStateType,
  type OsUpdatesOrchestratorProps,
  type OsUpdatesProgress,
} from "@features/platform-device-os-update";
import { OsUpdateStep } from "./OsUpdateStep";
import { CloseConfirmation } from "../CloseConfirmation/CloseConfirmation";
import { render, screen } from "../../__tests__/render";
import { isStepDialogOpen } from "../../__tests__/stepLayout";
import { stax } from "../../utils/connectedDevice.mock";

let emit: (progress: OsUpdatesProgress) => void = () => {};
const runFrom = (initial: OsUpdatesProgress) =>
  jest.spyOn(OsUpdatesOrchestratorUseCase.prototype, "execute").mockReturnValue({
    start: () => emit(initial),
    stop: jest.fn(),
    subscribe: listener => {
      emit = listener;
      return { unsubscribe: jest.fn() };
    },
  });

const props: OsUpdatesOrchestratorProps = {
  dmk: {} as OsUpdatesOrchestratorProps["dmk"],
  connectedDevice: stax,
  osUpdates: [],
  backupStorage: {} as OsUpdatesOrchestratorProps["backupStorage"],
  renderStep: stepProps => <OsUpdateStep {...stepProps} osUpdates={[]} />,
  onStop: jest.fn(),
  renderCloseConfirmation: closeProps => <CloseConfirmation {...closeProps} />,
};

const preChecksLocked: OsUpdatesProgress = {
  step: OsUpdatesSteps.PRE_CHECKS,
  state: { type: PreChecksStateType.DEVICE_LOCKED },
};
const createBackupAllowing: OsUpdatesProgress = {
  step: OsUpdatesSteps.CREATE_BACKUP,
  state: { type: CreateBackupStateType.AWAITING_ALLOW_SECURE_CONNECTION },
};
const applyUpdating: OsUpdatesProgress = {
  step: OsUpdatesSteps.APPLY_UPDATES,
  state: { type: ApplyUpdatesStateType.UPDATING, progress: 0.2, updateIndex: 1, updateCount: 2 },
};

const renderAt = (progress: OsUpdatesProgress) => {
  runFrom(progress);
  return render(<OsUpdatesOrchestrator {...props} />);
};

const moveTo = (progress: OsUpdatesProgress) => act(() => emit(progress));

describe("OsUpdateStep, rendered by the orchestrator", () => {
  afterEach(() => {
    jest.mocked(OsUpdatesOrchestratorUseCase.prototype.execute).mockRestore();
  });

  describe("when the orchestrator moves from one step to the next", () => {
    it("never remounts the modal", () => {
      renderAt(preChecksLocked);
      const modal = screen.getByTestId("os-update-step-layout");

      moveTo(createBackupAllowing);
      moveTo(applyUpdating);

      expect(screen.getByTestId("os-update-step-layout")).toBe(modal);
    });

    it("replaces the sheet that the previous step showed when the new state has none", () => {
      renderAt(preChecksLocked);
      expect(screen.getByTestId("os-update-device-locked")).toBeVisible();

      moveTo(applyUpdating);

      expect(screen.queryByTestId("os-update-device-locked")).toBeNull();
      expect(screen.getByTestId("os-update-progress-screen")).toBeVisible();
    });

    it("shows the sheet of the next step when it has one of its own", () => {
      renderAt(preChecksLocked);

      moveTo(createBackupAllowing);

      expect(screen.getByTestId("os-update-continue-on-device")).toBeVisible();
      expect(screen.queryByTestId("os-update-device-locked")).toBeNull();
    });
  });

  describe("when the user asks to close", () => {
    it("hands the modal over to the close confirmation and takes it back on continue", async () => {
      const { user } = renderAt(preChecksLocked);

      await user.click(screen.getByRole("button", { name: "Close" }));

      expect(isStepDialogOpen()).toBe(false);
      expect(screen.getByText("OS update is in progress")).toBeVisible();

      await user.click(screen.getByTestId("os-update-close-confirmation-continue"));

      expect(isStepDialogOpen()).toBe(true);
      expect(screen.queryByText("OS update is in progress")).toBeNull();
    });
  });
});
