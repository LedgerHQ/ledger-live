import { byId } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export class TransferDrawer {
  private readonly drawer = byId("transfer-drawer");
  private readonly receiveButton = byId("transfer-action-receive");

  async waitSettled() {
    await this.drawer.waitFullyVisible();
  }

  async tapReceive() {
    await step("Tap on transfer drawer receive action", async () => {
      await this.waitSettled();
      await this.receiveButton.tap();
    });
  }
}
