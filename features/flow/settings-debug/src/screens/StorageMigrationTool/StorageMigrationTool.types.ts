export type StorageMigrationStatus = "not-started" | "in-progress" | "completed";

export type StorageMigrationToolProps = Readonly<{
  storageType: string;
  numberOfReadErrors: number;
  migrationStatus: StorageMigrationStatus;
  onMigrate: () => void;
  onReset: () => void;
  onCopy: () => void;
  onTriggerError: () => void;
}>;
