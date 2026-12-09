export type AppRestoreState = "waiting" | "installing" | "done" | "skipped";

export type AppRestoreItem = Readonly<{ name: string; state: AppRestoreState }>;

export type SkippedAppReason = "noSuchAppOnProvider" | "alreadyInstalled" | "notEnoughSpace";

/** The install progress of an app restore, as each app maps it from its own action state. */
export type AppRestoreProgress = Readonly<{
  opened: boolean;
  listed: boolean;
  installing: string | null;
  /** `null` while the install queue is unknown: the apps stay waiting until it arrives. */
  installQueue: readonly string[] | null;
  skipped: readonly Readonly<{ name: string; reason: SkippedAppReason }>[];
}>;

export function toAppRestoreItems(
  apps: readonly string[],
  failedApps: readonly string[],
  progress: AppRestoreProgress,
): AppRestoreItem[] {
  return apps.map(name => ({ name, state: toAppRestoreState(name, failedApps, progress) }));
}

function toAppRestoreState(
  name: string,
  failedApps: readonly string[],
  { opened, listed, installing, installQueue, skipped }: AppRestoreProgress,
): AppRestoreState {
  if (failedApps.includes(name)) return "skipped";
  const skippedReason = skipped.find(app => app.name === name)?.reason;
  if (skippedReason === "noSuchAppOnProvider") return "skipped";
  if (opened) return "done";
  if (!listed) return "waiting";
  if (installing === name) return "installing";
  const isOutsideInstallQueue = installQueue !== null && !installQueue.includes(name);
  if (skippedReason === "alreadyInstalled" || isOutsideInstallQueue) return "done";
  return "waiting";
}
