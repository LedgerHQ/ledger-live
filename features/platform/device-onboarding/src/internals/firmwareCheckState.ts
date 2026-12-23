import type { FirmwareCheck } from "../types";

type SettledFirmware = Extract<
  FirmwareCheck,
  { kind: "upToDate" | "declined" | "skipped" | "deferred" }
>;

const settledFirmwareKinds = new Set<FirmwareCheck["kind"]>([
  "upToDate",
  "declined",
  "skipped",
  "deferred",
]);

const userDismissedFirmwareKinds = new Set<FirmwareCheck["kind"]>(["declined", "skipped"]);

export function firmwareSettled(firmware: FirmwareCheck | null): firmware is SettledFirmware {
  return firmware !== null && settledFirmwareKinds.has(firmware.kind);
}

export function firmwareForNewSession(firmware: FirmwareCheck | null): FirmwareCheck | null {
  return firmware !== null && userDismissedFirmwareKinds.has(firmware.kind) ? firmware : null;
}
