import { useStorageMigrationToolLabels } from "../../copy/useStorageMigrationToolLabels";
import type {
  StorageMigrationStatus,
  StorageMigrationToolProps,
} from "./StorageMigrationTool.types";

const STATUS_APPEARANCE = {
  "not-started": "gray",
  "in-progress": "warning",
  completed: "success",
} as const satisfies Record<StorageMigrationStatus, "gray" | "warning" | "success">;

export function useStorageMigrationToolViewModel({
  storageType,
  numberOfReadErrors,
  migrationStatus,
  onMigrate,
  onReset,
  onCopy,
  onTriggerError,
}: StorageMigrationToolProps) {
  const labels = useStorageMigrationToolLabels();
  return {
    summary: labels.summary(storageType, numberOfReadErrors),
    migrationLabel: labels.migration,
    migrationStatus,
    statusAppearance: STATUS_APPEARANCE[migrationStatus],
    actions: [
      {
        id: "migrate",
        ...labels.migrate,
        disabled: migrationStatus === "completed",
        onPress: onMigrate,
      },
      {
        id: "reset",
        ...labels.reset,
        disabled: migrationStatus === "not-started",
        onPress: onReset,
      },
      { id: "copy", ...labels.copy, disabled: false, onPress: onCopy },
      { id: "triggerError", ...labels.triggerError, disabled: false, onPress: onTriggerError },
    ],
  };
}
