const ANDROID_DISABLE_BROADCAST = /-e disable_broadcast \S+/;
const IOS_DISABLE_BROADCAST = "-disable_broadcast";

/**
 * Sets the `disable_broadcast` launch argument the app reads when it starts
 * (apps/ledger-live-mobile/src/e2e/bridge/client.ts), in the capabilities of a session not yet
 * created. Throws when the platform config did not pass the argument, so it is never left out.
 */
export function setAppBroadcastLaunchArgument(
  caps: WebdriverIO.Capabilities,
  { disabled }: { readonly disabled: boolean },
): void {
  const value = disabled ? "1" : "0";
  const intentArguments = caps["appium:optionalIntentArguments"];
  if (typeof intentArguments === "string" && ANDROID_DISABLE_BROADCAST.test(intentArguments)) {
    caps["appium:optionalIntentArguments"] = intentArguments.replace(
      ANDROID_DISABLE_BROADCAST,
      `-e disable_broadcast ${value}`,
    );
    return;
  }
  const iosArguments = caps["appium:processArguments"];
  const processArguments = typeof iosArguments === "object" ? iosArguments.args : undefined;
  const flagIndex = processArguments?.indexOf(IOS_DISABLE_BROADCAST) ?? -1;
  if (processArguments && flagIndex >= 0 && flagIndex + 1 < processArguments.length) {
    processArguments[flagIndex + 1] = value;
    return;
  }
  throw new Error("The app's launch arguments have no disable_broadcast argument to set");
}
