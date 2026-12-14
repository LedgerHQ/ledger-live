import { Step } from "jest-allure2-reporter/api";
import { byId } from "@e2e/helpers/elements/native";
import { waitForWebviewUrl } from "@e2e/helpers/elements/web";

export default class PurchaseDevicePage {
  private readonly screen = byId("purchase-device-screen");

  @Step("Expect the purchase device screen")
  async expectScreenVisible() {
    await this.screen.waitVisible();
  }

  @Step("Expect the Ledger shop to be loaded")
  async expectShopLoaded() {
    await waitForWebviewUrl("shop.ledger.com");
  }
}
