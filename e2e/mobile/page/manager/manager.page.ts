import { Step } from "jest-allure2-reporter/api";
import { openDeeplink, waitForIosTransitionEnd } from "@e2e/helpers/commonHelpers";
import { byId } from "@e2e/helpers/elements/native";

export default class ManagerPage {
  private readonly baseLink = "myledger";
  private readonly managerTitle = byId("header-title");
  private readonly buyDeviceCta = byId("buy-device-cta");
  private readonly headerBackButton = byId("header-back-button");
  private readonly deviceInfo = byId("manager-deviceInfo-scrollView");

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
  }

  @Step("Expect My Ledger to show the device information")
  async expectDeviceInfoVisible() {
    await this.deviceInfo.waitVisible();
  }

  @Step("Go back from My Ledger to My Wallet")
  async goBackToMyWallet() {
    await waitForIosTransitionEnd();
    await this.headerBackButton.tap();
    await app.myWallet.expectScreenVisible();
  }
}
