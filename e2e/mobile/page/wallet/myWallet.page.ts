import { Step } from "jest-allure2-reporter/api";
import { byId, byIdWithDescendantText } from "@e2e/helpers/elements/native";
import { isNewSettingsEnabled } from "@e2e/utils/featureFlagUtils";

const DEVICE_ROW_ID_PREFIX = "connect-known-or-new-device-row-";

export default class MyWalletPage {
  private readonly addDeviceEntry = byId("select-device-add-new");
  private readonly contactsButton = byId("my-wallet-contacts-button");
  private readonly quickActionHelp = byId("my-wallet-quick-action-help");
  private readonly headerSettingsButton = byId("my-wallet-header-settings-button");
  private readonly headerNotificationsButton = byId("my-wallet-header-notifications-button");
  private readonly headerBackButton = byId("navigation-header-back-button");
  private readonly helpScreen = byId("my-wallet-help-screen");
  private readonly settingsScreen = byId("general-settings-card");
  private readonly deviceRow = (name: string | RegExp) =>
    byIdWithDescendantText({ id: new RegExp(`^${DEVICE_ROW_ID_PREFIX}.+$`), text: name });
  private readonly anyActiveCheck = byId(/^connect-known-or-new-device-active-.+$/);
  private readonly activeCheck = (deviceKey: string) =>
    byId(`connect-known-or-new-device-active-${deviceKey}`);

  @Step("Expect My Wallet screen visible")
  async expectScreenVisible() {
    await this.headerSettingsButton.waitVisible();
  }

  /** My Ledger lists the seeded device, which is when the list shows this add entry. */
  @Step("Tap the add a device entry")
  async tapAddDevice() {
    await this.addDeviceEntry.tap();
  }

  // Composes the Contacts page's own arrival assertion rather than duplicating its locator.
  @Step("Open Contacts")
  async openContacts() {
    await this.contactsButton.tap();
    await app.contacts.expectScreenVisible();
  }

  @Step("Tap the device {{0}}")
  async tapDevice(name: string | RegExp) {
    await this.deviceRow(name).tap();
  }

  /** The row key changes once the device is known, so it is read after the check shows. */
  @Step("Expect {{0}} to be the active device")
  async expectDeviceActive(name: string | RegExp) {
    await this.anyActiveCheck.waitVisible();
    const rowId = await this.deviceRow(name).getIdentifier();
    await this.activeCheck(rowId.slice(DEVICE_ROW_ID_PREFIX.length)).expectVisible();
  }

  @Step("Tap Help quick action")
  async tapHelp() {
    await this.quickActionHelp.tap();
  }

  @Step("Tap header Settings button")
  async tapHeaderSettings() {
    await this.headerSettingsButton.tap();
  }

  @Step("Tap header Notifications button")
  async tapHeaderNotifications() {
    await this.headerNotificationsButton.tap();
  }

  @Step("Tap header back button to leave My Wallet")
  async tapHeaderBack() {
    await this.headerBackButton.tap();
  }

  @Step("Expect Help screen visible")
  async expectHelpScreenVisible() {
    await this.helpScreen.waitVisible();
  }

  @Step("Expect Settings screen visible")
  async expectSettingsScreenVisible() {
    if (isNewSettingsEnabled()) {
      await app.newSettings.expectSettingsHomeDisplayed();
      return;
    }
    await this.settingsScreen.waitVisible();
  }
}
