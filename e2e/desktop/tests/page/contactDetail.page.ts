import { expect } from "@playwright/test";
import type { ContactAddressTestData } from "@ledgerhq/live-e2e-shared/contacts";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { AppPage } from "tests/page/abstractClasses";
import { step } from "tests/misc/reporters/step";

const TRUNCATED_ADDRESS_VISIBLE_LENGTH = 8 + 3 + 8;

type ExpectAddressSavedOptions = {
  address: string;
  networkId: string;
};

type ExpectAddressLabelOptions = {
  address: string;
  expectedLabel: string;
};

export class ContactDetailPage extends AppPage {
  private readonly screen = this.page.getByTestId("contacts-detail-screen");
  private readonly expandedHeader = this.page.locator(
    "[data-testid='contacts-detail-header'][data-state='expanded']",
  );
  private readonly name = this.expandedHeader.getByTestId("contacts-detail-name");
  private readonly addressCount = this.page.getByTestId("contacts-detail-address-count");
  private readonly addressRow = (address: string) =>
    this.page.locator(`[data-address=${JSON.stringify(address)}]`);
  private readonly networkGroup = (networkId: string) =>
    this.page.getByTestId(`contacts-detail-network-group-${networkId}`);
  private readonly emptyState = this.page.getByTestId("contacts-detail-empty-state");
  private readonly addAddressButton = this.expandedHeader.getByTestId(
    "contacts-detail-add-address",
  );
  private readonly assetSearchInput = this.page.getByTestId("modular-asset-dialog-search-input");
  private readonly addAddressInput = this.page.getByTestId("contacts-add-address-input");
  private readonly addAddressNameInput = this.page.getByTestId("contacts-add-address-name-input");
  private readonly addAddressEnsDisclaimer = this.page.getByTestId(
    "contacts-add-address-ens-disclaimer",
  );
  private readonly addAddressConfirmButton = this.page.getByTestId("contacts-add-address-confirm");
  private readonly deviceIntentDialog = this.page.getByTestId("device-intent-executor-dialog");
  private readonly deleteAddressAction = this.page.getByTestId("contacts-address-detail-delete");
  private readonly deleteAddressConfirmButton = this.page.getByTestId(
    "contacts-delete-address-confirm",
  );
  private readonly editAction = this.expandedHeader.getByTestId("contacts-detail-edit-action");
  private readonly deleteAction = this.expandedHeader.getByTestId("contacts-detail-delete-action");
  private readonly deleteDialog = this.page.getByTestId("contacts-delete-contact-dialog");
  private readonly deleteConfirmButton = this.page.getByTestId("contacts-delete-contact-confirm");

  @step("Expect contact detail screen visible")
  async expectScreenVisible() {
    await expect(this.screen).toBeVisible();
  }

  @step("Expect contact detail name to be $0")
  async expectName(name: string) {
    await expect(this.name).toHaveText(name);
  }

  @step("Expect the contact to have no address")
  async expectNoAddresses() {
    await expect(this.emptyState).toBeVisible();
  }

  @step("Expect contact address count to show $0")
  async expectAddressCount(expectedLabel: string) {
    await expect(this.addressCount).toBeVisible();
    await this.softExpect(
      async soft => {
        await soft(this.addressCount).toHaveText(expectedLabel);
      },
      { timeout: TIMEOUT.large },
    );
  }

  @step("Open Add address")
  async openAddAddress() {
    await this.addAddressButton.click();
    await expect(this.assetSearchInput).toBeVisible();
  }

  @step("Enter contact address")
  async enterAddress(data: ContactAddressTestData) {
    await expect(this.addAddressInput).toBeVisible();
    await this.addAddressInput.fill(data.addressInput);
    await expect(this.addAddressNameInput).toHaveValue(data.defaultAddressLabel);
    if (data.addressLabel !== data.defaultAddressLabel) {
      await this.addAddressNameInput.fill(data.addressLabel);
    }
    if (data.isEns) {
      await expect(this.addAddressEnsDisclaimer).toBeVisible();
    }
    await expect(this.addAddressConfirmButton).toBeEnabled();
    await this.addAddressConfirmButton.click();
    await this.expectDeviceIntentVisible();
  }

  @step("Expect the device confirmation")
  async expectDeviceIntentVisible() {
    await expect(this.deviceIntentDialog).toBeVisible();
  }

  @step("Expect the device confirmation to finish")
  async expectDeviceIntentFinished() {
    await expect(this.deviceIntentDialog).toBeHidden();
  }

  @step("Expect $0.address saved under $0.networkId")
  async expectAddressSaved(options: ExpectAddressSavedOptions) {
    const { address, networkId } = options;
    const networkGroup = this.networkGroup(networkId);
    await expect(networkGroup).toBeVisible();
    await expect(networkGroup.getByText(this.truncatedAddress(address))).toBeVisible();
  }

  @step("Expect $0.address to be labelled $0.expectedLabel")
  async expectAddressLabel(options: ExpectAddressLabelOptions) {
    const { address, expectedLabel } = options;
    const label = this.addressRow(address).locator("[data-testid$='-label']");
    await expect(label).toBeVisible();
    await this.softExpect(async soft => {
      await soft(label).toHaveText(expectedLabel);
    });
  }

  @step("Delete address $0")
  async deleteAddress(address: string) {
    const row = this.addressRow(address);
    await row.click();
    await this.deleteAddressAction.click();
    await this.deleteAddressConfirmButton.click();
    await expect(row).toHaveCount(0);
  }

  private truncatedAddress(address: string) {
    return address.length <= TRUNCATED_ADDRESS_VISIBLE_LENGTH
      ? address
      : `${address.slice(0, 8)}...${address.slice(-8)}`;
  }

  @step("Click the edit action")
  async clickEditAction() {
    await this.editAction.click();
  }

  @step("Open the delete contact confirmation")
  async openDeleteConfirmation() {
    await this.deleteAction.click();
    await expect(this.deleteDialog).toBeVisible();
  }

  @step("Confirm the contact deletion")
  async tapConfirmDelete() {
    await this.deleteConfirmButton.click();
    await expect(this.deleteDialog).toBeHidden();
  }

  @step("Delete the contact")
  async deleteContact() {
    await this.openDeleteConfirmation();
    await this.tapConfirmDelete();
  }
}
