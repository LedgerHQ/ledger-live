import { NativeModules } from "react-native";

export interface LaunchVisibility {
  shownAfterMs: number | null;
  backgroundMs: number;
  isVisible: boolean;
}

interface NativeLaunchVisibility {
  shownAfterMs?: number;
  backgroundMs: number;
  isVisible: boolean;
}

interface LaunchVisibilityNativeModule {
  getLaunchVisibility?: () => NativeLaunchVisibility | null | undefined;
}

/**
 * When the app was on screen between the launch request and now, or null when the process was
 * not launched in the foreground or the platform does not measure it (iOS).
 * The native side gives the value once per process and stops measuring.
 */
export function getLaunchVisibility(): LaunchVisibility | null {
  const appStartupModule: LaunchVisibilityNativeModule | undefined = NativeModules.AppStartupModule;
  const visibility = appStartupModule?.getLaunchVisibility?.();
  if (!visibility) return null;

  return {
    shownAfterMs: visibility.shownAfterMs ?? null,
    backgroundMs: visibility.backgroundMs,
    isVisible: visibility.isVisible,
  };
}
