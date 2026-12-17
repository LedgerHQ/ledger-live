import pages from "@e2e-mobile/pages/pages";
import { InitializationManager } from "@e2e-mobile/utils/InitialisationManager";
import { Team } from "@ledgerhq/live-e2e-shared/enum/Team";
import { addOwner, addTag, addTestId } from "@wdio/allure-reporter";

const WIDGET_FLAGS = {
  releaseTour: { enabled: false },
  widgets: { enabled: true, params: { market: true, balance: true } },
};

export type BalanceWidgetTestOptions = {
  appName: { ios: string; android: string };
  emptyBalanceAction: string;
  tmsLinks: string[];
  tags: string[];
};

export const runEmptyBalanceWidgetTest = ({
  appName,
  emptyBalanceAction,
  tmsLinks,
  tags,
}: BalanceWidgetTestOptions) => {
  describe("Home screen widgets", () => {
    it("Balance widget - empty wallet", async () => {
      await addOwner(Team.WALLET_XP);
      for (const tmsLink of tmsLinks) {
        await addTestId(tmsLink);
      }
      for (const tag of tags) {
        await addTag(tag);
      }

      await InitializationManager.initialize({
        featureFlags: WIDGET_FLAGS,
      });
      await pages.portfolio.waitForPageToLoad();

      await pages.homeScreen.goToHomeScreen();
      await pages.homeScreen.addWidget({
        appName: driver.isAndroid ? appName.android : appName.ios,
        widgetName: "Balance",
        iosGalleryPage: 0,
      });
      await pages.homeScreen.expectWidgetButton(emptyBalanceAction);

      await pages.homeScreen.tapWidgetButton(emptyBalanceAction);
      await pages.modularDrawer.expectDrawerVisible();
    });
  });
};

export type MarketAssetWidgetTestOptions = {
  appName: { ios: string; android: string };
  asset: { name: string; currencyId: string };
  tmsLinks: string[];
  tags: string[];
};

export const runMarketAssetWidgetTest = ({
  appName,
  asset,
  tmsLinks,
  tags,
}: MarketAssetWidgetTestOptions) => {
  describe("Home screen widgets", () => {
    it(`Market Asset widget - open ${asset.name}`, async () => {
      await addOwner(Team.WALLET_XP);
      for (const tmsLink of tmsLinks) {
        await addTestId(tmsLink);
      }
      for (const tag of tags) {
        await addTag(tag);
      }

      await InitializationManager.initialize({ featureFlags: WIDGET_FLAGS });
      await pages.portfolio.waitForPageToLoad();

      await pages.homeScreen.goToHomeScreen();
      await pages.homeScreen.addWidget({
        appName: driver.isAndroid ? appName.android : appName.ios,
        widgetName: "Market Asset",
        iosGalleryPage: 2,
      });
      await pages.homeScreen.expectWidgetLabel(asset.name);

      await pages.homeScreen.tapWidgetLabel(asset.name);
      await pages.assetDetail.expectAssetDetail(asset.currencyId);
    });
  });
};
