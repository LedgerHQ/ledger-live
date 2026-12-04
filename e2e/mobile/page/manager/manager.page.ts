import { Step } from "jest-allure2-reporter/api";
import { openDeeplink } from "@e2e/helpers/commonHelpers";
import { byId } from "@e2e/helpers/elements/native";
import PurchaseDevicePage from "@e2e/page/manager/purchaseDevice.page";

export default class ManagerPage {
  purchaseDevice = new PurchaseDevicePage();

  private readonly baseLink = "myledger";
  private readonly managerTitle = byId("header-title");
  private readonly buyDeviceCta = byId("buy-device-cta");

  @Step("Open manager via deeplink")
  async openViaDeeplink() {
    await openDeeplink(this.baseLink);
  }

  @Step("Expect manager page")
  async expectManagerPage() {
    await this.managerTitle.expectVisible();
  }

  @Step("Tap Buy now")
  async tapBuyNow() {
    await this.buyDeviceCta.tap();
    await this.purchaseDevice.expectScreenVisible();
  }
}
