import { expect } from "@playwright/test";
import { step } from "tests/misc/reporters/step";
import { AppPage } from "tests/page/abstractClasses";
import type { AppInfos } from "@ledgerhq/live-e2e-shared/enum/AppInfos";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";

type CatalogFilter = "all" | "not_installed" | "supported";
type CatalogSort = "marketcap_desc" | "name_asc" | "name_desc";
type StorageSnapshot = { used: string; free: string };
type AppWithDependencyOptions = { app: AppInfos; dependency: AppInfos };

const FILTER_LABEL: Record<CatalogFilter, string> = {
  all: "All",
  not_installed: "Not installed",
  supported: "Ledger Wallet supported",
};

const SORT_LABEL: Record<CatalogSort, string> = {
  marketcap_desc: "Market cap",
  name_asc: "Name A-Z",
  name_desc: "Name Z-A",
};

const BYTE_SIZE = /\d+(\.\d+)? (bytes|KB|MB)/;

export class MyLedgerPage extends AppPage {
  private readonly storageCard = this.page.getByTestId("device-storage-card");
  private readonly deviceOptions = this.page.getByTestId("device-options-container");
  private readonly renameButton = this.page.getByTestId("manager-device-rename-button");
  private readonly renameDrawer = this.page.getByTestId("device-rename-container");
  private readonly renameInput = this.page.getByTestId("current-device-name-input");
  private readonly submitRenameButton = this.page.getByTestId("submit-device-rename-button");
  private readonly renameSuccess = this.page.getByTestId("device-renamed");
  private readonly closeRenameButton = this.page.getByTestId("close-device-rename-button");
  private readonly osVersion = this.page.getByTestId("device-os-version");
  private readonly genuineBadge = this.page.getByTestId("device-genuine-badge");
  private readonly storageUsed = this.page.getByTestId("device-storage-used");
  private readonly storageCapacity = this.page.getByTestId("device-storage-capacity");
  private readonly storageAppsCount = this.page.getByTestId("device-storage-apps-count");
  private readonly storageFree = this.page.getByTestId("device-storage-free");
  private readonly installSuccessBanner = this.page.getByTestId("install-success-banner");
  private readonly manageAccountsButton = this.page.getByTestId(
    "install-success-manage-accounts-button",
  );

  private readonly catalogTab = this.page.getByTestId("manager-app-catalog-tab");
  private readonly installedAppsTab = this.page.getByTestId("manager-installed-apps-tab");
  private readonly noAppsEmptyState = this.page.getByTestId("manager-no-apps-empty-state");
  private readonly catalogSearch = this.page.getByPlaceholder("Search app in catalog...");
  private readonly installedSearch = this.page.getByPlaceholder("Search installed apps...");

  private readonly filterButton = this.page.getByTestId("manager-filter-button");
  private readonly filterOption = (key: CatalogFilter) =>
    this.page.getByTestId(`manager-filter-option-${key}`);
  private readonly sortButton = this.page.getByTestId("manager-sort-button");
  private readonly sortOption = (key: CatalogSort) =>
    this.page.getByTestId(`manager-sort-option-${key}`);
  private readonly appRows = this.page.locator('[id^="managerAppsList-"]');

  private readonly installButton = (app: AppInfos) =>
    this.page.getByTestId(`manager-install-${app.name}-app-button`);
  private readonly uninstallButton = (app: AppInfos) =>
    this.page.getByTestId(`manager-uninstall-${app.name}-app-button`);
  private readonly appProgressBar = (app: AppInfos) =>
    this.page.getByTestId(`manager-${app.name}-app-progress-bar`);

  private readonly uninstallAllButton = this.page.getByTestId("manager-uninstall-all-apps-button");
  private readonly confirmModalButton = this.page.getByTestId("modal-confirm-button");
  private readonly cancelModalButton = this.page.getByTestId("modal-cancel-button");
  private readonly modal = this.page.getByTestId("modal-container");
  private readonly updateAllButton = this.page.getByTestId("manager-update-all-apps-button");
  private readonly updateAllProgressBar = this.page.getByTestId("manager-update-all-progress-bar");

