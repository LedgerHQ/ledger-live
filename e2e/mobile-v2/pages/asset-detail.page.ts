import { byId } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export class AssetDetailPage {
  private readonly scrollView = (currencyId: string) =>
    byId(`asset-detail-scroll-view-${currencyId}`);

  async expectAssetDetail(currencyId: string) {
    await step(`Expect the Asset Detail screen of ${currencyId}`, async () => {
      await this.scrollView(currencyId).expectVisible();
    });
  }
}
