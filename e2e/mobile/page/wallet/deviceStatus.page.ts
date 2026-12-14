import { Step } from "jest-allure2-reporter/api";
import { byId } from "@e2e/helpers/elements/native";
import DeviceStatusDrawer from "@e2e/page/drawer/deviceStatus.drawer";

export default class DeviceStatusPage {
  readonly sheet = new DeviceStatusDrawer();

  private readonly avatar = byId("topbar-device-status");

  @Step("Expect no device status in the top bar")
  async expectAvatarNotShown() {
    await this.avatar.expectNotExist();
  }

  @Step("Open the device status sheet")
  async openSheet() {
    await this.avatar.tap();
    await this.sheet.expectOpen();
  }
}