  private readonly changeLanguageButton = this.page.getByTestId("manager-change-language-button");
  private readonly languageInstallation = this.page.getByTestId(
    "device-language-installation-container",
  );
  private readonly languageOption = (language: string) =>
    this.page.getByTestId(`manager-language-option-${language}`);
  private readonly installLanguageButton = this.page.getByTestId("install-language-button");
  private readonly languageInstalled = this.page.getByTestId("language-installed");
  private readonly closeLanguageInstallationButton = this.page.getByTestId(
    "close-language-installation-button",
  );

  private readonly deviceNotOnboardedError = this.page.locator("#error-device-not-onboarded");
  private readonly setUpDeviceButton = (deviceName: string) =>
    this.deviceNotOnboardedError.getByRole("button", {
      name: `Set up my ${deviceName}`,
      exact: true,
    });

  private readonly customImageButton = this.page.getByTestId("manager-custom-image-button");

  private readonly appRow = (app: AppInfos) =>
    this.page.locator(`[id="managerAppsList-${app.name}"]`);

  private readonly firmwareUpdateBanner = this.page.getByTestId("fw-update-banner");
  private readonly offeredOsVersion = this.firmwareUpdateBanner.getByText(/^Version /);
  private readonly updateFirmwareButton = this.page.getByTestId("manager-update-firmware-button");
  private readonly firmwareUpdateDrawer = this.page.getByTestId("firmware-update-container");
  private readonly installFirmwareUpdateButton =
    this.firmwareUpdateDrawer.getByTestId("modal-continue-button");
  private readonly firmwareUpdateDone = this.page.getByTestId("firmware-update-done");
  private readonly finishFirmwareUpdateButton = this.firmwareUpdateDrawer.getByRole("button", {
    name: "Finish",
  });

  private readonly customImageInput = this.page.getByTestId("custom-image-import-image-input");
  private readonly cropContinueButton = this.page.getByTestId("custom-image-crop-continue-button");
  private readonly contrastContinueButton = this.page.getByTestId(
    "custom-image-contrast-continue-button",
  );
  private readonly customImageFinishButton = this.page.getByTestId("custom-image-finish-button");
  private readonly removeCustomImageButton = this.page.getByTestId("remove-custom-image-button");
  private readonly customImageRemoved = this.page.getByTestId("device-custom-image-removed");
  private readonly closeCustomImageRemovalButton = this.page.getByTestId(
    "close-device-custom-image-removal-button",
  );

  /**
   * `/manager` renders a DeviceAction that connects and runs `listApps` before the
   * dashboard exists, so every My Ledger test starts by waiting on the storage card.
   */
  @step("Wait for My Ledger to finish connecting")
  async waitForDashboard() {
    await expect(this.storageCard).toBeVisible();
    await expect(this.deviceOptions).toBeAttached();
  }

  @step("Expect My Ledger to report the device as not set up")
  async expectDeviceNotOnboarded() {
    await expect(this.deviceNotOnboardedError).toBeVisible();
    await expect(this.storageCard).toBeHidden();
  }

  @step("Click the device setup button for $0")
  async startDeviceSetup(deviceName: string) {
    await this.setUpDeviceButton(deviceName).click();
  }

  /** The submit button becomes the close button once the rename lands, so both are needed. */
  @step("Rename the device to $0")
  async renameDevice(name: string) {
    await this.renameButton.click();
    await expect(this.renameDrawer).toBeVisible();
    await this.renameInput.fill(name);
    await this.submitRenameButton.click();
    await expect(this.renameSuccess).toBeVisible();
    await this.closeRenameButton.click();
  }

  @step("Expect the device to be named $0")
  async expectDeviceName(name: string) {
    await this.softExpect(async soft => {
      await soft(this.storageCard).toContainText(name);
    });
  }

  /** The summary is read against the device under test, so it follows SPECULOS_DEVICE. */
  @step("Expect the device summary to report $0")
  async expectDeviceSummary(deviceName: string) {
    await this.softExpect(async soft => {
      await soft(this.storageCard).toContainText(deviceName);
      await soft(this.osVersion).toContainText("OS version");
      await soft(this.osVersion).toContainText(/\d\.\d/);
      await soft(this.genuineBadge).toContainText("Ledger Genuine check");
    });
  }

