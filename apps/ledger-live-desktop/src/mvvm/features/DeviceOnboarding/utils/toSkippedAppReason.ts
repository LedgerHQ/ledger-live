import { SkipReason } from "@ledgerhq/live-common/apps/types";
import type { SkippedAppReason } from "@features/flow-device-onboarding";

/** The skip reasons the apps restore shows. The other ones are not shown, so they map to null. */
export function toSkippedAppReason(reason: SkipReason): SkippedAppReason | null {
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
