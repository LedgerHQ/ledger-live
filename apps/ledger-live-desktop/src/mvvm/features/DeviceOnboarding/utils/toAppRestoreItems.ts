import { SkipReason } from "@ledgerhq/live-common/apps/types";
import type { AppState } from "@ledgerhq/live-common/hw/actions/app";

export type AppRestoreState = "waiting" | "installing" | "done" | "skipped";

export type AppRestoreItem = Readonly<{ name: string; state: AppRestoreState }>;

type RestoreProgress = Pick<
  AppState,
  "opened" | "listedApps" | "currentAppOp" | "skippedAppOps" | "installQueue"
>;

export function toAppRestoreItems(
  apps: readonly string[],
  failedApps: readonly string[],
  progress: RestoreProgress,
): AppRestoreItem[] {
  return apps.map(name => ({ name, state: toAppRestoreState(name, failedApps, progress) }));
}

function toAppRestoreState(
  name: string,
  failedApps: readonly string[],
  { opened, listedApps, currentAppOp, skippedAppOps, installQueue }: RestoreProgress,
): AppRestoreState {
  if (failedApps.includes(name)) return "skipped";
  const skippedOp = skippedAppOps.find(({ appOp }) => appOp.name === name);
  if (skippedOp?.reason === SkipReason.NoSuchAppOnProvider) return "skipped";
  if (opened) return "done";
  if (!listedApps) return "waiting";
  if (currentAppOp?.name === name) return "installing";
  const isOutsideInstallQueue = installQueue != null && !installQueue.includes(name);
  if (skippedOp?.reason === SkipReason.AppAlreadyInstalled || isOutsideInstallQueue) {
    return "done";
  }
  return "waiting";
}
