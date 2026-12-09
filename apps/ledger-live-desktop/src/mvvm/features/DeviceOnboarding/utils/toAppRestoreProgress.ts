import { SkipReason } from "@ledgerhq/live-common/apps/types";
import type { AppState } from "@ledgerhq/live-common/hw/actions/app";
import type { AppRestoreProgress, SkippedAppReason } from "@features/flow-device-onboarding";

type ActionProgress = Pick<
  AppState,
  "opened" | "listedApps" | "currentAppOp" | "skippedAppOps" | "installQueue"
>;

export function toAppRestoreProgress({
  opened,
  listedApps,
  currentAppOp,
  skippedAppOps,
  installQueue,
}: ActionProgress): AppRestoreProgress {
  return {
    opened,
    listed: listedApps ?? false,
    installing: currentAppOp?.name ?? null,
    installQueue: installQueue ?? null,
    skipped: skippedAppOps.flatMap(({ appOp, reason }) => {
      const skippedReason = toSkippedReason(reason);
      return skippedReason ? [{ name: appOp.name, reason: skippedReason }] : [];
    }),
  };
}

function toSkippedReason(reason: SkipReason): SkippedAppReason | null {
  switch (reason) {
    case SkipReason.NoSuchAppOnProvider:
      return "noSuchAppOnProvider";
    case SkipReason.AppAlreadyInstalled:
      return "alreadyInstalled";
    case SkipReason.NotEnoughSpace:
      return "notEnoughSpace";
    default:
      return null;
  }
}