  /** Sizes are matched as a value and a unit, because the capacity differs per model. */
  @step("Expect the device storage to report $0 installed apps")
  async expectStorageSummary(appsCount: number) {
    await this.softExpect(async soft => {
      await soft(this.storageAppsCount).toHaveText(String(appsCount));
      await soft(this.storageUsed).toHaveText(BYTE_SIZE);
      await soft(this.storageCapacity).toHaveText(BYTE_SIZE);
      await soft(this.storageFree).toContainText(BYTE_SIZE);
    });
  }

  @step("Read the device storage figures")
  async readStorage(): Promise<StorageSnapshot> {
    return { used: await this.storageUsed.innerText(), free: await this.storageFree.innerText() };
  }

  @step("Expect the device storage to have moved from the snapshot")
  async expectStorageChangedFrom(before: StorageSnapshot) {
    await this.softExpect(async soft => {
      await soft(this.storageUsed).not.toHaveText(before.used);
      await soft(this.storageFree).not.toHaveText(before.free);
    });
  }

  @step("Open the app catalog tab")
  async openCatalogTab() {
    await this.catalogTab.click();
    await expect(this.catalogSearch).toBeVisible();
  }

  @step("Open the installed apps tab")
  async openInstalledAppsTab() {
    await this.installedAppsTab.click();
  }

  @step("Search the catalog for $0")
  async searchCatalog(query: string) {
    await this.catalogSearch.fill(query);
  }

  @step("Search the installed apps for $0")
  async searchInstalledApps(query: string) {
    await this.installedSearch.fill(query);
  }

  /** The trigger shows the committed value, so this waits out the 100ms debounce on the list. */
  @step("Filter the catalog by $0")
  async filterCatalogBy(key: CatalogFilter) {
    await this.filterButton.click();
    await this.filterOption(key).click();
    await expect(this.filterButton).toContainText(FILTER_LABEL[key]);
  }

  @step("Sort the catalog by $0")
  async sortCatalogBy(key: CatalogSort) {
    await this.sortButton.click();
    await this.sortOption(key).click();
    await expect(this.sortButton).toContainText(SORT_LABEL[key]);
  }

  /** Row ids are the only DOM-ordered handle the list exposes. */
  private listedAppNames(): Promise<string[]> {
    return this.appRows.evaluateAll(rows =>
      rows.map(row => row.id.replace("managerAppsList-", "")),
    );
  }

  /** The search and sort checks are computed from this list, so it must hold the whole catalog. */
  @step("Read the app catalog")
  async readCatalogAppNames(): Promise<string[]> {
    await expect.poll(async () => (await this.listedAppNames()).length).toBeGreaterThan(1);
    return this.listedAppNames();
  }

  @step("Expect the catalog search to narrow the list down to the searched app")
  async expectCatalogNarrowedTo(app: AppInfos, everyApp: string[]) {
    await this.softExpect(async soft => {
      await soft
        .poll(async () => (await this.listedAppNames()).length)
        .toBeLessThan(everyApp.length);
      await soft.poll(() => this.listedAppNames()).toContain(app.name);
    });
  }

  @step("Expect the catalog to list apps by name A-Z")
  async expectCatalogSortedByName(): Promise<string[]> {
    const ascending = (await this.listedAppNames()).toSorted((a, b) => a.localeCompare(b));
    await this.softExpect(async soft => {
      await soft.poll(() => this.listedAppNames()).toEqual(ascending);
    });
    return ascending;
  }

  @step("Expect the catalog to list apps by name Z-A")
  async expectCatalogReversed(ascending: string[]) {
    await this.softExpect(async soft => {
      await soft.poll(() => this.listedAppNames()).toEqual(ascending.toReversed());
    });
  }

  /** Row ids, not the action buttons: an installed app in the catalog renders neither. */
  @step("Expect $0 to be listed in the catalog")
  async expectAppInCatalog(app: AppInfos) {
    await this.softExpect(async soft => {
      await soft.poll(() => this.listedAppNames()).toContain(app.name);
    });
  }

  @step("Expect $0 not to be listed")
  async expectAppNotListed(app: AppInfos) {
    await this.softExpect(async soft => {
      await soft.poll(() => this.listedAppNames()).not.toContain(app.name);
    });
  }

