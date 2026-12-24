import { byId } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export class TransferDrawer {
  private readonly drawer = byId("transfer-drawer");
  private readonly receiveButton = byId("transfer-action-receive");
  private readonly sendButton = byId("transfer-action-send");
  private readonly assetPicker = byId("transfer-asset-picker-list");
  private readonly assetPickerRow = (currencyId: string) =>
    byId(`transfer-asset-picker-${currencyId}`);

  async tapReceive() {
    await step("Tap on transfer drawer receive action", async () => {
      await this.drawer.waitVisible();
      await this.receiveButton.tap();
    });
  }

  async tapSend() {
    await step("Tap on transfer drawer send action", async () => {
      await this.sendButton.waitVisible();
      await this.sendButton.tap();
    });
  }

  async isAssetPickerVisible() {
    return await this.assetPicker.isVisible();
  }

  async pickAsset(currencyId: string) {
    await step("Pick asset in the transfer drawer", async () => {
      const row = this.assetPickerRow(currencyId);
      await this.assetPicker.waitVisible();
      await row.scrollTo(this.assetPicker);
      await row.tap();
    });
  }
}
