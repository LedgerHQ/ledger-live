import { Step } from "jest-allure2-reporter/api";
import { byId, byIdAndText, byIdWithDescendantText } from "@e2e/helpers/elements/native";

export default class DeviceStatusDrawer {
  private readonly content = byId("device-status-sheet");
  private readonly readyVerdict = byId("device-status-verdict-ready");
  private readonly activeDeviceName = (name: string | RegExp) =>
    byIdAndText({ id: "device-status-active-name", text: name });
  private readonly connectedRow = (name: string | RegExp) =>
    byIdWithDescendantText({ id: /^device-status-connected-.+$/, text: name });
  private readonly availableRow = (name: string | RegExp) =>
    byIdWithDescendantText({ id: /^device-status-available-.+$/, text: name });

  @Step("Expect the device status sheet open")
  async expectOpen() {
    await this.content.waitFullyVisible();
  }

  @Step("Expect {{0}} to be the active device")
  async expectActiveDevice(name: string | RegExp) {
    await this.activeDeviceName(name).waitVisible();
  }

  @Step("Expect the active device ready")
  async expectReady() {
    await this.readyVerdict.waitVisible();
  }

  @Step("Expect {{0}} listed as connected")
  async expectConnected(name: string | RegExp) {
    await this.connectedRow(name).waitVisible();
  }

  @Step("Connect {{0}} from the available devices")
  async connectAvailable(name: string | RegExp) {
    await this.availableRow(name).tap();
  }
}