  /** Unsupported assets read "Requires 3rd-party wallet" where supported ones read supported. */
  @step("Expect $0 to be marked as not supported by Ledger Wallet")
  async expectAppNotSupported(app: AppInfos) {
    await this.softExpect(async soft => {
      await soft(this.appRow(app)).toContainText("Requires 3rd-party wallet");
    });
  }

  @step("Expect $0 to offer Learn more rather than Add account")
  async expectLearnMoreOffered(app: AppInfos) {
    await this.softExpect(async soft => {
      await soft(this.appRow(app).getByRole("button", { name: "Learn more" })).toBeVisible();
      await soft(this.appRow(app).getByRole("button", { name: "Add account" })).toBeHidden();
    });
  }

  @step("Install $0")
  async installApp(app: AppInfos) {
    await this.installButton(app).click();
  }

  /** Installing a child app opens the shared ConfirmModal, naming the parent it pulls in. */
  @step("Install the app together with the app it depends on")
  async installAppWithDependency(options: AppWithDependencyOptions) {
    const { app, dependency } = options;
    await this.installButton(app).click();
    await this.expectDependencyInstallModal({ app, dependency });
    await this.confirmModalButton.click();
  }

  /** The two images are the app icons the modal links together. */
  @step("Expect the modal to ask to install the app it depends on")
  async expectDependencyInstallModal(options: AppWithDependencyOptions) {
    const { app, dependency } = options;
    await expect(this.modal).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.modal).toContainText(`${dependency.name} app is required`);
      await soft(this.modal).toContainText(
        `The ${dependency.name} app will also be installed because the ${app.name} app needs it.`,
      );
      await soft(this.modal.locator("img")).toHaveCount(2);
      await soft(this.confirmModalButton).toHaveText("Install apps");
      await soft(this.cancelModalButton).toHaveText("Cancel");
    });
  }

  @step("Uninstall $0")
  async uninstallApp(app: AppInfos) {
    await this.uninstallButton(app).click();
  }

  /** The progress bar is removed once the queue drains, which is what marks the app installed. */
  @step("Expect $0 to be installed")
  async expectAppInstalled(app: AppInfos) {
    await expect(this.appProgressBar(app)).toBeHidden();
    await expect(this.uninstallButton(app)).toBeVisible();
  }

  /** The banner only renders once the install has completed, so it is waited on before its content. */
  @step("Expect the install success banner to offer to add $0 accounts")
  async expectInstallSuccessBanner(app: AppInfos) {
    await expect(this.installSuccessBanner).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.installSuccessBanner).toContainText(app.name);
      await soft(this.manageAccountsButton).toBeVisible();
      await soft(this.manageAccountsButton).toContainText("Manage my accounts");
    });
  }

  /** A supported asset reads supported and offers Add account where an unsupported one offers Learn more. */
  @step("Expect $0 to offer Add account rather than Learn more")
  async expectAddAccountOffered(app: AppInfos) {
    await this.softExpect(async soft => {
      await soft(this.appRow(app)).toContainText("Ledger Wallet supported");
      await soft(this.appRow(app).getByRole("button", { name: "Add account" })).toBeVisible();
      await soft(this.appRow(app).getByRole("button", { name: "Learn more" })).toBeHidden();
    });
  }

  @step("Expect $0 to be uninstalled")
  async expectAppUninstalled(app: AppInfos) {
    await expect(this.appProgressBar(app)).toBeHidden();
    await expect(this.installButton(app)).toBeVisible();
  }

  /** The button only opens a confirm modal; the wipe is dispatched by confirming it. */
  @step("Uninstall every app")
  async uninstallAllApps() {
    await this.uninstallAllButton.click();
    await this.confirmModalButton.click();
  }

  /** Uninstalling a parent app opens the same ConfirmModal, listing the apps that go with it. */
  @step("Uninstall $0 together with the apps that depend on it")
  async uninstallAppWithDependents(app: AppInfos, dependents: AppInfos[]) {
    await this.uninstallButton(app).click();
    await this.expectDependentsUninstallModal(app, dependents);
    await this.confirmModalButton.click();
  }

  /** The list of apps to uninstall only mounts once "Show apps to uninstall" is opened. */
  @step("Expect the modal to ask to uninstall the apps that depend on $0")
  async expectDependentsUninstallModal(app: AppInfos, dependents: AppInfos[]) {
    await expect(this.modal).toBeVisible();
    await this.softExpect(async soft => {
      await soft(this.modal).toContainText(`Uninstall ${app.name} and its related apps?`);
      await soft(this.modal).toContainText(
        `Some of your installed apps are linked to ${app.name} app. They will be uninstalled as well.`,
      );
      await soft(this.confirmModalButton).toHaveText(`Uninstall ${app.name} and other apps`);
      await soft(this.cancelModalButton).toHaveText("Cancel");
    });

    await this.modal.getByText("Show apps to uninstall").click();
    await this.softExpect(async soft => {
      await Promise.all(
        [app, ...dependents].map(listed =>
          soft(this.modal.getByText(listed.name, { exact: true })).toBeVisible(),
        ),
      );
    });
  }

  @step("Expect no app to be installed")
  async expectNoAppsInstalled() {
    await expect(this.noAppsEmptyState).toBeVisible();
  }

  @step("Update every app")
  async updateAllApps() {
    await this.updateAllButton.click();
    await expect(this.updateAllProgressBar).toBeHidden();
  }

  /** Selecting an option only stages it; the drawer installs on its own submit. */
  @step("Change the device language to $0")
  async changeDeviceLanguage(language: string) {
    await this.changeLanguageButton.click();
    await this.languageOption(language).click();
    await this.installDeviceLanguage();
  }

  /** Installs the language the open drawer names, whether picked in it or offered by a prompt. */
  @step("Install the device language from the drawer")
  async installDeviceLanguage() {
    await expect(this.languageInstallation).toBeVisible();
    await this.installLanguageButton.click();
    await expect(this.languageInstalled).toBeVisible();
    await this.closeLanguageInstallationButton.click();
  }

  /** The trigger renders the installed language, so it doubles as the read back. */
  @step("Expect the device language to read $0")
  async expectDeviceLanguage(label: string) {
    await this.softExpect(async soft => {
      await soft(this.changeLanguageButton).toContainText(label);
    });
  }

  @step("Open the custom lock screen manager")
  async openCustomLockScreen() {
    await this.customImageButton.click();
  }

  /** Each step only renders once the previous one is confirmed, so the flow is driven in order. */
  @step("Set the custom lock screen from $0")
  async setCustomLockScreen(imagePath: string) {
    await this.openCustomLockScreen();
    await this.customImageInput.setInputFiles(imagePath);
    await this.cropContinueButton.click();
    await this.contrastContinueButton.click();
    await this.customImageFinishButton.click();
  }

  /** Opening the removal drawer starts the device action, so there is no confirm click. */
  @step("Remove the custom lock screen")
  async removeCustomLockScreen() {
    await this.openCustomLockScreen();
    await this.removeCustomImageButton.click();
  }

  @step("Expect the custom lock screen to be removed")
  async expectCustomLockScreenRemoved() {
    await expect(this.customImageRemoved).toBeVisible();
  }

  @step("Close the custom lock screen removal")
  async closeCustomLockScreenRemoval() {
    await this.closeCustomImageRemovalButton.click();
  }

  @step("Expect the custom lock screen action to read $0")
  async expectCustomLockScreenAction(label: string) {
    await expect(this.customImageButton).toContainText(label);
  }

  @step("Expect a firmware update to be offered")
  async expectFirmwareUpdateOffered() {
    await expect(this.updateFirmwareButton).toBeVisible();
  }

  @step("Read the OS version the update offers")
  async readOfferedOsVersion(): Promise<string> {
    return (await this.offeredOsVersion.innerText()).replace(/^Version /, "");
  }

  @step("Expect the device to run OS version $0")
  async expectOsVersion(version: string) {
    await this.softExpect(
      async soft => {
        await soft(this.osVersion).toHaveText(`OS version ${version}`);
      },
      { timeout: TIMEOUT.large },
    );
  }

  /** The banner opens the release notes first; the update only starts from their install button. */
  @step("Update the device OS")
  async updateFirmware() {
    await this.updateFirmwareButton.click();
    await this.installFirmwareUpdateButton.click();
    await expect(this.firmwareUpdateDone).toBeVisible();
    await this.finishFirmwareUpdateButton.click();
    await expect(this.firmwareUpdateDrawer).toBeHidden();
  }
}
