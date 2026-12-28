import { PreChecksStateMachineLastAction } from "../types";

export const resumeTarget: Record<PreChecksStateMachineLastAction, string> = {
  [PreChecksStateMachineLastAction.GetOsVersion]: "GetOsVersion",
  [PreChecksStateMachineLastAction.GetDeprecatedApps]: "GetDeprecatedApps",
  [PreChecksStateMachineLastAction.GetBatteryStatus]: "GetBatteryStatus",
} as const;
