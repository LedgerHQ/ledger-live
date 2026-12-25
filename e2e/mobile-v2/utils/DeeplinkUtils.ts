import { step } from "@wdio/allure-reporter";

const BASE_DEEPLINK = "ledgerlive://";
export const currencyParam = "?currency=";

export async function openDeeplink(path: string) {
  const appIdentifier = await driver.getAppIdentifier();
  return await step(`Open deeplink ${BASE_DEEPLINK}${path}`, async () => {
    await driver.deepLink(BASE_DEEPLINK + path, appIdentifier);
  });
}
