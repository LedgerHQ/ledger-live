import { DdRum } from "@datadog/mobile-react-native";
import { getLaunchVisibility, type LaunchVisibility } from "@shared/native-performance";

// Datadog's own warm start gap: a first screen this late did not start the process.
export const LATE_FIRST_SCREEN_MS = 10_000;

let tagAttempted = false;

function isLaunchInterrupted({ shownAfterMs, backgroundMs, isVisible }: LaunchVisibility): boolean {
  const shownLate = shownAfterMs === null || shownAfterMs > LATE_FIRST_SCREEN_MS;
  const wentToBackground = backgroundMs > 0;
  return shownLate || wentToBackground || !isVisible;
}

function readLaunchVisibility(): LaunchVisibility | null {
  try {
    return getLaunchVisibility();
  } catch (error) {
    console.warn("Could not read the launch visibility", error);
    return null;
  }
}

/** Call before any RUM view starts: the first one ends Datadog's ApplicationLaunch view. */
export function tagApplicationLaunchView(): void {
  if (tagAttempted) return;
  tagAttempted = true;

  const visibility = readLaunchVisibility();
  if (!visibility) return;

  const { shownAfterMs, backgroundMs } = visibility;
  DdRum.addViewAttributes({
    launch: {
      ...(shownAfterMs === null ? {} : { shown_after_ms: shownAfterMs }),
      background_ms: backgroundMs,
      interrupted: isLaunchInterrupted(visibility),
    },
  });
}

export function resetApplicationLaunchViewTagForTests(): void {
  tagAttempted = false;
}
