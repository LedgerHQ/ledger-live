import type { SetupPreviewOption } from "./types";

export const PREVIEW_MACHINE_STATES: readonly SetupPreviewOption<string>[] = [
  { value: "checks.genuineCheck", label: "Checks running" },
  { value: "checks.checksSucceeded", label: "Checks succeeded" },
  { value: "deviceSetup.naming", label: "Device name" },
  { value: "deviceSetup.pin", label: "PIN creation" },
  { value: "deviceSetup.setupChoice", label: "Set up choice" },
  { value: "deviceSetup.newSeed", label: "Security setup" },
  { value: "deviceSetup.backupRecoveryKey", label: "Recovery Key backup" },
  { value: "deviceSetup.restoreChoice", label: "Restore choice" },
  { value: "deviceSetup.restoreWords", label: "Restore, words entry" },
  { value: "deviceSetup.restoreRecoveryKey", label: "Restore, Recovery Key" },
];
