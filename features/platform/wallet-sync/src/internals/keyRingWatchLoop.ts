import type { ZodType } from "zod";
import type { KeyRingWatchLoopHandle } from "../cloudSync/keyRingWatchConfig";
import {
  createWatchLoopContext,
  debounceUserIntent,
  routeCycleError,
  runCycle,
  schedulePoll,
  stopLoop,
  type KeyRingWatchLoopParams,
} from "./keyRingWatchLoop.internals";

/**
 * The watch loop on a key ring stream. It polls on a timer, and on each notification when they
 * are enabled; each cycle pulls, applies the local incremental update, then pushes the local diff.
 * One cycle runs at a time. An `outdated` or `member-removed` error calls `onRefreshNeeded`
 * instead of `onError`. The body only wires: it builds the context, starts the first poll and the
 * notification subscription, and hands back the handle that stops them. The steps live in
 * `keyRingWatchLoop.internals`.
 */
export function createKeyRingWatchLoop<
  UserState,
  LocalState,
  Update,
  Schema extends ZodType,
  DistantState,
>(
  params: KeyRingWatchLoopParams<UserState, LocalState, Update, Schema, DistantState>,
): KeyRingWatchLoopHandle {
  const context = createWatchLoopContext(params);
  schedulePoll(context, context.initialTimeout);
  const notificationsSub = context.notificationsEnabled
    ? params.cloudSync.listenNotifications(params.stream).subscribe({
        next: () => {
          void runCycle(context);
        },
        error: (error: unknown) => {
          void routeCycleError(context, error);
        },
      })
    : null;

  return {
    onUserRefreshIntent: () => debounceUserIntent(context),
    unsubscribe() {
      stopLoop(context);
      if (notificationsSub) notificationsSub.unsubscribe();
    },
  };
}
