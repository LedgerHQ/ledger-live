/**
 * Sends the app to the home screen, waits `awayMs`, then brings the same instance back: Detox's
 * `device.sendToHome()` followed by `device.launchApp({ newInstance: false })`.
 */
export async function sendToHomeAndBack(awayMs = 0): Promise<void> {
  await driver.execute("mobile: backgroundApp", { seconds: awayMs / 1000 });
}
