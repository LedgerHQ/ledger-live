import type { AppRestoreProgress, SkippedAppReason } from "./appRestoreItems";

/**
 * The state of an app restore action, read structurally so the feature does not depend on the
 * legacy action types. Each app maps the skip reasons of its own action to `SkippedAppReason`.
 */
export type AppRestoreActionState = Readonly<{
  opened: boolean;
  listedApps?: boolean;
  currentAppOp?: Readonly<{ name: string }> | null;
  skippedAppOps: readonly Readonly<{
    appOp: Readonly<{ name: string }>;
    /** Null for the skip reasons that the restore does not show. */
    reason: SkippedAppReason | null;
  }>[];
  installQueue?: readonly string[] | null;
}>;

export function toAppRestoreProgress({
  opened,
  listedApps,
  currentAppOp,
  skippedAppOps,
  installQueue,
}: AppRestoreActionState): AppRestoreProgress {
  return {
    opened,
    listed: listedApps ?? false,
    installing: currentAppOp?.name ?? null,
    installQueue: installQueue ?? null,
    skipped: skippedAppOps.flatMap(({ appOp, reason }) =>
      reason ? [{ name: appOp.name, reason }] : [],
    ),
  };
}
