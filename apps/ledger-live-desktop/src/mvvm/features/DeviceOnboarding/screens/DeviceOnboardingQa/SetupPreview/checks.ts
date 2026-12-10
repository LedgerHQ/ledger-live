import type { SetupChecksProps } from "@features/flow-device-onboarding";
import type { PreviewCheck, SetupPreviewOption } from "./types";

export const PREVIEW_CHECKS: readonly SetupPreviewOption<PreviewCheck>[] = [
  { value: "none", label: "No check" },
  { value: "awaitingAllow", label: "Waiting for the device" },
  { value: "checking", label: "Checking" },
  { value: "declined", label: "Error, refused" },
  { value: "network", label: "Error, network" },
  { value: "unknown", label: "Error, unknown" },
  { value: "notGenuine", label: "Not genuine dialog" },
];

const base = {
  update: null,
  confirmSkipUpdate: false,
  onAcceptUpdate: () => {},
  onDeclineUpdate: () => {},
} as const;

export function toPreviewChecks(
  check: PreviewCheck,
  onCheckChange: (check: PreviewCheck) => void,
): SetupChecksProps | null {
  if (check === "none") return null;
  const state = check === "awaitingAllow" ? "awaitingAllow" : "checking";
  const errorKind =
    check === "declined" || check === "network" || check === "unknown" || check === "notGenuine"
      ? check
      : null;
  return {
    ...base,
    state,
    error: errorKind ? { kind: errorKind } : null,
    deviceNotGenuine: false,
    onStart: () => onCheckChange("checking"),
    onRetry: () => onCheckChange("checking"),
    onCloseSheet: () => onCheckChange("none"),
  };
}
