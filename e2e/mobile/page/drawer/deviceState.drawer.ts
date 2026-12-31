import { Step } from "jest-allure2-reporter/api";
import { byId } from "@e2e/helpers/elements/native";

/** The bottom sheet the device list opens while it waits for a tapped device. */
export default class DeviceStateDrawer {
  private readonly waitingForDeviceContent = byId(
    "connect-known-or-new-device-state-sheet-waiting-for-device",
  );
  private readonly addDeviceHintButton = byId("connect-known-or-new-device-state-sheet-add-device");

  @Step("Wait for the prompt to power on the device")
  async waitForPowerOnPrompt() {
    await this.waitingForDeviceContent.waitFullyVisible();
  }

  @Step("Wait for the hint to add a device")
  async waitForAddDeviceHint() {
    await this.addDeviceHintButton.waitFullyVisible();
  }
}
