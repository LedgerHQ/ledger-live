// For screens that animate continuously: disableWindowAnimation does not stop JS-driven animations, so each idle wait stalls a command
export async function withoutIdleWait<T>(action: () => Promise<T>): Promise<T> {
  const { waitForIdleTimeout } = await driver.getSettings();
  await driver.updateSettings({ waitForIdleTimeout: 0 });
  try {
    return await action();
  } finally {
    await driver.updateSettings({ waitForIdleTimeout });
  }
}
